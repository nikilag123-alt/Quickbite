let menu=[];
let cart=JSON.parse(localStorage.getItem('quickbite-cart')||'[]');
let category='All',toastTimer;
const grid=document.getElementById('menuGrid');
const searchInput=document.getElementById('searchInput');
const sortSelect=document.getElementById('sortSelect');
const filters=document.getElementById('filters');

async function loadMenu(){
  if(!grid)return;
  try{const response=await fetch('./menu.json');if(!response.ok)throw new Error('Menu could not be loaded');menu=await response.json();renderMenu();}
  catch(error){grid.innerHTML='<p class="loading">Could not load the menu. Please open this project with VS Code Live Server.</p>';console.error(error);}
}
function renderMenu(){
  if(!grid)return;
  let term=(searchInput?.value||'').trim().toLowerCase();
  let items=menu.filter(item=>(category==='All'||item.category===category)&&(`${item.name} ${item.category} ${item.description}`).toLowerCase().includes(term));
  if(sortSelect?.value==='low')items.sort((a,b)=>a.price-b.price);
  if(sortSelect?.value==='high')items.sort((a,b)=>b.price-a.price);
  grid.innerHTML=items.length?items.map(item=>`<article class="food-card"><div class="food-image"><img src="${item.image}" alt="${item.name}" loading="lazy"><span class="food-tag">${item.tag}</span></div><div class="food-info"><div class="food-meta"><span>${item.category}</span><span>✦ QuickBite pick</span></div><h3>${item.name}</h3><p>${item.description}</p><div class="food-bottom"><span class="price">₹${item.price}</span><button class="add-btn" data-id="${item.id}" aria-label="Add ${item.name} to bag">+</button></div></div></article>`).join(''):'<p class="loading">No bites found. Try another search.</p>';
  grid.querySelectorAll('.add-btn').forEach(b=>b.addEventListener('click',()=>addToCart(Number(b.dataset.id))));
}
function notify(message){const toast=document.getElementById('toast');if(!toast)return;toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2300);}
function saveCart(){localStorage.setItem('quickbite-cart',JSON.stringify(cart));updateCart();}
function addToCart(id){const item=menu.find(x=>x.id===id);if(!item)return;const existing=cart.find(x=>x.id===id);if(existing)existing.qty++;else cart.push({...item,qty:1});saveCart();notify(`${item.name} added to your bag`);}
function updateCart(){
  const count=document.getElementById('cartCount');if(count)count.textContent=cart.reduce((sum,x)=>sum+x.qty,0);
  const total=document.getElementById('cartTotal');if(total)total.textContent='₹'+cart.reduce((sum,x)=>sum+x.price*x.qty,0);
  const box=document.getElementById('cartItems');if(box){box.innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><div><strong>${x.name}</strong><small>₹${x.price} × ${x.qty}</small></div><button class="remove-btn" data-id="${x.id}">Remove</button></div>`).join(''):'<p class="empty-cart">Your bag is taking a little nap. Add something tasty!</p>';box.querySelectorAll('.remove-btn').forEach(b=>b.addEventListener('click',()=>{cart=cart.filter(x=>x.id!==Number(b.dataset.id));saveCart();}));}
}
function renderOrders(){
  const box=document.getElementById('ordersList');if(!box)return;
  const orders=JSON.parse(localStorage.getItem('quickbite-orders')||'[]');
  if(!orders.length){box.innerHTML='<div class="orders-empty"><span class="empty-symbol">✳</span><h3>No orders just yet.</h3><p>Your next favourite meal is waiting to be picked.</p><a class="primary-btn" href="menu.html">Explore the menu <b>↗</b></a></div>';return;}
  box.innerHTML=orders.map(order=>`<article class="order-card"><div class="order-card-top"><div><span class="order-number">ORDER #${order.id}</span><p>${new Date(order.date).toLocaleString()}</p></div><span class="order-status">✓ Placed</span></div><div class="order-lines">${order.items.map(item=>`<div><span>${item.name} <small>× ${item.qty}</small></span><strong>₹${item.price*item.qty}</strong></div>`).join('')}</div><div class="order-card-total"><span>Order total</span><strong>₹${order.total}</strong></div></article>`).join('');
}
if(filters)filters.addEventListener('click',e=>{const button=e.target.closest('[data-category]');if(!button)return;category=button.dataset.category;filters.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x===button));renderMenu();});
if(searchInput)searchInput.addEventListener('input',renderMenu);
if(sortSelect)sortSelect.addEventListener('change',renderMenu);
const overlay=document.getElementById('cartOverlay'),cartButton=document.getElementById('cartButton');
if(cartButton&&overlay)cartButton.addEventListener('click',()=>overlay.classList.add('open'));
const closeCart=document.getElementById('closeCart');if(closeCart&&overlay)closeCart.addEventListener('click',()=>overlay.classList.remove('open'));
if(overlay)overlay.addEventListener('click',e=>{if(e.target.id==='cartOverlay')overlay.classList.remove('open');});
const checkout=document.getElementById('checkoutButton');
if(checkout)checkout.addEventListener('click',()=>{
  if(!cart.length){notify('Your bag is empty — pick a bite first!');return;}
  const orders=JSON.parse(localStorage.getItem('quickbite-orders')||'[]');
  orders.unshift({id:Date.now().toString().slice(-7),date:new Date().toISOString(),items:cart.map(item=>({...item})),total:cart.reduce((sum,item)=>sum+item.price*item.qty,0)});
  localStorage.setItem('quickbite-orders',JSON.stringify(orders));cart=[];saveCart();notify('Order placed! Find it in My orders.');if(overlay)overlay.classList.remove('open');
});
document.querySelectorAll('.navbar nav a').forEach(link=>{const current=location.pathname.split('/').pop().replace('.html','')||'home';link.classList.toggle('active',link.dataset.page===current);});
updateCart();loadMenu();renderOrders();
