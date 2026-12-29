import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteCSV, makeCSV } from '../js/csv.js';
import { loadCart, updateDraft, clearSavedDraft } from '../js/cart.js';
import { randomUUID } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = { randomUUID };
const map = new Map();
globalThis.localStorage = {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
test('CSV quotes commas, quotes, dangerous formulas and lines', () => {
  assert.equal(quoteCSV('a,b "c"'), '"a,b ""c"""');
  assert.equal(quoteCSV('=1+1'), '"\'=1+1"');
  assert.equal(quoteCSV('x\ny'), '"x\ny"');
  assert.match(makeCSV([{id:1, customer_name:'A', created_at:'2026-01-01', status:'pending', total_amount:120}]), /"1","A"/);
});
test('Cart persists with request ID and owner isolation; clears only matching draft', () => {
  const a = updateDraft('user-a', [{id:1,name:'Coffee',price:140,qty:2},{id:2,name:'Fries',price:120,qty:1}]);
  assert.deepEqual(loadCart('user-a'), a);
  assert.equal(loadCart('user-b').items.length, 0);
  clearSavedDraft('user-a', 'wrong');
  assert.equal(loadCart('user-a').items.length, 2);
  const b = updateDraft('user-a', [{id:1,name:'Coffee',price:140,qty:3}]);
  clearSavedDraft('user-a', a.requestId);
  assert.equal(loadCart('user-a').requestId, b.requestId);
  clearSavedDraft('user-a', b.requestId);
  assert.equal(localStorage.getItem('cart'), null);
});
