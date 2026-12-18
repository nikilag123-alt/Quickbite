export const CART_KEY = 'quickbite-cart';
export const ORDERS_KEY = 'quickbite-orders';
export const THEME_KEY = 'quickbite-theme';
export const readStore = (key, fallback = []) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
export const writeStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));
export const money = value => `₹${Number(value).toLocaleString('en-IN')}`;
export const debounce = (callback, delay = 300) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => callback(...args), delay); };
};
export const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
