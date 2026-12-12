const $ = (selector) => document.querySelector(selector);
let inventory = [];

async function request(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
      signal: AbortSignal.timeout(15000)
    });
    const data = await response.json().catch(error => {
      if (error.name === "TimeoutError") throw error;
      return {};
    });
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new Error("The server took too long to respond. Please try again.");
    }
    throw error;
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function carIllustration() {
  return `<svg viewBox="0 0 280 120" aria-hidden="true"><path d="M25 77 42 48q5-9 18-12l48-10q14-3 25 5l37 25 53 5q14 2 20 13l10 20H18z" fill="#86a99b"/><path d="m55 46 55-12q10-2 17 4l24 19H43z" fill="#dce9e2"/><path d="m137 39 35 21 65 5-46-8-34-22z" fill="#dce9e2"/><circle cx="70" cy="92" r="17" fill="#263b38"/><circle cx="70" cy="92" r="8" fill="#e5eee8"/><circle cx="205" cy="92" r="17" fill="#263b38"/><circle cx="205" cy="92" r="8" fill="#e5eee8"/></svg>`;
}

function carCard(car) {
  return `<article class="car-card">
    <div class="car-visual">${carIllustration()}<span class="car-year">${escapeHTML(car.year)}</span>
      <button class="favorite-button ${car.favorite ? "active" : ""}" data-favorite="${car._id}" aria-label="${car.favorite ? "Remove from" : "Add to"} favorites">${car.favorite ? "♥" : "♡"}</button>
    </div>
    <div class="car-content">
      <div class="car-title-row"><h3 class="car-title">${escapeHTML(car.make)} ${escapeHTML(car.model)}</h3><span class="car-condition">${escapeHTML(car.condition)}</span></div>
      <div class="car-price">${Number(car.price).toLocaleString("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0})}</div>
      <div class="car-meta"><span>◷ ${Number(car.mileage).toLocaleString()} miles</span><span>▣ ${escapeHTML(car.year)} model</span></div>
      <p class="car-description">${escapeHTML(car.description || "No additional description provided.")}</p>
      <div class="card-footer"><small>Added ${new Date(car.createdAt).toLocaleDateString()}</small><button class="delete-button" data-delete="${car._id}">Remove listing</button></div>
    </div>
  </article>`;
}

function renderCars(cars, target, emptyText) {
  $(target).innerHTML = cars.length ? cars.map(carCard).join("") : `<div class="empty-state">${emptyText}</div>`;
}

async function loadInventory(search = "") {
  const grid = $("#car-grid");
  grid.innerHTML = '<div class="empty-state">Loading listings...</div>';
  try {
    inventory = await request(`/api/cars${search ? `?search=${encodeURIComponent(search)}` : ""}`);
    renderCars(inventory, "#car-grid", "No listings found. Try another search or add the first car.");
  } catch (error) {
    grid.innerHTML = `<div class="empty-state">${escapeHTML(error.message)} Check your database connection.</div>`;
  }
}

async function loadFavorites() {
  try {
    const favorites = await request("/api/cars/favorites");
    renderCars(favorites, "#saved-grid", "No saved cars yet. Use the heart icon on a listing to add one here.");
  } catch (error) {
    $("#saved-grid").innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
  }
}

async function loadMakes() {
  const select = $("#make");
  try {
    const makes = await request("/api/vehicles/makes?type=car");
    select.innerHTML = '<option value="">Choose a make</option>' + makes.map(make => `<option value="${escapeHTML(make)}">${escapeHTML(make)}</option>`).join("");
  } catch {
    select.innerHTML = '<option value="">API unavailable — type make below</option>';
    select.outerHTML = '<label>Make *<input id="make" name="make" placeholder="e.g. Toyota" required maxlength="60"></label>';
  }
}

async function loadModels() {
  const make = $("#make").value;
  const year = document.querySelector('[name="year"]').value;
  if (!make) return;
  try {
    const models = await request(`/api/vehicles/models?make=${encodeURIComponent(make)}&year=${encodeURIComponent(year)}`);
    $("#model-options").innerHTML = models.map(model => `<option value="${escapeHTML(model)}"></option>`).join("");
  } catch { }
}

$("#search-button").addEventListener("click", () => loadInventory($("#search-input").value.trim()));
$("#search-input").addEventListener("keydown", event => {
  if (event.key === "Enter") loadInventory($("#search-input").value.trim());
});
$("#sort-select").addEventListener("change", event => {
  const sorted = [...inventory];
  if (event.target.value === "price-low") sorted.sort((a,b) => a.price - b.price);
  if (event.target.value === "price-high") sorted.sort((a,b) => b.price - a.price);
  if (event.target.value === "newest") sorted.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  renderCars(sorted, "#car-grid", "No listings found.");
});
$("#make").addEventListener("change", loadModels);
document.querySelector('[name="year"]').addEventListener("change", loadModels);

document.addEventListener("click", async event => {
  const favoriteButton = event.target.closest("[data-favorite]");
  const deleteButton = event.target.closest("[data-delete]");
  if (favoriteButton) {
    try {
      await request(`/api/cars/${favoriteButton.dataset.favorite}/favorite`, { method: "PATCH" });
      await Promise.all([loadInventory($("#search-input").value.trim()), loadFavorites()]);
    } catch (error) { $("#inventory-message").textContent = error.message; }
  }
  if (deleteButton) {
    if (!confirm("Remove this car listing?")) return;
    try {
      await request(`/api/cars/${deleteButton.dataset.delete}`, { method: "DELETE" });
      await Promise.all([loadInventory($("#search-input").value.trim()), loadFavorites()]);
    } catch (error) { $("#inventory-message").textContent = error.message; }
  }
});

$("#car-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = $("#form-message");
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  submit.textContent = "Publishing...";
  message.textContent = "";
  const formData = new FormData(form);
  const car = Object.fromEntries(formData.entries());
  car.year = Number(car.year);
  car.price = Number(car.price);
  car.mileage = Number(car.mileage);
  try {
    await request("/api/cars", { method: "POST", body: JSON.stringify(car) });
    form.reset();
    message.textContent = "Your listing has been published!";
    await Promise.all([loadInventory(), loadFavorites()]);
    $("#inventory").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    message.textContent = error.message;
  } finally {
    submit.disabled = false;
    submit.innerHTML = 'Publish listing <span>→</span>';
  }
});

Promise.all([loadInventory(), loadFavorites(), loadMakes()]);