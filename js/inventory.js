const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => new Date().toLocaleDateString("en-CA");

function getStatus(p) {
  if (p.qty === 0) return "Out of stock";
  return p.qty <= p.min ? "Low stock" : "Normal";
}

// The only place where a quantity changes, so every change is logged.
function recordMove(p, type, amount, reason, date, notes, supplier) {
  const before = p.qty;
  p.qty = type === "Stock-In" ? before + amount : before - amount;
  data.history.unshift({
    id: newId(), time: new Date().toISOString(), date: date || today(),
    productId: p.id, name: p.name, unit: p.unit, type, amount,
    before, balance: p.qty, reason, supplier: supplier || "", notes: notes || ""
  });
  saveData();
}
