// Quote every cell; double embedded quotes; guard spreadsheet formula injection.
export function quoteCSV(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
export function makeCSV(orders) {
  return [
    ['Order ID','Customer','Date','Status','Total (INR)'],
    ...orders.map(o => [o.id, o.customer_name, o.created_at, o.status, o.total_amount])
  ].map(row => row.map(quoteCSV).join(',')).join('\r\n');
}
