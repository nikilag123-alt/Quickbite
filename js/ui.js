import { money, el, action, link } from './utils.js';
let toastTimer;
export function showToast(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}
function foodImage(item) {
  const img = el('img');
  img.alt = item.name; img.loading = 'lazy';
  // Only allow HTTPS image URLs, never executable or arbitrary markup.
  try { const url = new URL(item.image_url); if (url.protocol === 'https:') img.src = url.href; } catch {}
  return img;
}
export function renderMenu(items, target) {
  if (!target) return;
  target.replaceChildren();
  if (!items.length) { target.append(el('p', 'loading', 'No bites found. Try another search.')); return; }
  for (const item of items) {
    const card = el('article', 'food-card');
    const detail = link('', 'details.html?id=' + encodeURIComponent(item.id), 'food-card-link');
    const photo = el('div', 'food-image');
    photo.append(foodImage(item), el('span', 'food-tag', item.tag));
    const info = el('div', 'food-info');
    const meta = el('div', 'food-meta');
    meta.append(el('span', '', item.category), el('span', '', item.is_available ? 'In stock' : 'Out of stock'));
    const bottom = el('div', 'food-bottom');
    bottom.append(el('span', 'price', money(item.price)), el('span', 'details-hint', 'View details ↗'));
    info.append(meta, el('h3', '', item.name), el('p', '', item.description), bottom);
    detail.append(photo, info);
    const button = action(item.is_available ? '+ Add' : 'Out of stock', 'add', item.id, 'add-btn');
    button.disabled = !item.is_available;
    card.append(detail, button); target.append(card);
  }
}
export function renderCart(cart, { count, total, box }) {
  if (count) count.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  if (total) total.textContent = money(cart.reduce((sum, item) => sum + item.price * item.qty, 0));
  if (!box) return;
  box.replaceChildren();
  if (!cart.length) box.append(el('p', 'empty-cart', 'Your bag is taking a little nap. Add something tasty!'));
  for (const item of cart) {
    const row = el('div', 'cart-row'), info = el('div');
    info.append(el('strong', '', item.name), el('small', '', money(item.price) + ' × ' + item.qty));
    const controls = el('div', 'qty-controls');
    const minus = action('−', 'minus', item.id, 'qty-btn'), plus = action('+', 'plus', item.id, 'qty-btn');
    minus.setAttribute('aria-label', 'Decrease ' + item.name); plus.setAttribute('aria-label', 'Increase ' + item.name);
    plus.disabled = item.qty >= 99;
    controls.append(minus, plus, action('Remove', 'remove', item.id, 'remove-btn'));
    row.append(info, controls); box.append(row);
  }
}
export function renderOrders(orders, box) {
  if (!box) return;
  box.replaceChildren();
  if (!orders.length) box.append(el('p', 'loading', 'No orders just yet.'), link('Explore menu', 'menu.html'));
  for (const order of orders) {
    const card = el('article', 'order-card'), top = el('div', 'order-card-top'), info = el('div');
    info.append(el('span', 'order-number', 'ORDER #' + order.id), el('p', '', new Date(order.created_at).toLocaleString()));
    top.append(info, el('span', 'order-status', order.status));
    const lines = el('div', 'order-lines');
    for (const item of order.order_items || []) {
      const row = el('div');
      row.append(el('span', '', item.item_name + ' × ' + item.qty), el('strong', '', money(item.unit_price * item.qty))); lines.append(row);
    }
    const total = el('div', 'order-card-total');
    total.append(el('span', '', 'Order total'), el('strong', '', money(order.total_amount)));
    card.append(top, lines, total, link("View receipt ↗", "receipt.html?id=" + encodeURIComponent(order.id), "secondary-btn no-print")); box.append(card);
  }
}
export function renderDetails(item, box) {
  if (!box) return; box.replaceChildren();
  if (!item) {
    const empty = el('div', 'not-found');
    empty.append(el('h1', '', 'Item not found.'), el('p', '', 'That bite is not on our menu.'), link('Back to menu ↗', 'menu.html')); box.append(empty); return;
  }
  const photo = el('div', 'detail-image'); photo.append(foodImage(item));
  const copy = el('div', 'detail-copy');
  const button = action(item.is_available ? 'Add to your bag ↗' : 'Out of stock', 'add', item.id, 'primary-btn');
  button.disabled = !item.is_available;
  copy.append(el('p', 'eyebrow', item.category + ' · ' + item.tag), el('h1', '', item.name), el('p', '', item.description), el('strong', 'detail-price', money(item.price)), button);
  box.append(photo, copy);
}
export function openModal(modal) {
  modal?.classList.add('open'); modal?.setAttribute('aria-hidden', 'false');
  modal?.querySelector('input, [data-action="confirm-order"]')?.focus();
}
export function closeModal(modal) {
  modal?.classList.remove('open'); modal?.setAttribute('aria-hidden', 'true');
}
