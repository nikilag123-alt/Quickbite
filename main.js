import { getMenu } from './api.js';
import { CART_KEY, ORDERS_KEY, THEME_KEY, readStore, writeStore, debounce } from './utils.js';
import { showToast, renderMenu, renderCart, renderOrders, renderDetails, openModal, closeModal } from './ui.js';
let menu = [], cart = readStore(CART_KEY), activeCategory = 'All', pendingOrder = false;
const $ = selector => document.querySelector(selector);
const grid = $('#menuGrid'), search = $('#searchInput'), sort = $('#sortSelect'), filters = $('#filters');
const overlay = $('#cartOverlay'), confirmModal = $('#confirmModal');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  const button = $('#themeToggle');
  if (button) { button.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark'; button.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`); }
}
function setupTheme() {
  applyTheme(readStore(THEME_KEY, null) || localStorage.getItem(THEME_KEY) || 'light');
  $('#themeToggle')?.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
}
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
  writeStore(CART_KEY, cart);
}
function addToCart(id) {
  const item = menu.find(entry => entry.id === Number(id));
  if (!item) return;
  const existing = cart.find(entry => entry.id === item.id);
  if (existing) existing.qty += 1; else cart.push({ ...item, qty: 1 });
  refreshCart(); showToast('Added to cart!');
}
function placeOrder() {
  if (!cart.length) { showToast('Your bag is empty — pick a bite first!'); closeModal(confirmModal); return; }
  const orders = readStore(ORDERS_KEY);
  orders.unshift({ id: Date.now().toString().slice(-7), date: new Date().toISOString(), items: cart.map(item => ({ ...item })), total: cart.reduce((sum, item) => sum + item.price * item.qty, 0) });
  writeStore(ORDERS_KEY, orders); cart = []; refreshCart(); closeModal(confirmModal); if (overlay) overlay.classList.remove('open');
  showToast('Order placed! Find it in My orders.'); renderOrders(orders, $('#ordersList'));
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
    if (!action) return;
    const id = Number(action.dataset.id);
    if (action.dataset.action === 'add') { event.preventDefault(); addToCart(id); }
    if (action.dataset.action === 'remove') { cart = cart.filter(item => item.id !== id); refreshCart(); }
    if (action.dataset.action === 'confirm-order') placeOrder();
  });
}
function setupModal() {
  $('#checkoutButton')?.addEventListener('click', () => {
    if (!cart.length) { showToast('Your bag is empty — pick a bite first!'); return; }
    openModal(confirmModal);
  });
  $('#modalClose')?.addEventListener('click', () => closeModal(confirmModal));
  $('#cancelOrder')?.addEventListener('click', () => closeModal(confirmModal));
  confirmModal?.addEventListener('click', event => { if (event.target === confirmModal) closeModal(confirmModal); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeModal(confirmModal); overlay?.classList.remove('open'); } });
}
function setupCart() {
  $('#cartButton')?.addEventListener('click', () => overlay?.classList.add('open'));
  $('#closeCart')?.addEventListener('click', () => overlay?.classList.remove('open'));
  overlay?.addEventListener('click', event => { if (event.target === overlay) overlay.classList.remove('open'); });
}
document.getElementById('cartItems')?.addEventListener('click', event => {
    const button = event.target.closest('.remove-btn');
    if (!button) return;

    const id = Number(button.dataset.id);
    cart = cart.filter(item => item.id !== id);
    updateCart();
});
function setupMenuControls() {
  filters?.addEventListener('click', event => { const button = event.target.closest('[data-category]'); if (!button) return; activeCategory = button.dataset.category; filters.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item === button)); refreshMenu(); });
  let searchTimer;

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(refreshMenu, 300);
  });
  sort?.addEventListener('change', refreshMenu);
}
grid?.addEventListener('click', event => {
    const button = event.target.closest('.add-btn');
    if (!button) return;

    addToCart(Number(button.dataset.id));
});

featuredGrid?.addEventListener('click', event => {
    const button = event.target.closest('.add-btn');
    if (!button) return;

    addToCart(Number(button.dataset.id));
});
async function init() {
  setupTheme(); setupDelegation(); setupCart(); setupModal(); setupMenuControls(); setupSlider(); setupSubscribe(); refreshCart();
  const page = location.pathname.split('/').pop() || 'index.html';
  ment.querySelectorAll('.navbar nav a').forEach(doculink => link.classList.toggle('active', link.getAttribute('href') === page));
  try {
    menu = await getMenu(); refreshMenu();
    const featured = $('#featuredGrid'); if (featured) renderMenu(menu.slice(0, 3), featured);
    const popular = $('#popularGrid'); if (popular) renderMenu([...menu].sort((a, b) => b.price - a.price).slice(0, 3), popular);
    const detailBox = $('#detailContent'); if (detailBox) { const id = new URLSearchParams(location.search).get('id'); renderDetails(menu.find(item => item.id === Number(id)), detailBox); }
  } catch (error) { if (grid) grid.innerHTML = '<p class="loading">Could not load the menu. Please run this project using Live Server.</p>'; if ($('#detailContent')) renderDetails(null, $('#detailContent')); console.error(error); }
  renderOrders(readStore(ORDERS_KEY), $('#ordersList'));
}
init();
