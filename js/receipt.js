import { requireAuth } from './auth.js';
import { getReceipt } from './api.js';
import { el, money, setupTheme, link } from './utils.js';
const box = document.querySelector('#receiptContent');
const print = document.querySelector('#printReceipt');
function missing(message) {
  box.replaceChildren(el('h1', '', 'Receipt unavailable.'), el('p', '', message), link('Back to orders', 'orders.html', 'secondary-btn no-print'));
}
async function init() {
  setupTheme();
  const user = await requireAuth();
  if (!user) return;
  const id = new URLSearchParams(location.search).get('id');
  if (!id || !/^\d+$/.test(id)) { missing('Choose a valid order from My orders.'); return; }
  try {
    const order = await getReceipt(user.id, id);
    if (!order) { missing('This order does not exist or is not yours.'); return; }
    const header = el('div', 'receipt-header');
    header.append(el('p','eyebrow','QUICKBITE'), el('h1','','Order receipt'), el('p','','Order #' + order.id), el('p','','Customer: ' + order.customer_name), el('p','',new Date(order.created_at).toLocaleString('en-IN')), el('p','','Status: ' + order.status));
    const table = el('table', 'receipt-table'), head = el('thead'), top = el('tr'), body = el('tbody');
    for (const column of ['Item','Qty','Unit price','Amount']) top.append(el('th','',column));
    head.append(top);
    for (const item of order.order_items) {
      const row = el('tr');
      row.append(el('td','',item.item_name), el('td','',item.qty), el('td','',money(item.unit_price)), el('td','',money(item.qty * item.unit_price)));
      body.append(row);
    }
    table.append(head,body);
    const total = el('div','receipt-total');
    total.append(el('span','','TOTAL AMOUNT'), el('strong','',money(order.total_amount)));
    box.replaceChildren(header,table,total,el('p','receipt-thanks','Thank you for choosing QuickBite!'));
    print.disabled = false;
    print.addEventListener('click', () => window.print());
  } catch { missing('Check your connection and try again.'); }
}
init();
