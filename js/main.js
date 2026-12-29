import { requireAuth, isAdmin } from './auth.js';
import { loadCart, updateDraft, clearSavedDraft } from './cart.js';
import { getMenu, getOrders, saveOrder } from './api.js';
import { CART_KEY, readStore, writeStore, debounce, setupTheme, el } from './utils.js';
import { showToast, renderMenu, renderCart, renderOrders, renderDetails, openModal, closeModal } from './ui.js';
let menu = [], user, draft, cart = [], activeCategory = 'All', pendingOrder = false;
const $ = selector => document.querySelector(selector);
const grid = $('#menuGrid'), search = $('#searchInput'), sort = $('#sortSelect'), filters = $('#filters');
const overlay = $('#cartOverlay'), confirmModal = $('#confirmModal');
function refreshMenu() {
  if (!grid) return;
  const term = (search?.value || '').trim().toLowerCase();
  const filtered = menu.filter(({ name, category, description }) => (activeCategory === 'All' || category === activeCategory) && `${name} ${category} ${description}`.toLowerCase().includes(term));
  const sorted = [...filtered];
  if (sort?.value === 'low') sorted.sort((a, b) => a.price - b.price);
  if (sort?.value === 'high') sorted.sort((a, b) => b.price - a.price);
  renderMenu(sorted, grid);
}
function refreshCart() {
  renderCart(cart, { count: $('#cartCount'), total: $('#cartTotal'), box: $('#cartItems') });
}
function persistCart() {
  draft = updateDraft(user.id, cart); cart = draft.items; refreshCart();
}
function addToCart(id) {
  if (pendingOrder) return;
  const item = menu.find(entry => Number(entry.id) === Number(id));
  if (!item || !item.is_available) { showToast('This bite is not available.'); return; }
  const existing = cart.find(entry => entry.id === Number(item.id));
  if (existing) {
    if (existing.qty >= 99) { showToast('Maximum 99 per item.'); return; }
    existing.qty += 1;
  } else {
    if (cart.length >= 50) { showToast('Maximum 50 different items.'); return; }
    cart.push({ id: Number(item.id), name: item.name, price: Number(item.price), qty: 1 });
  }
  persistCart(); showToast('Added to cart!');
}
function validateCheckout() {
  const name = $('#customerName'), phone = $('#customerPhone');
  const nameMessage = name.value.trim().length < 2 || name.value.trim().length > 80 ? 'Enter a name with 2–80 characters.' : '';
  const digits = phone.value.replace(/[^0-9]/g, '');
  const phoneMessage = !/^[+0-9 ()-]{7,25}$/.test(phone.value.trim()) || digits.length < 7 || digits.length > 15 ? 'Enter a valid phone number (7–15 digits).' : '';
  for (const [input, errorId, message] of [[name,'#nameError',nameMessage],[phone,'#phoneError',phoneMessage]]) {
    $(errorId).textContent = message;
    input.setAttribute('aria-invalid', String(Boolean(message)));
  }
  if (nameMessage) name.focus(); else if (phoneMessage) phone.focus();
  return !nameMessage && !phoneMessage;
}
async function refreshOrders() {
  const target = $('#ordersList');
  if (!target) return;
  try { renderOrders(await getOrders(user.id), target); }
  catch { target.replaceChildren(el('p', 'loading', 'Could not load orders. Reconnect and refresh.')); }
}
async function placeOrder(event) {
  event.preventDefault();
  if (pendingOrder) return;
  if (!navigator.onLine) { showToast('You are offline. Reconnect before placing your order.'); return; }
  if (!validateCheckout()) return;
  if (!cart.length) { showToast('Your bag is empty.'); return; }
  const button = $('#placeOrderButton'), submitted = draft;
  // Synchronous lock BEFORE await; the database request ID also prevents retry duplicates.
  pendingOrder = true; button.disabled = true; button.textContent = 'Saving...';
  try {
    const id = await saveOrder(submitted.requestId, $('#customerName').value.trim(), $('#customerPhone').value.trim(), submitted.items);
    clearSavedDraft(user.id, submitted.requestId);
    draft = loadCart(user.id); cart = draft.items; refreshCart();
    closeModal(confirmModal); overlay?.classList.remove('open'); event.target.reset();
    showToast('Order #' + id + ' placed! Find it in My orders.');
    await refreshOrders();
  } catch (error) {
    showToast(error.message || 'Could not save your order. Your cart is safe. Try again.');
  } finally {
    pendingOrder = false; button.disabled = false; button.textContent = 'Place order ↗';
  }
}
function setupSlider() {
  const slides = [...document.querySelectorAll('.hero-slide')];
  if (slides.length < 2) return;
  let current = 0;
  const show = index => { current = (index + slides.length) % slides.length; slides.forEach((slide, i) => slide.classList.toggle('active', i === current)); document.querySelectorAll('.slider-dot').forEach((dot, i) => dot.classList.toggle('active', i === current)); };
  $('#slideNext')?.addEventListener('click', () => show(current + 1));
  $('#slidePrev')?.addEventListener('click', () => show(current - 1));
  document.querySelectorAll('.slider-dot').forEach((dot, i) => dot.addEventListener('click', () => show(i)));
  let timer = setInterval(() => show(current + 1), 4500);
  const slider = $('.hero-visual');
  slider?.addEventListener('mouseenter', () => clearInterval(timer));
  slider?.addEventListener('mouseleave', () => { clearInterval(timer); timer = setInterval(() => show(current + 1), 4500); });
}
function setupSubscribe() {
  $('#subscribeForm')?.addEventListener('submit', event => {
    event.preventDefault(); const input = $('#subscribeEmail');
    if (!input?.checkValidity()) { input?.reportValidity(); return; }
    const subscribers = readStore('quickbite-subscribers');
    const email = input.value.trim().toLowerCase();
    if (subscribers.includes(email)) { showToast('You are already on the list!'); return; }
    subscribers.push(email); writeStore('quickbite-subscribers', subscribers); event.target.reset(); showToast('You are subscribed! Welcome to the good-food club.');
  });
}
function setupDelegation() {
  document.addEventListener('click', event => {
    const action = event.target.closest('[data-action]');
    if (!action || pendingOrder) return;
    const id = Number(action.dataset.id);
    if (action.dataset.action === 'add') { event.preventDefault(); addToCart(id); }
    if (action.dataset.action === 'plus') addToCart(id);
    if (action.dataset.action === 'minus') {
      const item = cart.find(i => i.id === id);
      if (item) { item.qty--; cart = cart.filter(i => i.qty > 0); persistCart(); }
    }
    if (action.dataset.action === 'remove') { cart = cart.filter(item => item.id !== id); persistCart(); }
  });
}
function setupModal() {
  $('#checkoutButton')?.addEventListener('click', () => {
    if (!cart.length) { showToast('Your bag is empty — pick a bite first!'); return; }
    openModal(confirmModal);
  });
  const dismiss = () => { if (!pendingOrder) closeModal(confirmModal); };
  $('#modalClose')?.addEventListener('click', dismiss);
  $('#cancelOrder')?.addEventListener('click', dismiss);
  confirmModal?.addEventListener('click', event => { if (event.target === confirmModal) dismiss(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !pendingOrder) { dismiss(); overlay?.classList.remove('open'); } });
  $('#checkoutForm')?.addEventListener('submit', placeOrder);
  for (const [input, error] of [['#customerName','#nameError'],['#customerPhone','#phoneError']]) {
    $(input)?.addEventListener('input', () => { $(error).textContent = ''; $(input).removeAttribute('aria-invalid'); });
  }
}
function setupCart() {
  $('#cartButton')?.addEventListener('click', () => overlay?.classList.add('open'));
  $('#closeCart')?.addEventListener('click', () => overlay?.classList.remove('open'));
  overlay?.addEventListener('click', event => { if (event.target === overlay) overlay.classList.remove('open'); });
}
function setupMenuControls() {
  filters?.addEventListener('click', event => { const button = event.target.closest('[data-category]'); if (!button) return; activeCategory = button.dataset.category; filters.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item === button)); refreshMenu(); });
  search?.addEventListener('input', debounce(refreshMenu, 300));
  sort?.addEventListener('change', refreshMenu);
}
async function init() {
  setupTheme(); user = await requireAuth(); if (!user) return;
  draft = loadCart(user.id); cart = draft.items;
  // Convenience link only; admin page and database enforce the real permissions.
  isAdmin(user.id).then(allowed => {
    if (allowed) { const link = el('a', '', 'Admin'); link.href = 'admin.html'; $('.navbar nav')?.append(link); }
  }).catch(() => {});
  window.addEventListener('storage', event => { if (event.key === CART_KEY && !pendingOrder) { draft = loadCart(user.id); cart = draft.items; refreshCart(); } });
  setupDelegation(); setupCart(); setupModal(); setupMenuControls(); setupSlider(); setupSubscribe(); refreshCart();
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navbar nav a').forEach(link => link.classList.toggle('active', link.getAttribute('href') === page));
  try {
    menu = await getMenu(); refreshMenu();
    // A draft is retained on failures. Refresh current prices and remove nothing automatically.
    let changed = false;
    for (const row of cart) {
      const fresh = menu.find(i => Number(i.id) === row.id);
      if (fresh && Number(fresh.price) !== row.price) { row.price = Number(fresh.price); changed = true; }
    }
    if (changed) {
      // Do not rotate the request ID just because the server changed a price:
      // a previous checkout with this ID may have committed before its response was lost.
      writeStore(CART_KEY, draft); refreshCart();
      showToast('Your bag prices were updated. Review your total.');
    }
    const featured = $('#featuredGrid'); if (featured) renderMenu(menu.slice(0, 3), featured);
    const popular = $('#popularGrid'); if (popular) renderMenu([...menu].sort((a, b) => b.price - a.price).slice(0, 3), popular);
    const detailBox = $('#detailContent'); if (detailBox) { const id = new URLSearchParams(location.search).get('id'); renderDetails(menu.find(item => Number(item.id) === Number(id)), detailBox); }
  } catch (error) { for (const target of [grid, $('#featuredGrid'), $('#popularGrid'), $('#detailContent')]) target?.replaceChildren(el('p', 'loading', 'Could not load the cloud menu. Check your Supabase setup and connection.')); showToast('Could not load catalog.'); }
  await refreshOrders();
}
init();
