/* ==========================================================================
   .WCollections — static data layer
   ==========================================================================
   This file replaces the old Node/Express backend (server.js + routes/*).
   There is no server anymore:
     - Products load from /products.json (the site's original catalog).
     - Any changes made in the Admin Panel (add/edit/delete/CSV import) are
       saved as an "override" copy of the catalog in the browser's
       localStorage, so the demo admin panel still works with no backend.
     - Orders placed at checkout are stored in localStorage too.
   NOTE: Because everything lives in localStorage, data is per-browser only.
   It is not shared between visitors and is not a real database — this is
   fine for a static demo/showcase, but for a real store you'd want to wire
   these same function names back up to a real backend/API later.
   ========================================================================== */

const PRODUCTS_OVERRIDE_KEY = 'wc_products_override';
const ORDERS_KEY = 'wc_orders';

let _baseProductsPromise = null;

function fetchBaseProducts() {
  if (!_baseProductsPromise) {
    _baseProductsPromise = fetch('/products.json').then(res => {
      if (!res.ok) throw new Error('Failed to load products.json');
      return res.json();
    });
  }
  return _baseProductsPromise;
}

function getOverride() {
  try {
    const raw = localStorage.getItem(PRODUCTS_OVERRIDE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function setOverride(list) {
  localStorage.setItem(PRODUCTS_OVERRIDE_KEY, JSON.stringify(list));
}

/* ---------------- products ---------------- */
async function getProducts() {
  const override = getOverride();
  if (override) return override;
  return fetchBaseProducts();
}

async function getProduct(id) {
  const list = await getProducts();
  return list.find(p => p.id === id) || null;
}

function genId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(16).slice(2, 6)}`;
}

async function saveProduct(input) {
  const list = await getProducts();
  const copy = [...list];
  if (input.id) {
    const idx = copy.findIndex(p => p.id === input.id);
    if (idx === -1) throw new Error('Product not found');
    copy[idx] = { ...copy[idx], ...input };
    setOverride(copy);
    return copy[idx];
  }
  const product = {
    id: genId('wc'),
    sku: input.sku || '',
    name: input.name,
    brand: input.brand || '.WCollections',
    category: input.category || 'men',
    price: Number(input.price),
    compareAtPrice: input.compareAtPrice ? Number(input.compareAtPrice) : null,
    description: input.description || '',
    images: input.images || [],
    stock: input.stock != null ? Number(input.stock) : 0,
    featured: !!input.featured,
    sale: !!input.sale,
    createdAt: new Date().toISOString()
  };
  copy.unshift(product);
  setOverride(copy);
  return product;
}

async function removeProductFromStore(id) {
  const list = await getProducts();
  const next = list.filter(p => p.id !== id);
  if (next.length === list.length) throw new Error('Product not found');
  setOverride(next);
}

async function importProductsCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  const header = lines.shift().split(',').map(h => h.trim());
  const list = await getProducts();
  const copy = [...list];
  let added = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const cells = line.split(',').map(c => c.trim());
    const row = {};
    header.forEach((h, i) => (row[h] = cells[i]));
    if (!row.name || !row.price) continue;
    copy.unshift({
      id: genId('wc'),
      sku: row.sku || '',
      name: row.name,
      brand: row.brand || '.WCollections',
      category: row.category || 'men',
      price: Number(row.price),
      compareAtPrice: row.compareAtPrice ? Number(row.compareAtPrice) : null,
      description: row.description || '',
      images: [],
      stock: row.stock ? Number(row.stock) : 0,
      featured: row.featured === 'true',
      sale: row.sale === 'true',
      createdAt: new Date().toISOString()
    });
    added++;
  }
  setOverride(copy);
  return added;
}

/* ---------------- orders (stored locally, no backend) ---------------- */
function getOrders() {
  try { return JSON.parse(localStorage.getItem(ORDERS_KEY)) || []; } catch (e) { return []; }
}
function saveOrders(list) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
}
function createOrder({ customer, items, paymentMethod }) {
  if (!customer || !customer.name || !customer.phone || !customer.address) {
    throw new Error('Customer name, phone and address are required');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Cart is empty');
  }
  if (!['cod', 'jazzcash', 'easypaisa', 'card'].includes(paymentMethod)) {
    throw new Error('Invalid payment method');
  }
  const subtotal = items.reduce((n, i) => n + Number(i.price) * Number(i.qty), 0);
  const shipping = subtotal >= 5000 ? 0 : 250;
  const total = subtotal + shipping;
  const order = {
    id: 'ORD-' + Math.random().toString(16).slice(2, 10).toUpperCase(),
    customer,
    items,
    subtotal,
    shipping,
    total,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'pending-cod' : 'pending-payment',
    orderStatus: 'received',
    createdAt: new Date().toISOString()
  };
  const orders = getOrders();
  orders.unshift(order);
  saveOrders(orders);
  return order;
}
function getOrderById(id) {
  return getOrders().find(o => o.id === id) || null;
}
function updateOrderStatus(id, orderStatus) {
  const orders = getOrders();
  const idx = orders.findIndex(o => o.id === id);
  if (idx === -1) throw new Error('Order not found');
  orders[idx].orderStatus = orderStatus;
  saveOrders(orders);
  return orders[idx];
}
