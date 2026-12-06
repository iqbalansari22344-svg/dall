document.documentElement.classList.add('js');
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

/* ===== EDIT HERE: backend address, images, products, prices ===== */
// '' = same address the page is opened from (works when you run backend/app.py).
// If the backend is hosted elsewhere, put its address here, e.g. 'https://my-backend.example.com'
const API_BASE = '';
// All pictures live in the single folder frontend/images/ (the path is set here):

const url = id => `images/${id}.jpg`;
const fallback = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#ddd"/><path d="M150 150v-20a50 50 0 01100 0v20" fill="none" stroke="#4A4A4A" stroke-width="16"/><rect x="95" y="140" width="210" height="260" rx="60" fill="#4A4A4A"/><rect x="130" y="270" width="140" height="95" rx="20" fill="#1A1A1A"/><path d="M145 295h110" stroke="#E67E22" stroke-width="8"/></svg>');

const P = [
 {id:1,name:'Monochrome Street Backpack',cat:'backpacks',pkr:6500,usd:23,rating:4.8,tags:['best'],img:['bw-street-backpack'],use:['college', 'daily'],style:'trendy',fits:true},
 {id:2,name:'Feather Print Backpack',cat:'backpacks',pkr:5800,usd:21,rating:4.6,tags:['new'],img:['feather-backpack'],use:['college'],style:'trendy',fits:true},
 {id:3,name:'Sport Red Daypack',cat:'backpacks',pkr:4200,usd:15,rating:4.5,tags:['best'],img:['sport-daypack'],use:['college', 'daily'],style:'classic',fits:true},
 {id:4,name:'Campus Backpack Collection',cat:'backpacks',pkr:5200,usd:19,rating:4.7,tags:['best'],img:['backpack-collection'],use:['college'],style:'trendy',fits:true},
 {id:5,name:'Croc Top-Handle Bag',cat:'handbags',pkr:14500,usd:52,rating:4.9,tags:['best'],img:['croc-top-handle'],use:['party', 'daily'],style:'classic',fits:true},
 {id:6,name:'Grey Flap Handbag',cat:'handbags',pkr:8900,usd:32,rating:4.6,tags:['new'],img:['grey-flap-handbag'],use:['daily', 'party'],style:'classic',fits:true},
 {id:7,name:'Hand-Painted Art Bag',cat:'handbags',pkr:12500,usd:45,rating:4.8,tags:['new'],img:['art-tote'],use:['party'],style:'trendy'},
 {id:8,name:'Mirror Work Evening Bag',cat:'handbags',pkr:9800,usd:35,rating:4.7,tags:['new'],img:['lace-cutout-bag'],use:['party'],style:'classic'},
 {id:9,name:'Barrel Crossbody Bag',cat:'shoulder',pkr:7400,usd:27,rating:4.7,tags:['best'],img:['barrel-crossbody'],use:['daily', 'party'],style:'classic',fits:true},
 {id:10,name:'Red Bow Mini Bag',cat:'shoulder',pkr:5900,usd:21,rating:4.6,tags:['new'],img:['red-bow-crossbody'],use:['party', 'daily'],style:'trendy'},
 {id:11,name:'Heart Charm Shoulder Bag',cat:'shoulder',pkr:6200,usd:22,rating:4.5,tags:['new'],img:['bow-heart-shoulder'],use:['daily'],style:'trendy',fits:true},
 {id:12,name:'Croc Baguette Shoulder Bags',cat:'shoulder',pkr:4800,usd:17,rating:4.6,tags:['best'],img:['croc-shoulder-collection'],use:['daily'],style:'trendy'},
 {id:13,name:'3-Piece Handbag Set',cat:'totes',pkr:11900,usd:43,rating:4.8,tags:['best'],img:['handbag-set-3pc'],use:['daily', 'party'],style:'classic',fits:true},
 {id:14,name:'Floral Print Tote',cat:'totes',pkr:3900,usd:14,rating:4.5,tags:['new'],img:['floral-tote'],use:['college', 'daily'],style:'trendy',fits:true}
];
const COLORS = [['Charcoal','#1A1A1A'],['Slate','#4A4A4A'],['Mustard','#E67E22']];
const CATS = [['backpacks','Backpacks','bw-street-backpack'],['handbags','Handbags','croc-top-handle'],['shoulder','Shoulder & Crossbody','red-bow-crossbody'],['totes','Totes & Sets','handbag-set-3pc']];
/* =============================================== */

const store = {
 get(){try{const c=JSON.parse(localStorage.getItem('ub_cart'));return Array.isArray(c)?c.filter(i=>P.some(p=>p.id===i.id)&&COLORS[i.color]&&i.qty>0):[]}catch(e){return[]}},
 set(v){try{localStorage.setItem('ub_cart',JSON.stringify(v))}catch(e){}}
};
let cart = store.get(), cur = 'PKR', tab = 'all', cat = 'all', query = '';
const picked = {};
const find = id => P.find(p => p.id === id);
const money = (pkr,usd) => cur === 'PKR' ? 'Rs ' + pkr.toLocaleString('en-PK') : '$' + usd.toLocaleString('en-US');
const catName = c => CATS.find(x => x[0] === c)[1];

function loadImages(root=document){
 root.querySelectorAll('img[data-img]').forEach(i=>{
  i.onerror=()=>{i.onerror=null;i.src=fallback};
  i.src=url(i.dataset.img);
  i.removeAttribute('data-img');
 });
}

/* Categories */
$('#cats').innerHTML = CATS.map(([key,label,img])=>`<a class="cat" href="#shop" data-cat="${key}"><img data-img="${img}" alt="${label}"><div><h3>${label}</h3><small>Shop now →</small></div></a>`).join('');

/* Product grid */
function renderGrid(){
 const list = P.filter(p => (tab==='all'||p.tags.includes(tab)) && (cat==='all'||p.cat===cat) && (p.name+' '+catName(p.cat)).toLowerCase().includes(query));
 $('#grid').innerHTML = list.map(p=>`
 <article class="card">
  <div class="pic">
   <span class="tag">${p.tags.includes('best')?'Best Seller':'New'}</span>
   <img data-img="${p.img[0]}" alt="${p.name}">
   ${p.img[1]?`<img class="alt" data-img="${p.img[1]}" alt="">`:''}
  </div>
  <h3>${p.name}</h3>
  <div class="stars" aria-label="${p.rating} out of 5">${'★'.repeat(Math.round(p.rating))}${'☆'.repeat(5-Math.round(p.rating))} <small>${p.rating} (demo)</small></div>
  <div class="price">${money(p.pkr,p.usd)}</div>
  <div class="swatches">${COLORS.map(([n,h],i)=>`<button class="sw ${(picked[p.id]||0)===i?'on':''}" style="background:${h}" data-sw="${i}" data-id="${p.id}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
  <button class="btn" data-add="${p.id}">Quick Add to Cart</button>
  ${p.fits?`<button class="fits" data-fits="${p.id}">What fits inside?</button>`:'<div class="fits"></div>'}
 </article>`).join('') || '<p>No bags found. Try another search or filter.</p>';
 loadImages($('#grid'));
 $('#catClear').hidden = cat==='all';
 if(cat!=='all') $('#catClear').textContent = catName(cat)+' ✕';
}

/* What fits inside */
const MODES = {
 college:[['💻','Laptop','Padded back sleeve'],['📚','Books','Main compartment'],['🧴','Water Bottle','Side pocket'],['🔌','Charger','Front pocket']],
 daily:[['📱','Phone','Quick-access pocket'],['👛','Wallet','Zip pocket'],['💄','Makeup','Inner pouch'],['🔑','Keys','Key clip']]
};
function renderMode(mode){
 $$('#modes .chip').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 $('#bag').innerHTML = MODES[mode].map(([e,n],i)=>`<div class="slot" style="animation-delay:${i*.12}s"><b>${e}</b>${n}</div>`).join('');
 $('#items').innerHTML = MODES[mode].map(([e,n,w],i)=>`<li><button data-item="${i}">${e} ${n}<small>${w}</small></button></li>`).join('');
}

/* Bag finder */
const STEPS = [
 ['use','What will you mainly use it for?',[['college','🎓 College / School'],['daily','🏢 Daily / Office'],['party','🎉 Party / Wedding']]],
 ['cat','Which type of bag do you like?',[['backpacks','🎒 Backpack'],['handbags','👜 Handbag'],['shoulder','👝 Shoulder / Crossbody'],['totes','🛍️ Tote / Set']]],
 ['style','Which style do you prefer?',[['classic','◻️ Classic'],['trendy','✨ Trendy']]]
];
let step = 0, ans = {};
function recommend(){
 const score = p => (p.use.includes(ans.use)?4:0) + (p.use[0]===ans.use?1:0) + (p.style===ans.style?3:0) + (p.cat===ans.cat?6:0) + p.rating/10;
 return P.slice().sort((a,b)=>score(b)-score(a))[0];
}
function renderFinder(){
 const box = $('#finder');
 const bar = `<div class="progress"><i style="width:${step/3*100}%"></i></div>`;
 if(step<3){
  const [key,q,opts] = STEPS[step];
  box.innerHTML = `${bar}<small>Step ${step+1} of 3</small><h3>${q}</h3><div class="opts">${opts.map(([v,l])=>`<button class="opt" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div>${step?'<button class="link" data-back>← Back</button>':''}`;
 } else {
  const p = recommend();
  box.innerHTML = `${bar}<div class="result"><img data-img="${p.img[0]}" alt="${p.name}"><div><small>Your best match</small><h3>${p.name}</h3><p>${catName(p.cat)}. ${p.style[0].toUpperCase()+p.style.slice(1)} style, suited to ${p.use.join(' and ')}.</p><p class="price">${money(p.pkr,p.usd)}</p><br><button class="btn" data-buy="${p.id}">Buy Now</button> <button class="link" data-restart>Start again</button></div></div>`;
  loadImages(box);
 }
}

/* Cart */
function add(id){
 const color = picked[id]||0;
 const line = cart.find(i=>i.id===id && i.color===color);
 line ? line.qty++ : cart.push({id,color,qty:1});
 renderCart();
 toast(`${find(id).name} added to cart`);
}
function renderCart(){
 store.set(cart);
 $('#count').textContent = cart.reduce((s,i)=>s+i.qty,0);
 $('#total').textContent = money(cart.reduce((s,i)=>s+find(i.id).pkr*i.qty,0), cart.reduce((s,i)=>s+find(i.id).usd*i.qty,0));
 $('#cartItems').innerHTML = cart.map((i,n)=>{const p=find(i.id);return `<div class="line"><img data-img="${p.img[0]}" alt=""><div><b>${p.name}</b><br><small>${COLORS[i.color][0]}</small><div class="qty"><button data-qty="-1" data-n="${n}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-qty="1" data-n="${n}" aria-label="Increase">+</button></div></div><div><b>${money(p.pkr*i.qty,p.usd*i.qty)}</b><br><button class="link" data-remove="${n}">Remove</button></div></div>`}).join('') || '<p style="padding:30px 0;text-align:center">Your cart is empty.</p>';
 loadImages($('#cartItems'));
}
const openCart = on => {document.body.classList.toggle('cart-open',on); setTimeout(()=>(on?$('#closeCart'):$('#cartBtn')).focus(),50)};
let timer;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),2800)}

/* Events */
document.addEventListener('click',e=>{
 const el = e.target.closest('button,a'); if(!el) return;
 const d = el.dataset;
 if(d.cat){cat=d.cat;tab='all';query='';$('#search').value='';$$('#tabs .chip').forEach(b=>b.classList.toggle('on',b.dataset.tab==='all'));renderGrid()}
 if(el.closest('#links')){$('#links').classList.remove('open');$('#menuBtn').setAttribute('aria-expanded',false)}
 if(d.tab){tab=d.tab;$$('#tabs .chip').forEach(b=>b.classList.toggle('on',b===el));renderGrid()}
 if(d.sw!==undefined){picked[d.id]=+d.sw;el.parentNode.querySelectorAll('.sw').forEach(b=>b.classList.toggle('on',b===el))}
 if(d.add) add(+d.add);
 if(d.fits){$('#insideName').textContent=find(+d.fits).name;renderMode(find(+d.fits).cat==='backpacks'?'college':'daily');$('#inside').scrollIntoView()}
 if(d.mode) renderMode(d.mode);
 if(d.item!==undefined) $$('.slot').forEach((s,i)=>s.classList.toggle('hi',i===+d.item));
 if(d.key){ans[d.key]=d.val;step++;renderFinder()}
 if('back' in d){step--;renderFinder()}
 if('restart' in d){step=0;ans={};renderFinder()}
 if(d.buy){add(+d.buy);openCart(true)}
 if(d.qty){const i=cart[+d.n];i.qty+=+d.qty;if(i.qty<1)cart.splice(+d.n,1);renderCart()}
 if(d.remove!==undefined){cart.splice(+d.remove,1);renderCart()}
});
$('#catClear').onclick = ()=>{cat='all';renderGrid()};
$('#cartBtn').onclick = ()=>openCart(true);
$('#closeCart').onclick = $('#overlay').onclick = ()=>openCart(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('cart-open'))openCart(false)});
$('#menuBtn').onclick = ()=>$('#menuBtn').setAttribute('aria-expanded',$('#links').classList.toggle('open'));
$('#search').oninput = e=>{query=e.target.value.trim().toLowerCase();cat='all';renderGrid()};
$('#search').onkeydown = e=>{if(e.key==='Enter')$('#shop').scrollIntoView()};
$('#currency').onclick = e=>{cur=cur==='PKR'?'USD':'PKR';e.target.textContent=cur;renderGrid();renderCart();renderFinder()};
$('#account').onclick = ()=>toast('Demo: connect your login system here');
/* Checkout: sends the order to the backend (POST /api/orders) which saves it in the database */
const modal = $('#checkoutModal'), form = $('#orderForm'), done = $('#orderDone');
const pkrTotal = () => cart.reduce((s,i)=>s+find(i.id).pkr*i.qty,0);
function openCheckout(){
 if(!cart.length) return toast('Your cart is empty');
 openCart(false);
 $('#orderSummary').innerHTML = '<div class="osum">' + cart.map(i=>`<p><span>${find(i.id).name} × ${i.qty}</span><span>Rs ${(find(i.id).pkr*i.qty).toLocaleString('en-PK')}</span></p>`).join('') + `<p class="t"><span>Total</span><span>Rs ${pkrTotal().toLocaleString('en-PK')}</span></p></div>`;
 $('#orderErr').textContent = '';
 form.hidden = false; done.hidden = true; modal.hidden = false;
 document.body.style.overflow = 'hidden';
 setTimeout(()=>form.elements.name.focus(),50);
}
function closeCheckout(){modal.hidden = true; document.body.style.overflow = ''}
$('#checkout').onclick = openCheckout;
$('#closeCheckout').onclick = $('#doneBtn').onclick = closeCheckout;
modal.addEventListener('click',e=>{if(e.target===modal)closeCheckout()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeCheckout()});
form.onsubmit = async e=>{
 e.preventDefault();
 const f = form, err = $('#orderErr'), btn = $('#placeOrder');
 const name = f.elements.name.value.trim(), phone = f.elements.phone.value.trim(), address = f.elements.address.value.trim();
 [f.elements.name,f.elements.phone,f.elements.address].forEach(x=>x.classList.remove('bad'));
 if(name.length<2){f.elements.name.classList.add('bad');return err.textContent='Please enter your full name.'}
 if(!/^[0-9+\s-]{10,16}$/.test(phone)){f.elements.phone.classList.add('bad');return err.textContent='Please enter a valid phone number (10 to 16 digits).'}
 if(address.length<8){f.elements.address.classList.add('bad');return err.textContent='Please enter your full delivery address.'}
 err.textContent = ''; btn.disabled = true; btn.textContent = 'Placing order...';
 try{
  const r = await fetch(API_BASE+'/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,phone,address,items:cart.map(i=>({id:i.id,qty:i.qty}))})});
  const j = await r.json();
  if(!r.ok) throw new Error(j.error||'Could not place the order');
  $('#orderMsg').textContent = `Thank you, ${name}! Your order #${j.order_id} (Rs ${j.total_pkr.toLocaleString('en-PK')}, Cash on Delivery) has been received. We will call you on ${phone} to confirm.`;
  cart = []; renderCart(); f.reset(); form.hidden = true; done.hidden = false;
 }catch(ex){
  err.textContent = ex instanceof TypeError ? 'Cannot reach the server. Please start backend/app.py and try again.' : ex.message;
 }finally{btn.disabled = false; btn.textContent = 'Place Order'}
};
$('#news').onsubmit = async e=>{
 e.preventDefault();
 const email = e.target.querySelector('input').value;
 try{
  const r = await fetch(API_BASE+'/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
  const j = await r.json();
  if(r.ok) e.target.reset();
  toast(r.ok?'Thanks for subscribing!':(j.error||'Could not subscribe'));
 }catch(err){toast('Backend not running. Start backend/app.py first.')}
};

/* Load products from the backend database; if it is not reachable the built-in list above is used */
async function loadProducts(){
 try{
  const r = await fetch(API_BASE+'/api/products');
  if(!r.ok || !(r.headers.get('content-type')||'').includes('json')) return;
  const d = await r.json();
  if(Array.isArray(d) && d.length){P.splice(0,P.length,...d);cart=store.get();renderGrid();renderCart();renderFinder()}
 }catch(e){}
}
renderGrid(); renderMode('college'); renderFinder(); renderCart(); loadImages();

if('IntersectionObserver' in window){
 const io = new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.08});
 $$('.reveal').forEach(s=>io.observe(s));
} else $$('.reveal').forEach(s=>s.classList.add('in'));
loadProducts();
