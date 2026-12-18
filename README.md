# QuickBite v2.0 — Modular Multi-Page Food Ordering Website

## Pages
- `index.html` — Home, auto-changing hero slider, favourites, benefits, offers, reviews and newsletter subscription.
- `menu.html` — Menu, category filters, debounced live search and immutable price sorting.
- `details.html?id=1` — Reusable dynamic item details page; invalid IDs show a friendly not-found message.
- `vibe.html` — About QuickBite.
- `orders.html` — Saved order history.

## JavaScript modules
- `api.js` loads `menu.json` using a URL relative to the module.
- `utils.js` contains storage helpers, formatting, escaping and debounce.
- `ui.js` renders menu cards, cart, orders, details, modal and toast UI.
- `main.js` wires page interactions using event delegation.

## Features
- ES modules loaded with `type=module`.
- CSS theme tokens and persistent Dark Mode (`localStorage`).
- Live search with 300ms debounce and price sorting on a copied array.
- Event delegation with `closest()` and `data-id`.
- Cart and order history persist with `localStorage`.
- Custom order confirmation modal closes with X, backdrop click or Escape.
- “Added to cart!” toast disappears after 3 seconds.
- Newsletter form validates email and stores local demo subscriptions.
- Existing six menu items, prices, categories and content are preserved.

## Run locally
Open the folder in VS Code and use Live Server. The site uses `fetch()` and ES modules, so do not open the HTML directly with `file://`.

## Note
Cart, orders and newsletter subscriptions are browser-local demo data. A real shared subscription/order service will require a backend.
