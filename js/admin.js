// Super Admin panel logic for Loop of Love.
// Demo login only. For real security, use a server-side login with hashed passwords.
const ADMIN_USER = "admin";
const ADMIN_PASS = "loveloop123";
const SESSION_KEY = "loopOfLoveAdminSession";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const loginScreen = $("loginScreen");
  const dashboard = $("dashboard");
  const toast = $("toast");
  let toastTimer;

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  // Save the current catalogue to localStorage
  function saveStore() {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      products: PRODUCTS,
      categories: CATEGORIES
    }));
  }

  // ---- Login / logout ----
  function showDashboard() {
    loginScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
    renderAll();
  }

  $("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const user = $("loginUser").value.trim();
    const pass = $("loginPass").value;
    if (user === ADMIN_USER && pass === ADMIN_PASS) {
      sessionStorage.setItem(SESSION_KEY, "1");
      $("loginMsg").textContent = "";
      showDashboard();
    } else {
      $("loginMsg").textContent = "Wrong username or password.";
    }
  });

  $("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    dashboard.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    $("loginPass").value = "";
  });

  // ---- Tabs ----
  const titles = { overview: "Overview", products: "Products", categories: "Categories", settings: "Settings" };
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab").forEach(t =>
        t.classList.toggle("hidden", t.id !== `tab-${tab}`));
      $("pageTitle").textContent = titles[tab];
    });
  });

  // ---- Overview ----
  function renderOverview() {
    const total = PRODUCTS.length;
    const avg = total ? PRODUCTS.reduce((s, p) => s + Number(p.price), 0) / total : 0;
    const value = PRODUCTS.reduce((s, p) => s + Number(p.price), 0);
    $("stats").innerHTML = `
      <div class="stat-card"><div class="label">Total products</div><div class="value">${total}</div></div>
      <div class="stat-card"><div class="label">Categories</div><div class="value">${CATEGORIES.length}</div></div>
      <div class="stat-card"><div class="label">Average price</div><div class="value">$${avg.toFixed(2)}</div></div>
      <div class="stat-card"><div class="label">Catalogue value</div><div class="value">$${value.toFixed(2)}</div></div>`;

    $("categoryBars").innerHTML = CATEGORIES.map(c => {
      const count = PRODUCTS.filter(p => p.category === c.id).length;
      const pct = total ? Math.round((count / total) * 100) : 0;
      return `
        <div class="bar-row">
          <span>${c.label}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <strong>${count}</strong>
        </div>`;
    }).join("") || '<p class="muted">No categories yet.</p>';
  }

  // ---- Products ----
  function categoryLabel(id) {
    const c = CATEGORIES.find(cat => cat.id === id);
    return c ? c.label : id;
  }

  function renderProducts() {
    $("productRows").innerHTML = PRODUCTS.map(p => `
      <tr>
        <td><div class="thumb" style="background:${p.background}">
          ${p.image ? `<img src="${p.image}" alt="" onerror="this.remove()">` : ""}
          <span>${p.emoji}</span></div></td>
        <td><strong>${p.name}</strong></td>
        <td><span class="chip">${categoryLabel(p.category)}</span></td>
        <td>$${Number(p.price).toFixed(2)}</td>
        <td><div class="row-actions">
          <button class="icon-btn" data-edit="${p.id}" title="Edit">✏️</button>
          <button class="icon-btn" data-delete="${p.id}" title="Delete">🗑</button>
        </div></td>
      </tr>`).join("") ||
      '<tr><td colspan="5" class="muted">No products yet.</td></tr>';
  }

  function fillCategorySelect(selected) {
    $("pCategory").innerHTML = CATEGORIES.map(c =>
      `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${c.label}</option>`).join("");
  }

  function openProductForm(product = null) {
    $("productMsg").textContent = "";
    $("productFormTitle").textContent = product ? "Edit product" : "Add product";
    $("pId").value = product ? product.id : "";
    $("pName").value = product ? product.name : "";
    $("pPrice").value = product ? product.price : "";
    $("pEmoji").value = product ? product.emoji : "🧶";
    $("pImage").value = product ? (product.image || "") : "";
    $("pDesc").value = product ? product.description : "";
    fillCategorySelect(product ? product.category : (CATEGORIES[0] && CATEGORIES[0].id));
    $("productForm").classList.remove("hidden");
    $("productForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeProductForm() {
    $("productForm").classList.add("hidden");
    $("productForm").reset();
  }

  $("newProductBtn").addEventListener("click", () => {
    if (CATEGORIES.length === 0) {
      showToast("Add a category first");
      return;
    }
    openProductForm();
  });
  $("cancelProduct").addEventListener("click", closeProductForm);

  $("productForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("pName").value.trim();
    const price = parseFloat($("pPrice").value);
    const category = $("pCategory").value;
    const description = $("pDesc").value.trim();
    const image = $("pImage").value.trim();
    const emoji = $("pEmoji").value.trim() || "🧶";

    if (!name || isNaN(price) || price < 0 || !category) {
      $("productMsg").textContent = "Please enter a name, a valid price and a category.";
      return;
    }

    const id = $("pId").value;
    if (id) {
      const p = PRODUCTS.find(prod => prod.id === Number(id));
      Object.assign(p, { name, price, category, description, image, emoji });
      showToast("Product updated");
    } else {
      const newId = PRODUCTS.reduce((max, p) => Math.max(max, p.id), 0) + 1;
      PRODUCTS.push({
        id: newId, name, price, category, description, image, emoji,
        background: "#dbeeff"
      });
      showToast("Product added");
    }

    saveStore();
    closeProductForm();
    renderAll();
  });

  $("productRows").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn = e.target.closest("[data-delete]");
    if (editBtn) {
      const p = PRODUCTS.find(prod => prod.id === Number(editBtn.dataset.edit));
      if (p) openProductForm(p);
    }
    if (delBtn) {
      const id = Number(delBtn.dataset.delete);
      if (!confirm("Delete this product?")) return;
      const idx = PRODUCTS.findIndex(p => p.id === id);
      if (idx > -1) PRODUCTS.splice(idx, 1);
      saveStore();
      renderAll();
      showToast("Product deleted");
    }
  });

  // ---- Categories ----
  function renderCategories() {
    $("catList").innerHTML = CATEGORIES.map(c => {
      const count = PRODUCTS.filter(p => p.category === c.id).length;
      return `
        <li>
          <span><strong>${c.label}</strong> <span class="muted">(${count} products)</span></span>
          <button class="icon-btn" data-cat-delete="${c.id}" title="Delete">🗑</button>
        </li>`;
    }).join("") || '<li class="muted">No categories yet.</li>';
  }

  function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30);
  }

  $("categoryForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const label = $("cName").value.trim();
    if (!label) {
      $("categoryMsg").textContent = "Please enter a category name.";
      return;
    }
    let id = slugify(label) || "cat" + Date.now();
    if (CATEGORIES.some(c => c.id === id)) id += Date.now().toString().slice(-4);
    CATEGORIES.push({ id, label });
    saveStore();
    $("cName").value = "";
    $("categoryMsg").textContent = "";
    renderAll();
    showToast("Category added");
  });

  $("catList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat-delete]");
    if (!btn) return;
    const id = btn.dataset.catDelete;
    const used = PRODUCTS.filter(p => p.category === id).length;
    if (used > 0) {
      showToast(`Cannot delete: ${used} product(s) use this category`);
      return;
    }
    if (!confirm("Delete this category?")) return;
    const idx = CATEGORIES.findIndex(c => c.id === id);
    if (idx > -1) CATEGORIES.splice(idx, 1);
    saveStore();
    renderAll();
    showToast("Category deleted");
  });

  // ---- Settings ----
  $("exportBtn").addEventListener("click", () => {
    const data = JSON.stringify({ products: PRODUCTS, categories: CATEGORIES }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "loop-of-love-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("resetBtn").addEventListener("click", () => {
    if (!confirm("Reset all products and categories to the defaults?")) return;
    localStorage.removeItem(STORE_KEY);
    location.reload();
  });

  // Re-render everything from the current data
  function renderAll() {
    renderOverview();
    renderProducts();
    renderCategories();
  }

  // Keep the admin logged in for the browser session
  if (sessionStorage.getItem(SESSION_KEY) === "1") showDashboard();
});