const KEY = "sariInventory";
const DEFAULT_CATEGORIES = ["Beverages", "Canned Goods", "Instant Noodles", "Snacks", "Biscuits", "Condiments", "Personal Care", "Household Supplies", "Frozen Goods", "Other"];

function loadData() {
  const empty = { products: [], history: [], categories: DEFAULT_CATEGORIES };
  const saved = localStorage.getItem(KEY);
  if (!saved) return empty;
  try {
    return JSON.parse(saved);
  } catch (error) {
    localStorage.setItem(KEY + "-damaged", saved);
    alert("Saved data could not be read. Please restore your latest backup.");
    return empty;
  }
}

let data = loadData();

function saveData() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (error) {
    alert("Could not save. Check your phone's storage.");
  }
}
