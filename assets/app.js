/* Nordic Pottery — store preview logic (cart, grids, product page) */

const CART_KEY = "np_cart_v1";
const money = n => "$" + n.toFixed(2);
const byId = id => PRODUCTS.find(p => p.id === id);
const imgSrc = file => "images/web/" + file + ".webp";

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; } catch (e) { return {}; }
}
function setCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}
function cartCount() {
  const c = getCart();
  return Object.values(c).reduce((a, b) => a + b, 0);
}
function updateCartCount() {
  document.querySelectorAll("[data-cart-count]").forEach(el => {
    const n = cartCount();
    el.textContent = n;
    el.style.display = n ? "flex" : "none";
  });
}
function addToCart(id, qty) {
  const cart = getCart();
  cart[id] = (cart[id] || 0) + (qty || 1);
  setCart(cart);
  toast("Added to bag — " + byId(id).name);
}
function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add("show"));
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- cards ---------- */
function cardHTML(p) {
  return `
  <a class="card" href="product.html?id=${p.id}">
    <div class="card-media">
      <img src="${imgSrc(p.images[0])}" alt="${p.name}" loading="lazy">
      <span class="tag">${p.tag}</span>
    </div>
    <div class="card-body">
      <h3>${p.name}</h3>
      <span class="card-price">${money(p.price)}</span>
    </div>
  </a>`;
}

function renderGrid(target, list) {
  const el = document.querySelector(target);
  if (!el) return;
  el.innerHTML = list.map(cardHTML).join("");
}

/* ---------- shop page ---------- */
function initShop() {
  const grid = document.querySelector("#shop-grid");
  if (!grid) return;
  const params = new URLSearchParams(location.search);
  let active = params.get("cat") || "all";

  const chips = document.querySelector("#filters");
  if (chips) {
    chips.innerHTML = CATEGORIES.map(c =>
      `<button class="chip ${c.id === active ? "active" : ""}" data-cat="${c.id}">${c.label}</button>`
    ).join("");
    chips.addEventListener("click", e => {
      const b = e.target.closest(".chip");
      if (!b) return;
      active = b.dataset.cat;
      chips.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c === b));
      paint();
    });
  }
  function paint() {
    const list = active === "all" ? PRODUCTS : PRODUCTS.filter(p => p.cat === active);
    grid.innerHTML = list.map(cardHTML).join("");
    const count = document.querySelector("#shop-count");
    if (count) count.textContent = list.length + (list.length === 1 ? " piece" : " pieces");
  }
  paint();
}

/* ---------- product page ---------- */
function initProduct() {
  const root = document.querySelector("#pdp");
  if (!root) return;
  const id = new URLSearchParams(location.search).get("id");
  const p = byId(id) || PRODUCTS[0];
  document.title = p.name + " — Nordic Pottery";

  document.querySelector("#pdp-cat").textContent = (CATEGORIES.find(c => c.id === p.cat) || {}).label || "";
  document.querySelector("#pdp-name").textContent = p.name;
  document.querySelector("#pdp-price").textContent = money(p.price);
  document.querySelector("#pdp-desc").innerHTML = p.desc.map(t => `<p>${t}</p>`).join("");
  document.querySelector("#pdp-details").innerHTML = "<ul>" + p.details.map(d => `<li>${d}</li>`).join("") + "</ul>";

  const main = document.querySelector("#gallery-main");
  const thumbs = document.querySelector("#thumbs");
  main.src = imgSrc(p.images[0]);
  main.alt = p.name;
  thumbs.innerHTML = p.images.map((f, i) =>
    `<button class="thumb ${i === 0 ? "active" : ""}" data-src="${imgSrc(f)}"><img src="${imgSrc(f)}" alt="${p.name} view ${i + 1}" loading="lazy"></button>`
  ).join("");
  thumbs.addEventListener("click", e => {
    const b = e.target.closest(".thumb");
    if (!b) return;
    main.src = b.dataset.src;
    thumbs.querySelectorAll(".thumb").forEach(t => t.classList.toggle("active", t === b));
  });

  let qty = 1;
  const qtyInput = document.querySelector("#qty");
  document.querySelector("#qty-plus").addEventListener("click", () => { qty++; qtyInput.value = qty; });
  document.querySelector("#qty-minus").addEventListener("click", () => { qty = Math.max(1, qty - 1); qtyInput.value = qty; });
  document.querySelector("#add").addEventListener("click", () => addToCart(p.id, qty));

  document.querySelectorAll(".acc-btn").forEach(btn => {
    btn.addEventListener("click", () => btn.parentElement.classList.toggle("open"));
  });

  const related = PRODUCTS.filter(x => x.id !== p.id && x.cat === p.cat).slice(0, 3);
  const fallback = PRODUCTS.filter(x => x.id !== p.id).slice(0, 3);
  renderGrid("#related", related.length ? related : fallback);
}

/* ---------- cart page ---------- */
function initCart() {
  const root = document.querySelector("#cart-root");
  if (!root) return;
  paint();

  function paint() {
    const cart = getCart();
    const ids = Object.keys(cart);
    if (!ids.length) {
      root.innerHTML = `<div class="empty">
        <h2>Your bag is empty</h2>
        <p>Every piece is made by hand in the studio in Falköping.</p>
        <p style="margin-top:24px"><a class="btn" href="shop.html">Shop the collection</a></p>
      </div>`;
      return;
    }
    let subtotal = 0;
    const rows = ids.map(id => {
      const p = byId(id);
      const q = cart[id];
      subtotal += p.price * q;
      return `<div class="cart-row">
        <img src="${imgSrc(p.images[0])}" alt="${p.name}">
        <div>
          <h3><a href="product.html?id=${p.id}">${p.name}</a></h3>
          <div class="meta">${money(p.price)} · ${p.tag}</div>
          <div class="qty" style="width:fit-content;margin-top:10px">
            <button data-dec="${id}">−</button><input value="${q}" readonly><button data-inc="${id}">+</button>
          </div>
          <button class="rm" data-rm="${id}">Remove</button>
        </div>
        <div style="font-size:15px">${money(p.price * q)}</div>
      </div>`;
    }).join("");

    root.innerHTML = `
      <div class="cart-layout">
        <div>
          <h1 style="font-size:clamp(26px,2.6vw,34px);margin-bottom:10px">Your bag</h1>
          <p style="color:var(--muted);margin:0 0 10px">${cartCount()} ${cartCount() === 1 ? "piece" : "pieces"} · shipping is free</p>
          ${rows}
        </div>
        <aside>
          <div class="summary">
            <h2>Order summary</h2>
            <div class="sum-line"><span>Subtotal</span><span>${money(subtotal)}</span></div>
            <div class="sum-line"><span>Shipping</span><span>Free</span></div>
            <div class="sum-line total"><span>Total</span><span>${money(subtotal)}</span></div>
          </div>
          <form id="order-form" style="margin-top:26px">
            <h2 style="font-family:var(--head);font-size:15px;letter-spacing:.14em;margin-bottom:18px">Delivery details</h2>
            <div class="form-field"><label for="f-name">Full name</label><input id="f-name" required></div>
            <div class="form-field"><label for="f-email">Email</label><input id="f-email" type="email" required></div>
            <div class="form-field"><label for="f-addr">Address</label><input id="f-addr" required></div>
            <div class="form-row">
              <div class="form-field"><label for="f-city">City</label><input id="f-city" required></div>
              <div class="form-field"><label for="f-zip">Postcode</label><input id="f-zip" required></div>
            </div>
            <div class="form-field"><label for="f-country">Country</label><input id="f-country" required></div>
            <div class="form-field"><label for="f-note">Notes for the studio</label><textarea id="f-note" rows="3"></textarea></div>
            <button class="btn block" type="submit">Place order</button>
            <p class="notice">Preview build: this form is not connected to a payment provider or to the studio. Nothing is charged and no order is sent.</p>
          </form>
        </aside>
      </div>`;

    root.querySelectorAll("[data-inc]").forEach(b => b.onclick = () => {
      const c = getCart(); c[b.dataset.inc]++; setCart(c); paint();
    });
    root.querySelectorAll("[data-dec]").forEach(b => b.onclick = () => {
      const c = getCart(); const k = b.dataset.dec;
      c[k]--; if (c[k] <= 0) delete c[k]; setCart(c); paint();
    });
    root.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => {
      const c = getCart(); delete c[b.dataset.rm]; setCart(c); paint();
    });
    const form = root.querySelector("#order-form");
    form.onsubmit = e => {
      e.preventDefault();
      form.innerHTML = `<div class="confirm">
        <h3>Thank you, ${form.querySelector("#f-name").value.split(" ")[0] || "friend"}.</h3>
        <p style="color:var(--muted);font-size:14px;margin:0">This is a preview store, so no order was placed and no payment was taken. In the live shop this step would send the order to the studio and confirm it by email.</p>
      </div>`;
    };
  }
}

/* ---------- shared ---------- */
document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  const menu = document.querySelector(".menu-btn");
  const nav = document.querySelector(".nav");
  if (menu && nav) menu.onclick = () => nav.classList.toggle("open");
  renderGrid("#featured", PRODUCTS.slice(0, 4));
  initShop();
  initProduct();
  initCart();
});
