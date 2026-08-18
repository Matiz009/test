# .WCollections — Static Demo Build

This is a fully static version of the site. No Node.js, no npm, no server —
just upload every file in this folder to your hosting's web root (e.g.
`public_html` on cPanel) and it works.

## What changed from the Node.js version
- `server.js`, `routes/`, `middleware/`, `utils/`, `package.json`, and the
  `data/orders.json` backend store are gone. There is no backend anymore.
- Product data now loads from `products.json` (this replaces the old
  `/api/products` endpoint).
- The shopping cart, checkout, order history, and the admin panel all run
  entirely in the browser using `localStorage` (see `js/data-store.js`).
- Design, layout, and every page are otherwise untouched.

## Deploying
Upload the contents of this folder (not the folder itself) to your host's
web root, keeping the same structure:

```
index.html
checkout.html
order-success.html
admin.html
products.json
css/style.css
js/*.js
img/...
```

Any static host works — cPanel, IIS/ASP.NET static hosting, Netlify,
GitHub Pages, etc.

## Demo-mode limitations (since there's no backend)
- **Orders** placed at checkout are saved in the visitor's own browser
  (`localStorage`), not a shared database. Different visitors / devices /
  browsers won't see each other's orders, and clearing browser data erases
  them.
- **Payments**: Cash on Delivery works as before. JazzCash / Easypaisa /
  Card still appear as options (design unchanged), but since real payment
  gateways require a server, those orders are simply marked
  "pending-payment" — no money is actually charged. Wire these up to a real
  backend before going live.
- **Admin panel** (`admin.html`) still works for demo purposes:
  - Login: `admin` / `wcollections786` (hardcoded in `js/admin.js` — not
    secure, anyone can view the source; don't reuse this for a real store).
  - Adding/editing/deleting products and CSV import save into the current
    browser's `localStorage` as an "override" on top of `products.json`.
    To reset back to the original catalog, clear the site's local storage
    (or open the site in a private/incognito window).
  - Product images are embedded as data URLs (read directly from the file
    picker) since there's no server to upload to.
- To make orders/products/payments real and shared across all visitors,
  you'd need to reconnect this frontend to an actual backend/API later —
  the function names in `js/data-store.js` (`getProducts`, `createOrder`,
  etc.) are a good seam to swap out for real API calls.
"# test" 
