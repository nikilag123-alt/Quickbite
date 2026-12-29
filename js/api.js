import { getClient } from './supabaseClient.js';
export const ITEM_COLUMNS = 'id,name,price,category,description,image_url,tag,is_available,is_archived';
export async function getMenu() {
  const client = await getClient();
  const { data, error } = await client.from('items').select(ITEM_COLUMNS)
    .eq('is_archived', false).order('id');
  if (error) throw error;
  return data;
}

export const ORDER_COLUMNS = 'id,customer_name,status,total_amount,created_at';
export const RECEIPT_COLUMNS = 'id,customer_name,status,total_amount,created_at,order_items(id,item_name,qty,unit_price)';
export async function getOrders(userId) {
  const client = await getClient();
  const { data, error } = await client.from('orders').select(RECEIPT_COLUMNS)
    .eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false });
  if (error) throw error;
  return data;
}
export async function saveOrder(requestId, name, phone, cart) {
  const client = await getClient();
  const { data, error } = await client.rpc('place_order', {
    p_request_id: requestId, p_customer_name: name, p_phone: phone,
    p_items: cart.map(item => ({ item_id: item.id, qty: item.qty, expected_price: Number(item.price) }))
  });
  if (error) throw error;
  return data;
}

export async function getReceipt(userId, id) {
  const client = await getClient();
  const { data, error } = await client.from('orders').select(RECEIPT_COLUMNS)
    .eq('user_id', userId).eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}
