// Main application logic for Loop of Love.
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("productGrid");
  const filters = document.getElementById("filters");
  const cartBtn = document.getElementById("cartBtn");
  const cartDrawer = document.getElementById("cartDrawer");
  const overlay = document.getElementById("overlay");
  const closeCart = document.getElementById("closeCart");
  const cartItems = document.getElementById("cartItems");
  const cartTotal = document.getElementById("cartTotal");
  const cartCount = document.getElementById("cartCount");
  const clearBtn = document.getElementById("clearCart");
  const checkoutBtn = document.getElementById("checkoutBtn");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const contactForm = document.getElementById("contactForm");
  const formMsg = document.getElementById("formMsg");
  const toast = document.getElementById("toast");
  const cover = document.getElementById("cover");

  document.getElementById("year").textContent = new Date().getFullYear();

  // Load products from the backend (falls back to built-in data)
  await loadCatalog();

  // Build the category filter buttons from the category list
  function renderFilters() {
    filters.innerHTML = `<button class="filter-btn active" data-filter="all">All</button>` +
      CATEGORIES.map(c =>
        `<button class="filter-btn" data-filter="${c.id}">${c.label}</button>`).join("");
  }

  // Remember the selected size and colour for each product card
  const selections = {};
  PRODUCTS.forEach(p => {
    selections[p.id] = { size: "Medium", color: COLORS[0].name };
  });

  // ---- Toast ----
  let toastTimer;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  // Build the product photo. If the image fails to load, fall back to the emoji.
  function productPhoto(p, className) {
    if (!p.image) return `<div class="${className}" style="background:${p.background}">${p.emoji}</div>`;
    return `<div class="${className}" style="background:${p.background}">
      <img src="${p.image}" alt="${p.name}" loading="lazy"
        onerror="this.parentNode.classList.add('fallback'); this.remove();">
      <span class="fallback-emoji">${p.emoji}</span>
    </div>`;
  }

  // ---- Product rendering ----
  function renderProducts(category = "all") {
    const list = category === "all"
      ? PRODUCTS
      : PRODUCTS.filter(p => p.category === category);

    if (list.length === 0) {
      grid.innerHTML = '<p class="empty">No products in this category yet.</p>';
      return;
    }

    grid.innerHTML = list.map(p => {
      const sel = selections[p.id] || { size: "Medium", color: COLORS[0].name };
      selections[p.id] = sel;
      const sizeButtons = SIZES.map(s => `
        <button class="opt-btn ${sel.size === s ? "active" : ""}"
          data-product="${p.id}" data-size="${s}">${s}</button>`).join("");

      const colorSwatches = COLORS.map(c => `
        <button class="swatch ${sel.color === c.name ? "active" : ""}"
          style="background:${c.hex}"
          title="${c.name}" aria-label="${c.name}"
          data-product="${p.id}" data-color="${c.name}"></button>`).join("");

      return `
        <article class="product-card">
          ${productPhoto(p, "product-img")}
          <div class="product-body">
            <h3>${p.name}</h3>
            <p>${p.description}</p>

            <div>
              <span class="option-label">Size</span>
              <div class="options">${sizeButtons}</div>
            </div>

            <div>
              <span class="option-label">Colour: <span data-colorname="${p.id}">${sel.color}</span></span>
              <div class="options">${colorSwatches}</div>
            </div>

            <div class="product-foot">
              <span class="price">$${Number(p.price).toFixed(2)}</span>
              <button class="btn btn-primary btn-small" data-add="${p.id}">Add to cart</button>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  // Category filter buttons
  filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    filters.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderProducts(btn.dataset.filter);
  });

  // Size, colour and add-to-cart buttons (event delegation)
  grid.addEventListener("click", (e) => {
    const sizeBtn = e.target.closest("[data-size]");
    const colorBtn = e.target.closest("[data-color]");
    const addBtn = e.target.closest("[data-add]");

    if (sizeBtn) {
      const id = Number(sizeBtn.dataset.product);
      selections[id].size = sizeBtn.dataset.size;
      updateCardOptions(id);
    }

    if (colorBtn) {
      const id = Number(colorBtn.dataset.product);
      selections[id].color = colorBtn.dataset.color;
      updateCardOptions(id);
    }

    if (addBtn) {
      const id = Number(addBtn.dataset.add);
      const product = PRODUCTS.find(p => p.id === id);
      const sel = selections[id];
      Cart.add(id, sel.size, sel.color);
      updateCartUI();
      showToast(`Added "${product.name}" (${sel.size}, ${sel.color}) to your cart 🧶`);
    }
  });

  // Update the highlighted size/colour on one card without re-rendering the grid
  function updateCardOptions(id) {
    const card = grid.querySelector(`[data-size][data-product="${id}"]`)?.closest(".product-card");
    if (!card) return;
    const sel = selections[id];
    card.querySelectorAll("[data-size]").forEach(b =>
      b.classList.toggle("active", b.dataset.size === sel.size));
    card.querySelectorAll("[data-color]").forEach(b =>
      b.classList.toggle("active", b.dataset.color === sel.color));
    card.querySelector(`[data-colorname="${id}"]`).textContent = sel.color;
  }

  // ---- Cart UI ----
  function renderCart() {
    const items = Cart.load();
    if (items.length === 0) {
      cartItems.innerHTML = '<li class="cart-empty">Your cart is empty.<br>Let\'s find something cozy 🧶</li>';
      return;
    }

    cartItems.innerHTML = items.map((item, index) => {
      const p = PRODUCTS.find(prod => prod.id === item.id);
      if (!p) return "";
      return `
        <li class="cart-item">
          ${productPhoto(p, "cart-thumb")}
          <div class="info">
            <strong>${p.name}</strong><br>
            <small>${item.size} · ${item.color} · $${Number(p.price).toFixed(2)}</small>
            <div class="qty">
              <button data-dec="${index}" aria-label="Decrease">−</button>
              <span>${item.qty}</span>
              <button data-inc="${index}" aria-label="Increase">+</button>
            </div>
          </div>
          <button class="remove-btn" data-remove="${index}" aria-label="Remove">🗑</button>
        </li>`;
    }).join("");
  }

  function updateCartUI() {
    cartCount.textContent = Cart.count();
    cartTotal.textContent = `$${Cart.total().toFixed(2)}`;
    renderCart();
  }

  cartItems.addEventListener("click", (e) => {
    const inc = e.target.closest("[data-inc]");
    const dec = e.target.closest("[data-dec]");
    const rem = e.target.closest("[data-remove]");
    if (inc) Cart.change(Number(inc.dataset.inc), 1);
    if (dec) Cart.change(Number(dec.dataset.dec), -1);
    if (rem) Cart.remove(Number(rem.dataset.remove));
    if (inc || dec || rem) updateCartUI();
  });

  function openCart() {
    cartDrawer.classList.add("open");
    overlay.classList.add("show");
  }
  function closeCartDrawer() {
    cartDrawer.classList.remove("open");
    overlay.classList.remove("show");
  }

  cartBtn.addEventListener("click", openCart);
  closeCart.addEventListener("click", closeCartDrawer);
  overlay.addEventListener("click", closeCartDrawer);

  clearBtn.addEventListener("click", () => {
    Cart.clear();
    updateCartUI();
    showToast("Cart cleared");
  });

  // Checkout: save the order to the database, then clear the cart
  checkoutBtn.addEventListener("click", async () => {
    const items = Cart.load();
    if (items.length === 0) {
      showToast("Your cart is empty");
      return;
    }
    const name = prompt("Your name for the order:");
    if (!name) return;
    const email = prompt("Your email address:");
    if (!email) return;

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, items })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order failed");
      Cart.clear();
      updateCartUI();
      closeCartDrawer();
      showToast(`Thank you! Order ${data.orderCode} has been placed 💌`);
    } catch (err) {
      // Server not running: keep the demo behaviour so the page still works
      Cart.clear();
      updateCartUI();
      closeCartDrawer();
      showToast("Thank you! Your order has been placed 💌 (demo mode)");
    }
  });

  // ---- Mobile menu ----
  menuToggle.addEventListener("click", () => mainNav.classList.toggle("open"));
  mainNav.querySelectorAll("a").forEach(link =>
    link.addEventListener("click", () => mainNav.classList.remove("open")));

  // ---- Cover: fade away when the user scrolls past it ----
  window.addEventListener("scroll", () => {
    const hidden = window.scrollY > window.innerHeight * 0.6;
    cover.style.opacity = hidden ? "0.2" : "1";
  }, { passive: true });

  // ---- Contact form validation ----
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !emailOk || !message) {
      formMsg.textContent = "Please fill in all fields with a valid email.";
      formMsg.classList.add("error");
      return;
    }

    formMsg.classList.remove("error");
    formMsg.textContent = `Thanks ${name}! We'll reply to ${email} soon 🧶`;
    contactForm.reset();
  });

  // Initial render
  renderFilters();
  renderProducts("all");
  updateCartUI();
});