/**
 * Global fetch interceptor (customer app).
 *
 * Installed ONCE at bootstrap (imported from main.jsx). It wraps window.fetch to
 * give every same-origin /api/ request a single, consistent abstraction layer
 * WITHOUT having to rewrite ~150 call sites:
 *
 *   1. Token attachment (safety net) — attaches the stored JWT when a call is
 *      missing one OR carries a broken "Bearer undefined"/"Bearer null" header
 *      (the documented footgun). It NEVER overrides a real, explicit token.
 *   2. Central 401 handling — a 401 from our API on an authenticated request
 *      (token present, not an auth endpoint) means the session is dead, so it
 *      dispatches `hungr:unauthorized`; AuthContext listens and logs out.
 *
 * Scope is deliberately tight: only requests whose resolved URL is BOTH
 * same-origin AND under /api/ are touched. Third-party calls (S3, map tiles,
 * geocoders on other hosts) and socket.io (which uses XHR/WebSocket, not fetch)
 * are passed through untouched. Token is never sent cross-origin.
 */

const TOKEN_KEY = 'accessToken';

// 401s here are normal auth UX (wrong password, no session yet) — never auto-logout.
const AUTH_PATHS = [
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/refresh',
  '/api/auth/logout',
];

const BAD_AUTH = /^Bearer\s+(undefined|null|)\s*$/i;

let lastNotified = 0; // debounce parallel-401 storms

function resolveUrl(input) {
  try {
    if (typeof input === 'string') return new URL(input, window.location.origin);
    if (input instanceof URL) return input;
    if (input && typeof input.url === 'string') return new URL(input.url, window.location.origin);
  } catch { /* ignore */ }
  return null;
}

function isOurApi(u) {
  return !!u && u.origin === window.location.origin && u.pathname.startsWith('/api/');
}

export function installHttpInterceptor() {
  if (typeof window === 'undefined' || window.__hungrFetchPatched) return;
  window.__hungrFetchPatched = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function patchedFetch(input, init = {}) {
    const u = resolveUrl(input);
    const ours = isOurApi(u);

    // Only mutate string/URL-input calls to our API. Request objects pass through.
    if (ours && typeof input !== 'object') {
      const token = localStorage.getItem(TOKEN_KEY);
      const headers = new Headers(init.headers || {});
      const existingAuth = headers.get('Authorization');
      if (token && (!existingAuth || BAD_AUTH.test(existingAuth))) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      init = { ...init, headers, credentials: init.credentials || 'include' };
    }

    const response = await originalFetch(input, init);

    if (ours && response.status === 401) {
      const isAuthEndpoint = AUTH_PATHS.some((p) => u.pathname.startsWith(p));
      const hadToken = !!localStorage.getItem(TOKEN_KEY);
      if (!isAuthEndpoint && hadToken && Date.now() - lastNotified > 2000) {
        lastNotified = Date.now();
        window.dispatchEvent(new CustomEvent('hungr:unauthorized'));
      }
    }

    return response;
  };
}
