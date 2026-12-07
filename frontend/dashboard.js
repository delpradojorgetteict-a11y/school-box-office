 //=== SIDEBAR ===
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
const hamburger = document.getElementById('hamburger');

function closeSidebar() {
  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('show');
  if (hamburger) hamburger.classList.remove('hidden');
}

function openSidebar() {
  if (sidebar) sidebar.classList.add('open');
  if (overlay) overlay.classList.add('show');
  if (hamburger) hamburger.classList.add('hidden');
}

if (hamburger) hamburger.onclick = openSidebar;
const closeBtn = document.getElementById('closeBtn');
if (closeBtn) closeBtn.onclick = closeSidebar;
if (overlay) overlay.onclick = closeSidebar;
closeSidebar();

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => {
    p.style.display = 'none';
    p.classList.remove('active');
  });
  const target = document.getElementById('page-' + page);
  if (target) {
    target.style.display = 'block';
    target.classList.add('active');
  }
  document.querySelectorAll('.menu a').forEach(a => a.classList.remove('active'));
  const link = document.getElementById('link-' + page);
  if (link) link.classList.add('active');
  closeSidebar();
}

//=== HELPERS ===
function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null || v === undefined ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

// Protects against quotes/HTML in product or category names
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function peso(n) {
  return '₱' + Number(n).toLocaleString('en-PH', { maximumFractionDigits: 2 });
}

//=== DATA ===
const SEED = [
  { id: 1, name: 'Notebook - 80 Leaves', price: 45, stock: 120, cat: 'Notebook', emoji: '📓' },
  { id: 2, name: 'Ballpen - Black', price: 15, stock: 200, cat: 'Writing', emoji: '🖊️' },
  { id: 3, name: 'Bond Paper - A4', price: 180, stock: 45, cat: 'Paper', emoji: '📄' },
  { id: 4, name: 'Pencil - Mongol 2', price: 12, stock: 150, cat: 'Writing', emoji: '✏️' },
  { id: 5, name: 'Crayons - 24 Colors', price: 85, stock: 60, cat: 'Writing', emoji: '🖍️' },
];

let products = load('sb_products', SEED);
let categories = load('sb_cats', [
  { name: 'Notebook', emoji: '📓' },
  { name: 'Writing', emoji: '🖊️' },
  { name: 'Paper', emoji: '📄' },
]);
let sales = load('sb_sales', []);

const legacyCats = load('categories', null);
if (Array.isArray(legacyCats)) {
  const names = new Set(categories.map(c => c.name.toLowerCase()));
  legacyCats.forEach(n => {
    if (typeof n === 'string' && n.trim() && !names.has(n.trim().toLowerCase())) {
      categories.push({ name: n.trim(), emoji: '📦' });
    }
  });
  localStorage.removeItem('categories');
}

function save() {
  localStorage.setItem('sb_products', JSON.stringify(products));
  localStorage.setItem('sb_cats', JSON.stringify(categories));
  localStorage.setItem('sb_sales', JSON.stringify(sales));
}
save();

let cart = {}, currentCat = 'All', invFilter = 'All';

function updateCounts() {
  const low = products.filter(p => p.stock < 50).length;
  ['dashTotal', 'reportProducts'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = products.length;
  });
  ['dashLow'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = low;
  });
}

function renderCategories() {
  const newCat = document.getElementById('newCat');
  if (!newCat) return;
  let options = '';
  categories.forEach(c => {
    options += `<option value="${esc(c.name)}">${esc(c.name)}</option>`;
  });
  newCat.innerHTML = options;
}

function renderCategoryChips() {
  // If the selected category was deleted, go back to All
  if (currentCat !== 'All' && !categories.some(c => c.name === currentCat)) currentCat = 'All';
  if (invFilter !== 'All' && invFilter !== 'Low' && !categories.some(c => c.name === invFilter)) invFilter = 'All';

  const cashierChips = document.querySelector('#page-cashier .chips');
  if (cashierChips) {
    let html = `<button class="chip ${currentCat === 'All' ? 'active' : ''}" onclick="filterCat('All',this)">All</button>`;
    categories.forEach(c => {
      html += `<button class="chip ${currentCat === c.name ? 'active' : ''}" data-cat="${esc(c.name)}" onclick="filterCat(this.dataset.cat,this)">${c.emoji || '📦'} ${esc(c.name)}</button>`;
    });
    cashierChips.innerHTML = html;
  }

  const invChips = document.querySelector('#page-inventory .chips');
  if (invChips) {
    let html = `<button class="chip ${invFilter === 'All' ? 'active' : ''}" onclick="filterInv('All',this)">All</button>`;
    html += `<button class="chip ${invFilter === 'Low' ? 'active' : ''}" onclick="filterInv('Low',this)">Low Stock Only</button>`;
    categories.forEach(c => {
      html += `<button class="chip ${invFilter === c.name ? 'active' : ''}" data-cat="${esc(c.name)}" onclick="filterInv(this.dataset.cat,this)">${esc(c.name)}</button>`;
    });
    invChips.innerHTML = html;
  }

  renderCategories();
}

// === PRODUCTS (CASHIER) ===
function renderProducts() {
  const q = (document.getElementById('search')?.value || '').toLowerCase();
  const list = document.getElementById('productList');
  if (!list) return;
  const filtered = products.filter(p =>
    (currentCat === 'All' || p.cat === currentCat) && p.name.toLowerCase().includes(q)
  );
  if (filtered.length === 0) {
    list.innerHTML = '<p style="padding:12px">No products found.</p>';
    return;
  }
  let html = '';
  filtered.forEach(p => {
    const out = p.stock <= 0;
    html += `<div class="product"><div><b>${p.emoji} ${esc(p.name)}</b><p style="font-size:13px">${peso(p.price)} • Stock: ${p.stock}</p></div><button class="add-btn" ${out ? 'disabled style="opacity:.4"' : ''} onclick="addToCart(${p.id})">${out ? 'Out' : 'Add'}</button></div>`;
  });
  list.innerHTML = html;
}

function filterCat(cat, btn) {
  currentCat = cat;
  document.querySelectorAll('#page-cashier .chip').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProducts();
}

function addToCart(id) {
  const p = products.find(x => x.id == id);
  if (!p) return;
  if ((cart[id] || 0) >= p.stock) {
    alert('Hanggang ' + p.stock + ' lang ang stock nito.');
    return;
  }
  cart[id] = (cart[id] || 0) + 1;
  updateTotals();
  const successMsg = document.getElementById('successMsg');
  if (successMsg) successMsg.style.display = 'none';
}

function changeQty(id, d) {
  const p = products.find(x => x.id == id);
  if (d > 0 && p && (cart[id] || 0) >= p.stock) {
    alert('Hanggang ' + p.stock + ' lang ang stock nito.');
    return;
  }
  cart[id] = (cart[id] || 0) + d;
  if (cart[id] <= 0) delete cart[id];
  updateTotals();
}

function getCartTotal() {
  let sum = 0;
  Object.entries(cart).forEach(([id, qty]) => {
    const p = products.find(x => x.id == id);
    if (p) sum += p.price * qty;
  });
  return sum;
}

function updateTotals() {
  const cartList = document.getElementById('cartList');
  const sub = getCartTotal();
  if (Object.keys(cart).length === 0) {
    if (cartList) cartList.innerHTML = '<p>No items yet</p>';
  } else {
    let html = '';
    Object.entries(cart).forEach(([id, qty]) => {
      const p = products.find(x => x.id == id);
      if (!p) return;
      html += `<div class="cart-item"><div><b>${esc(p.name)}</b><br><span>${peso(p.price)} x ${qty}</span></div><div class="qty"><button onclick="changeQty(${id},-1)">-</button><b>${qty}</b><button onclick="changeQty(${id},1)">+</button><b style="margin-left:6px">${peso(p.price * qty)}</b></div></div>`;
    });
    if (cartList) cartList.innerHTML = html;
  }
  const subtotalEl = document.getElementById('subtotal');
  const totalEl = document.getElementById('total');
  if (subtotalEl) subtotalEl.textContent = peso(sub);
  if (totalEl) totalEl.textContent = peso(sub);
  const given = Number(document.getElementById('cashGiven')?.value || 0);
  const changeEl = document.getElementById('change');
  if (changeEl) changeEl.textContent = peso(given - sub > 0 ? given - sub : 0);
  const checkoutBtn = document.getElementById('checkoutBtn');
  if (checkoutBtn) checkoutBtn.disabled = sub === 0;
}

function checkout() {
  const total = getCartTotal();
  if (total === 0) return;
  const method = document.getElementById('payment').value;
  const given = Number(document.getElementById('cashGiven').value || 0);
  if (method === 'Cash' && given < total) {
    alert('Kulang yung Cash Given!');
    return;
  }

  const items = [];
  Object.entries(cart).forEach(([id, qty]) => {
    const p = products.find(x => x.id == id);
    if (p) {
      p.stock = Math.max(0, p.stock - qty);
      items.push({ name: p.name, qty });
    }
  });

  sales.unshift({
    id: 'ORD-' + String(sales.length + 1).padStart(3, '0'),
    time: new Date().toISOString(),
    items,
    total,
    payment: method,
  });

  save();
  document.getElementById('successMsg').style.display = 'block';
  cart = {};
  document.getElementById('cashGiven').value = '';
  updateTotals();
  renderAll();
}

// === INVENTORY ===
function renderInv() {
  const q = (document.getElementById('invSearch')?.value || '').toLowerCase();
  const tbody = document.getElementById('invTable');
  if (!tbody) return;
  const filtered = products
    .filter(p => {
      if (invFilter === 'Low') return p.stock < 50;
      if (invFilter === 'All') return true;
      return p.cat === invFilter;
    })
    .filter(p => p.name.toLowerCase().includes(q));
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px">No products found.</td></tr>';
    return;
  }
  let html = '';
  filtered.forEach(p => {
    const isLow = p.stock < 50;
    html += `<tr>
      <td><div class="prod-cell"><div class="icon">${p.emoji}</div><div><b>${esc(p.name)}</b></div></div></td>
      <td>${esc(p.cat)}</td>
      <td><b>${peso(p.price)}</b></td>
      <td>
        <b style="font-size:18px">${p.stock}</b>
        <div style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap">
          <button class="btn-outline" style="padding:4px 8px" onclick="changeStock(${p.id},-1)">-1</button>
          <button class="btn-outline" style="padding:4px 8px" onclick="changeStock(${p.id},1)">+1</button>
          <button class="btn" style="padding:4px 8px" onclick="changeStock(${p.id},5)">+5</button>
          <button class="btn" style="padding:4px 8px" onclick="changeStock(${p.id},10)">+10</button>
          <button class="btn" style="padding:4px 8px" onclick="changeStock(${p.id},20)">+20</button>
          <button class="btn" style="padding:4px 8px" onclick="changeStock(${p.id},30)">+30</button>
        </div>
        <div style="margin-top:6px;display:flex;gap:4px">
          <input type="number" id="custom-${p.id}" placeholder="Ex. 50" style="width:90px;padding:6px;border:2px solid #000;border-radius:8px">
          <button class="btn-outline" style="padding:6px 10px" onclick="addCustomStock(${p.id})">Add</button>
        </div>
      </td>
      <td><span class="badge ${isLow ? 'low' : 'ok'}">${isLow ? 'LOW STOCK' : 'IN STOCK'}</span></td>
      <td><button class="btn-del" onclick="deleteProduct(${p.id})">Delete</button></td>
    </tr>`;
  });
  tbody.innerHTML = html;
}

function filterInv(f, btn) {
  invFilter = f;
  document.querySelectorAll('#page-inventory .chip').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderInv();
}

// === STOCK CONTROLS ===
function addCustomStock(id) {
  const input = document.getElementById('custom-' + id);
  const val = Number(input.value);
  if (!val || val <= 0) {
    alert('Please enter a number first, e.g. 50');
    return;
  }
  changeStock(id, val);
}

function changeStock(id, d) {
  const p = products.find(x => x.id == id);
  if (p) {
    p.stock = Math.max(0, p.stock + d);
    save();
    renderAll();
  }
}

function deleteProduct(id) {
  if (confirm('Delete this product?')) {
    products = products.filter(p => p.id !== id);
    delete cart[id];
    save();
    updateTotals();
    renderAll();
  }
}

// === ADD PRODUCT MODAL ===
function toggleAddForm() {
  const f = document.getElementById('addForm');
  if (!f) return;
  const isOpen = f.style.display === 'flex';
  f.style.display = isOpen ? 'none' : 'flex';
  if (!isOpen) {
    renderCategories();
    setTimeout(() => document.getElementById('newName')?.focus(), 100);
  }
}

function addProduct() {
  const name = document.getElementById('newName').value.trim();
  const cat = document.getElementById('newCat').value;
  const price = Number(document.getElementById('newPrice').value);
  const stock = Number(document.getElementById('newStock').value);
  if (!name || !cat || !(price > 0) || !(stock >= 0)) {
    alert('Fill up Name, Category, Price, and Stock!');
    return;
  }
  const catObj = categories.find(c => c.name === cat);
  const emoji = catObj ? catObj.emoji : '📦';
  products.push({ id: Date.now(), name, price, stock, cat, emoji });
  save();
  document.getElementById('newName').value = '';
  document.getElementById('newPrice').value = '';
  document.getElementById('newStock').value = '';
  document.getElementById('addForm').style.display = 'none';
  renderAll();
  showPage('inventory');
  alert('Added! Makikita na siya sa Inventory at Cashier.');
}

// === CATEGORY MODAL ===
let catModalMode = 'add';

function openCatModal(mode) {
  const modal = document.getElementById('catModal');
  if (!modal) {
    alert('Wala pang Category modal sa HTML. Idagdag muna ang #catModal.');
    return;
  }
  catModalMode = mode;
  const title = document.getElementById('catModalTitle');
  const body = document.getElementById('catModalBody');
  const btn = document.getElementById('catModalBtn');
  modal.style.display = 'flex';

  if (mode === 'add') {
    title.innerText = 'Add New Category';
    btn.innerText = 'Add Category';
    body.innerHTML = `
      <label style="font-size:13px;color:#666;">Category Name</label>
      <input id="catInput" type="text" placeholder="e.g. Eraser" style="width:100%;padding:12px;margin-top:6px;border:1px solid #ddd;border-radius:10px;box-sizing:border-box;font-size:15px;">
    `;
    setTimeout(() => document.getElementById('catInput')?.focus(), 100);
  } else {
    title.innerText = 'Delete Category';
    btn.innerText = 'Delete';
    let listHtml = '';
    categories.forEach(c => {
      listHtml += `
        <label style="display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #eee;border-radius:10px;cursor:pointer;">
          <input type="radio" name="delCat" value="${esc(c.name)}" style="width:18px;height:18px;">
          <span style="font-size:15px;">${c.emoji || '📦'} ${esc(c.name)}</span>
        </label>
      `;
    });
    body.innerHTML = `
      <label style="font-size:13px;color:#666;">Piliin mo yung buburahin mo:</label>
      <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">${listHtml}</div>
    `;
  }
}

function closeCatModal() {
  const modal = document.getElementById('catModal');
  if (modal) modal.style.display = 'none';
}

function submitCatModal() {
  if (catModalMode === 'add') {
    const name = (document.getElementById('catInput').value || '').trim();
    if (!name) {
      alert('Lagyan mo muna ng name!');
      return;
    }
    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      alert('Category already exists!');
      return;
    }
    categories.push({ name, emoji: '📦' });
    save();
    closeCatModal();
    renderAll();
    alert('Category added: ' + name);
  } else {
    const selected = document.querySelector('input[name="delCat"]:checked');
    if (!selected) {
      alert('Pumili ka muna!');
      return;
    }
    const toDelete = selected.value;
    const used = products.filter(p => p.cat === toDelete).length;
    if (used > 0 && !confirm(used + ' product(s) ang gumagamit ng category na ito. Burahin pa rin?')) return;
    categories = categories.filter(c => c.name.toLowerCase() !== toDelete.toLowerCase());
    save();
    closeCatModal();
    renderAll();
    alert('Category deleted: ' + toDelete);
  }
}

const catModalBtn = document.getElementById('catModalBtn');
if (catModalBtn) catModalBtn.onclick = submitCatModal;

function addCategory() { openCatModal('add'); }
function deleteCategory() { openCatModal('delete'); }

// === REPORTS ===
function renderReports() {
  const total = sales.reduce((s, x) => s + x.total, 0);
  const vat = total * 12 / 112; // VAT-inclusive 12%
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  set('reportSales', peso(total));
  set('reportVat', peso(vat));
  set('reportOrders', sales.length);
  set('dashSales', peso(total));

  const tbody = document.getElementById('reportTable');
  if (!tbody) return;
  if (sales.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px">Wala pang transaction.</td></tr>';
    return;
  }
  let html = '';
  sales.slice(0, 20).forEach(s => {
    const when = new Date(s.time).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
    const items = s.items.map(i => esc(i.name) + ' x' + i.qty).join(', ');
    html += `<tr><td>${when}</td><td>#${s.id}</td><td>${items}</td><td>${peso(s.total)}</td><td><span class="badge ok">Completed</span></td></tr>`;
  });
  tbody.innerHTML = html;
}

// === MASTER RENDER ===
function renderAll() {
  renderCategoryChips();
  updateCounts();
  renderProducts();
  renderInv();
  renderReports();
}

[['search', renderProducts], ['invSearch', renderInv]].forEach(([id, fn]) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', fn);
});

renderAll();
