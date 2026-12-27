import {transact} from "../businessStore.mjs";
import { useLabels } from "../useLabels";
import { useState } from "react";

import {
  Coffee,
  Plus,
  Search,
  Pencil,
  Archive,
  Clock,
  Gift,
  X,
  Utensils,
} from "lucide-react";

import {
  cafeCategories,
  emptyMenuItem,
  getMenuItems,
  saveMenuItems,
} from "./cafeMenuData";

import { getIngredients, ingredientUnits, convertIngredientQuantity } from "./cafeInventoryData";
import "./CafeMenu.css";

export default function CafeMenu({ shop, telugu }) {
  const t = useLabels();

  const [items, setItems] = useState(() =>
    getMenuItems(shop.id)
  );

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyMenuItem });
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const [recipeItem, setRecipeItem] = useState(null);
  const [recipeRows, setRecipeRows] = useState([]);
  const [recipeError, setRecipeError] = useState("");
  const ingredients = getIngredients(shop.id).filter(item => !item.archived);

  function recipeCost(rows, stock = ingredients) {
    return rows.reduce((sum, row) => {
      const ingredient = stock.find(i => i.id === row.ingredientId);
      if (!ingredient || !(Number(row.quantity) > 0)) throw new Error(t("Select an active ingredient and positive quantity."));
      const quantity = convertIngredientQuantity(row.quantity, row.unit, ingredient.unit);
      const cost = Number(ingredient.costPrice);
      if (!Number.isFinite(cost) || cost < 0 || quantity <= 0) throw new Error(t("Invalid ingredient cost or quantity."));
      return sum + quantity * cost;
    }, 0);
  }

  function openRecipe(item) {
    setRecipeItem(item);
    setRecipeRows((item.recipe || []).map(row => ({ ...row, rowId: crypto.randomUUID() })));
    setRecipeError("");
  }

  function updateRecipeRow(rowId, patch) {
    setRecipeRows(rows => rows.map(row => row.rowId === rowId ? { ...row, ...patch } : row));
    setRecipeError("");
  }

  async function saveRecipe(event) {
    event.preventDefault();
    try {
      const latest = getMenuItems(shop.id);
      const target = latest.find(item => item.id === recipeItem.id && !item.archived);
      if (!target) throw new Error(t("Menu item no longer exists."));
      const stock = getIngredients(shop.id).filter(item => !item.archived);
      if (new Set(recipeRows.map(row => row.ingredientId)).size !== recipeRows.length) throw new Error(t("Use each ingredient only once."));
      const cost = recipeCost(recipeRows, stock);
      if (!Number.isFinite(cost)) throw new Error(t("Invalid recipe cost."));
      const recipe = recipeRows.map(({ingredientId, quantity, unit}) => ({ingredientId, quantity: Number(quantity), unit}));
      const updated = latest.map(item => item.id === target.id ? { ...item, recipe, updatedAt: new Date().toISOString() } : item);
      await transact(shop.id,()=>saveMenuItems(shop.id, updated));
      setItems(updated);
      setRecipeItem(null);
      setMessage(t("Recipe saved.", "రెసిపీ సేవ్ అయింది."));
    } catch (error) { setRecipeError(error.message); }
  }

  function previewCost(rows) {
    try { return rows.length ? recipeCost(rows) : null; } catch { return null; }
  }
  const draftCost = previewCost(recipeRows);

  const activeItems = items.filter(
    (item) => !item.archived
  );

  const availableItems = activeItems.filter(
    (item) => item.available
  );

  const rewardItems = activeItems.filter(
    (item) =>
      item.available &&
      item.rewardEligible &&
      item.category === "Fresh Juice"
  );

  const filteredItems = activeItems.filter((item) => {
    const matchesSearch =
      `${item.name} ${item.teluguName}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" ||
      item.category === category;

    return matchesSearch && matchesCategory;
  });

  function updateField(event) {
    const { name, value, type, checked } =
      event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "category" &&
      value !== "Fresh Juice"
        ? { rewardEligible: false }
        : {}),
    }));
  }

  function openAddForm() {
    setForm({ ...emptyMenuItem });
    setEditingId(null);
    setMessage("");
    setShowForm(true);
  }

  function editItem(item) {
    setForm({ ...item });
    setEditingId(item.id);
    setMessage("");
    setShowForm(true);
  }

  async function persistItems(updatedItems) {
    try {
      await transact(shop.id,()=>saveMenuItems(shop.id, updatedItems));
      setItems(updatedItems);
      return true;
    } catch {
      setMessage(
        t(
          "Unable to save menu items.",
          "మెనూ సేవ్ కాలేదు."
        )
      );
      return false;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const price = Number(form.price);
    const costPrice = Number(form.costPrice);
    const preparationTime = Number(
      form.preparationTime
    );

    if (
      !form.name.trim() ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(costPrice) ||
      costPrice < 0 ||
      !Number.isInteger(preparationTime) ||
      preparationTime < 0
    ) {
      setMessage(
        t(
          "Please enter valid menu item details.",
          "సరైన వివరాలను నమోదు చేయండి."
        )
      );
      return;
    }

    const menuItem = {
      ...form,
      id: editingId || crypto.randomUUID(),
      shopId: shop.id,
      name: form.name.trim(),
      teluguName: form.teluguName.trim(),
      price,
      costPrice,
      preparationTime,
      rewardEligible:
        form.category === "Fresh Juice" &&
        form.rewardEligible,
      updatedAt: new Date().toISOString(),
    };

    const updatedItems = editingId
      ? items.map((item) =>
          item.id === editingId ? menuItem : item
        )
      : [...items, menuItem];

    if (await persistItems(updatedItems)) {
      setShowForm(false);

      setMessage(
        editingId
          ? t(
              "Menu item updated successfully.",
              "మెనూ ఐటమ్ అప్‌డేట్ అయింది."
            )
          : t(
              "Menu item added successfully.",
              "మెనూ ఐటమ్ జోడించబడింది."
            )
      );
    }
  }

  async function toggleAvailability(item) {
    const updatedItems = items.map((current) =>
      current.id === item.id
        ? {
            ...current,
            available: !current.available,
            updatedAt: new Date().toISOString(),
          }
        : current
    );

    if (await persistItems(updatedItems)) {
      setMessage(
        t(
          "Availability updated.",
          "లభ్యత అప్‌డేట్ అయింది."
        )
      );
    }
  }

  async function archiveItem(id) {
    const confirmed = window.confirm(
      t(
        "Archive this menu item?",
        "ఈ మెనూ ఐటమ్‌ను తొలగించాలా?"
      )
    );

    if (!confirmed) return;

    const updatedItems = items.map((item) =>
      item.id === id
        ? {
            ...item,
            archived: true,
            available: false,
            updatedAt: new Date().toISOString(),
          }
        : item
    );

    if (await persistItems(updatedItems)) {
      setMessage(
        t(
          "Menu item archived.",
          "మెనూ ఐటమ్ ఆర్కైవ్ అయింది."
        )
      );
    }
  }

  return (
    <div className="cafe-menu-page">

      <div className="cafe-menu-heading">

        <div>
          <p className="eyebrow">{t("CAFE WORKSPACE")}</p>

          <h1>
            {t("Menu Management", "మెనూ నిర్వహణ")}
          </h1>

          <p className="muted">
            {t(
              "Manage your food, beverages and prices.",
              "ఆహారం, పానీయాలు మరియు ధరలను నిర్వహించండి."
            )}
          </p>
        </div>

        <button
          className="cafe-add-button"
          onClick={openAddForm}
        >
          <Plus size={20} />
          {t("Add Menu Item", "మెనూ ఐటమ్ జోడించండి")}
        </button>

      </div>

      {/* Statistics */}

      <div className="cafe-menu-stats">

        <article className="cafe-stat-card">
          <Utensils size={24} />

          <p>
            {t("Total Menu Items", "మొత్తం ఐటమ్స్")}
          </p>

          <h2>{activeItems.length}</h2>
        </article>

        <article className="cafe-stat-card">
          <Coffee size={24} />

          <p>
            {t("Available Items", "అందుబాటులో ఉన్నవి")}
          </p>

          <h2>{availableItems.length}</h2>
        </article>

        <article className="cafe-stat-card">
          <Gift size={24} />

          <p>
            {t("Reward Items", "రివార్డ్ ఐటమ్స్")}
          </p>

          <h2>{rewardItems.length}</h2>
        </article>

      </div>

      {message && !showForm && (
        <div className="cafe-menu-message" role="status">
          {message}
        </div>
      )}

      {/* Search and category filter */}

      <div className="cafe-menu-filters">

        <div className="cafe-menu-search">

          <Search size={20} />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(
              "Search menu items...",
              "మెనూ ఐటమ్స్ వెతకండి..."
            )}
          />

        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label={t("Category", "వర్గం")}
        >
          <option value="All">
            {t("All Categories", "అన్ని వర్గాలు")}
          </option>

          {cafeCategories.map((item) => (
            <option key={item} value={item}>{t(item)}</option>
          ))}
        </select>

      </div>

      {/* Empty state */}

      {filteredItems.length === 0 && (
        <div className="cafe-menu-empty">

          <Coffee size={48} />

          <h3>
            {activeItems.length === 0
              ? t(
                  "Your menu is empty",
                  "మీ మెనూ ఖాళీగా ఉంది"
                )
              : t(
                  "No matching items",
                  "ఐటమ్స్ కనుగొనబడలేదు"
                )}
          </h3>

          {activeItems.length === 0 && (
            <button
              className="cafe-add-button"
              onClick={openAddForm}
            >
              <Plus size={18} />
              {t(
                "Add First Item",
                "మొదటి ఐటమ్ జోడించండి"
              )}
            </button>
          )}

        </div>
      )}

      {/* Menu cards */}

      <div className="cafe-menu-grid">

        {filteredItems.map((item) => (
          <article
            className="cafe-menu-card"
            key={item.id}
          >

            <div className="cafe-menu-card-top">

              <div className="cafe-menu-icon">
                <Coffee size={26} />
              </div>

              <span
                className={`cafe-availability ${
                  item.available
                    ? "available"
                    : "unavailable"
                }`}
              >
                {item.available
                  ? t("Available", "అందుబాటులో ఉంది")
                  : t("Unavailable", "అందుబాటులో లేదు")}
              </span>

            </div>

            <h3>
              {telugu
                ? item.teluguName || item.name
                : item.name}
            </h3>

            <p className="cafe-category">
              {t(item.category)}
            </p>

            <div className="cafe-menu-price">
              ₹{item.price.toFixed(2)}
            </div>

            <div className="cafe-menu-details">

              <span>
                {t("Cost", "కొనుగోలు ధర")}: ₹
                {item.costPrice.toFixed(2)}
              </span>

              <span>
                <Clock size={15} />
                {item.preparationTime}{" "}
                {t("min", "నిమి")}
              </span>

            </div>

            {item.description && (
              <p className="cafe-menu-description">
                {item.description}
              </p>
            )}

            {item.rewardEligible && (
              <div className="cafe-reward-badge">
                <Gift size={16} />
                {t(
                  "Free Juice Eligible",
                  "ఉచిత జ్యూస్‌కు అర్హత"
                )}
              </div>
            )}

            <button
              className="cafe-toggle-button"
              onClick={() => toggleAvailability(item)}
            >
              {item.available
                ? t(
                    "Mark Unavailable",
                    "అందుబాటులో లేదని మార్చండి"
                  )
                : t(
                    "Mark Available",
                    "అందుబాటులో ఉందని మార్చండి"
                  )}
            </button>

            <p className="muted">{item.recipe?.length ? `${t("Recipe ingredients", "రెసిపీ పదార్థాలు")}: ${item.recipe.length}` : t("No recipe configured", "రెసిపీ లేదు")}</p>
            {previewCost(item.recipe || []) !== null && <p>{t("Ingredient cost", "పదార్థాల ఖర్చు")}: ₹{previewCost(item.recipe).toFixed(2)} · {t("Estimated margin", "అంచనా మార్జిన్")}: ₹{(Number(item.price) - previewCost(item.recipe)).toFixed(2)}</p>}
            <button className="cafe-toggle-button" onClick={() => openRecipe(item)}>{t("Configure Recipe", "రెసిపీ మార్చండి")}</button>
            <div className="cafe-menu-actions">

              <button onClick={() => editItem(item)}>
                <Pencil size={16} />
                {t("Edit", "మార్చండి")}
              </button>

              <button onClick={() => archiveItem(item.id)}>
                <Archive size={16} />
                {t("Archive", "ఆర్కైవ్")}
              </button>

            </div>

          </article>
        ))}

      </div>

      {recipeItem && (
        <div className="cafe-modal-overlay">
          <section className="cafe-modal" role="dialog" aria-modal="true" aria-labelledby="recipe-title" style={{maxHeight:"90vh",overflowY:"auto"}}>
            <div className="cafe-modal-header">
              <h2 id="recipe-title">{t("Recipe", "రెసిపీ")}: {recipeItem.name}</h2>
              <button type="button" aria-label={t("Close")} onClick={() => setRecipeItem(null)}><X size={22}/></button>
            </div>
            <form className="cafe-menu-form" onSubmit={saveRecipe}>
              <p className="cafe-form-full muted">{t("Enter ingredients for one serving. Ingredient cost excludes labour and overhead.", "ఒక సర్వింగ్ కోసం పదార్థాలు నమోదు చేయండి.")}</p>
              {!ingredients.length && <p className="cafe-form-full">{t("Add ingredients in Inventory first.", "ముందుగా ఇన్వెంటరీలో పదార్థాలు జోడించండి.")}</p>}
              {recipeRows.map(row => (
                <div key={row.rowId} className="cafe-form-full" style={{display:"grid",gap:8,border:"1px solid #ddd",borderRadius:12,padding:12}}>
                  <label>{t("Ingredient", "పదార్థం")}
                    <select required value={row.ingredientId} onChange={e => { const ingredient = ingredients.find(i => i.id === e.target.value); updateRecipeRow(row.rowId, {ingredientId:e.target.value,unit:ingredient?.unit || "g"}); }}>
                      <option value="">{t("Select ingredient", "పదార్థం ఎంచుకోండి")}</option>
                      {row.ingredientId && !ingredients.some(i => i.id === row.ingredientId) && <option value={row.ingredientId}>{t("Unavailable ingredient", "పదార్థం అందుబాటులో లేదు")}</option>}
                      {ingredients.map(i => <option key={i.id} value={i.id}>{telugu ? i.teluguName || i.name : i.name} ({i.unit})</option>)}
                    </select>
                  </label>
                  <label>{t("Quantity", "పరిమాణం")}<input required type="number" min="0.000001" step="any" value={row.quantity} onChange={e => updateRecipeRow(row.rowId,{quantity:e.target.value})}/></label>
                  <label>{t("Unit", "యూనిట్")}<select value={row.unit} onChange={e => updateRecipeRow(row.rowId,{unit:e.target.value})}>{ingredientUnits.map(unit => <option key={unit} value={unit}>{t(unit)}</option>)}</select></label>
                  <button type="button" className="cafe-cancel-button" onClick={() => setRecipeRows(rows => rows.filter(r => r.rowId !== row.rowId))}>{t("Remove ingredient", "పదార్థం తొలగించండి")}</button>
                </div>
              ))}
              <button type="button" className="cafe-add-button cafe-form-full" disabled={!ingredients.length} onClick={() => setRecipeRows(rows => [...rows,{rowId:crypto.randomUUID(),ingredientId:"",quantity:"",unit:"g"}])}><Plus size={18}/>{t("Add Ingredient", "పదార్థం జోడించండి")}</button>
              <div className="cafe-form-full">
                <p>{t("Ingredient cost", "పదార్థాల ఖర్చు")}: {draftCost === null ? "—" : `₹${draftCost.toFixed(2)}`}</p>
                <p>{t("Estimated margin", "అంచనా మార్జిన్")}: {draftCost === null ? "—" : `₹${(Number(recipeItem.price)-draftCost).toFixed(2)}`}</p>
                {recipeError && <p role="alert">{recipeError}</p>}
              </div>
              <div className="cafe-modal-actions"><button type="button" className="cafe-cancel-button" onClick={() => setRecipeItem(null)}>{t("Cancel", "రద్దు")}</button><button type="submit" className="cafe-add-button">{t("Save Recipe", "రెసిపీ సేవ్ చేయండి")}</button></div>
            </form>
          </section>
        </div>
      )}
      {/* Add / Edit modal */}

      {showForm && (
        <div className="cafe-modal-overlay">

          <section
            className="cafe-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cafe-modal-title"
          >

            <div className="cafe-modal-header">

              <h2 id="cafe-modal-title">
                {editingId
                  ? t("Edit Menu Item", "ఐటమ్ మార్చండి")
                  : t("Add Menu Item", "ఐటమ్ జోడించండి")}
              </h2>

              <button
                type="button"
                aria-label={t("Close")}
                onClick={() => setShowForm(false)}
              >
                <X size={22} />
              </button>

            </div>

            {message && (
              <div
                className="cafe-menu-message"
                role="status"
              >
                {message}
              </div>
            )}

            <form
              className="cafe-menu-form"
              onSubmit={handleSubmit}
            >

              <label>
                {t("Item Name", "ఐటమ్ పేరు")} *

                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder={t("Mango Juice")}
                  required
                />
              </label>

              <label>
                {t("Telugu Name", "తెలుగు పేరు")}

                <input
                  name="teluguName"
                  value={form.teluguName}
                  onChange={updateField}
                  placeholder="మామిడి జ్యూస్"
                />
              </label>

              <label>
                {t("Category", "వర్గం")}

                <select
                  name="category"
                  value={form.category}
                  onChange={updateField}
                >
                  {cafeCategories.map((item) => (
                    <option key={item} value={item}>{t(item)}</option>
                  ))}
                </select>
              </label>

              <label>
                {t("Selling Price (₹)", "అమ్మకం ధర (₹)")} *

                <input
                  type="number"
                  name="price"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                {t("Cost Price (₹)", "తయారీ ఖర్చు (₹)")} *

                <input
                  type="number"
                  name="costPrice"
                  min="0"
                  step="0.01"
                  value={form.costPrice}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                {t(
                  "Preparation Time (min)",
                  "తయారీ సమయం (నిమిషాలు)"
                )} *

                <input
                  type="number"
                  name="preparationTime"
                  min="0"
                  step="1"
                  value={form.preparationTime}
                  onChange={updateField}
                  required
                />
              </label>

              <label className="cafe-form-full">
                {t("Description", "వివరణ")}

                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  rows={3}
                />
              </label>

              <label className="cafe-checkbox">

                <input
                  type="checkbox"
                  name="available"
                  checked={form.available}
                  onChange={updateField}
                />

                {t(
                  "Available for orders",
                  "ఆర్డర్లకు అందుబాటులో ఉంది"
                )}

              </label>

              {form.category === "Fresh Juice" && (
                <label className="cafe-checkbox">

                  <input
                    type="checkbox"
                    name="rewardEligible"
                    checked={form.rewardEligible}
                    onChange={updateField}
                  />

                  {t(
                    "Eligible for free juice reward",
                    "ఉచిత జ్యూస్ రివార్డ్‌కు అర్హత"
                  )}

                </label>
              )}

              <div className="cafe-modal-actions">

                <button
                  type="button"
                  className="cafe-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  {t("Cancel", "రద్దు")}
                </button>

                <button
                  type="submit"
                  className="cafe-add-button"
                >
                  {editingId
                    ? t("Update Item", "అప్‌డేట్ చేయండి")
                    : t("Save Item", "సేవ్ చేయండి")}
                </button>

              </div>

            </form>

          </section>

        </div>
      )}

    </div>
  );
}