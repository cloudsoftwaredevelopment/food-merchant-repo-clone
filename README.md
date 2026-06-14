# Hungr — Customer Ordering (Clone)

A focused, standalone copy of the **customer-facing food-ordering UI** from the Hungr food-delivery
platform. It demonstrates the core customer journey:

> Browse merchant cards → open a merchant to see its menu → add items → review the cart → create & submit an order.

This is a **code reference** extracted from a much larger production monorepo and trimmed down to just
the ordering flow so it's easy to read.

## Scope

**Included**
- Home screen with the **merchant card grid** (how restaurants are laid out and displayed)
- **Restaurant menu** view shown when a merchant card is tapped (categories + items)
- **Product detail modal** (item options, add-to-cart)
- **Cart** with delivery-address selection, vouchers, and **order creation / submission**
- Authentication (login + simple registration) and a trimmed profile screen

**Intentionally excluded**
- TikTok-style merchant **promo videos** (the in-app video feed and per-merchant promo clips)
- The rider **base-fare** logic (the delivery fee shown in the cart is whatever the backend returns)
- Platform / merchant **commission percentages**
- Other unrelated Hungr modules left out to keep this focused: hub, vendors, dine-in QR, rides, wallet/coins, KYC

> **Frontend-only.** The backend is not part of this repo. Order submission and restaurant data are
> fetched from the Hungr API; without a backend running, lists will simply be empty — that's expected
> for a code reference. See `ARCHITECTURE.md` for the API endpoints a backend would need to provide.

## Tech stack

- React 18
- Vite
- React Router v7
- Tailwind CSS
- lucide-react (icons)
- socket.io-client (realtime order/notification updates)

## Getting started

```bash
npm install
npm run dev      # starts Vite dev server
npm run build    # production build into dist/
```

The Vite dev server proxies `/api` and `/socket.io` to a backend on `http://localhost:3000`
(see `vite.config.js`). Point that at a running Hungr API to see live data; otherwise the UI renders
with empty data.

## Project structure

```
src/
├── App.jsx                 # routes + the orange hero header / bottom-nav shell
├── main.jsx                # entry, installs the fetch interceptor
├── index.css               # Tailwind + theme (hero gradient, fonts)
├── contexts/AuthContext.jsx
├── config/                 # socket.js, httpInterceptor.js
├── utils/geo.js
├── pages/ResetPassword.jsx
└── components/
    ├── Home/               # HomeView (merchant cards), ActiveOrderCard
    ├── Restaurant/         # RestaurantView (menu)
    ├── Food/               # FoodView (food listing)
    ├── Product/            # ProductDetailModal (add to cart)
    ├── Cart/               # CartView (submit order), VoucherBrowser
    ├── Address/            # SavedAddresses, AddressEditor, AddressSetupPrompt
    ├── Auth/               # Login, RegisterView, AuthModal, ForgotPasswordForm
    ├── Profile/            # ProfileView
    ├── Navigation/         # BottomNav
    └── UI/                 # Toast, LoadingSpinner, GPSMismatchModal
```

## How to read this code

| Customer step                         | File                                            |
|---------------------------------------|-------------------------------------------------|
| See merchant cards on the home screen | `src/components/Home/HomeView.jsx`              |
| Tap a card → view the menu            | `src/components/Restaurant/RestaurantView.jsx`  |
| Tap an item → choose & add to cart    | `src/components/Product/ProductDetailModal.jsx` |
| Review cart & submit the order        | `src/components/Cart/CartView.jsx`              |
| Login / register                      | `src/components/Auth/*`                          |
| Auth/token handling                   | `src/contexts/AuthContext.jsx`                  |

See **`ARCHITECTURE.md`** for the end-to-end flow and the backend API contract this UI expects.
