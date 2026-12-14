# QuickBite — Multi-page food ordering website

## Pages
- `index.html` — Home
- `menu.html` — Explore menu with a large centered search bar, category filters and price sorting
- `vibe.html` — Our vibe
- `orders.html` — My orders / order history

## Features
- Navigation opens separate pages.
- Cart is shared across pages using `localStorage`.
- Placing an order saves its items, date and total in `quickbite-orders`.
- Order history is shown on `orders.html`.
- Six menu items and their existing prices are preserved in `menu.json`.

## Run
Open the folder in VS Code and run `index.html` using Live Server. The menu uses `fetch()` to load `menu.json`, so use a local server rather than opening the HTML with `file://`.
