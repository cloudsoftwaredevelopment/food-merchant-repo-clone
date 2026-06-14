import React, { createContext, useState, useEffect, useContext, useRef, useCallback } from 'react';

// Define API URL here or import from a config file
const API_URL = '/api';
const IDLE_TIMEOUT_MS = 60 * 60 * 1000; // 60 minutes

const AuthContext = createContext(null);

// Decode JWT payload without verifying signature
const decodeJwtPayload = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const idleTimerRef = useRef(null);
  const lastActivityRef = useRef(Date.now());
  const pageVisibleRef = useRef(true);

  // Reset idle timer on user activity
  const resetIdleTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Check for idle timeout - only when page is visible
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkIdle = () => {
      // Don't count idle time when the app is in the background or screen is off
      if (!pageVisibleRef.current) {
        lastActivityRef.current = Date.now();
        return;
      }

      const now = Date.now();
      const timeSinceActivity = now - lastActivityRef.current;

      if (timeSinceActivity >= IDLE_TIMEOUT_MS) {
        console.log('[AuthContext] Idle timeout - logging out');
        logout();
        alert('You have been logged out due to inactivity.');
      }
    };

    // Check every 60 seconds
    idleTimerRef.current = setInterval(checkIdle, 60000);

    // Listen for user activity
    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach(event => {
      document.addEventListener(event, resetIdleTimer, { passive: true });
    });

    // Pause idle timer when page is hidden (app switch, screen off)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pageVisibleRef.current = false;
      } else {
        pageVisibleRef.current = true;
        lastActivityRef.current = Date.now(); // Reset timer when user returns
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (idleTimerRef.current) clearInterval(idleTimerRef.current);
      activityEvents.forEach(event => {
        document.removeEventListener(event, resetIdleTimer);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, resetIdleTimer]);

  // Restore session on mount - check localStorage first, then sessionStorage for migration
  useEffect(() => {
    let savedToken = localStorage.getItem('accessToken');
    let savedUser = localStorage.getItem('user');

    // Migrate from sessionStorage if data exists there but not in localStorage
    if (!savedToken || !savedUser) {
      const sessionToken = sessionStorage.getItem('accessToken');
      const sessionUser = sessionStorage.getItem('user');
      if (sessionToken && sessionUser) {
        savedToken = sessionToken;
        savedUser = sessionUser;
        // Migrate to localStorage
        localStorage.setItem('accessToken', sessionToken);
        localStorage.setItem('user', sessionUser);
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('user');
      }
    }

    console.log("[AuthContext] Checking session...", { tokenPresent: !!savedToken, userPresent: !!savedUser });

    if (savedToken && savedUser) {
      try {
        // Check JWT expiry before restoring session
        const payload = decodeJwtPayload(savedToken);
        const nowSec = Math.floor(Date.now() / 1000);
        if (!payload || (payload.exp && payload.exp < nowSec)) {
          console.log("[AuthContext] Stored token is expired — clearing session.");
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          sessionStorage.removeItem('accessToken');
          sessionStorage.removeItem('user');
        } else {
          const parsedUser = JSON.parse(savedUser);
          console.log("[AuthContext] Session restored for:", parsedUser.email);
          setUser(parsedUser);
          setToken(savedToken);
          setIsAuthenticated(true);
          lastActivityRef.current = Date.now();

          // Schedule auto-logout exactly when the token expires
          const msUntilExpiry = (payload.exp - nowSec) * 1000;
          setTimeout(() => {
            console.log('[AuthContext] Token expired — logging out.');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
            setIsAuthenticated(false);
            alert('Your session has expired. Please log in again.');
          }, msUntilExpiry);
        }
      } catch (e) {
        console.error("[AuthContext] Failed to parse user data:", e);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
      }
    } else {
      console.log("[AuthContext] No session found.");
    }

    setLoading(false);
  }, []);

  const login = async (identifier, password, otp = null, rememberMe = false, stayLoggedIn = false) => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, otp, stay_logged_in: stayLoggedIn })
      });

      const data = await res.json();

      if (data.success) {
        // Save session data to localStorage for persistence across app switches / screen off
        localStorage.setItem('accessToken', data.data.accessToken);
        localStorage.setItem('user', JSON.stringify(data.data));
        setUser(data.data);
        setToken(data.data.accessToken);
        setIsAuthenticated(true);
        lastActivityRef.current = Date.now();

        // Schedule auto-logout when the token expires
        const payload = decodeJwtPayload(data.data.accessToken);
        if (payload && payload.exp) {
          const msUntilExpiry = (payload.exp - Math.floor(Date.now() / 1000)) * 1000;
          setTimeout(() => {
            console.log('[AuthContext] Token expired — logging out.');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
            setIsAuthenticated(false);
            alert('Your session has expired. Please log in again.');
          }, msUntilExpiry);
        }

        // Save credentials if Remember Me is checked
        if (rememberMe) {
          localStorage.setItem('rememberedEmail', identifier);
          localStorage.setItem('rememberMe', 'true');
        } else {
          localStorage.removeItem('rememberedEmail');
          localStorage.removeItem('rememberMe');
        }

        return { success: true };
      }

      return { success: false, error: data.error || 'Invalid credentials' };

    } catch (err) {
      console.error("Login Connection Error:", err);
      return { success: false, error: "Server connection failed. Please try again." };
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    // Clean up any legacy sessionStorage
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('user');
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    if (idleTimerRef.current) clearInterval(idleTimerRef.current);
  };

  // Central session-expiry: the global fetch interceptor dispatches this when our
  // API returns 401 on an authenticated request (the token is dead/revoked).
  useEffect(() => {
    const onUnauthorized = () => {
      console.warn('[AuthContext] API 401 — clearing dead session');
      logout();
    };
    window.addEventListener('hungr:unauthorized', onUnauthorized);
    return () => window.removeEventListener('hungr:unauthorized', onUnauthorized);
  }, []);

  // Get remembered credentials
  const getRememberedCredentials = () => {
    const rememberMe = localStorage.getItem('rememberMe') === 'true';
    const email = localStorage.getItem('rememberedEmail') || '';
    return { rememberMe, email };
  };

  const openLoginModal = () => setModalOpen(true);
  const closeLoginModal = () => setModalOpen(false);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout, loading, getRememberedCredentials, token, modalOpen, openLoginModal, closeLoginModal }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

