import { CART_KEY, readStore, writeStore } from './utils.js';
// Store only minimal draft data and tie it to the signed-in user's UUID.
export function loadCart(userId) {
  const draft = readStore(CART_KEY, null);
  if (draft?.userId !== userId || !Array.isArray(draft.items)) return { userId, requestId: crypto.randomUUID(), items: [] };
  const items = draft.items.filter(i => i && Number.isSafeInteger(i.id) && Number.isInteger(i.qty) && i.qty >= 1 && i.qty <= 99 && Number.isFinite(Number(i.price)) && Number(i.price) >= 0)
    .map(({ id, name, price, qty }) => ({ id, name: String(name), price: Number(price), qty }));
  return { userId, requestId: typeof draft.requestId === 'string' ? draft.requestId : crypto.randomUUID(), items };
}
export function updateDraft(userId, items) {
  const draft = { userId, requestId: crypto.randomUUID(), items: items.map(({ id, name, price, qty }) => ({ id, name, price: Number(price), qty })) };
  writeStore(CART_KEY, draft);
  return draft;
}
export function clearSavedDraft(userId, requestId) {
  const current = readStore(CART_KEY, null);
  // Do not erase a new cart changed in another tab while checkout was in flight.
  if (current?.userId === userId && current.requestId === requestId) localStorage.removeItem(CART_KEY);
}
