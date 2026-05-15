/* ===========================
   ZABACAR - SCRIPT.JS
   Web3Forms | QR Code | Panier
   =========================== */

// ===== CONFIG WEB3FORMS =====
var WEB3FORMS_KEY    = 'e0b3ef69-bd17-43a8-a261-5bc43cf6b255';
var RESTAURANT_EMAIL = 'babacarsamb3075@gmail.com';

// ===== STATE =====
var menuData = null;
var cart = JSON.parse(localStorage.getItem('zabacar_cart') || '[]');

// ===== MENU DATA =====
var MENU_DATA = {
  categories: [
    { id: 'plats',     name: 'Plats Principaux',  icon: 'fa-utensils'     },
    { id: 'grillades', name: 'Grillades',          icon: 'fa-fire'         },
    { id: 'soupes',    name: 'Soupes & Bouillons', icon: 'fa-bowl-food'    },
    { id: 'boissons',  name: 'Boissons',           icon: 'fa-glass-water'  },
    { id: 'desserts',  name: 'Desserts',           icon: 'fa-cake-candles' }
  ],
  menu: [
    { id:1,  name:'Thieboudienne Royal',  category:'plats',     price:4500, badge:'Signature',
      description:'Le plat national du Senegal. Riz au poisson rouge parfume aux legumes du terroir, tomates fraiches et epices ancestrales.',
      image:'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&h=300&fit=crop' },
    { id:2,  name:'Yassa Poulet',         category:'plats',     price:3800, badge:'Populaire',
      description:'Poulet marine au citron et aux oignons caramelises, servi sur riz blanc parfume. Un classique inoubliable.',
      image:'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&h=300&fit=crop' },
    { id:3,  name:'Mafe Boeuf',           category:'plats',     price:4200, badge:null,
      description:'Ragout de boeuf tendre mijote dans une onctueuse sauce d\'arachide, accompagne de legumes de saison.',
      image:'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&h=300&fit=crop' },
    { id:4,  name:'Domoda Poulet',        category:'plats',     price:3500, badge:null,
      description:'Poulet savoureux en sauce tomate epaisse aux arachides, servi avec du riz blanc et plantain frit.',
      image:'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop' },
    { id:5,  name:'Brochettes de Boeuf', category:'grillades', price:3200, badge:'Grille',
      description:'Cubes de boeuf marines aux epices africaines, grilles a la braise, servis avec sauce pimentee maison.',
      image:'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop' },
    { id:6,  name:'Poulet Braise Epice', category:'grillades', price:4800, badge:'Chef',
      description:'Demi-poulet marine 24h dans nos epices secretes, braise lentement. Servi avec frites et salade.',
      image:'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400&h=300&fit=crop' },
    { id:7,  name:'Poisson Braise',      category:'grillades', price:5500, badge:null,
      description:'Thiof entier ou capitaine marines aux herbes et citron, grilles au feu de bois. Accompagne d\'attieke.',
      image:'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=400&h=300&fit=crop' },
    { id:8,  name:'Soupe Kandja',        category:'soupes',    price:2500, badge:'Traditionnel',
      description:'Soupe traditionnelle a base de gombo frais, poisson fume et huile de palme. Reconfort et saveur authentique.',
      image:'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=300&fit=crop' },
    { id:9,  name:'Bouillon de Poisson', category:'soupes',    price:2200, badge:null,
      description:'Bouillon leger et parfume aux legumes, racines de manioc et poisson du jour. Servi avec pain frais.',
      image:'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&h=300&fit=crop' },
    { id:10, name:'Jus de Bissap',       category:'boissons',  price:800,  badge:'Maison',
      description:'Boisson rafraichissante a base de fleurs d\'hibiscus sechees, gingembre et menthe. La boisson nationale.',
      image:'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=300&fit=crop' },
    { id:11, name:'Jus de Ditakh',       category:'boissons',  price:900,  badge:null,
      description:'Jus de fruit tropical senegalais a la saveur unique et acidulee. Riche en vitamine C.',
      image:'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&h=300&fit=crop' },
    { id:12, name:'Thiakry',             category:'desserts',  price:1500, badge:'Maison',
      description:'Dessert traditionnel a base de couscous de mil, yaourt parfume a la vanille et fruits secs.',
      image:'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&h=300&fit=crop' }
  ]
};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    var l = document.getElementById('loader');
    if (l) l.classList.add('hidden');
  }, 1800);
  loadMenu();
  window.addEventListener('scroll', handleNavScroll);
  updateCartUI();
});

// ===== LOAD MENU =====
function loadMenu() {
  // Use custom products from localStorage if admin has modified them
  var custom = localStorage.getItem('zabacar_products');
  if (custom) {
    try { MENU_DATA.menu = JSON.parse(custom); } catch(e) {}
  }
  menuData = MENU_DATA;
  renderCategories();
  renderMenu('all');
  generateQRCode();
}

// ===== RENDER CATEGORIES =====
function renderCategories() {
  var filter = document.getElementById('categoryFilter');
  if (!filter) return;
  MENU_DATA.categories.forEach(function(cat) {
    var btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.dataset.cat = cat.id;
    btn.innerHTML = '<i class="fas ' + cat.icon + '"></i> ' + cat.name;
    btn.onclick = function() {
      document.querySelectorAll('.filter-btn').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      renderMenu(cat.id);
    };
    filter.appendChild(btn);
  });
  var allBtn = filter.querySelector('[data-cat="all"]');
  if (allBtn) {
    allBtn.onclick = function() {
      document.querySelectorAll('.filter-btn').forEach(function(b){ b.classList.remove('active'); });
      allBtn.classList.add('active');
      renderMenu('all');
    };
  }
}

// ===== RENDER MENU =====
function renderMenu(category) {
  var grid = document.getElementById('menuGrid');
  var all = MENU_DATA.menu.filter(function(i){ return i.available !== false; });
  var items = (category === 'all')
    ? all
    : all.filter(function(i){ return i.category === category; });

  grid.innerHTML = '';
  items.forEach(function(item, index) {
    grid.appendChild(createMenuCard(item, index));
  });
}

// ===== CREATE CARD =====
function createMenuCard(item, index) {
  var div = document.createElement('div');
  div.className = 'menu-card';
  div.style.animationDelay = (index * 0.08) + 's';

  var qty = getCartItemQty(item.id);
  var badgeCls = item.badge === 'Signature' ? 'gold' : (item.badge === 'Chef' ? 'chef' : '');
  var badgeHtml = item.badge ? '<div class="card-badge ' + badgeCls + '">' + item.badge + '</div>' : '';
  var favCls = isFavorite(item.id) ? 'active' : '';
  var qtyHtml = qty > 0 ? qtyControl(item.id, qty) : addBtn(item.id);

  div.innerHTML =
    '<div class="card-img-wrap">' +
      '<img src="' + item.image + '" alt="' + item.name + '" loading="lazy" onerror="this.src=\'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop\'">' +
      badgeHtml +
      '<button class="card-fav ' + favCls + '" onclick="toggleFav(' + item.id + ',this)"><i class="fas fa-heart"></i></button>' +
    '</div>' +
    '<div class="card-body">' +
      '<div class="card-category">' + getCategoryName(item.category) + '</div>' +
      '<div class="card-name">' + item.name + '</div>' +
      '<div class="card-desc">' + item.description + '</div>' +
      '<div class="card-footer">' +
        '<div class="card-price">' + formatPrice(item.price) + ' <span>FCFA</span></div>' +
        '<div class="qty-add-wrap" id="qtyWrap-' + item.id + '">' + qtyHtml + '</div>' +
      '</div>' +
    '</div>';
  return div;
}

function addBtn(id) {
  return '<button class="btn-add" onclick="addToCart(' + id + ')"><i class="fas fa-plus"></i> Commander</button>';
}
function qtyControl(id, qty) {
  return '<div class="qty-control">' +
    '<button class="qty-btn" onclick="decreaseQty(' + id + ')"><i class="fas fa-minus"></i></button>' +
    '<span class="qty-num">' + qty + '</span>' +
    '<button class="qty-btn" onclick="increaseQty(' + id + ')"><i class="fas fa-plus"></i></button>' +
    '</div>';
}

// ===== CART OPS =====
function addToCart(id) {
  var item = getMenuItem(id);
  if (!item) return;
  var ex = cart.find(function(c){ return c.id === id; });
  if (ex) ex.qty++;
  else cart.push({ id: item.id, name: item.name, price: item.price, image: item.image, qty: 1 });
  saveCart(); refreshWrap(id); updateCartUI();
  showToast(item.name + ' ajoute !', 'fa-check-circle', 'success');
}
function increaseQty(id) {
  var ex = cart.find(function(c){ return c.id === id; });
  if (ex) { ex.qty++; saveCart(); refreshWrap(id); updateCartUI(); }
}
function decreaseQty(id) {
  var idx = cart.findIndex(function(c){ return c.id === id; });
  if (idx === -1) return;
  cart[idx].qty--;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart(); refreshWrap(id); updateCartUI();
}
function removeFromCart(id) {
  cart = cart.filter(function(c){ return c.id !== id; });
  saveCart(); refreshWrap(id); updateCartUI();
  showToast('Plat retire', 'fa-trash');
}
function clearCart() {
  if (!cart.length || !confirm('Vider le panier ?')) return;
  cart = [];
  saveCart(); updateCartUI();
  document.querySelectorAll('[id^="qtyWrap-"]').forEach(function(el){
    var id = parseInt(el.id.split('-')[1]);
    el.innerHTML = addBtn(id);
  });
}
function refreshWrap(id) {
  var w = document.getElementById('qtyWrap-' + id);
  if (!w) return;
  var qty = getCartItemQty(id);
  w.innerHTML = qty > 0 ? qtyControl(id, qty) : addBtn(id);
}
function getCartItemQty(id) {
  var x = cart.find(function(c){ return c.id === id; });
  return x ? x.qty : 0;
}
function getCartTotal() { return cart.reduce(function(s,c){ return s + c.price * c.qty; }, 0); }
function getCartCount() { return cart.reduce(function(s,c){ return s + c.qty; }, 0); }
function saveCart() { localStorage.setItem('zabacar_cart', JSON.stringify(cart)); }

// ===== CART UI =====
function updateCartUI() {
  var count = getCartCount();
  var total = getCartTotal();
  var totalStr = formatPrice(total) + ' FCFA';

  document.getElementById('cartCount').textContent      = count;
  document.getElementById('floatCartCount').textContent = count;
  document.getElementById('floatCartTotal').textContent = totalStr;
  document.getElementById('cartTotal').textContent      = totalStr;
  document.getElementById('cartSubtotal').textContent   = totalStr;

  var floatBtn = document.getElementById('floatCart');
  if (count > 0) floatBtn.classList.add('visible');
  else floatBtn.classList.remove('visible');

  var itemsEl  = document.getElementById('cartItems');
  var emptyEl  = document.getElementById('cartEmpty');
  var footerEl = document.getElementById('cartFooter');

  if (!cart.length) {
    emptyEl.style.display  = 'flex';
    footerEl.style.display = 'none';
    itemsEl.innerHTML = '';
    itemsEl.appendChild(emptyEl);
    return;
  }
  emptyEl.style.display  = 'none';
  footerEl.style.display = 'block';
  itemsEl.innerHTML = '';

  cart.forEach(function(item) {
    var el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML =
      '<img class="cart-item-img" src="' + item.image + '" alt="' + item.name + '">' +
      '<div class="cart-item-info">' +
        '<div class="cart-item-name">' + item.name + '</div>' +
        '<div class="cart-item-price">' + formatPrice(item.price * item.qty) + ' FCFA</div>' +
        '<div class="cart-item-controls">' +
          '<button class="cart-qty-btn" onclick="decreaseQty(' + item.id + ')"><i class="fas fa-minus"></i></button>' +
          '<span class="cart-qty-num">' + item.qty + '</span>' +
          '<button class="cart-qty-btn" onclick="increaseQty(' + item.id + ')"><i class="fas fa-plus"></i></button>' +
        '</div>' +
      '</div>' +
      '<button class="cart-item-remove" onclick="removeFromCart(' + item.id + ')"><i class="fas fa-times"></i></button>';
    itemsEl.appendChild(el);
  });
}

// ===== TOGGLES =====
function toggleCart() {
  var s = document.getElementById('cartSidebar');
  var o = document.getElementById('cartOverlay');
  s.classList.toggle('open'); o.classList.toggle('open');
  document.body.style.overflow = s.classList.contains('open') ? 'hidden' : '';
}
function toggleMobileMenu() { document.getElementById('mobileMenu').classList.toggle('open'); }
function handleNavScroll() { document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 50); }

// ===== ORDER MODAL =====
function openOrderModal() {
  if (!cart.length) { showToast('Panier vide', 'fa-exclamation-circle', 'error'); return; }
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
  document.body.style.overflow = '';

  var html = '';
  cart.forEach(function(i){ html += '<div class="mini-item"><span>' + i.name + ' x' + i.qty + '</span><span>' + formatPrice(i.price * i.qty) + ' FCFA</span></div>'; });
  html += '<div class="mini-total"><span>Total</span><span>' + formatPrice(getCartTotal()) + ' FCFA</span></div>';
  document.getElementById('orderSummaryMini').innerHTML = html;
  document.getElementById('orderModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeOrderModal() {
  document.getElementById('orderModal').classList.remove('open');
  document.body.style.overflow = '';
}

// ===== SUBMIT ORDER =====
async function submitOrder() {
  var name    = document.getElementById('clientName').value.trim();
  var phone   = document.getElementById('clientPhone').value.trim();
  var address = document.getElementById('clientAddress').value.trim();
  var note    = document.getElementById('clientNote').value.trim();

  if (!name)    { showToast('Entrez votre nom',      'fa-exclamation-circle','error'); return; }
  if (!phone)   { showToast('Entrez votre telephone','fa-exclamation-circle','error'); return; }
  if (!address) { showToast('Entrez votre numéro de table', 'fa-exclamation-circle','error'); return; }

  var btn = document.getElementById('confirmBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Envoi en cours...';

  var orderId = 'SVB-' + Date.now().toString().slice(-6);
  var dateStr = new Date().toLocaleString('fr-FR');
  var total   = getCartTotal();
  var cartSnap = cart.slice();

  var lines = cartSnap.map(function(i){ return i.name + ' x' + i.qty + ' = ' + formatPrice(i.price*i.qty) + ' FCFA'; }).join('\n');
  var msg =
    '=== NOUVELLE COMMANDE ===\n' +
    'Reference : ' + orderId + '\n' +
    'Date      : ' + dateStr + '\n\n' +
    'CLIENT :\n' +
    'Nom     : ' + name    + '\n' +
    'Tel     : ' + phone   + '\n' +
    'Table   : ' + address + '\n' +
    'Note    : ' + (note || 'Aucune') + '\n\n' +
    'COMMANDE :\n' + lines + '\n\n' +
    'TOTAL : ' + formatPrice(total) + ' FCFA';

  // --- Web3Forms ---
  try {
    var fd = new FormData();
    fd.append('access_key', WEB3FORMS_KEY);
    fd.append('subject',   'Commande ' + orderId + ' - Zabacar');
    fd.append('from_name', 'Zabacar Restaurant');
    fd.append('name',       name);
    fd.append('email',      RESTAURANT_EMAIL);
    fd.append('message',    msg);
    var r = await fetch('https://api.web3forms.com/submit', { method:'POST', body:fd });
    var d = await r.json();
    if (!d.success) console.warn('Web3Forms:', d);
  } catch(e) { console.warn('Envoi email:', e); }

  // Sauvegarde locale
  var order = { id:orderId, date:dateStr, client:{name, phone, table: address, note}, items:cartSnap, total };
  var orders = JSON.parse(localStorage.getItem('zabacar_orders')||'[]');
  orders.unshift(order);
  localStorage.setItem('zabacar_orders', JSON.stringify(orders));
  if (typeof checkForNewOrders === 'function') setTimeout(checkForNewOrders, 400);
  // Notifier admin si connecté
  if (typeof checkForNewOrders === 'function') {
    setTimeout(checkForNewOrders, 300);
  }

  closeOrderModal();
  btn.disabled = false;
  btn.innerHTML = '<i class="fas fa-paper-plane"></i> Envoyer la Commande';

  // Vider panier
  cart = []; saveCart(); updateCartUI();
  document.querySelectorAll('[id^="qtyWrap-"]').forEach(function(el){
    var id = parseInt(el.id.split('-')[1]);
    el.innerHTML = addBtn(id);
  });
  ['clientName','clientPhone','clientAddress','clientNote'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.value = '';
  });

  showConfirmation(name, phone, orderId, dateStr, order);
}

// ===== CONFIRMATION =====
function showConfirmation(name, phone, orderId, dateStr, order) {
  document.getElementById('confirmName').textContent  = name;
  document.getElementById('confirmPhone').textContent = phone;
  document.getElementById('ticketDate').textContent   = dateStr;
  document.getElementById('ticketId').textContent     = 'Ref: ' + orderId;

  var ih = '';
  order.items.forEach(function(i){
    ih += '<div class="ticket-item"><span class="ticket-item-name">' + i.name + ' x' + i.qty + '</span><span class="ticket-item-price">' + formatPrice(i.price*i.qty) + ' F</span></div>';
  });
  document.getElementById('ticketItems').innerHTML = ih;
  document.getElementById('ticketTotals').innerHTML =
    '<div class="ticket-total-row"><span>Sous-total</span><span>' + formatPrice(order.total) + ' FCFA</span></div>' +
    '<div class="ticket-total-row grand"><span>TOTAL</span><span>' + formatPrice(order.total) + ' FCFA</span></div>' +
    '<div class="ticket-total-row" style="font-size:11px;color:#555;margin-top:4px"><span>Client</span><span>' + order.client.name + '</span></div>' +
    '<div class="ticket-total-row" style="font-size:11px;color:#555"><span>Tel</span><span>' + order.client.phone + '</span></div>' +
    '<div class="ticket-total-row" style="font-size:11px;color:#555"><span>Table</span><span>N° ' + (order.client.table || order.client.address || '') + '</span></div>';

  document.getElementById('confirmationModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeConfirmation() {
  document.getElementById('confirmationModal').classList.remove('open');
  document.body.style.overflow = '';
}

// ===== PRINT TICKET =====
function printTicket() {
  var ticket = document.getElementById('ticketContent').outerHTML;
  var win = window.open('','_blank');
  win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket</title>' +
    '<style>body{margin:0;background:#fff;display:flex;justify-content:center;padding:20px;font-family:"Courier New",monospace}.ticket{width:320px}' +
    '.ticket-header{background:linear-gradient(135deg,#D4520A,#A33D08);color:#fff;padding:16px;text-align:center}' +
    '.ticket-logo{font-size:18px;font-weight:700;letter-spacing:3px;margin-bottom:4px}' +
    '.ticket-date,.ticket-id{font-size:11px;opacity:.85}' +
    '.ticket-divider{text-align:center;color:#ccc;padding:8px;letter-spacing:8px}' +
    '.ticket-items,.ticket-totals{padding:12px 16px}' +
    '.ticket-item,.ticket-total-row{display:flex;justify-content:space-between;padding:4px 0;font-size:12px}' +
    '.ticket-item-price{font-weight:600}' +
    '.ticket-total-row.grand{font-weight:700;font-size:14px;border-top:2px solid #1a1a1a;margin-top:6px;padding-top:6px;color:#D4520A}' +
    '.ticket-footer{text-align:center;padding:12px 16px 16px;border-top:2px dashed #eee;color:#666;font-size:11px;line-height:1.8}' +
    '</style></head><body>' + ticket + '</body></html>');
  win.document.close();
  setTimeout(function(){ win.print(); }, 500);
}

// ===== QR CODE =====
function generateQRCode() {
  var el = document.getElementById('qrcode-display');
  if (!el || typeof QRCode === 'undefined') return;
  el.innerHTML = '';
  var url = window.location.href.split('#')[0];
  try {
    new QRCode(el, { text:url, width:200, height:200, colorDark:'#1a0d05', colorLight:'#ffffff', correctLevel: QRCode.CorrectLevel.H });
  } catch(e) { el.innerHTML = '<p style="color:#999;padding:20px;font-size:12px">QR Code indisponible</p>'; }
}
function downloadQR() {
  var canvas = document.querySelector('#qrcode-display canvas');
  var img    = document.querySelector('#qrcode-display img');
  var src    = canvas ? canvas.toDataURL('image/png') : (img ? img.src : null);
  if (!src) return;
  var a = document.createElement('a'); a.download = 'zabacar-qrcode.png'; a.href = src; a.click();
}
function printQR() {
  var canvas = document.querySelector('#qrcode-display canvas');
  var img    = document.querySelector('#qrcode-display img');
  var src    = canvas ? canvas.toDataURL('image/png') : (img ? img.src : null);
  if (!src) return;
  var win = window.open('','_blank');
  win.document.write('<!DOCTYPE html><html><head><title>QR Zabacar</title>' +
    '<style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;background:#fff}' +
    'img{width:300px;height:300px}h2{color:#D4520A;letter-spacing:4px}p{color:#888;font-size:14px}' +
    '@media print{button{display:none}}</style></head><body>' +
    '<h2>ZABACAR</h2><img src="' + src + '"><p>Scannez pour commander</p>' +
    '<button onclick="window.print()" style="margin-top:20px;padding:12px 24px;background:#D4520A;color:#fff;border:none;border-radius:8px;cursor:pointer">Imprimer</button>' +
    '</body></html>');
  win.document.close();
}

// ===== FAVORIS =====
function getFavorites() { return JSON.parse(localStorage.getItem('zabacar_favs')||'[]'); }
function isFavorite(id) { return getFavorites().includes(id); }
function toggleFav(id, btn) {
  var favs = getFavorites(), idx = favs.indexOf(id);
  if (idx === -1) { favs.push(id); btn.classList.add('active'); showToast('Ajoute aux favoris','fa-heart','success'); }
  else { favs.splice(idx,1); btn.classList.remove('active'); }
  localStorage.setItem('zabacar_favs', JSON.stringify(favs));
}

// ===== HELPERS =====
function getMenuItem(id) { return MENU_DATA.menu.find(function(i){ return i.id===id; })||null; }
function getCategoryName(cid) { var c = MENU_DATA.categories.find(function(x){ return x.id===cid; }); return c?c.name:cid; }
function formatPrice(n) { return n.toLocaleString('fr-FR'); }
function showToast(msg, icon, type) {
  var t = document.createElement('div');
  t.className = 'toast ' + (type||'');
  t.innerHTML = '<i class="fas ' + (icon||'fa-info-circle') + '"></i> ' + msg;
  document.getElementById('toastContainer').appendChild(t);
  setTimeout(function(){ t.remove(); }, 3000);
}
