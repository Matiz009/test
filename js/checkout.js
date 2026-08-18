function renderSummary() {
  const cart = getCart();
  const lines = document.getElementById('summary-lines');
  if (cart.length === 0) {
    lines.innerHTML = `<p style="color:var(--muted);font-size:13.5px">Your bag is empty. <a href="/index.html#shop" style="color:var(--gold)">Go shop</a></p>`;
    document.getElementById('place-order-btn').disabled = true;
  } else {
    lines.innerHTML = cart.map(i => `
      <div class="summary-line"><span>${i.name} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>
    `).join('');
  }
  const subtotal = cartSubtotal();
  const shipping = cart.length === 0 ? 0 : (subtotal >= 5000 ? 0 : 250);
  document.getElementById('sum-subtotal').textContent = money(subtotal);
  document.getElementById('sum-shipping').textContent = shipping === 0 ? 'Free' : money(shipping);
  document.getElementById('sum-total').textContent = money(subtotal + shipping);
}

function showCheckoutError(msg) {
  const el = document.getElementById('checkout-error');
  el.textContent = msg;
  el.style.display = 'block';
}

async function placeOrder(e) {
  e.preventDefault();
  const cart = getCart();
  if (cart.length === 0) return;

  const btn = document.getElementById('place-order-btn');
  btn.disabled = true;
  btn.textContent = 'Placing order...';

  const payload = {
    customer: {
      name: document.getElementById('cf-name').value.trim(),
      phone: document.getElementById('cf-phone').value.trim(),
      email: document.getElementById('cf-email').value.trim(),
      address: `${document.getElementById('cf-address').value.trim()}, ${document.getElementById('cf-city').value.trim()} ${document.getElementById('cf-zip').value.trim()}`.trim()
    },
    items: cart,
    paymentMethod: document.querySelector('input[name="pm"]:checked').value
  };

  try {
    // No backend on this static build: the order is created and stored
    // locally (localStorage) via data-store.js. Real card/JazzCash/Easypaisa
    // gateways require a server, so this demo marks non-COD orders as
    // "pending-payment" and lets the success page explain that.
    const order = createOrder(payload);
    clearCart();
    window.location.href = `order-success.html?orderId=${order.id}`;
  } catch (err) {
    showCheckoutError(err.message || 'Could not place order');
    btn.disabled = false;
    btn.textContent = 'Place Order';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderHeader('checkout');
  renderFooter();
  renderSummary();

  document.querySelectorAll('.paymethod input').forEach(input => {
    input.addEventListener('change', () => {
      document.querySelectorAll('.paymethod').forEach(l => l.classList.remove('active'));
      input.closest('.paymethod').classList.add('active');
    });
  });

  document.getElementById('checkout-form').addEventListener('submit', placeOrder);
});
