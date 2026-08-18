/* Admin panel — static demo build.
   There is no backend, so:
   - "Login" checks against a hardcoded demo username/password client-side
     and just sets a flag in localStorage. This is NOT secure — anyone can
     read this file — so don't rely on it to protect real data. It's here
     purely so the admin UI still demos end-to-end.
   - Product add/edit/delete/CSV-import and order status updates are saved
     via data-store.js (localStorage), layered on top of products.json. */

const SESSION_KEY = 'wc_admin_session';
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'wcollections786';
let currentImageUrl = '';

function checkSession() {
  if (localStorage.getItem(SESSION_KEY) === '1') return showDashboard();
  showLogin();
}
function showLogin() {
  document.getElementById('login-screen').style.display = 'block';
  document.getElementById('admin-shell').style.display = 'none';
}
function showDashboard() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('admin-shell').style.display = 'flex';
  loadProductsTable();
  loadOrdersTable();
}
function logout() {
  localStorage.removeItem(SESSION_KEY);
  showLogin();
}

function handleLogin(e) {
  e.preventDefault();
  const errEl = document.getElementById('login-error');
  errEl.style.display = 'none';
  const username = document.getElementById('li-user').value.trim();
  const password = document.getElementById('li-pass').value;
  if (username !== ADMIN_USER || password !== ADMIN_PASS) {
    errEl.textContent = 'Incorrect username or password';
    errEl.style.display = 'block';
    return;
  }
  localStorage.setItem(SESSION_KEY, '1');
  showDashboard();
}

/* ---------------- tabs ---------------- */
function switchTab(tab) {
  document.querySelectorAll('.tab-link').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
  ['products', 'orders', 'import'].forEach(t => {
    document.getElementById(`tab-${t}`).style.display = t === tab ? 'block' : 'none';
  });
}

/* ---------------- products ---------------- */
async function loadProductsTable() {
  const products = await getProducts();
  const tbody = document.getElementById('products-table');
  tbody.innerHTML = products.map(p => `
    <tr>
      <td><img class="thumb" src="${(p.images && p.images[0]) || '/img/products/placeholder-1.svg'}"></td>
      <td>${p.name}<div style="color:var(--muted);font-size:11.5px">${p.sku || ''}</div></td>
      <td style="text-transform:capitalize">${p.category}</td>
      <td>${money(p.price)}</td>
      <td>${p.stock}</td>
      <td>
        <button class="rowbtn" onclick='openProductModal(${JSON.stringify(p).replace(/'/g, "&#39;")})'>Edit</button>
        <button class="rowbtn" onclick="deleteProduct('${p.id}')">Delete</button>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px">No products yet.</td></tr>`;
}

function openProductModal(product) {
  document.getElementById('product-modal').classList.add('open');
  document.getElementById('modal-title').textContent = product ? 'Edit Product' : 'Add Product';
  document.getElementById('pf-id').value = product ? product.id : '';
  document.getElementById('pf-name').value = product ? product.name : '';
  document.getElementById('pf-sku').value = product ? product.sku || '' : '';
  document.getElementById('pf-category').value = product ? product.category : 'men';
  document.getElementById('pf-price').value = product ? product.price : '';
  document.getElementById('pf-compare').value = product && product.compareAtPrice ? product.compareAtPrice : '';
  document.getElementById('pf-desc').value = product ? product.description || '' : '';
  document.getElementById('pf-stock').value = product ? product.stock : 0;
  document.getElementById('pf-featured').checked = product ? !!product.featured : false;
  document.getElementById('pf-sale').checked = product ? !!product.sale : false;
  currentImageUrl = product && product.images && product.images[0] ? product.images[0] : '';
  document.getElementById('pf-image-preview').innerHTML = currentImageUrl ? `<img class="thumb" src="${currentImageUrl}">` : '';
  document.getElementById('pf-image').value = '';
}
function closeProductModal() {
  document.getElementById('product-modal').classList.remove('open');
}

function handleImageChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  document.getElementById('pf-image-preview').innerHTML = 'Reading image...';
  const reader = new FileReader();
  reader.onload = () => {
    // No upload server in this static build: the image is embedded directly
    // as a data URL and stored with the product in localStorage.
    currentImageUrl = reader.result;
    document.getElementById('pf-image-preview').innerHTML = `<img class="thumb" src="${currentImageUrl}">`;
  };
  reader.onerror = () => {
    document.getElementById('pf-image-preview').textContent = 'Could not read that image file.';
  };
  reader.readAsDataURL(file);
}

async function handleProductSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('pf-id').value;
  const body = {
    id: id || undefined,
    name: document.getElementById('pf-name').value.trim(),
    sku: document.getElementById('pf-sku').value.trim(),
    category: document.getElementById('pf-category').value,
    price: Number(document.getElementById('pf-price').value),
    compareAtPrice: document.getElementById('pf-compare').value ? Number(document.getElementById('pf-compare').value) : null,
    description: document.getElementById('pf-desc').value.trim(),
    stock: Number(document.getElementById('pf-stock').value),
    featured: document.getElementById('pf-featured').checked,
    sale: document.getElementById('pf-sale').checked,
    images: currentImageUrl ? [currentImageUrl] : []
  };
  try {
    await saveProduct(body);
    closeProductModal();
    loadProductsTable();
  } catch (err) {
    alert(err.message || 'Could not save product');
  }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product? This cannot be undone.')) return;
  try {
    await removeProductFromStore(id);
    loadProductsTable();
  } catch (err) {
    alert('Could not delete product');
  }
}

/* ---------------- orders ---------------- */
async function loadOrdersTable() {
  const orders = getOrders();
  const tbody = document.getElementById('orders-table');
  tbody.innerHTML = orders.map(o => `
    <tr>
      <td>${o.id}</td>
      <td>${o.customer.name}<div style="color:var(--muted);font-size:11.5px">${o.customer.phone}</div></td>
      <td>${money(o.total)}</td>
      <td style="text-transform:capitalize">${o.paymentMethod}</td>
      <td><span class="pill ${o.paymentStatus}">${o.paymentStatus.replace('-', ' ')}</span></td>
      <td>
        <select class="select" onchange="handleOrderStatusChange('${o.id}',this.value)">
          ${['received', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(s => `<option value="${s}" ${o.orderStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px">No orders yet.</td></tr>`;
}
function handleOrderStatusChange(id, orderStatus) {
  updateOrderStatus(id, orderStatus);
}

/* ---------------- CSV import ---------------- */
async function importCsv() {
  const fileInput = document.getElementById('csv-file');
  let csvText = document.getElementById('csv-input').value;
  if (fileInput.files[0]) csvText = await fileInput.files[0].text();

  if (!csvText.trim()) return alert('Paste CSV content or choose a file first.');
  const resultEl = document.getElementById('import-result');
  try {
    const added = await importProductsCsv(csvText);
    resultEl.style.color = 'var(--gold)';
    resultEl.textContent = `Imported ${added} product(s).`;
    loadProductsTable();
  } catch (err) {
    resultEl.style.color = '#b5502f';
    resultEl.textContent = err.message || 'Import failed';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  checkSession();
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('product-form').addEventListener('submit', handleProductSubmit);
  document.getElementById('pf-image').addEventListener('change', handleImageChange);
  document.querySelectorAll('.tab-link').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      switchTab(a.dataset.tab);
    });
  });
});
