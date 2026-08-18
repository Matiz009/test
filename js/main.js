let ALL_PRODUCTS = [];
let state = { filter: 'all', sort: 'default', search: '' };

async function loadProducts() {
  try {
    ALL_PRODUCTS = await getProducts();
  } catch (err) {
    document.getElementById('wc-products').innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        Couldn't load products. Make sure products.json was uploaded
        alongside this page, then refresh.
      </div>`;
    return;
  }
  applyFiltersAndRender();
}

function applyFiltersAndRender() {
  let list = [...ALL_PRODUCTS];

  if (state.filter === 'men' || state.filter === 'women') {
    list = list.filter(p => p.category === state.filter);
  } else if (state.filter === 'sale') {
    list = list.filter(p => p.sale || p.compareAtPrice);
  }

  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }

  if (state.sort === 'price_low') list.sort((a, b) => a.price - b.price);
  if (state.sort === 'price_high') list.sort((a, b) => b.price - a.price);
  if (state.sort === 'newest') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  renderProducts(list);
}

function renderProducts(list) {
  const mount = document.getElementById('wc-products');
  if (list.length === 0) {
    mount.innerHTML = `<div class="empty-state" style="grid-column:1/-1">No watches match those filters yet. Try clearing the search or picking a different category.</div>`;
    return;
  }
  mount.innerHTML = list.map(p => `
    <article class="product">
      ${p.sale || p.compareAtPrice ? '<span class="badge">Sale</span>' : ''}
      <a href="#" class="pic" onclick="return false" aria-label="${p.name}">
        <img src="${(p.images && p.images[0]) || '/img/products/placeholder-1.svg'}" alt="${p.name}" loading="lazy">
      </a>
      <div class="info">
        <div class="pbrand">${p.brand || '.WCollections'}</div>
        <div class="pname">${p.name}</div>
        <div class="price-row">
          ${p.compareAtPrice ? `<span class="old">${money(p.compareAtPrice)}</span>` : ''}
          <span class="price">${money(p.price)}</span>
        </div>
        ${p.stock === 0 ? '<div class="stockflag">Out of stock</div>' : ''}
        <button class="btn btn-outline btn-block" ${p.stock === 0 ? 'disabled' : ''}
          onclick='addToCart(${JSON.stringify({ id: p.id, name: p.name, price: p.price, images: p.images })})'>
          ${p.stock === 0 ? 'Notify Me' : 'Add to Cart'}
        </button>
      </div>
    </article>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  loadProducts();

  document.getElementById('wc-filters').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('#wc-filters .chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    state.filter = btn.dataset.filter;
    applyFiltersAndRender();
  });

  document.querySelectorAll('.cat[data-cat]').forEach(el => {
    el.addEventListener('click', e => {
      const cat = el.dataset.cat;
      const target = cat === 'all' ? 'all' : cat;
      document.querySelectorAll('#wc-filters .chip').forEach(c => c.classList.toggle('active', c.dataset.filter === target));
      state.filter = target;
    });
  });

  document.getElementById('wc-sort').addEventListener('change', e => {
    state.sort = e.target.value;
    applyFiltersAndRender();
  });

  let searchDebounce;
  document.getElementById('wc-search').addEventListener('input', e => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      state.search = e.target.value;
      applyFiltersAndRender();
    }, 200);
  });

  renderHeader('shop');
  renderFooter();
});
