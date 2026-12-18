import { money, escapeHTML } from './utils.js';
let toastTimer;
export function showToast(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}
export function renderMenu(items, target) {
  if (!target) return;
  target.innerHTML = items.length ? items.map(({ id, name, category, price, description, image, tag }) => `
    <article class="food-card" data-card-id="${id}">
      <a class="food-card-link" href="details.html?id=${encodeURIComponent(id)}" aria-label="View ${escapeHTML(name)} details">
        <div class="food-image"><img src="${escapeHTML(image)}" alt="${escapeHTML(name)}" loading="lazy"><span class="food-tag">${escapeHTML(tag)}</span></div>
        <div class="food-info"><div class="food-meta"><span>${escapeHTML(category)}</span><span>✦ QuickBite pick</span></div><h3>${escapeHTML(name)}</h3><p>${escapeHTML(description)}</p>
        <div class="food-bottom"><span class="price">${money(price)}</span><span class="details-hint">View details ↗</span></div></div>
      </a><button class="add-btn" data-action="add" data-id="${id}" aria-label="Add ${escapeHTML(name)} to bag">+ Add</button>
    </article>`).join('') : '<p class="loading">No bites found. Try another search.</p>';
}
export function renderCart(cart, elements) {
  const { count, total, box } = elements;
  if (count) count.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  if (total) total.textContent = money(cart.reduce((sum, item) => sum + item.price * item.qty, 0));
  if (box) box.innerHTML = cart.length ? cart.map(({ id, name, price, qty }) => `<div class="cart-row"><div><strong>${escapeHTML(name)}</strong><small>${money(price)} × ${qty}</small></div><button class="remove-btn" data-action="remove" data-id="${id}">Remove</button></div>`).join('') : '<p class="empty-cart">Your bag is taking a little nap. Add something tasty!</p>';
}
export function renderOrders(orders, box) {
  if (!box) return;
  box.innerHTML = orders.length ? orders.map(order => `<article class="order-card"><div class="order-card-top"><div><span class="order-number">ORDER #${escapeHTML(order.id)}</span><p>${new Date(order.date).toLocaleString()}</p></div><span class="order-status">✓ Placed</span></div><div class="order-lines">${order.items.map(item => `<div><span>${escapeHTML(item.name)} <small>× ${item.qty}</small></span><strong>${money(item.price * item.qty)}</strong></div>`).join('')}</div><div class="order-card-total"><span>Order total</span><strong>${money(order.total)}</strong></div></article>`).join('') : '<div class="orders-empty"><span class="empty-symbol">✳</span><h3>No orders just yet.</h3><p>Your next favourite meal is waiting to be picked.</p><a class="primary-btn" href="menu.html">Explore the menu <b>↗</b></a></div>';
}
export function renderDetails(item, box) {
  if (!box) return;
  if (!item) { box.innerHTML = '<div class="not-found"><p class="eyebrow">OOPS, WRONG TURN</p><h1>Item not found.</h1><p>That bite is not on our menu. Explore the menu to find another favourite.</p><a class="primary-btn" href="menu.html">Back to menu ↗</a></div>'; return; }
  const { id, name, category, price, description, image, tag } = item;
  box.innerHTML = `<div class="detail-image"><img src="${escapeHTML(image)}" alt="${escapeHTML(name)}"></div><div class="detail-copy"><p class="eyebrow">${escapeHTML(category)} · ${escapeHTML(tag)}</p><h1>${escapeHTML(name)}</h1><p>${escapeHTML(description)}</p><strong class="detail-price">${money(price)}</strong><button class="primary-btn" data-action="add" data-id="${id}">Add to your bag ↗</button><p class="detail-note">Fresh picks. Feel-good flavours. QuickBite style.</p></div>`;
}
export function openModal(modal) { if (modal) { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); modal.querySelector('[data-action="confirm-order"]')?.focus(); } }
export function closeModal(modal) { if (modal) { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); } }
