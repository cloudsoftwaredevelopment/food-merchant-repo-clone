# Architecture — Customer Ordering Flow

This document walks through how the customer ordering experience is built, from the merchant grid on
the home screen to submitting an order. It's a frontend-only reference; the backend that serves the
data and accepts orders is not included (see the **Backend contract** section for what it expects).

All API calls go to base path `/api` and follow the convention:

```json
{ "success": true, "data": { /* ... */ } }
```

Auth requests send `Authorization: Bearer <token>`.

---

## 1. The journey at a glance

```
HomeView (merchant cards)
   │  tap a card  →  /restaurant/:id
   ▼
RestaurantView (menu: categories + items)
   │  tap an item
   ▼
ProductDetailModal (options + Add to cart)
   │  item pushed into cart state (held in App.jsx)
   ▼
CartView (/cart)
   │  pick delivery address, apply voucher, choose payment
   ▼
POST /api/orders  →  order created
```

Cart state lives in `App.jsx` (`useState`) and is passed down to the views, so items survive
navigation between screens until the order is submitted.

---

## 2. Merchant cards (HomeView)

`src/components/Home/HomeView.jsx` receives a `restaurants` array (fetched once in `App.jsx` from
`GET /api/restaurants`) and renders:

- A **banner carousel** built from the restaurants list (premium restaurants are sorted first; falls
  back to default Unsplash banners when the list is empty).
- A **category strip** (Food, etc.) for quick filtering.
- The **merchant card grid** — each card shows the restaurant image/logo, name, rating, and status
  (e.g. open/closed). Tapping a card navigates to `/restaurant/:id`.

The home header (search box + the orange "hero gradient") is rendered by the shell in `App.jsx`.

`ActiveOrderCard.jsx` shows an in-progress order banner at the top of the home screen when one exists.

---

## 3. Menu (RestaurantView)

`src/components/Restaurant/RestaurantView.jsx` loads the menu with `GET /api/restaurants/:id/menu`,
which returns `{ restaurant, menu }`. From there it:

- Derives the category list from the menu items: `['All', ...unique categories]`.
- Filters items by the active category.
- Renders each item; tapping one opens `ProductDetailModal`.

> The original app showed a per-merchant promotional video here — that block has been removed in this
> copy.

`src/components/Product/ProductDetailModal.jsx` is a bottom-sheet for a single item
(`productType="menu_item"`). It handles quantity/options and "Add to cart", which appends the item to
the shared cart state.

---

## 4. Cart & order submission (CartView)

`src/components/Cart/CartView.jsx` is where the order ("booking") is created:

- **Items** come from the shared cart state; subtotal is computed from item price × quantity.
- **Delivery address** is selected from the customer's saved addresses (`src/components/Address/*`).
- **Delivery fee** is fetched from the backend (`GET /api/orders/delivery-fee?...`) and displayed as
  a single value. The fee is computed server-side — the frontend just renders whatever number the API
  returns. (No fare formula or commission math lives in this UI.)
- **Vouchers** can be validated via `POST /api/vouchers/validate` and applied as a discount.
- The order total is simply `subtotal + deliveryFee − voucherDiscount`.
- Submitting the order does `POST /api/orders` with the cart, address, payment method, and totals.
  A successful response returns the created order in `data`.

---

## 5. Auth

`src/contexts/AuthContext.jsx` manages the session:

- Tokens and the user object are stored in `localStorage` under `accessToken` and `user`.
- The context exposes `token` (use this — not `accessToken`) plus `user`, `isAuthenticated`,
  login/logout helpers, and a global auth modal.
- Protected routes (`/cart` checks at submit time, `/profile`, `/addresses`, `/address-editor`)
  redirect to `/login` when there's no session.

`config/httpInterceptor.js` wraps `fetch` to attach auth/handle global concerns; it's installed in
`main.jsx` before anything renders.

---

## 6. Realtime

`src/config/socket.js` connects with `socket.io-client` at path **`/hungr/socket.io`**. After login,
`App.jsx` connects the socket and listens for order/notification updates (e.g. a restaurant coming
online), surfacing them as toasts.

---

## Backend contract (not included)

To make this UI fully functional, a backend would need to provide at least:

| Purpose                      | Endpoint (example)                          |
|------------------------------|---------------------------------------------|
| List restaurants (home grid) | `GET /api/restaurants`                      |
| Restaurant menu              | `GET /api/restaurants/:id/menu`             |
| Delivery fee for a merchant  | `GET /api/orders/delivery-fee?merchant_type=&merchant_id=` |
| Validate voucher             | `POST /api/vouchers/validate`               |
| Create order                 | `POST /api/orders`                          |
| Auth                         | `POST /api/auth/login`, register endpoint   |

All responses use the `{ success, data }` envelope. Realtime updates are delivered over Socket.IO at
`/hungr/socket.io`. The delivery-fee and any platform economics are deliberately backend concerns and
are **not** represented in this frontend copy.
