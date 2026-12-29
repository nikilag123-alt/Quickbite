# Week 3: verification and 90-second recording

## Actual pre-launch checks (do these while not recording)
- [ ] Open site on Live Server after SQL setup. Sign up two accounts, confirm emails, add ONLY admin UUID to admin_users.
- [ ] Log in as customer; menu has all six original items from Supabase items. Dark mode survives reload, filters/sorting work, item details and bad ID work, modal X/backdrop/Escape work, toast appears.
- [ ] Add two different items; adjust quantities and note total. Refresh (F5); your bag still has both.
- [ ] Open Checkout; press Place order with empty fields. Errors appear below name and phone and disappear as you type. Input test name (not personal data) and a test phone such as 9999999999.
- [ ] DevTools → Network → Offline. With checkout already open, press Place order: offline toast, cart preserved. Choose Slow 3G, press Place order once, immediately try a second click: visible Saving... disabled button. Wait for success. Database Table Editor must show one new orders row with the correct child order_items rows, totals and snapshot prices.
- [ ] In My orders, open receipt; click Print receipt. Preview contains the receipt, no nav or buttons. Cancel print or save a test PDF.
- [ ] Create at least 6 total test orders so admin pagination has two pages. Do this with real customer accounts using the site, not by manually inserting invalid orders.
- [ ] Open two customer tabs on the same site origin. Sign out in tab 1; tab 2 should navigate to login.html. Check directly opening menu.html redirects when logged out.
- [ ] As customer (in normal window) visit admin.html: Access denied. Admin account in Incognito/private window: sign in at login.html?admin=1; dashboard loads. Search trimmed ID or customer name; inspect Network: requests begin after ~300ms idle. Change status and search filters; page resets to Page 1. Use Next/Previous. Export CSV and check it is named orders-report.csv and matches all filtered records. Update a test order status.
- [ ] In admin catalog, mark a test item out of stock. Reload customer menu: that item is visible but disabled. Mark back in stock. Archive it; reload customer menu: it disappears; details URL for archived item says not found. Restore it for final menu.
- [ ] Validate RLS with customer DevTools console (see below); repeat from admin for comparison. Check database permissions, not just page guards.
- [ ] At 375px width: open Device Toolbar (Ctrl+Shift+M); choose Responsive and set 375. Run `document.documentElement.scrollWidth === document.documentElement.clientWidth` on each page. Expected true. Admin table scrolls inside its own container, not the whole page. Check dark/light and overlays. Fix any issues you find.
- [ ] F12 Console: clear prior logs, reload online, inspect each page for zero red errors. Offline/denied tests may produce expected HTTP/network errors; restore online and clear before final console check. Check Unsplash images and SDK load on your network.
- [ ] Deploy main via GitHub Pages, enforce HTTPS and test actual URL. Visit fake URL under repo (e.g. /Quickbite/not-a-page-123); 404.html should show, Back to Home works.

## Direct RLS checks in browser console

Run these in a customer tab while logged in, using your own test data only. This imports the actual public client with the current user's JWT; it does NOT use the secret key.
```js
const { getClient } = await import('./js/supabaseClient.js');
const sb = await getClient();
const { data: { user } } = await sb.auth.getUser();
const visible = await sb.from('orders').select('id,user_id,status');
console.table(visible.data);
console.log('Only own rows:', visible.data?.every(o => o.user_id === user.id));
console.log('Admin membership:', await sb.from('admin_users').select('user_id'));
console.log('Catalog update denied:', await sb.from('items').update({ is_available: false }).eq('id', -1).select('id'));
```
Expected: only your own orders, empty admin membership, no updated row (or policy error). The negative ID update is a no-op even for admin, so to verify that RLS really protects a real existing test item, run:
```js
const item = (await sb.from('items').select('id,is_available').eq('is_archived',false).limit(1).single()).data;
console.log(await sb.from('items').update({ is_available: item.is_available }).eq('id', item.id).select('id'));
```
Customer: zero updated rows or permission error. Admin: one ID (same value; no stock change). Verify customer can't access another test account's order using its ID from the admin dashboard:
```js
console.log(await sb.from('orders').select('id,user_id').eq('id', 123));
console.log(await sb.from('order_items').select('id,order_id').eq('order_id', 123));
```
Replace 123 with a known order belonging to OTHER test account. Customer must get no rows; admin can see them. Use actual account membership, never grant admin permissions to customer just to make tests pass.

## Suggested 90-second recording storyboard
Prepare accounts/orders, admin popup and customer tabs first, disable sensitive password suggestions, and do not show keys/passwords.
| Time | Demonstrate |
|---|---|
| 0–12 sec | Supabase items table + live menu, admin archives test item, customer refresh shows it hidden. Restore after recording if desired. |
| 12–27 sec | Add two items, show total, F5 and cart still there. |
| 27–42 sec | Empty form inline errors, fill valid test fields, Offline toast, switch Slow 3G, click Place order twice and show Saving... lock and one resulting order. |
| 42–51 sec | Two tabs; sign out from one, other redirects automatically. |
| 51–70 sec | Admin dashboard: search name/ID; status; Next/Previous; CSV download. |
| 70–81 sec | My orders → Receipt → Print preview; close preview and visit fake deployed URL. |
| 81–90 sec | F12 Console, online page with no red errors and show HTTPS address. |

The uploaded team member recording was a reference, not a substitute for recording YOUR actual site. Use your own v3 deployment and your own test accounts.
