let todaySales = [];

const materialPrices = {
  "MIX": 7500, "3/4": 6300, "M.SAND": 12000, "Quarry Dust": 7500,
  "ABC": 7500, "Chip": 7500, "6x9": 0, "6x4": 0
};

// Elements
const materialEl = document.getElementById("material");
const quantityEl = document.getElementById("quantity");
const priceEl = document.getElementById("price");
const creditEl = document.getElementById("credit");

// Auto-calc price
function calculatePrice() {
  let qty = parseFloat(quantityEl.value) || 0;
  let mat = materialEl.value;
  if (!mat) { priceEl.value = ""; return; }
  let basePrice = materialPrices[mat] || 0;
  if (creditEl.checked) { priceEl.value = 0; return; }
  priceEl.value = Math.round(qty * basePrice / 10) * 10;
}
materialEl.addEventListener("change", calculatePrice);
quantityEl.addEventListener("input", calculatePrice);
creditEl.addEventListener("change", calculatePrice);

// Fetch sales
async function fetchSales() {
  try {
    const res = await fetch("/sales");
    return await res.json();
  } catch { return []; }
}

// Add Sale
document.getElementById("addSaleBtn").addEventListener("click", async () => {
  const lorry_no = document.getElementById("lorry_no").value.trim().toUpperCase();
  const material = materialEl.value;
  const quantity = parseFloat(quantityEl.value);
  const price = parseInt(priceEl.value);
  const date = new Date().toLocaleDateString();

  if (!lorry_no || !material || !quantity) { 
    alert("Fill all fields"); 
    return; 
  }

  const newSale = { lorry_no, material, quantity, price, date };

  const res = await fetch("/addSale", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(newSale)
  });
  const result = await res.json();
  if(result.success) {
    todaySales.push({...newSale, id: Date.now()});
    updateTodaySales();
    updateDashboard();
    document.getElementById("lorry_no").value = "";
    quantityEl.value = "";
    priceEl.value = "";
    materialEl.value = "";
    creditEl.checked = false;
  } else alert("Failed to add sale!");
});

// Update Today Sales
function updateTodaySales() {
  const tbody = document.querySelector("#todaySales tbody");
  tbody.innerHTML = "";
  todaySales.forEach(s => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${s.lorry_no}</td>
      <td>${s.material}</td>
      <td>${s.quantity.toFixed(2)}</td>
      <td>${s.price}</td>
      <td>${s.date}</td>
      <td><button class="deleteBtn">❌</button></td>
    `;
    row.querySelector(".deleteBtn").onclick = async () => {
      const res = await fetch("/deleteSale/" + s.id, { method:"DELETE" });
      const result = await res.json();
      if(result.success) {
        todaySales = todaySales.filter(x => x.id !== s.id);
        updateTodaySales();
        updateDashboard();
      } else alert("Failed to delete sale!");
    };
    tbody.appendChild(row);
  });
}

// Update Dashboard
function updateDashboard() {
  const dashboard = document.getElementById("dashboardCards");
  dashboard.innerHTML = "";
  const summary = {};
  let totalQty = 0, totalSales = 0;

  todaySales.forEach(s => {
    if(!summary[s.material]) summary[s.material] = { qty:0, total:0 };
    summary[s.material].qty += s.quantity;
    summary[s.material].total += s.price;
    totalQty += s.quantity;
    totalSales += s.price;
  });

  for(const mat in summary){
    const card = document.createElement("div");
    card.classList.add("dashboard-card");
    card.innerHTML = `
      <h3>${mat}</h3>
      <p>Qty: ${summary[mat].qty.toFixed(2)} Cubes </p>
      <p>Total: Rs. ${summary[mat].total}</p>
    `;
    dashboard.appendChild(card);
  }

  document.getElementById("totalQty").textContent = totalQty.toFixed(2) + " Cubes";
  document.getElementById("totalSales").textContent = "Rs. " + totalSales;
}

// Search
document.getElementById("searchBox").addEventListener("input", async () => {
  const query = document.getElementById("searchBox").value.trim().toUpperCase();
  const tbody = document.querySelector("#searchResults tbody");
  tbody.innerHTML = "";
  if (!query) return;

  const sales = await fetchSales();
  const filtered = sales.filter(s => s.lorry_no.toUpperCase().includes(query));

  if (!filtered.length) {
    tbody.innerHTML = "<tr><td colspan='5'>No matching lorry</td></tr>";
    return;
  }

  // Latest entry per material
  const latestMap = {};
  filtered.forEach(s => {
    const key = s.lorry_no+"||"+s.material;
    if (!latestMap[key] || new Date(s.date) > new Date(latestMap[key].date)) {
      latestMap[key] = s;
    }
  });
  Object.values(latestMap).forEach(s => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${s.lorry_no}</td>
      <td>${s.material}</td>
      <td>${s.quantity.toFixed(2)}</td>
      <td>${s.price}</td>
      <td>${s.date}</td>
    `;
    row.ondblclick = async () => {
      const newEntry = {...s, id: Date.now(), date:new Date().toLocaleDateString()};
      const res = await fetch("/addSale", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(newEntry)
      });
      const result = await res.json();
      if(result.success) {
        todaySales.push(newEntry);
        updateTodaySales();
        updateDashboard();
      } else alert("Failed to add sale!");
    };
    tbody.appendChild(row);
  });
});

// Load today’s sales
(async function loadTodaySales() {
  const allSales = await fetchSales();
  const today = new Date().toLocaleDateString();
  todaySales = allSales.filter(s => s.date === today);
  updateTodaySales();
  updateDashboard();
})();
