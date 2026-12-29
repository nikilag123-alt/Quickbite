import { requireAdmin } from './auth.js';
import { getClient } from './supabaseClient.js';
import { ITEM_COLUMNS, ORDER_COLUMNS } from './api.js';
import { el, action, money, setupTheme, debounce } from './utils.js';
import { showToast, openModal, closeModal } from './ui.js';
import { makeCSV } from './csv.js';

const $ = id => document.getElementById(id);
const PAGE_SIZE = 5;
const STATUSES = ['pending','preparing','completed','cancelled'];
let page = 1, pages = 1, sequence = 0, client, archiveId = null, busy = false;
const filters = () => ({ term: $('orderSearch').value.trim(), status: $('statusFilter').value });
// The same query builder drives the visible page and full filtered CSV export.
function queryOrders(filter, start, size, count = false) {
  let query = client.from('orders').select(ORDER_COLUMNS, count ? { count: 'exact' } : {});
  if (filter.status) query = query.eq('status', filter.status);
  if (filter.term) {
    // Treat %, _ and backslash in the user's input literally.
    const term = filter.term.replace(/[\\%_]/g, char => '\\' + char);
    query = query.ilike('search_text', '%' + term + '%');
  }
  return query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + size - 1);
}
function messageRow(message) {
  const row = el('tr'), cell = el('td', '', message); cell.colSpan = 5; row.append(cell);
  $('adminOrders').replaceChildren(row);
}
function renderOrders(orders) {
  $('adminOrders').replaceChildren();
  if (!orders.length) { messageRow('No matching orders.'); return; }
  for (const order of orders) {
    const row = el('tr'), select = el('select', 'cloud-control');
    select.dataset.orderId = order.id; select.dataset.previous = order.status;
    select.setAttribute('aria-label', 'Status for order ' + order.id);
    for (const value of STATUSES) { const option = el('option', '', value); option.value = value; select.append(option); }
    select.value = order.status;
    const statusCell = el('td'); statusCell.append(select);
    row.append(el('td', '', '#' + order.id), el('td', '', order.customer_name), el('td', '', new Date(order.created_at).toLocaleString('en-IN')), statusCell, el('td', '', money(order.total_amount)));
    $('adminOrders').append(row);
  }
}
async function loadOrders() {
  const token = ++sequence;
  $('prevPage').disabled = $('nextPage').disabled = true;
  $('orderSummary').textContent = 'Loading orders…';
  try {
    const { data, count, error } = await queryOrders(filters(), (page - 1) * PAGE_SIZE, PAGE_SIZE, true);
    if (token !== sequence) return; // An older response must not overwrite new search results.
    if (error) throw error;
    pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
    if (page > pages) { page = pages; return loadOrders(); }
    $('pageLabel').textContent = 'Page ' + page + ' of ' + pages;
    $('orderSummary').textContent = count + ' matching order' + (count === 1 ? '' : 's');
    renderOrders(data);
    $('prevPage').disabled = page <= 1; $('nextPage').disabled = page >= pages;
  } catch { if (token === sequence) { messageRow('Unable to load orders. Try again.'); $('orderSummary').textContent = 'Connection or permission error.'; } }
}
async function loadCatalog() {
  const target = $('catalogGrid');
  target.replaceChildren(el('p', '', 'Loading catalog…'));
  try {
    const { data, error } = await client.from('items').select(ITEM_COLUMNS).order('id');
    if (error) throw error;
    target.replaceChildren();
    if (!data.length) target.append(el('p', '', 'No catalog items.'));
    for (const item of data) {
      const card = el('article', 'admin-item'), controls = el('div', 'admin-item-controls');
      const stock = action(item.is_available ? 'Mark out of stock' : 'Mark in stock', 'stock', item.id);
      stock.dataset.available = String(item.is_available);
      const archive = action(item.is_archived ? 'Restore item' : 'Archive item', item.is_archived ? 'restore' : 'archive', item.id);
      archive.dataset.name = item.name;
      stock.disabled = item.is_archived;
      controls.append(stock, archive);
      card.append(el('h3', '', item.name), el('p', '', money(item.price)), el('span', 'stock-label', item.is_archived ? 'Archived' : item.is_available ? 'In stock' : 'Out of stock'), controls);
      target.append(card);
    }
  } catch { target.replaceChildren(el('p', '', 'Unable to load catalog. Check admin permissions.')); }
}
async function updateCatalog(id, patch) {
  if (busy) return;
  busy = true;
  $('catalogGrid').querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    // .select('id').single() detects zero updated rows (including RLS rejection).
    const { error } = await client.from('items').update(patch).eq('id', id).select('id').single();
    if (error) throw error;
    showToast('Catalog updated.');
  } catch { showToast('Catalog update failed. Check your permissions or connection.'); }
  finally { busy = false; await loadCatalog(); }
}
function dismissArchive() { archiveId = null; closeModal($('archiveModal')); }
async function exportCSV() {
  const button = $('exportCSV');
  if (button.disabled) return;
  const filter = filters(), step = 100, all = [];
  button.disabled = true; button.textContent = 'Exporting…';
  try {
    // Iterate pages, not just the visible five records. Respect the API row limit.
    for (let offset = 0; ; offset += step) {
      const { data, error } = await queryOrders(filter, offset, step);
      if (error) throw error;
      all.push(...data); if (data.length < step) break;
    }
    const csv = makeCSV(all);
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = el('a'); anchor.href = url; anchor.download = 'orders-report.csv';
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported ' + all.length + ' filtered order(s).');
  } catch { showToast('Could not export orders. Retry when connected.'); }
  finally { button.disabled = false; button.textContent = 'Export CSV ↓'; }
}
async function init() {
  setupTheme(); if (!await requireAdmin()) return;
  client = await getClient();
  const delayed = debounce(loadOrders, 300);
  $('orderSearch').addEventListener('input', () => { page = 1; sequence++; $('prevPage').disabled = $('nextPage').disabled = true; delayed(); });
  $('statusFilter').addEventListener('change', () => { page = 1; loadOrders(); });
  $('prevPage').addEventListener('click', () => { if (page > 1) { page--; loadOrders(); } });
  $('nextPage').addEventListener('click', () => { if (page < pages) { page++; loadOrders(); } });
  $('exportCSV').addEventListener('click', exportCSV);
  $('refreshCatalog').addEventListener('click', () => { if (!busy) loadCatalog(); });
  $('catalogGrid').addEventListener('click', event => {
    const btn = event.target.closest('[data-action]'); if (!btn || busy) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'stock') updateCatalog(id, { is_available: btn.dataset.available !== 'true' });
    if (btn.dataset.action === 'restore') updateCatalog(id, { is_archived: false });
    if (btn.dataset.action === 'archive') { archiveId = id; $('archiveMessage').textContent = 'Hide ' + btn.dataset.name + ' from the live menu? Existing receipts will remain unchanged.'; openModal($('archiveModal')); }
  });
  $('archiveCancel').addEventListener('click', dismissArchive);
  $('archiveModal').addEventListener('click', e => { if (e.target === $('archiveModal')) dismissArchive(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dismissArchive(); });
  $('archiveConfirm').addEventListener('click', () => { const id = archiveId; dismissArchive(); if (id !== null) updateCatalog(id, { is_archived: true }); });
  $('adminOrders').addEventListener('change', async event => {
    const select = event.target.closest('[data-order-id]'); if (!select) return;
    select.disabled = true;
    try {
      const { error } = await client.from('orders').update({ status: select.value }).eq('id', Number(select.dataset.orderId)).select('id').single();
      if (error) throw error;
      showToast('Order status updated.'); await loadOrders();
    } catch { select.value = select.dataset.previous; showToast('Status update failed.'); }
    finally { select.disabled = false; }
  });
  await Promise.all([loadCatalog(), loadOrders()]);
}
init();
