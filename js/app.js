const $ = id => document.getElementById(id);
const productForm = $("productForm");
const moveForm = $("moveForm");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const find = id => data.products.find(p => p.id === id);
const isWhole = n => Number.isInteger(n) && n >= 0;

function fill(select, pairs) {
  const old = select.value;
  select.innerHTML = pairs.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
  if (pairs.some(([v]) => v === old)) select.value = old;
}

function card(p, actions) {
  const status = getStatus(p);
  const look = { "Normal": "", "Low stock": "low", "Out of stock": "out" }[status];
  return `<div class="card ${look}"><b>${esc(p.name)}</b><br>${esc(p.category)}<br>
    ${p.qty} ${esc(p.unit)} (minimum ${p.min}). <b>${status}</b>
    ${actions ? `<div class="row"><button data-edit="${esc(p.id)}" class="plain">Edit</button><button data-delete="${esc(p.id)}" class="plain">Delete</button></div>` : ""}</div>`;
}

function render() {
  const all = data.products;
  const count = s => all.filter(p => getStatus(p) === s).length;
  const stats = [["Products", all.length], ["Total stock", all.reduce((sum, p) => sum + p.qty, 0)],
    ["Low stock", count("Low stock")], ["Out of stock", count("Out of stock")]];
  $("stats").innerHTML = stats.map(([t, n]) => `<div class="stat">${t}<b>${n}</b></div>`).join("");
  $("restock").innerHTML = all.filter(p => getStatus(p) !== "Normal").map(p => card(p)).join("") || "<p>Nothing to restock.</p>";

  const categories = data.categories.map(c => [c, c]);
  fill(productForm.elements.category, categories);
  fill($("catFilter"), [["", "All categories"], ...categories]);
  fill(moveForm.elements.productId, all.map(p => [p.id, `${p.name} (${p.qty} ${p.unit})`]));

  const search = $("search").value.toLowerCase();
  const shown = all.filter(p => p.name.toLowerCase().includes(search)
      && (!$("catFilter").value || p.category === $("catFilter").value)
      && (!$("statusFilter").value || getStatus(p) === $("statusFilter").value))
    .sort((a, b) => $("sort").value === "qty" ? a.qty - b.qty : a.name.localeCompare(b.name));
  $("list").innerHTML = shown.map(p => card(p, true)).join("") || "<p>No products to show.</p>";

  $("log").innerHTML = data.history.map(h => `<div class="card"><b>${esc(h.name)}</b><br>
    ${esc(h.type)} of ${h.amount} ${esc(h.unit)}: ${h.before} → ${h.balance}<br>
    ${esc(h.reason)} ${esc(h.supplier)} ${esc(h.notes)}<br>
    <small>Date: ${esc(h.date)}. Recorded ${esc(new Date(h.time).toLocaleString())}</small></div>`).join("") || "<p>No stock movements yet.</p>";
}

function openForm(p) {
  productForm.reset();
  const f = productForm.elements;
  f.id.value = p ? p.id : "";
  if (p) for (const key of ["name", "category", "sku", "unit", "qty", "min", "cost", "price", "notes"]) f[key].value = p[key] ?? "";
  f.qty.disabled = !!p; // quantity changes only through the Stock tab
  productForm.hidden = false;
  productForm.scrollIntoView();
}

$("addBtn").onclick = () => openForm();
$("cancelBtn").onclick = () => productForm.hidden = true;

productForm.onsubmit = event => {
  event.preventDefault();
  const { id, qty, ...fields } = Object.fromEntries(new FormData(productForm));
  fields.name = fields.name.trim();
  fields.min = Number(fields.min);
  if (!fields.name) return alert("Enter a product name.");
  if (id) {
    Object.assign(find(id), fields);
    saveData();
  } else {
    const p = { id: newId(), ...fields, qty: 0 };
    data.products.push(p);
    recordMove(p, "Stock-In", Number(qty), "Opening stock");
  }
  productForm.hidden = true;
  render();
};

$("list").onclick = event => {
  const { edit, delete: remove } = event.target.dataset;
  if (edit) openForm(find(edit));
  if (remove && confirm("Delete this product? Its history will be kept.")) {
    const p = find(remove);
    recordMove(p, "Stock-Out", p.qty, "Product deleted");
    data.products = data.products.filter(x => x !== p);
    saveData();
    productForm.hidden = true;
    render();
  }
};

function setupMove() {
  const action = moveForm.elements.action.value;
  const reasons = action === "in" ? ["Purchase", "Delivery", "Other"]
    : ["Sold or used", "Damaged", "Expired", "Personal use", "Missing", "Adjustment"];
  fill(moveForm.elements.reason, reasons.map(r => [r, r]));
  $("reasonBox").hidden = action === "count";
  $("supplierBox").hidden = action !== "in";
  $("qtyLabel").textContent = action === "count" ? "Actual number on hand" : "Quantity";
}
moveForm.elements.action.onchange = setupMove;

moveForm.onsubmit = event => {
  event.preventDefault();
  const f = Object.fromEntries(new FormData(moveForm));
  const p = find(f.productId);
  let amount = Number(f.qty);
  let type = f.action === "in" ? "Stock-In" : "Stock-Out";
  let reason = f.reason;
  if (!p || !isWhole(amount)) return alert("Choose a product and enter a whole number.");
  if (f.action === "count") {
    const difference = amount - p.qty;
    if (difference === 0) return alert("The count matches. Nothing to change.");
    type = difference > 0 ? "Stock-In" : "Stock-Out";
    amount = Math.abs(difference);
    reason = "Shelf count";
  }
  if (amount === 0) return alert("Quantity must be more than zero.");
  if (type === "Stock-Out" && amount > p.qty) return alert(`Only ${p.qty} available.`);
  recordMove(p, type, amount, reason, f.date, f.notes, f.action === "in" ? f.supplier : "");
  moveForm.reset();
  moveForm.elements.date.value = today();
  setupMove();
  render();
  alert("Saved.");
};

$("catForm").onsubmit = event => {
  event.preventDefault();
  const name = event.target.elements.category.value.trim();
  if (name && !data.categories.includes(name)) {
    data.categories.push(name);
    saveData();
    render();
    alert("Category added.");
  }
  event.target.reset();
};

$("backupBtn").onclick = () => download(`inventory-backup-${today()}.json`, JSON.stringify(data), "application/json");
$("restore").onchange = event => {
  if (event.target.files[0]) restoreBackup(event.target.files[0]);
  event.target.value = "";
};
$("csvProducts").onclick = () => downloadCSV("inventory.csv", data.products, ["name", "category", "sku", "unit", "qty", "min", "cost", "price", "notes"]);
$("csvHistory").onclick = () => downloadCSV("history.csv", data.history, ["time", "date", "name", "type", "amount", "before", "balance", "reason", "supplier", "notes"]);

["search", "catFilter", "statusFilter", "sort"].forEach(id => $(id).oninput = render);

document.querySelector("nav").onclick = event => {
  const page = event.target.dataset.page;
  if (!page) return;
  document.querySelectorAll(".page").forEach(s => s.hidden = s.id !== page);
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("active", b === event.target));
  window.scrollTo(0, 0);
};

moveForm.elements.date.value = today();
setupMove();
render();
