// Fernwick storefront. The "API" below is a stand-in for a real backend (see README note in chat).
const PRODUCTS = [
  {id:1,name:'Monstera Deliciosa',cat:'Large plants',price:1899,emoji:'🪴',bg:'#d8ecd2',desc:'Big split leaves. Happy in bright, indirect light.',tag:'Bestseller'},
  {id:2,name:'Snake Plant',cat:'Easy care',price:799,emoji:'🌿',bg:'#e3efc9',desc:'Survives low light and missed waterings.',tag:'Easy care'},
  {id:3,name:'Jade Succulent',cat:'Succulents',price:499,emoji:'🌵',bg:'#fde6c8',desc:'Thick, glossy leaves. Water once every two weeks.'},
  {id:4,name:'Money Plant Pot',cat:'Easy care',price:599,emoji:'🍃',bg:'#d6efe6',desc:'Trailing vines that grow in water or soil.'},
  {id:5,name:'Peace Lily',cat:'Large plants',price:1299,emoji:'🌷',bg:'#f8dce6',desc:'White blooms and a habit of drooping when thirsty.',tag:'Pet warning'},
  {id:6,name:'Echeveria Trio',cat:'Succulents',price:899,emoji:'🌱',bg:'#e9e0f5',desc:'Three rosette succulents in a single tray.'},
  {id:7,name:'Speckled Planter',cat:'Planters',price:699,emoji:'🏺',bg:'#f5e3d4',desc:'Glazed ceramic with a drainage hole and saucer.'},
  {id:8,name:'Hanging Macramé Set',cat:'Planters',price:549,emoji:'🧺',bg:'#f6edd0',desc:'Cotton hangers for 6-inch pots. Set of two.',tag:'New'},
  {id:9,name:'Fiddle Leaf Fig',cat:'Large plants',price:2499,emoji:'🌳',bg:'#cfe8d9',desc:'A statement tree for a bright corner.'}
];
const FREE_SHIP = 1999, SHIP_FEE = 99;
const $ = s => document.querySelector(s);
const money = n => '₹' + n.toLocaleString('en-IN');
let state = {cat:'All', q:'', sort:'featured'};
let cart = [];
try { cart = JSON.parse(localStorage.getItem('fw-cart')) || []; } catch(e){}

function saveCart(){ try{ localStorage.setItem('fw-cart', JSON.stringify(cart)); }catch(e){} }

function renderChips(){
  const cats = ['All', ...new Set(PRODUCTS.map(p=>p.cat))];
  $('#chips').innerHTML = cats.map(c=>`<button class="chip ${c===state.cat?'active':''}" data-cat="${c}">${c}</button>`).join('');
}
function renderGrid(){
  let list = PRODUCTS.filter(p => (state.cat==='All'||p.cat===state.cat) && p.name.toLowerCase().includes(state.q.toLowerCase()));
  if(state.sort==='low') list.sort((a,b)=>a.price-b.price);
  if(state.sort==='high') list.sort((a,b)=>b.price-a.price);
  $('#grid').innerHTML = list.length ? list.map(p=>`
    <article class="card">
      <div class="thumb" style="background:${p.bg}">${p.tag?`<span class="tag">${p.tag}</span>`:''}${p.emoji}</div>
      <div class="info"><h3>${p.name}</h3><p>${p.desc}</p>
        <div class="buy"><span class="price">${money(p.price)}</span><button class="add" data-id="${p.id}">Add to cart</button></div>
      </div></article>`).join('')
    : '<div class="empty">No products match your search. Try a different word or category.</div>';
}
function toast(msg){
  const t=$('#toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),1800);
}
function totals(){
  const sub = cart.reduce((s,i)=>s+i.price*i.qty,0);
  const ship = sub===0||sub>=FREE_SHIP ? 0 : SHIP_FEE;
  return {sub,ship,total:sub+ship};
}
function renderCart(){
  const count = cart.reduce((s,i)=>s+i.qty,0);
  const badge = $('#cartCount'); badge.textContent = count;
  badge.classList.add('pop'); setTimeout(()=>badge.classList.remove('pop'),200);
  $('#cartItems').innerHTML = cart.length ? cart.map(i=>`
    <div class="ci">
      <div class="em" style="background:${i.bg}">${i.emoji}</div>
      <div><strong>${i.name}</strong><br><small>${money(i.price)}</small>
        <div class="qty"><button data-dec="${i.id}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-inc="${i.id}" aria-label="Increase">+</button></div></div>
      <button class="rm" data-rm="${i.id}">Remove</button>
    </div>`).join('') : '<p class="empty">Your cart is empty. Add a plant to get started.</p>';
  const t = totals();
  $('#subtotal').textContent = money(t.sub);
  $('#shipping').textContent = t.ship ? money(t.ship) : (t.sub ? 'Free' : '₹0');
  $('#total').textContent = money(t.total);
  saveCart();
}
function addToCart(id){
  const p = PRODUCTS.find(x=>x.id===id), ex = cart.find(i=>i.id===id);
  ex ? ex.qty++ : cart.push({...p, qty:1});
  renderCart(); toast(`${p.name} added to cart`);
}
function changeQty(id,d){
  const i = cart.find(x=>x.id===id); if(!i) return;
  i.qty += d; if(i.qty<=0) cart = cart.filter(x=>x.id!==id);
  renderCart();
}
function drawer(open){
  $('#drawer').classList.toggle('open',open);
  $('#overlay').classList.toggle('show',open);
}

// Checkout
function openCheckout(){
  if(!cart.length){ toast('Add something to your cart first'); return; }
  drawer(false);
  $('#modalCard').innerHTML = `
    <h3 id="mTitle">Delivery details</h3>
    <form id="form" novalidate>
      <label for="fn">Full name</label><input id="fn" required autocomplete="name">
      <label for="em">Email</label><input id="em" type="email" required autocomplete="email">
      <label for="ad">Delivery address</label><input id="ad" required autocomplete="street-address">
      <p class="err" id="err"></p>
      <button class="btn full" type="submit">Place order · ${money(totals().total)}</button>
      <button class="btn full" type="button" id="cancel" style="background:#e6f1e4;color:#12342a">Back to shop</button>
    </form>`;
  $('#modal').classList.add('show');
  $('#cancel').onclick = closeModal;
  $('#form').onsubmit = submitOrder;
}
function closeModal(){ $('#modal').classList.remove('show'); }
function submitOrder(e){
  e.preventDefault();
  const f = ['fn','em','ad'].map(id=>$('#'+id));
  f.forEach(x=>x.classList.toggle('bad', !x.value.trim()));
  const emailOk = /^\S+@\S+\.\S+$/.test(f[1].value);
  if(f.some(x=>!x.value.trim()) || !emailOk){
    $('#err').textContent = !emailOk && f[1].value ? 'Enter a valid email address.' : 'Fill in every field to place your order.';
    return;
  }
  const order = {id:'FW'+Math.floor(Math.random()*90000+10000), items:cart, ...totals()};
  cart = []; renderCart();
  $('#modalCard').innerHTML = `<div class="done"><div class="check">🌱</div>
    <h3 id="mTitle">Order ${order.id} placed</h3>
    <p>Thanks, ${f[0].value.split(' ')[0]}. A confirmation is on its way to ${f[1].value}.</p>
    <button class="btn full" id="ok">Keep shopping</button></div>`;
  $('#ok').onclick = closeModal;
}

// Events
document.addEventListener('click', e=>{
  const t = e.target;
  if(t.dataset.cat){ state.cat=t.dataset.cat; renderChips(); renderGrid(); }
  if(t.dataset.id) addToCart(+t.dataset.id);
  if(t.dataset.inc) changeQty(+t.dataset.inc,1);
  if(t.dataset.dec) changeQty(+t.dataset.dec,-1);
  if(t.dataset.rm) changeQty(+t.dataset.rm,-999);
  if(t===$('#modal')) closeModal();
});
$('#openCart').onclick = ()=>drawer(true);
$('#closeCart').onclick = $('#overlay').onclick = ()=>drawer(false);
$('#checkoutBtn').onclick = openCheckout;
$('#search').oninput = e=>{ state.q=e.target.value; renderGrid(); };
$('#sort').onchange = e=>{ state.sort=e.target.value; renderGrid(); };
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ drawer(false); closeModal(); }});

renderChips(); renderGrid(); renderCart();