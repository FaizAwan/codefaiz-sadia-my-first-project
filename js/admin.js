// Super Admin panel. Talks to the Node.js/Express backend API.
// The site must be served by the server (npm start) for this to work.
const API = "";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const loginScreen = $("loginScreen");
  const dashboard = $("dashboard");
  const toast = $("toast");
  let toastTimer;
  let categoriesCache = [];

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  // Fetch wrapper: sends cookies, sends JSON, and gives readable error messages
  async function api(path, options = {}) {
    const opts = { credentials: "same-origin", ...options };
    if (opts.body && !(opts.body instanceof FormData)) {
      opts.headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
      opts.body = JSON.stringify(opts.body);
    }

    let res;
    try {
      res = await fetch(API + path, opts);
    } catch (err) {
      throw new Error("Cannot reach the server. Make sure 'npm start' is running and open the site at http://localhost:3000.");
    }

    // Read the body as text first, so a non-JSON response (HTML error page) does not crash
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch (e) {
      data = { error: "Server returned an unexpected response (HTTP " + res.status + ")." };
    }

    if (res.status === 401) {
      showLogin();
      throw new Error(data.error || "Please log in again.");
    }
    if (!res.ok) throw new Error(data.error || ("Request failed (HTTP " + res.status + ")."));
    return data;
  }

  function money(n) { return "$" + Number(n).toFixed(2); }
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  // Show an error inside a tab without breaking the page
  function tabError(el, err, colspan) {
    el.innerHTML = `<tr><td colspan="${colspan}" class="form-msg error">⚠ ${escapeHtml(err.message)}</td></tr>`;
  }

  // ---- Login / logout ----
  function showLogin() {
    dashboard.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  }

  async function showDashboard() {
    loginScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
    await refreshCategories();
    loadOverview();
  }

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("loginMsg").textContent = "";
    try {
      await api("/api/admin/login", {
        method: "POST",
        body: { username: $("loginUser").value.trim(), password: $("loginPass").value }
      });
      $("loginPass").value = "";
      showDashboard();
    } catch (err) {
      $("loginMsg").textContent = err.message;
    }
  });

  $("logoutBtn").addEventListener("click", async () => {
    await api("/api/admin/logout", { method: "POST" }).catch(() => {});
    showLogin();
  });

  // ---- Tabs ----
  const titles = {
    overview: "Overview",
    orders: "Sales Orders",
    products: "Products",
    media: "Media Library",
    categories: "Categories",
    teachers: "Teachers"
  };
  const loaders = {
    overview: () => loadOverview(),
    orders: () => loadOrders(),
    products: () => loadProducts(),
    media: () => loadMedia(),
    categories: () => loadCategories(),
    teachers: () => loadTeachers()
  };

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab").forEach(t =>
        t.classList.toggle("hidden", t.id !== `tab-${tab}`));
      $("pageTitle").textContent = titles[tab];
      loaders[tab]();
    });
  });

  // ---- Overview ----
  async function loadOverview() {
    try {
      const s = await api("/api/admin/stats");
      $("stats").innerHTML = `
        <div class="stat-card"><div class="label">Total products</div><div class="value">${s.products}</div></div>
        <div class="stat-card"><div class="label">Sales orders</div><div class="value">${s.orders}</div></div>
        <div class="stat-card"><div class="label">Revenue</div><div class="value">${money(s.revenue)}</div></div>
        <div class="stat-card"><div class="label">Categories</div><div class="value">${s.categories}</div></div>`;
      $("categoryBars").innerHTML = s.byCategory.map(c => {
        const pct = s.products ? Math.round((c.count / s.products) * 100) : 0;
        return `
          <div class="bar-row">
            <span>${escapeHtml(c.label)}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            <strong>${c.count}</strong>
          </div>`;
      }).join("") || '<p class="muted">No categories yet.</p>';
    } catch (err) { showToast(err.message); }
  }

  // ---- Sales orders ----
  const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];

  async function loadOrders() {
    try {
      const orders = await api("/api/admin/orders");
      $("orderRows").innerHTML = orders.map(o => `
        <tr>
          <td><strong>${escapeHtml(o.order_code)}</strong></td>
          <td>${new Date(o.created_at).toLocaleString()}</td>
          <td>${escapeHtml(o.customer_name)}<br><small class="muted">${escapeHtml(o.customer_email)}</small></td>
          <td><ul class="order-items">${o.items.map(i =>
            `<li>${i.quantity} × ${escapeHtml(i.product_name)} (${escapeHtml(i.size)}, ${escapeHtml(i.color)})</li>`
          ).join("")}</ul></td>
          <td><strong>${money(o.total)}</strong></td>
          <td>
            <span class="status status-${o.status}">${o.status}</span><br>
            <select class="status-select" data-order="${o.id}">
              ${STATUSES.map(s => `<option value="${s}" ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </td>
        </tr>`).join("") ||
        '<tr><td colspan="6" class="muted">No sales orders yet.</td></tr>';
    } catch (err) { tabError($("orderRows"), err, 6); }
  }

  $("orderRows").addEventListener("change", async (e) => {
    const sel = e.target.closest(".status-select");
    if (!sel) return;
    try {
      await api(`/api/admin/orders/${sel.dataset.order}/status`, {
        method: "PUT", body: { status: sel.value }
      });
      showToast("Order status updated");
      loadOrders();
    } catch (err) { showToast(err.message); }
  });

  $("refreshOrders").addEventListener("click", () => {
    loadOrders();
    showToast("Orders refreshed");
  });

  // ---- Media library ----
  async function loadMedia() {
    try {
      const items = await api("/api/admin/upload");
      $("mediaGrid").innerHTML = items.map(m => `
        <figure class="media-item">
          <img src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name)}" loading="lazy">
          <figcaption>
            <span class="media-name" title="${escapeHtml(m.name)}">${escapeHtml(m.name)}</span>
            <small class="muted">${formatSize(m.size)}</small>
          </figcaption>
          <div class="media-actions">
            <button class="icon-btn" data-copy="${escapeHtml(m.url)}" title="Copy link">🔗</button>
            <button class="icon-btn" data-media-delete="${escapeHtml(m.name)}" title="Delete">🗑</button>
          </div>
        </figure>`).join("") ||
        '<p class="muted">No images yet. Upload some above.</p>';
    } catch (err) {
      $("mediaGrid").innerHTML = `<p class="form-msg error">⚠ ${escapeHtml(err.message)}</p>`;
    }
  }

  // Upload one or many files with a progress bar
  function uploadFiles(fileList) {
    const files = Array.from(fileList).filter(f => f.type.startsWith("image/"));
    if (files.length === 0) {
      $("mediaMsg").textContent = "Please choose image files only.";
      return;
    }
    const form = new FormData();
    files.slice(0, 10).forEach(f => form.append("image", f));

    const bar = $("uploadProgress");
    const fill = $("progressBar");
    bar.classList.remove("hidden");
    fill.style.width = "0%";
    $("mediaMsg").textContent = "Uploading " + files.length + " image(s)...";

    const xhr = new XMLHttpRequest();
    xhr.open("POST", API + "/api/admin/upload");
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) fill.style.width = Math.round((e.loaded / e.total) * 100) + "%";
    });
    xhr.onload = () => {
      bar.classList.add("hidden");
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch (e) { /* ignore */ }
      if (xhr.status === 401) { showLogin(); return; }
      if (xhr.status >= 200 && xhr.status < 300) {
        $("mediaMsg").textContent = "Uploaded " + data.files.length + " image(s) successfully.";
        showToast("Upload complete");
        loadMedia();
      } else {
        $("mediaMsg").textContent = data.error || "Upload failed.";
      }
    };
    xhr.onerror = () => {
      bar.classList.add("hidden");
      $("mediaMsg").textContent = "Could not reach the server. Is npm start running?";
    };
    xhr.send(form);
  }

  const dropzone = $("dropzone");
  const mediaInput = $("mediaFiles");

  mediaInput.addEventListener("change", () => {
    uploadFiles(mediaInput.files);
    mediaInput.value = "";
  });

  ["dragenter", "dragover"].forEach(evt =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("dragging");
    }));
  ["dragleave", "drop"].forEach(evt =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragging");
    }));
  dropzone.addEventListener("drop", (e) => uploadFiles(e.dataTransfer.files));

  $("refreshMedia").addEventListener("click", () => {
    loadMedia();
    showToast("Media refreshed");
  });

  $("mediaGrid").addEventListener("click", async (e) => {
    const copyBtn = e.target.closest("[data-copy]");
    const delBtn = e.target.closest("[data-media-delete]");
    if (copyBtn) {
      const link = location.origin + copyBtn.dataset.copy;
      try {
        await navigator.clipboard.writeText(link);
        showToast("Image link copied");
      } catch (err) {
        showToast(link);
      }
    }
    if (delBtn && confirm("Delete this image file? Products using it will show the emoji instead.")) {
      try {
        await api(`/api/admin/upload?name=${encodeURIComponent(delBtn.dataset.mediaDelete)}`, { method: "DELETE" });
        showToast("Image deleted");
        loadMedia();
      } catch (err) { showToast(err.message); }
    }
  });

  // ---- Categories ----
  async function refreshCategories() {
    try {
      categoriesCache = await api("/api/admin/categories");
    } catch (err) { categoriesCache = []; }
  }

  async function loadCategories() {
    await refreshCategories();
    $("catList").innerHTML = categoriesCache.map(c => `
      <li>
        <span><strong>${escapeHtml(c.label)}</strong>
          <span class="muted">(${c.productCount} products)</span></span>
        <button class="icon-btn" data-cat-delete="${c.id}" title="Delete">🗑</button>
      </li>`).join("") || '<li class="muted">No categories yet.</li>';
  }

  $("categoryForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const label = $("cName").value.trim();
    if (!label) { $("categoryMsg").textContent = "Please enter a category name."; return; }
    try {
      await api("/api/admin/categories", { method: "POST", body: { label } });
      $("cName").value = "";
      $("categoryMsg").textContent = "";
      showToast("Category added");
      loadCategories();
    } catch (err) { $("categoryMsg").textContent = err.message; }
  });

  $("catList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-cat-delete]");
    if (!btn || !confirm("Delete this category?")) return;
    try {
      await api(`/api/admin/categories/${btn.dataset.catDelete}`, { method: "DELETE" });
      showToast("Category deleted");
      loadCategories();
    } catch (err) { showToast(err.message); }
  });

  // ---- Products ----
  let productsCache = [];

  async function loadProducts() {
    await refreshCategories();
    try {
      productsCache = await api("/api/admin/products");
      $("productRows").innerHTML = productsCache.map(p => `
        <tr>
          <td><div class="thumb" style="background:${escapeHtml(p.background)}">
            ${p.image ? `<img src="${escapeHtml(p.image)}" alt="" onerror="this.remove()">` : ""}
            <span>${escapeHtml(p.emoji)}</span></div></td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td><span class="chip">${escapeHtml(p.categoryLabel)}</span></td>
          <td>${money(p.price)}</td>
          <td><div class="row-actions">
            <button class="icon-btn" data-edit="${p.id}" title="Edit">✏️</button>
            <button class="icon-btn" data-delete="${p.id}" title="Delete">🗑</button>
          </div></td>
        </tr>`).join("") ||
        '<tr><td colspan="5" class="muted">No products yet.</td></tr>';
    } catch (err) { tabError($("productRows"), err, 5); }
  }

  function fillCategorySelect(selectedId) {
    $("pCategory").innerHTML = categoriesCache.map(c =>
      `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml(c.label)}</option>`).join("");
  }

  function setPreview(url) {
    $("pImage").value = url || "";
    $("pPreview").innerHTML = url
      ? `<img src="${escapeHtml(url)}" alt="Preview">`
      : "No image";
  }

  function openProductForm(product = null) {
    $("productMsg").textContent = "";
    $("uploadStatus").textContent = "";
    $("pFile").value = "";
    $("productFormTitle").textContent = product ? "Edit product" : "Add product";
    $("pId").value = product ? product.id : "";
    $("pName").value = product ? product.name : "";
    $("pPrice").value = product ? product.price : "";
    $("pEmoji").value = product ? product.emoji : "🧶";
    $("pDesc").value = product ? (product.description || "") : "";
    fillCategorySelect(product ? product.category_id : (categoriesCache[0] && categoriesCache[0].id));
    setPreview(product ? product.image : "");
    $("productForm").classList.remove("hidden");
    $("productForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeProductForm() {
    $("productForm").classList.add("hidden");
    $("productForm").reset();
    setPreview("");
  }

  $("newProductBtn").addEventListener("click", () => {
    if (categoriesCache.length === 0) { showToast("Add a category first"); return; }
    openProductForm();
  });
  $("cancelProduct").addEventListener("click", closeProductForm);

  $("pFile").addEventListener("change", async () => {
    const file = $("pFile").files[0];
    if (!file) return;
    $("uploadStatus").textContent = "Uploading...";
    const form = new FormData();
    form.append("image", file);
    try {
      const data = await api("/api/admin/upload", { method: "POST", body: form });
      setPreview(data.url);
      $("uploadStatus").textContent = "Image uploaded.";
    } catch (err) {
      $("uploadStatus").textContent = "";
      $("productMsg").textContent = err.message;
    }
  });

  $("productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = {
      name: $("pName").value.trim(),
      price: parseFloat($("pPrice").value),
      category_id: $("pCategory").value,
      emoji: $("pEmoji").value.trim() || "🧶",
      image: $("pImage").value.trim(),
      description: $("pDesc").value.trim()
    };
    if (!body.name || isNaN(body.price) || body.price < 0 || !body.category_id) {
      $("productMsg").textContent = "Please enter a name, a valid price and a category.";
      return;
    }
    const id = $("pId").value;
    try {
      if (id) {
        await api(`/api/admin/products/${id}`, { method: "PUT", body });
        showToast("Product updated");
      } else {
        await api("/api/admin/products", { method: "POST", body });
        showToast("Product added");
      }
      closeProductForm();
      loadProducts();
    } catch (err) { $("productMsg").textContent = err.message; }
  });

  $("productRows").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn = e.target.closest("[data-delete]");
    if (editBtn) {
      const p = productsCache.find(x => x.id === Number(editBtn.dataset.edit));
      if (p) openProductForm(p);
    }
    if (delBtn && confirm("Delete this product?")) {
      try {
        await api(`/api/admin/products/${delBtn.dataset.delete}`, { method: "DELETE" });
        showToast("Product deleted");
        loadProducts();
      } catch (err) { showToast(err.message); }
    }
  });

  // ---- Teachers ----
  let teachersCache = [];

  async function loadTeachers() {
    try {
      teachersCache = await api("/api/admin/teachers");
      $("teacherRows").innerHTML = teachersCache.map(t => `
        <tr>
          <td><strong>${escapeHtml(t.full_name)}</strong></td>
          <td>${escapeHtml(t.email)}</td>
          <td>${escapeHtml(t.phone || "-")}</td>
          <td><span class="chip">${escapeHtml(t.subject)}</span></td>
          <td><span class="status ${t.status === "active" ? "status-delivered" : "status-cancelled"}">${t.status}</span></td>
          <td><div class="row-actions">
            <button class="icon-btn" data-tedit="${t.id}" title="Edit">✏️</button>
            <button class="icon-btn" data-tdelete="${t.id}" title="Delete">🗑</button>
          </div></td>
        </tr>`).join("") ||
        '<tr><td colspan="6" class="muted">No teachers yet.</td></tr>';
    } catch (err) { tabError($("teacherRows"), err, 6); }
  }

  function openTeacherForm(teacher = null) {
    $("teacherMsg").textContent = "";
    $("teacherFormTitle").textContent = teacher ? "Edit teacher" : "Add teacher";
    $("tId").value = teacher ? teacher.id : "";
    $("tName").value = teacher ? teacher.full_name : "";
    $("tEmail").value = teacher ? teacher.email : "";
    $("tPhone").value = teacher ? (teacher.phone || "") : "";
    $("tSubject").value = teacher ? teacher.subject : "Crochet";
    $("tStatus").value = teacher ? teacher.status : "active";
    $("teacherForm").classList.remove("hidden");
    $("teacherForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeTeacherForm() {
    $("teacherForm").classList.add("hidden");
    $("teacherForm").reset();
  }

  $("newTeacherBtn").addEventListener("click", () => openTeacherForm());
  $("cancelTeacher").addEventListener("click", closeTeacherForm);

  $("teacherForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = {
      full_name: $("tName").value.trim(),
      email: $("tEmail").value.trim(),
      phone: $("tPhone").value.trim(),
      subject: $("tSubject").value.trim(),
      status: $("tStatus").value
    };
    const id = $("tId").value;
    try {
      if (id) {
        await api(`/api/admin/teachers/${id}`, { method: "PUT", body });
        showToast("Teacher updated");
      } else {
        await api("/api/admin/teachers", { method: "POST", body });
        showToast("Teacher added");
      }
      closeTeacherForm();
      loadTeachers();
    } catch (err) { $("teacherMsg").textContent = err.message; }
  });

  $("teacherRows").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("[data-tedit]");
    const delBtn = e.target.closest("[data-tdelete]");
    if (editBtn) {
      const t = teachersCache.find(x => x.id === Number(editBtn.dataset.tedit));
      if (t) openTeacherForm(t);
    }
    if (delBtn && confirm("Delete this teacher?")) {
      try {
        await api(`/api/admin/teachers/${delBtn.dataset.tdelete}`, { method: "DELETE" });
        showToast("Teacher deleted");
        loadTeachers();
      } catch (err) { showToast(err.message); }
    }
  });

  // Check if already logged in (session cookie)
  api("/api/admin/me").then(data => {
    if (data.loggedIn) showDashboard();
  }).catch(() => {});
});