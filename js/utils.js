export const CART_KEY = 'cart';
export const THEME_KEY = 'quickbite-theme';
export const readStore = (key, fallback = []) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
export const writeStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));
export const money = value => Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const debounce = (callback, delay = 300) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => callback(...args), delay); };
};
// Build nodes and assign dynamic text, never interpret database data as markup.
export function el(tag, className = '', content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = String(content);
  return node;
}
export function action(label, type, id, className = 'secondary-btn') {
  const button = el('button', className, label);
  button.type = 'button';
  button.dataset.action = type;
  if (id !== undefined) button.dataset.id = id;
  return button;
}
export function link(label, href, className = 'primary-btn') {
  const node = el('a', className, label); node.href = href; return node;
}
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  const button = document.querySelector('#themeToggle');
  if (button) button.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
}
export function setupTheme() {
  applyTheme(localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light');
  document.querySelector('#themeToggle')?.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
}
