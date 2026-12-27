import Receipt from "../Receipt";
import MenuVoice from "../MenuVoice.jsx";
import { getCustomerLoyalty, getAvailableCoupons } from "../rewards/loyaltyEngine";
import { shopSales } from "../KiranaCloud";
import { useLabels } from "../useLabels";
import { useState, useRef } from "react";
import { registerCustomerFromBill } from "../customers/customerData";
import { awardLoyaltyStar, calculateRewardDiscount, redeemLoyaltyCoupon } from "../rewards/loyaltyEngine";
import RewardSelector from "../rewards/RewardSelector";
import { validateCreditLimit } from "../khata/khataData";

import {
  Coffee,
  Search,
  Plus,
  Minus,
  Trash2,
  Utensils,
  ShoppingBag,
} from "lucide-react";

import {
  getMenuItems,
  cafeCategories,
} from "./cafeMenuData";

import { getIngredients, saveIngredients, getIngredientMovements, convertIngredientQuantity } from "./cafeInventoryData";
import "./CafeBilling.css";

// Prepare all changes without writing to storage.
function prepareIngredientSale(shopId, items, billId, customer, date) {
  const ingredients = getIngredients(shopId);
  const menu = getMenuItems(shopId);
  const deductions = new Map();
  const billedItems = items.map(item => {
    const product = menu.find(p => p.id === item.menuItemId && !p.archived && p.available);
    if (!product) throw new Error(`${item.name} is no longer available.`);
    const recipe = product.recipe || [];
    if (!Array.isArray(recipe)) throw new Error(`Invalid recipe for ${item.name}.`);
    if (!recipe.length) return { ...item, costSource: "manual" };
    let unitCost = 0;
    const recipeSnapshot = recipe.map(row => {
      const ingredient = ingredients.find(i => i.id === row.ingredientId && !i.archived);
      if (!ingredient) throw new Error(`Missing ingredient for ${item.name}. Update its recipe.`);
      const qty = convertIngredientQuantity(row.quantity, row.unit, ingredient.unit);
      const cost = Number(ingredient.costPrice);
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(cost) || cost < 0) throw new Error(`Invalid recipe quantity or cost for ${ingredient.name}.`);
      const used = qty * item.quantity;
      deductions.set(ingredient.id, (deductions.get(ingredient.id) || 0) + used);
      unitCost += qty * cost;
      return { ingredientId: ingredient.id, ingredientName: ingredient.name, quantity: qty, unit: ingredient.unit, costPrice: cost };
    });
    return { ...item, costPrice: unitCost, costSource: "recipe", recipeSnapshot };
  });
  const movements = [];
  const updatedIngredients = ingredients.map(ingredient => {
    if (!deductions.has(ingredient.id)) return ingredient;
    const qty = Number(deductions.get(ingredient.id).toFixed(9));
    const oldStock = Number(ingredient.stock);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(oldStock) || oldStock < 0 || oldStock + 1e-9 < qty) {
      throw new Error(`Insufficient stock: ${ingredient.name}. Required ${qty} ${ingredient.unit}, available ${oldStock}.`);
    }
    const newStock = Math.max(0, Number((oldStock - qty).toFixed(9)));
    movements.push({ id: crypto.randomUUID(), shopId, ingredientId: ingredient.id, ingredientName: ingredient.name, type: "Sale", quantity: qty, unit: ingredient.unit, oldStock, newStock, change: Number((newStock - oldStock).toFixed(9)), reason: `Order ${billId} â€” ${customer}`, billId, customer, date });
    return { ...ingredient, stock: newStock, updatedAt: date };
  });
  return { billedItems, updatedIngredients, movements };
}

export default function CafeBilling({ shop, telugu }) {
  const t = useLabels();
  const [receipt,setReceipt] = useState(null);

  const [menuItems] = useState(() =>
    getMenuItems(shop.id).filter(
      (item) => !item.archived && item.available
    )
  );

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [items, setItems] = useState([]);
  const [orderType, setOrderType] = useState("Dine-in");
  const [tableNumber, setTableNumber] = useState("");
  const [customer, setCustomer] = useState("");
  const [mobile, setMobile] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [message, setMessage] = useState("");

  const [selectedCouponId, setSelectedCouponId] = useState(null);
  const [billId, setBillId] = useState(() => crypto.randomUUID());
  const [visitId, setVisitId] = useState(() => crypto.randomUUID());
  const saving = useRef(false);

  const filteredItems = menuItems.filter((item) => {
    const matchesSearch =
      `${item.name} ${item.teluguName}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" ||
      item.category === category;

    return matchesSearch && matchesCategory;
  });

  const subtotal = Math.round(
    items.reduce(
      (sum, item) => sum + item.amount,
      0
    ) * 100
  ) / 100;

  const draft = { id: billId, visitId, shopId: shop.id, mobile, items, total: subtotal };
  const reward = selectedCouponId ? calculateRewardDiscount(shop, draft, selectedCouponId) : null;
  const rewardDiscount = reward?.eligible ? reward.discount : 0;
  const total = Math.round((subtotal - rewardDiscount) * 100) / 100;

  const totalQuantity = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  function menuLine(product) {
    return {
      id: crypto.randomUUID(),
      menuItemId: product.id,
      name: product.name,
      teluguName: product.teluguName,
      category: product.category,
      quantity: 1,
      unit: "piece",
      rateUnit: "piece",
      rate: Number(product.price),
      amount: Number(product.price),
      costPrice: Number(product.costPrice),
      rewardEligible: product.rewardEligible,
    };
  }

  // Dry run of the existing ingredient rules; writes nothing.
  function stockProblem(next) {
    try { prepareIngredientSale(shop.id, next, billId, "", new Date().toISOString()); return null; }
    catch (error) { return error.message; }
  }

  function addItem(product) {
    setMessage("");

    setItems((previous) => {
      const existing = previous.find(
        (item) => item.menuItemId === product.id
      );

      if (existing) {
        return previous.map((item) =>
          item.menuItemId === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                amount:
                  Math.round(
                    (item.quantity + 1) *
                    item.rate * 100
                  ) / 100,
              }
            : item
        );
      }

      return [...previous, menuLine(product)];
    });
  }

  function changeQuantity(id, change) {
    setItems((previous) =>
      previous
        .map((item) => {
          if (item.id !== id) return item;

          const quantity = item.quantity + change;

          return {
            ...item,
            quantity,
            amount:
              Math.round(
                quantity * item.rate * 100
              ) / 100,
          };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(id) {
    setItems((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  function saveOrder() {
    if (items.length === 0) {
      setMessage(
        t(
          "Please add at least one menu item.",
          "à°•à°¨à±€à°¸à°‚ à°’à°• à°à°Ÿà°®à± à°œà±‹à°¡à°¿à°‚à°šà°‚à°¡à°¿."
        )
      );
      return;
    }

    if (
      orderType === "Dine-in" &&
      !tableNumber.trim()
    ) {
      setMessage(
        t(
          "Please enter the table number.",
          "à°Ÿà±‡à°¬à±à°²à± à°¨à°‚à°¬à°°à± à°¨à°®à±‹à°¦à± à°šà±‡à°¯à°‚à°¡à°¿."
        )
      );
      return;
    }
    if (mobile && !/^[6-9]\d{9}$/.test(mobile)) {

      setMessage(
        t(
          "Enter a valid 10-digit mobile number.",
          "à°¸à°°à±ˆà°¨ à°®à±Šà°¬à±ˆà°²à± à°¨à°‚à°¬à°°à± à°¨à°®à±‹à°¦à± à°šà±‡à°¯à°‚à°¡à°¿."
        )
      );
      return;
    }

    if (
      payment === "Credit" &&
      (!customer.trim() || !mobile)
    ) {
      setMessage(
        t(
          "Customer name and mobile are required for credit.",
          "à°…à°ªà±à°ªà± à°•à±‹à°¸à°‚ à°ªà±‡à°°à± à°®à°°à°¿à°¯à± à°®à±Šà°¬à±ˆà°²à± à°…à°µà°¸à°°à°‚."
        )
      );
      return;
    }

    if (items.some(item => !Number.isFinite(item.rate) || item.rate <= 0 || !Number.isInteger(item.quantity) || item.quantity <= 0 || !Number.isFinite(item.amount))) {
      setMessage(t("Invalid item price or quantity.", "à°§à°° à°²à±‡à°¦à°¾ à°ªà°°à°¿à°®à°¾à°£à°‚ à°¸à°°à±ˆà°¨à°¦à°¿ à°•à°¾à°¦à±."));
      return;
    }
    if (saving.current) return;
    saving.current = true;
    const billsKey = "bolobill_bills";
    const loyaltyKey = `bolobill_loyalty_${shop.id}`;
    const ingredientsKey = `bolobill_ingredients_${shop.id}`;
    const movementsKey = `bolobill_ingredient_movements_${shop.id}`;
    const snapshots = new Map();
    let writesStarted = false;
    try {
      const latestReward = selectedCouponId ? calculateRewardDiscount(shop, draft, selectedCouponId) : null;
      if (selectedCouponId && (!latestReward?.eligible || latestReward.discount !== rewardDiscount)) {
        setMessage(t("Reward changed. Remove and select it again.", "à°°à°¿à°µà°¾à°°à±à°¡à± à°®à°¾à°°à°¿à°‚à°¦à°¿. à°®à°³à±à°²à±€ à°Žà°‚à°šà±à°•à±‹à°‚à°¡à°¿."));
        return;
      }
      if (latestReward?.eligible && payment === "Credit") {
        setMessage(t("Rewards require completed payment.", "à°°à°¿à°µà°¾à°°à±à°¡à± à°•à±‹à°¸à°‚ à°šà±†à°²à±à°²à°¿à°‚à°ªà± à°ªà±‚à°°à±à°¤à°¿ à°šà±‡à°¯à°¾à°²à°¿."));
        return;
      }
      if (payment === "Credit") {
        const credit = validateCreditLimit(shop.id, mobile.trim(), total);
        if (!credit.allowed) {
          setMessage(credit.availableCredit !== undefined
            ? `${t("Credit limit exceeded. Available credit")} â€” â‚¹${credit.availableCredit.toFixed(2)}`
            : t(credit.message, "à°…à°ªà±à°ªà± à°®à±Šà°¤à±à°¤à°‚ à°¸à°°à±ˆà°¨à°¦à°¿ à°•à°¾à°¦à±."));
          return;
        }
      }
      const history = JSON.parse(localStorage.getItem(billsKey) || "[]");
      if (history.some(entry => entry.id === billId)) {
        setMessage(t("This order is already saved.", "à°ˆ à°†à°°à±à°¡à°°à± à°‡à°ªà±à°ªà°Ÿà°¿à°•à±‡ à°¸à±‡à°µà± à°…à°¯à°¿à°‚à°¦à°¿."));
        return;
      }
      const date = new Date().toISOString();
      let stockPlan;
      try {
        stockPlan = prepareIngredientSale(shop.id, items, billId, customer.trim() || "Walk-in Customer", date);
      } catch (error) {
        setMessage(error.message);
        return;
      }
      const bill = {
        id: billId, visitId, shopId: shop.id, businessType: "cafe",
        date, customer: customer.trim() || "Walk-in Customer",
        mobile: mobile.trim(), orderType,
        tableNumber: orderType === "Dine-in" ? tableNumber.trim() : "",
        notes: notes.trim(), items: stockPlan.billedItems, subtotal, rewardDiscount,
        rewardCouponId: latestReward?.eligible ? selectedCouponId : null,
        total, payment, paymentStatus: payment === "Credit" ? "Unpaid" : "Recorded",
        orderStatus: "Completed",
      };
      const nextBillId = crypto.randomUUID();
      const nextVisitId = crypto.randomUUID();
      const previousMovements = stockPlan.movements.length ? getIngredientMovements(shop.id) : [];
      if (previousMovements.some(m => m.billId === billId)) {
        setMessage(t("Stock already recorded for this order. Check inventory.", "à°ˆ à°†à°°à±à°¡à°°à± à°¸à±à°Ÿà°¾à°•à± à°‡à°ªà±à°ªà°Ÿà°¿à°•à±‡ à°¨à°®à±‹à°¦à± à°…à°¯à°¿à°‚à°¦à°¿."));
        return;
      }
      for (const key of [billsKey, loyaltyKey, ingredientsKey, movementsKey]) snapshots.set(key, localStorage.getItem(key));
      writesStarted = true;
      if (stockPlan.movements.length) {
        saveIngredients(shop.id, stockPlan.updatedIngredients);
        localStorage.setItem(movementsKey, JSON.stringify([...previousMovements, ...stockPlan.movements]));
      }
      localStorage.setItem(billsKey, JSON.stringify([...history, bill]));
      if (bill.rewardCouponId) {
        const redemption = redeemLoyaltyCoupon(shop, bill, bill.rewardCouponId);
        if (!redemption.success) throw new Error(redemption.message);
      }
      const earned = awardLoyaltyStar(shop, bill);
      if (earned) {
        bill.receiptStars = earned.stars;
        bill.receiptUnlocked = earned.history.some(e => e.billId === bill.id && e.type === "Reward Unlocked");
        localStorage.setItem(billsKey, JSON.stringify([...history,bill]));
      }
      writesStarted = false;
      let customerWarning = false;
      try { registerCustomerFromBill(shop.id, bill); }
      catch (error) { customerWarning = true; console.error(error); }
      setItems([]); setCustomer(""); setMobile(""); setTableNumber("");
      setNotes(""); setPayment("Cash"); setSelectedCouponId(null);
      setBillId(nextBillId); setVisitId(nextVisitId);
      setReceipt(bill);
      setMessage([t("Order saved!"), t("Total"), "â‚¹" + total, customerWarning ? t("Customer registration failed.") : ""].join(" ").trim());
      return true;
    } catch (error) {
      console.error(error);
      let rollbackFailed = false;
      if (writesStarted) {
        for (const [key, value] of snapshots) {
          try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); }
          catch (restoreError) { rollbackFailed = true; console.error(restoreError); }
        }
      }
      setMessage(rollbackFailed
        ? t("Storage recovery failed. Check sales, inventory and rewards before retrying.", "à°®à°³à±à°²à±€ à°ªà±à°°à°¯à°¤à±à°¨à°¿à°‚à°šà±‡ à°®à±à°‚à°¦à± à°…à°®à±à°®à°•à°¾à°²à±, à°°à°¿à°µà°¾à°°à±à°¡à±à°¸à± à°¤à°¨à°¿à°–à±€ à°šà±‡à°¯à°‚à°¡à°¿.")
        : t("Unable to save order. Please try again.", "à°†à°°à±à°¡à°°à± à°¸à±‡à°µà± à°•à°¾à°²à±‡à°¦à±. à°®à°³à±à°²à±€ à°ªà±à°°à°¯à°¤à±à°¨à°¿à°‚à°šà°‚à°¡à°¿."));
    } finally { saving.current = false; }
  }

  return (
    <div className="cafe-billing">
      {receipt && <Receipt bill={receipt} shop={shop} onClose={()=>setReceipt(null)} />}

      <div className="cafe-billing-heading">
        <p className="eyebrow">{t("CAFE WORKSPACE")}</p>

        <h1>{t("New Order", "à°•à±Šà°¤à±à°¤ à°†à°°à±à°¡à°°à±")}</h1>

        <p className="muted">
          {t(
            "Create and manage customer orders.",
            "à°•à°¸à±à°Ÿà°®à°°à± à°†à°°à±à°¡à°°à±à°²à°¨à± à°¤à°¯à°¾à°°à± à°šà±‡à°¯à°‚à°¡à°¿."
          )}
        </p>
      </div>

      <div className="cafe-billing-layout">

        {/* Left side */}

        <div className="cafe-billing-left">

          <section className="cafe-billing-panel">
            <MenuVoice
                business="cafe" catalog={menuItems} items={items} setItems={setItems}
                itemKey="menuItemId" total={total} payment={payment} setPayment={setPayment} bills={shopSales(shop)}
                make={id => { const m = menuItems.find(x => x.id === id); return m && menuLine(m); }}
                check={stockProblem} save={saveOrder} orderType={orderType} setOrderType={setOrderType}
                table={tableNumber} setTable={setTableNumber}
                loyalty={() => /^[6-9]\d{9}$/.test(mobile)
                  ? { stars: getCustomerLoyalty(shop.id, mobile).stars, coupons: getAvailableCoupons(shop.id, mobile).length }
                  : null}
                applyReward={() => {
                  const coupon = getAvailableCoupons(shop.id, mobile).find(c => calculateRewardDiscount(shop, draft, c.id).eligible);
                  if (coupon) setSelectedCouponId(coupon.id);
                  return !!coupon;
                }}
              />
          </section>

          <section className="cafe-billing-panel">

            <h2>{t("Order Type", "à°†à°°à±à°¡à°°à± à°°à°•à°‚")}</h2>

            <div className="cafe-order-types">

              <button
                className={
                  orderType === "Dine-in" ? "selected" : ""
                }
                onClick={() => setOrderType("Dine-in")}
              >
                <Utensils size={22} />
                {t("Dine-in", "à°‡à°•à±à°•à°¡ à°¤à°¿à°¨à°¡à°¾à°¨à°¿à°•à°¿")}
              </button>

              <button
                className={
                  orderType === "Takeaway" ? "selected" : ""
                }
                onClick={() => {
                  setOrderType("Takeaway");
                  setTableNumber("");
                }}
              >
                <ShoppingBag size={22} />
                {t("Takeaway", "à°ªà°¾à°°à±à°¸à±†à°²à±")}
              </button>

            </div>

            {orderType === "Dine-in" && (
              <label className="cafe-billing-field">
                {t("Table Number", "à°Ÿà±‡à°¬à±à°²à± à°¨à°‚à°¬à°°à±")}

                <input
                  value={tableNumber}
                  onChange={(e) =>
                    setTableNumber(e.target.value)
                  }
                  placeholder={t("Table 01")}
                />
              </label>
            )}

          </section>

          <section className="cafe-billing-panel">

            <h2>{t("Select Menu Items", "à°®à±†à°¨à±‚ à°à°Ÿà°®à±à°¸à±")}</h2>

            <div className="cafe-billing-search">

              <Search size={20} />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                  "Search menu...",
                  "à°®à±†à°¨à±‚ à°µà±†à°¤à°•à°‚à°¡à°¿..."
                )}
              />

            </div>

            <div className="cafe-category-tabs">

              {["All", ...cafeCategories].map((item) => (
                <button
                  key={item}
                  className={
                    category === item ? "selected" : ""
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}

            </div>

            {filteredItems.length === 0 && (
              <div className="cafe-billing-empty">
                <Coffee size={40} />

                <p>
                  {t(
                    "No available menu items found.",
                    "à°®à±†à°¨à±‚ à°à°Ÿà°®à±à°¸à± à°…à°‚à°¦à±à°¬à°¾à°Ÿà±à°²à±‹ à°²à±‡à°µà±."
                  )}
                </p>
              </div>
            )}

            <div className="cafe-billing-menu-grid">

              {filteredItems.map((item) => (
                <button
                  className="cafe-billing-menu-card"
                  key={item.id}
                  onClick={() => addItem(item)}
                >

                  <div className="cafe-billing-item-icon">
                    <Coffee size={28} />
                  </div>

                  <strong>
                    {telugu
                      ? item.teluguName || item.name
                      : item.name}
                  </strong>

                  <small>{t(item.category)}</small>

                  <div className="cafe-item-price">
                    â‚¹{item.price.toFixed(2)}
                    <Plus size={18} />
                  </div>

                </button>
              ))}

            </div>

          </section>

        </div>

        {/* Right side */}

        <div className="cafe-billing-right">

          <section className="cafe-billing-panel">

            <h2>{t("Current Order", "à°ªà±à°°à°¸à±à°¤à±à°¤ à°†à°°à±à°¡à°°à±")}</h2>

            <p className="muted">
              {totalQuantity} {t("items", "à°à°Ÿà°®à±à°¸à±")}
            </p>

            {items.length === 0 && (
              <div className="cafe-billing-empty">
                <ShoppingBag size={36} />

                <p>
                  {t(
                    "Your order is empty.",
                    "à°†à°°à±à°¡à°°à± à°–à°¾à°³à±€à°—à°¾ à°‰à°‚à°¦à°¿."
                  )}
                </p>
              </div>
            )}

            {items.map((item) => (
              <div
                className="cafe-cart-item"
                key={item.id}
              >

                <div className="cafe-cart-heading">

                  <strong>
                    {telugu
                      ? item.teluguName || item.name
                      : item.name}
                  </strong>

                  <button
                    className="cafe-cart-remove"
                    onClick={() => removeItem(item.id)}
                    aria-label={`${t("Remove")} ${item.name}`}
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

                <small>â‚¹{item.rate.toFixed(2)}</small>

                <div className="cafe-cart-bottom">

                  <div className="cafe-quantity-control">

                    <button
                      onClick={() =>
                        changeQuantity(item.id, -1)
                      }
                      aria-label={t("Decrease quantity")}
                    >
                      <Minus size={16} />
                    </button>

                    <strong>{item.quantity}</strong>

                    <button
                      onClick={() =>
                        changeQuantity(item.id, 1)
                      }
                      aria-label={t("Increase quantity")}
                    >
                      <Plus size={16} />
                    </button>

                  </div>

                  <strong>â‚¹{item.amount.toFixed(2)}</strong>

                </div>

              </div>
            ))}

            <div className="amount-preview"><span>{t("Subtotal", "à°‰à°ª à°®à±Šà°¤à±à°¤à°‚")}</span><strong>â‚¹{subtotal.toFixed(2)}</strong></div>
            <div className="amount-preview"><span>{t("Reward discount", "à°°à°¿à°µà°¾à°°à±à°¡à± à°¤à°—à±à°—à°¿à°‚à°ªà±")}</span><strong>âˆ’ â‚¹{rewardDiscount.toFixed(2)}</strong></div>
            <div className="cafe-billing-total">

              <span>{t("Grand Total", "à°®à±Šà°¤à±à°¤à°‚")}</span>

              <strong>â‚¹{total.toFixed(2)}</strong>

            </div>

          </section>

          <section className="cafe-billing-panel">

            <h2>
              {t("Customer Details", "à°•à°¸à±à°Ÿà°®à°°à± à°µà°¿à°µà°°à°¾à°²à±")}
            </h2>

            <label className="cafe-billing-field">
              {t("Customer Name", "à°•à°¸à±à°Ÿà°®à°°à± à°ªà±‡à°°à±")}

              <input
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder={t("Optional", "à°à°šà±à°›à°¿à°•à°‚")}
              />
            </label>

            <label className="cafe-billing-field">
              {t("Mobile Number", "à°®à±Šà°¬à±ˆà°²à± à°¨à°‚à°¬à°°à±")}

              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => { setMobile(e.target.value.replace(/\D/g, "")); setSelectedCouponId(null); }}
                placeholder="9876543210"
              />
            </label>

            <label className="cafe-billing-field">
              {t("Order Notes", "à°†à°°à±à°¡à°°à± à°¸à±‚à°šà°¨à°²à±")}

              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t(
                  "Less sugar, no ice...",
                  "à°¤à°•à±à°•à±à°µ à°šà°•à±à°•à±†à°°, à°à°¸à± à°µà°¦à±à°¦à±..."
                )}
                rows={3}
              />
            </label>

          </section>

          <RewardSelector shop={shop} telugu={telugu} mobile={mobile} items={items}
            subtotal={subtotal} billId={billId} visitId={visitId}
            selectedCouponId={selectedCouponId} onSelect={setSelectedCouponId} />

          <section className="cafe-billing-panel">

            <h2>
              {t("Payment Method", "à°šà±†à°²à±à°²à°¿à°‚à°ªà± à°µà°¿à°§à°¾à°¨à°‚")}
            </h2>

            <div className="cafe-payment-options">

              {["Cash", "UPI", "Card", "Credit"].map(
                (method) => (
                  <button
                    key={method}
                    className={
                      payment === method ? "selected" : ""
                    }
                    onClick={() => setPayment(method)}
                  >
                    {t(method)}
                  </button>
                )
              )}

            </div>

            <p className="muted">
              {t(
                "Payment is recorded manually, not verified online.",
                "à°šà±†à°²à±à°²à°¿à°‚à°ªà± à°µà°¿à°µà°°à°¾à°²à± à°®à°¾à°¤à±à°°à°®à±‡ à°¨à°®à±‹à°¦à± à°…à°µà±à°¤à°¾à°¯à°¿."
              )}
            </p>

            <button
              className="cafe-save-order"
              onClick={saveOrder}
              disabled={items.length === 0}
            >
              {t("Complete & Save Order", "à°†à°°à±à°¡à°°à± à°¸à±‡à°µà± à°šà±‡à°¯à°‚à°¡à°¿")}
              {" â€” "}â‚¹{total.toFixed(2)}
            </button>

            {message && (
              <div
                className="cafe-billing-message"
                role="status"
              >
                {message}
              </div>
            )}

          </section>

        </div>

      </div>

    </div>
  );
}
