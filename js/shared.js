/* Shared across every page: theme toggle + cart engine + header/drawer markup */

const API = ''; // same-origin; change to a full URL if frontend is hosted separately

/* ---------------- theme ---------------- */
function initTheme() {
  const saved = localStorage.getItem('wc_theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (saved === 'dark' || (!saved && prefersDark)) document.body.classList.add('dark');
}
function toggleTheme() {
  document.body.classList.toggle('dark');
  localStorage.setItem('wc_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
}

/* ---------------- money ---------------- */
function money(n) {
  return 'PKR ' + Number(n).toLocaleString();
}

/* ---------------- cart (persisted in localStorage) ---------------- */
const CART_KEY = 'wc_cart';
function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
}
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}
function cartCount() {
  return getCart().reduce((n, i) => n + i.qty, 0);
}
function cartSubtotal() {
  return getCart().reduce((n, i) => n + i.price * i.qty, 0);
}
function addToCart(product, qty = 1) {
  const cart = getCart();
  const existing = cart.find(i => i.id === product.id);
  if (existing) existing.qty += qty;
  else cart.push({ id: product.id, name: product.name, price: product.price, image: (product.images && product.images[0]) || '', qty });
  saveCart(cart);
  renderDrawer();
  showToast(`${product.name} added to cart`);
}
function updateQty(id, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  const next = cart.filter(i => i.qty > 0);
  saveCart(next);
  renderDrawer();
}
function removeFromCart(id) {
  saveCart(getCart().filter(i => i.id !== id));
  renderDrawer();
}
function clearCart() {
  saveCart([]);
  renderDrawer();
}

function updateCartBadge() {
  document.querySelectorAll('[data-cart-count]').forEach(el => el.textContent = cartCount());
}

/* ---------------- toast ---------------- */
let toastTimer;
function showToast(msg) {
  let el = document.getElementById('wc-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'wc-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------------- cart drawer (shared markup, injected once) ---------------- */
function ensureDrawer() {
  if (document.getElementById('wc-drawer')) return;
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.id = 'wc-overlay';
  overlay.onclick = closeDrawer;

  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.id = 'wc-drawer';
  drawer.innerHTML = `
    <div class="drawer-head">
      <h3>Your Bag</h3>
      <button class="iconbtn" onclick="closeDrawer()" aria-label="Close cart">✕</button>
    </div>
    <div class="drawer-body" id="wc-drawer-body"></div>
    <div class="drawer-foot" id="wc-drawer-foot"></div>
  `;
  document.body.appendChild(overlay);
  document.body.appendChild(drawer);
}
function openDrawer() {
  ensureDrawer();
  renderDrawer();
  document.getElementById('wc-overlay').classList.add('open');
  document.getElementById('wc-drawer').classList.add('open');
}
function closeDrawer() {
  document.getElementById('wc-overlay').classList.remove('open');
  document.getElementById('wc-drawer').classList.remove('open');
}
function renderDrawer() {
  const body = document.getElementById('wc-drawer-body');
  const foot = document.getElementById('wc-drawer-foot');
  if (!body) return;
  const cart = getCart();
  if (cart.length === 0) {
    body.innerHTML = `<div class="emptycart">Your bag is empty.<br><br><a class="btn btn-outline" href="/index.html#shop">Browse watches</a></div>`;
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = cart.map(i => `
    <div class="cartline">
      <img src="${i.image || '/img/products/placeholder-1.svg'}" alt="${i.name}">
      <div class="meta">
        <div class="name">${i.name}</div>
        <div style="color:var(--gold);font-size:13px;margin-top:2px">${money(i.price)}</div>
        <div class="qtyrow">
          <button class="qtybtn" onclick="updateQty('${i.id}',-1)">−</button>
          <span>${i.qty}</span>
          <button class="qtybtn" onclick="updateQty('${i.id}',1)">+</button>
        </div>
        <div class="removeline" onclick="removeFromCart('${i.id}')">Remove</div>
      </div>
    </div>
  `).join('');
  const subtotal = cartSubtotal();
  foot.innerHTML = `
    <div class="subrow"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
    <div class="subrow" style="color:var(--muted);font-size:12.5px">Shipping & payment calculated at checkout</div>
    <a class="btn btn-gold btn-block" href="/checkout.html">Checkout</a>
  `;
}

/* ---------------- shared header ---------------- */
function renderHeader(active) {
  const mount = document.getElementById('wc-header');
  if (!mount) return;
  mount.innerHTML = `
    <div class="topstrip">FREE DELIVERY ON ORDERS ABOVE PKR 5,000 · PAKISTAN WIDE</div>
    <header>
      <div class="container nav">
        <a class="logo" href="/index.html"><span class="dot-seal">.</span>WCollections</a>
        <nav class="navlinks">
          <a href="/index.html#shop" class="${active === 'shop' ? 'active' : ''}">Shop</a>
          <a href="/index.html#new">New Arrivals</a>
          <a href="/index.html#collections">Collections</a>
          <a href="/index.html#sale">Sale</a>
        </nav>
        <div class="actions">
          <button class="iconbtn" onclick="toggleTheme()" title="Toggle light/dark">◐</button>
          <button class="iconbtn cartbtn" onclick="openDrawer()" title="Cart">
            🛍<span class="cartbadge" data-cart-count>0</span>
          </button>
          <button class="burger" onclick="document.getElementById('wc-mobilemenu').classList.toggle('open')">☰</button>
        </div>
      </div>
      <div class="mobilemenu" id="wc-mobilemenu">
        <a href="/index.html#shop">Shop</a>
        <a href="/index.html#new">New Arrivals</a>
        <a href="/index.html#collections">Collections</a>
        <a href="/index.html#sale">Sale</a>
      </div>
    </header>
  `;
  ensureDrawer();
  updateCartBadge();
}

/* ---------------- shared footer ---------------- */
function renderFooter() {
  const mount = document.getElementById('wc-footer');
  if (!mount) return;
  mount.innerHTML = `
    <footer>
      <div class="container foot">
        <div>
          <div class="logo" style="margin-bottom:12px"><span class="dot-seal">.</span>WCollections</div>
          <p>Timeless watches. Modern character. Designed to be worn and remembered.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <a href="/index.html#shop">All Watches</a>
          <a href="/index.html#shop">Men</a>
          <a href="/index.html#shop">Women</a>
          <a href="/index.html#sale">Sale</a>
        </div>
        <div>
          <h4>Help</h4>
          <a href="#">Shipping & Returns</a>
          <a href="#">Privacy Policy</a>
          <a href="#">Terms</a>
        </div>
        <div>
          <h4>Contact</h4>
          <a href="https://wa.me/923296961589">WhatsApp</a>
          <a href="mailto:wcollections786@gmail.com">Email</a>
          <a href="https://www.instagram.com/wcollections786/">Instagram</a>
          <a href="https://www.facebook.com/share/1EurcQTnuR/">Facebook</a>
        </div>
      </div>
      <div class="copy">
        <span>© ${new Date().getFullYear()} .WCollections. All rights reserved.</span>
        <span>COD · JazzCash · Easypaisa · Card</span>
      </div>
    </footer>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  updateCartBadge();
});
