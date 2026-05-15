/* ============================================
   ZABACAR — ADMIN.JS v3
   Commandes + Gestion Produits
   ============================================ */

var ADMIN_PASSWORD     = 'admin123';
var adminLoggedIn      = false;
var adminCurrentFilter = 'all';
var adminPollInterval  = null;
var lastOrderCount     = 0;
var productToDelete    = null;
var productCurrentCat  = 'all';

// ──────────────────────────────────────────
// INIT : écouter les nouvelles commandes
// ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  // Patch submitOrder pour notifier l'admin
  var _orig = window.submitOrder;
  if (typeof _orig === 'function') {
    window.submitOrder = async function() {
      await _orig();
      if (adminLoggedIn) setTimeout(checkForNewOrders, 400);
    };
  }

  // Patch showConfirmation pour afficher le numéro de table
  var _origConf = window.showConfirmation;
  if (typeof _origConf === 'function') {
    window.showConfirmation = function(name, phone, orderId, dateStr, order) {
      _origConf(name, phone, orderId, dateStr, order);
      var el = document.getElementById('receiptTable');
      if (el) el.textContent = 'N° ' + (order.client.table || order.client.address || '');
    };
  }
});

// ──────────────────────────────────────────
// LOGIN / LOGOUT
// ──────────────────────────────────────────
function openAdminLogin() {
  document.getElementById('adminLoginModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(function() { document.getElementById('adminPassword').focus(); }, 200);
}

function closeAdminLogin() {
  document.getElementById('adminLoginModal').classList.remove('open');
  document.getElementById('adminPassword').value = '';
  document.getElementById('adminLoginError').style.display = 'none';
  document.body.style.overflow = '';
}

function checkAdminLogin() {
  var pwd = document.getElementById('adminPassword').value;
  if (pwd === ADMIN_PASSWORD) {
    adminLoggedIn = true;
    closeAdminLogin();
    openAdminDashboard();
  } else {
    var errEl = document.getElementById('adminLoginError');
    errEl.style.display = 'flex';
    document.getElementById('adminPassword').value = '';
    document.getElementById('adminPassword').focus();
    setTimeout(function() { errEl.style.display = 'none'; }, 3000);
  }
}

function togglePassVisibility() {
  var inp  = document.getElementById('adminPassword');
  var icon = document.getElementById('eyeIcon');
  if (inp.type === 'password') { inp.type = 'text'; icon.className = 'fas fa-eye-slash'; }
  else                         { inp.type = 'password'; icon.className = 'fas fa-eye'; }
}

function logoutAdmin() {
  if (!confirm('Se déconnecter de l\'espace admin ?')) return;
  adminLoggedIn = false;
  document.getElementById('adminDashboard').style.display = 'none';
  document.body.style.overflow = '';
  clearInterval(adminPollInterval);
  adminPollInterval = null;
}

// ──────────────────────────────────────────
// DASHBOARD OPEN
// ──────────────────────────────────────────
function openAdminDashboard() {
  document.getElementById('adminDashboard').style.display = 'block';
  document.body.style.overflow = 'hidden';
  lastOrderCount = getAdminOrders().length;
  refreshAdminOrders();
  refreshAdminStats();

  if (adminPollInterval) clearInterval(adminPollInterval);
  adminPollInterval = setInterval(function() {
    if (!adminLoggedIn) { clearInterval(adminPollInterval); return; }
    checkForNewOrders();
  }, 5000);
}

// ──────────────────────────────────────────
// POLLING NOUVELLES COMMANDES
// ──────────────────────────────────────────
function checkForNewOrders() {
  var orders = getAdminOrders();
  if (orders.length > lastOrderCount) {
    var newest = orders[0];
    triggerAdminNotif(newest, orders.length - lastOrderCount);
    lastOrderCount = orders.length;
    refreshAdminOrders();
    refreshAdminStats();
  }
}

function triggerAdminNotif(order, count) {
  var notif = document.getElementById('adminNotif');
  document.getElementById('adminNotifTitle').textContent = count > 1 ? count + ' nouvelles commandes !' : 'Nouvelle Commande !';
  document.getElementById('adminNotifBody').textContent  = 'Table ' + (order.client.table || order.client.address || '?') + ' — ' + formatPrice(order.total) + ' FCFA — ' + order.client.name;
  notif.style.display = 'block';
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1100, 1320].forEach(function(freq, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.2);
      o.start(ctx.currentTime + i * 0.12);
      o.stop(ctx.currentTime + i * 0.12 + 0.2);
    });
  } catch(e) {}
  clearTimeout(notif._timeout);
  notif._timeout = setTimeout(function() { notif.style.display = 'none'; }, 7000);
}

// ──────────────────────────────────────────
// COMMANDES — CRUD
// ──────────────────────────────────────────
function getAdminOrders() { return JSON.parse(localStorage.getItem('zabacar_orders') || '[]'); }
function saveAdminOrders(o) { localStorage.setItem('zabacar_orders', JSON.stringify(o)); }

function refreshAdminOrders() {
  var orders = getAdminOrders();
  lastOrderCount = orders.length;
  var pending = orders.filter(function(o){ return !o.done; }).length;
  var revenue = orders.reduce(function(s,o){ return s + o.total; }, 0);
  document.getElementById('adminTotalOrders').textContent  = orders.length;
  document.getElementById('adminTotalRevenue').textContent = formatPrice(revenue);
  document.getElementById('adminPendingOrders').textContent = pending;
  renderAdminOrdersList(orders, adminCurrentFilter);
}

function renderAdminOrdersList(orders, filter) {
  var list = document.getElementById('adminOrdersList');
  if (!list) return;
  var filtered = orders.filter(function(o) {
    if (filter === 'pending') return !o.done;
    if (filter === 'done')    return  o.done;
    return true;
  });
  if (!filtered.length) {
    list.innerHTML = '<div class="admin-empty-state"><i class="fas fa-receipt"></i><p>Aucune commande' + (filter !== 'all' ? ' dans cette catégorie' : '') + '</p></div>';
    return;
  }
  list.innerHTML = '';
  filtered.forEach(function(order, i) { list.appendChild(buildOrderCard(order, i === 0 && !order.done)); });
}

function filterOrders(filter, btn) {
  adminCurrentFilter = filter;
  document.querySelectorAll('.admin-filter-btn').forEach(function(b){ b.classList.remove('active'); });
  btn.classList.add('active');
  renderAdminOrdersList(getAdminOrders(), filter);
}

function buildOrderCard(order, isNew) {
  var div = document.createElement('div');
  div.className = 'admin-order-card' + (isNew && !order.done ? ' is-new' : '') + (order.done ? ' is-done' : '');
  var itemsHtml = order.items.map(function(it) {
    return '<div class="order-card-item"><span>' + it.name + ' <strong style="color:var(--accent)">x' + it.qty + '</strong></span><span class="order-card-item-price">' + formatPrice(it.price * it.qty) + ' F</span></div>';
  }).join('');
  var noteHtml = order.client.note ? '<div class="order-note"><i class="fas fa-comment-alt"></i> ' + order.client.note + '</div>' : '';
  var newBadge = (isNew && !order.done) ? '<span class="order-card-badge-new">NOUVEAU</span>' : '';
  var doneLabel = order.done ? '<span style="font-size:11px;color:#4ade80"><i class="fas fa-check-circle"></i> Servie</span>' : '';
  div.innerHTML =
    '<div class="order-card-header">' +
      '<div class="order-card-id-block">' + newBadge + '<span class="order-card-id">' + order.id + '</span>' + doneLabel + '</div>' +
      '<div style="display:flex;align-items:center;gap:14px">' +
        '<span class="order-card-table"><i class="fas fa-chair"></i> Table ' + (order.client.table || order.client.address || '?') + '</span>' +
        '<span class="order-card-date">' + order.date + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="order-card-body">' +
      '<div class="order-card-client"><span><i class="fas fa-user"></i> ' + order.client.name + '</span><span><i class="fas fa-phone"></i> ' + order.client.phone + '</span></div>' +
      noteHtml +
      '<div class="order-card-items">' + itemsHtml + '</div>' +
      '<div class="order-card-footer">' +
        '<span class="order-card-total"><i class="fas fa-coins"></i> ' + formatPrice(order.total) + ' FCFA</span>' +
        '<div class="order-card-actions">' +
          '<button class="btn-order-done' + (order.done ? ' done-active' : '') + '" onclick="toggleOrderDone(\'' + order.id + '\')">' +
            '<i class="fas ' + (order.done ? 'fa-undo' : 'fa-check') + '"></i> ' + (order.done ? 'Remettre' : 'Servie') +
          '</button>' +
          '<button class="btn-order-delete" onclick="deleteOrder(\'' + order.id + '\')"><i class="fas fa-trash"></i></button>' +
        '</div>' +
      '</div>' +
    '</div>';
  return div;
}

function toggleOrderDone(orderId) {
  var orders = getAdminOrders();
  var o = orders.find(function(x){ return x.id === orderId; });
  if (o) { o.done = !o.done; saveAdminOrders(orders); refreshAdminOrders(); refreshAdminStats(); }
}

function deleteOrder(orderId) {
  if (!confirm('Supprimer cette commande ?')) return;
  var orders = getAdminOrders().filter(function(o){ return o.id !== orderId; });
  saveAdminOrders(orders); lastOrderCount = orders.length; refreshAdminOrders(); refreshAdminStats();
}

function clearAllOrders() {
  if (!confirm('Effacer TOUTES les commandes ?')) return;
  localStorage.removeItem('zabacar_orders'); lastOrderCount = 0; refreshAdminOrders(); refreshAdminStats();
}

// ──────────────────────────────────────────
// TABS
// ──────────────────────────────────────────
function switchAdminTab(tab, btn) {
  document.querySelectorAll('.admin-tab').forEach(function(b){ b.classList.remove('active'); });
  document.querySelectorAll('.admin-tab-content').forEach(function(c){ c.classList.remove('active'); });
  btn.classList.add('active');
  var id = 'adminTab' + tab.charAt(0).toUpperCase() + tab.slice(1);
  var el = document.getElementById(id);
  if (el) el.classList.add('active');
  if (tab === 'stats')    refreshAdminStats();
  if (tab === 'products') renderAdminProducts();
}

// ──────────────────────────────────────────
// STATS
// ──────────────────────────────────────────
function refreshAdminStats() {
  var orders  = getAdminOrders();
  var total   = orders.length;
  var revenue = orders.reduce(function(s,o){ return s + o.total; }, 0);
  var avg     = total ? Math.round(revenue / total) : 0;
  var pending = orders.filter(function(o){ return !o.done; }).length;
  document.getElementById('statTotal').textContent   = total;
  document.getElementById('statRevenue').textContent = formatPrice(revenue) + ' FCFA';
  document.getElementById('statAvg').textContent     = formatPrice(avg) + ' FCFA';
  document.getElementById('statPending').textContent = pending;

  var counts = {};
  orders.forEach(function(o){ o.items.forEach(function(it){ counts[it.name] = (counts[it.name]||0) + it.qty; }); });
  var sorted = Object.keys(counts).sort(function(a,b){ return counts[b]-counts[a]; }).slice(0,5);
  var container = document.getElementById('adminTopItems');
  if (!sorted.length) { container.innerHTML = '<p style="color:#6b8070;font-size:13px;padding:8px 0">Aucune donnée disponible</p>'; return; }
  container.innerHTML = sorted.map(function(name, i) {
    return '<div class="top-item-row"><div class="top-item-rank">' + (i+1) + '</div><div class="top-item-name">' + name + '</div><div class="top-item-count">' + counts[name] + ' commande' + (counts[name]>1?'s':'') + '</div></div>';
  }).join('');
}

// ──────────────────────────────────────────
// GESTION PRODUITS
// ──────────────────────────────────────────

function getCustomProducts() {
  // Merge MENU_DATA.menu (default) + custom additions/overrides from localStorage
  var custom = JSON.parse(localStorage.getItem('zabacar_products') || 'null');
  if (custom) return custom;
  return JSON.parse(JSON.stringify(MENU_DATA.menu)); // deep copy of defaults
}

function saveCustomProducts(products) {
  localStorage.setItem('zabacar_products', JSON.stringify(products));
  // Also update live MENU_DATA so menu refreshes immediately
  MENU_DATA.menu = products;
  renderMenu && renderMenu(document.querySelector('.filter-btn.active') ? document.querySelector('.filter-btn.active').dataset.cat : 'all');
}

function renderAdminProducts(searchTerm) {
  var container = document.getElementById('adminProductsGrid');
  if (!container) return;
  var products = getCustomProducts();
  var term = (searchTerm || document.getElementById('prodSearchInput') && document.getElementById('prodSearchInput').value || '').toLowerCase();

  var filtered = products.filter(function(p) {
    var matchCat = productCurrentCat === 'all' || p.category === productCurrentCat;
    var matchSearch = !term || p.name.toLowerCase().includes(term) || (p.description||'').toLowerCase().includes(term);
    return matchCat && matchSearch;
  });

  if (!filtered.length) {
    container.innerHTML = '<div class="admin-empty-state" style="grid-column:1/-1"><i class="fas fa-utensils"></i><p>Aucun produit trouvé</p></div>';
    return;
  }

  container.innerHTML = '';
  filtered.forEach(function(p) {
    var card = document.createElement('div');
    card.className = 'admin-product-card' + (p.available === false ? ' unavailable' : '');
    var availLabel = p.available === false
      ? '<span class="admin-prod-avail off"><i class="fas fa-times-circle"></i> Indisponible</span>'
      : '<span class="admin-prod-avail on"><i class="fas fa-check-circle"></i> Disponible</span>';
    var badgeHtml = p.badge ? '<span class="admin-prod-badge">' + p.badge + '</span>' : '';
    card.innerHTML =
      '<img class="admin-prod-img" src="' + (p.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop') + '" alt="' + p.name + '" onerror="this.src=\'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop\'">' +
      '<div class="admin-prod-body">' +
        '<div class="admin-prod-top"><span class="admin-prod-name">' + p.name + '</span>' + badgeHtml + '</div>' +
        '<div class="admin-prod-cat">' + getCategoryName(p.category) + '</div>' +
        availLabel +
        '<div class="admin-prod-price">' + formatPrice(p.price) + ' <small>FCFA</small></div>' +
        '<div class="admin-prod-actions">' +
          '<button class="btn-prod-edit" onclick="openEditProduct(' + p.id + ')"><i class="fas fa-pencil"></i> Modifier</button>' +
          '<button class="btn-prod-delete" onclick="openDeleteProduct(' + p.id + ', \'' + p.name.replace(/'/g,"\\'") + '\')"><i class="fas fa-trash"></i></button>' +
        '</div>' +
      '</div>';
    container.appendChild(card);
  });
}

function filterAdminProducts(cat, btn) {
  productCurrentCat = cat;
  document.querySelectorAll('.prod-filter-btn').forEach(function(b){ b.classList.remove('active'); });
  btn.classList.add('active');
  renderAdminProducts();
}

// ── OPEN ADD ──
function openAddProduct() {
  document.getElementById('productModalTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Nouveau Produit';
  document.getElementById('productEditId').value = '';
  document.getElementById('productName').value = '';
  document.getElementById('productCategory').value = 'plats';
  document.getElementById('productPrice').value = '';
  document.getElementById('productDesc').value = '';
  document.getElementById('productImage').value = '';
  document.getElementById('productBadge').value = '';
  document.getElementById('productAvailable').checked = true;
  document.getElementById('productImgPreview').style.display = 'none';
  document.getElementById('productSaveBtn').innerHTML = '<i class="fas fa-plus"></i> Ajouter';
  document.getElementById('productModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

// ── OPEN EDIT ──
function openEditProduct(id) {
  var products = getCustomProducts();
  var p = products.find(function(x){ return x.id === id; });
  if (!p) return;
  document.getElementById('productModalTitle').innerHTML = '<i class="fas fa-pencil"></i> Modifier le Produit';
  document.getElementById('productEditId').value = id;
  document.getElementById('productName').value = p.name;
  document.getElementById('productCategory').value = p.category;
  document.getElementById('productPrice').value = p.price;
  document.getElementById('productDesc').value = p.description || '';
  document.getElementById('productImage').value = p.image || '';
  document.getElementById('productBadge').value = p.badge || '';
  document.getElementById('productAvailable').checked = p.available !== false;
  // Show preview
  if (p.image) {
    document.getElementById('productImgPreviewImg').src = p.image;
    document.getElementById('productImgPreview').style.display = 'block';
  } else {
    document.getElementById('productImgPreview').style.display = 'none';
  }
  document.getElementById('productSaveBtn').innerHTML = '<i class="fas fa-save"></i> Enregistrer';
  document.getElementById('productModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

// Live image preview
document.addEventListener('DOMContentLoaded', function() {
  var imgInput = document.getElementById('productImage');
  if (imgInput) {
    imgInput.addEventListener('input', function() {
      var url = imgInput.value.trim();
      var preview = document.getElementById('productImgPreview');
      var img     = document.getElementById('productImgPreviewImg');
      if (url) { img.src = url; preview.style.display = 'block'; }
      else      { preview.style.display = 'none'; }
    });
  }
});

function closeProductModal() {
  document.getElementById('productModal').classList.remove('open');
  document.body.style.overflow = '';
}

// ── SAVE PRODUCT ──
function saveProduct() {
  var name     = document.getElementById('productName').value.trim();
  var category = document.getElementById('productCategory').value;
  var price    = parseInt(document.getElementById('productPrice').value);
  var desc     = document.getElementById('productDesc').value.trim();
  var image    = document.getElementById('productImage').value.trim();
  var badge    = document.getElementById('productBadge').value;
  var available = document.getElementById('productAvailable').checked;
  var editId   = document.getElementById('productEditId').value;

  if (!name)        { showToast('Entrez le nom du plat', 'fa-exclamation-circle', 'error'); return; }
  if (!price || price <= 0) { showToast('Entrez un prix valide', 'fa-exclamation-circle', 'error'); return; }

  var products = getCustomProducts();

  if (editId) {
    // Update existing
    var idx = products.findIndex(function(p){ return p.id == editId; });
    if (idx !== -1) {
      products[idx] = Object.assign(products[idx], {
        name: name, category: category, price: price,
        description: desc, image: image || products[idx].image,
        badge: badge || null, available: available
      });
    }
    showToast(name + ' modifié !', 'fa-check-circle', 'success');
  } else {
    // Add new
    var newId = Date.now();
    products.unshift({
      id: newId, name: name, category: category, price: price,
      description: desc,
      image: image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop',
      badge: badge || null, available: available
    });
    showToast(name + ' ajouté au menu !', 'fa-check-circle', 'success');
  }

  saveCustomProducts(products);
  closeProductModal();
  renderAdminProducts();
}

// ── DELETE PRODUCT ──
function openDeleteProduct(id, name) {
  productToDelete = id;
  document.getElementById('deleteProductName').textContent = '"' + name + '" sera retiré du menu définitivement.';
  document.getElementById('deleteProductModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeDeleteProduct() {
  document.getElementById('deleteProductModal').classList.remove('open');
  productToDelete = null;
  document.body.style.overflow = '';
}

function confirmDeleteProduct() {
  if (!productToDelete) return;
  var products = getCustomProducts().filter(function(p){ return p.id != productToDelete; });
  saveCustomProducts(products);
  closeDeleteProduct();
  renderAdminProducts();
  showToast('Produit supprimé', 'fa-trash', 'error');
}
// getCategoryName, formatPrice et showToast sont définis dans script.js (chargé avant admin.js)

