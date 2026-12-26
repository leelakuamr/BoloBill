import Receipt from "./Receipt";
import { useLabels } from "./useLabels";
import { reviewRows, voiceBillItems } from "./voiceItem";
import VoiceInput from "./VoiceInput";
import { useState, useRef, useEffect } from "react";
import { getProducts, saveProducts } from "./products/productData";
import { getStockMovements } from "./inventory/inventoryData";
import { registerCustomerFromBill } from "./customers/customerData";
import { validateCreditLimit } from "./khata/khataData";
import {
  awardLoyaltyStar,
  calculateRewardDiscount,
  redeemLoyaltyCoupon,
} from "./rewards/loyaltyEngine";

import RewardSelector from "./rewards/RewardSelector";

const money = (value) => `₹${value.toFixed(2)}`;

function Billing({ telugu, shop }) {
  const t = useLabels();
  const [receipt,setReceipt] = useState(null);
const [products, setProducts] = useState(() =>
    getProducts(shop.id).filter(
    (product) => !product.archived
  )
);

const [productSearch, setProductSearch] = useState("");
const [selectedProduct, setSelectedProduct] = useState(null);
const [priceType, setPriceType] = useState("retail");

const filteredProducts = products.filter((product) =>
  `${product.name} ${product.teluguName} ${product.aliases} ${product.sku} ${product.barcode}`
    .toLowerCase()
    .includes(productSearch.toLowerCase())
);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [rate, setRate] = useState("");
  const [items, setItems] = useState([]);
  const [customer, setCustomer] = useState("");
  const [mobile, setMobile] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [message, setMessage] = useState("");

  const [selectedCouponId, setSelectedCouponId] = useState(null);
  const [billId, setBillId] = useState(() => crypto.randomUUID());
  const [visitId, setVisitId] = useState(() => crypto.randomUUID());
  const saving = useRef(false);
  const [spoken, setSpoken] = useState("");
  const [reviewIndex, setReviewIndex] = useState(null);
  useEffect(() => {
    function refreshStock(event) {
      if (event.key === "bolobill_products_" + shop.id || event.key === null)
        setProducts(getProducts(shop.id).filter(p=>!p.archived));
    }
    window.addEventListener("storage",refreshStock);
    return () => window.removeEventListener("storage",refreshStock);
  },[shop.id]);

  const rows = reviewRows(spoken, products, priceType, items);
  function addAll() {
    if (reviewIndex !== null || !spoken.trim()) return;
    const fresh = getProducts(shop.id).filter(p=>!p.archived);
    const checked = reviewRows(spoken, fresh, priceType, items);
    if (JSON.stringify(checked) !== JSON.stringify(rows)) {
      setProducts(fresh);
      setMessage(t("Product or stock changed. Please review your bill."));
      return;
    }
    const batch = voiceBillItems(checked);
    if (!batch.length) return;
    setItems([...items, ...batch]);
    setSelectedCouponId(null);
    setSpoken("");
    setMessage("");
  }
  function cancelVoiceReview() {
    setReviewIndex(null);
    setSelectedProduct(null);
    setName(""); setQuantity(""); setRate(""); setUnit("kg"); setMessage("");
  }

  const rateUnit = selectedProduct
  ? selectedProduct.unit
  : unit === "g" || unit === "kg"
  ? "kg"
  : unit === "ml" || unit === "L"
  ? "L"
  : unit;

const unitFactors = {
  kg: 1000,
  g: 1,
  L: 1000,
  ml: 1,
  piece: 1,
  packet: 1,
  dozen: 12,
};

const unitGroups = {
  kg: "weight",
  g: "weight",
  L: "volume",
  ml: "volume",
  piece: "count",
  dozen: "count",
  packet: "packet",
};

const compatibleUnit =
  unitGroups[unit] === unitGroups[rateUnit];

const convertedQuantity = compatibleUnit
  ? (Number(quantity) * unitFactors[unit]) /
    unitFactors[rateUnit]
  : 0;

  const rawAmount = convertedQuantity * Number(rate);

  function roundAmount(amount) {
  const paise = Math.round(amount * 100);
  return Math.floor(paise / 100) + (paise % 100 > 10 ? 1 : 0);
}
  const subtotal = items.reduce((sum, item) => sum + Number(item.amount), 0);
  const draft = { id: billId, visitId, shopId: shop.id, mobile, items, total: subtotal };
  const reward = selectedCouponId ? calculateRewardDiscount(shop, draft, selectedCouponId) : null;
  const rewardDiscount = reward?.eligible ? reward.discount : 0;
  const total = Math.round((subtotal - rewardDiscount) * 100) / 100;

function selectProduct(product) {
  setReviewIndex(null);
  setSelectedProduct(product);
  setName(product.name);
  setUnit(product.unit);
  setQuantity("1");

  const price =
    priceType === "wholesale"
      ? product.wholesalePrice ?? product.retailPrice
      : product.retailPrice;

  setRate(String(price));
  setMessage("");
}

function changePriceType(type) {
  setPriceType(type);

  if (selectedProduct) {
    const price =
      type === "wholesale"
        ? selectedProduct.wholesalePrice ??
          selectedProduct.retailPrice
        : selectedProduct.retailPrice;

    setRate(String(price));
  }
}
  function addItem(event) {
    event.preventDefault();
    if (!compatibleUnit) {
  setMessage(
    t(
      "Please select a compatible unit.",
      "సరైన యూనిట్ ఎంచుకోండి."
    )
  );
  return;
}

    if (
      !name.trim() ||
      !Number.isFinite(Number(quantity)) ||
      !Number.isFinite(Number(rate)) ||
      !Number.isFinite(rawAmount) ||
      Number(quantity) <= 0 ||
      Number(rate) <= 0
    ) {
      setMessage(t(
        "Enter valid item details.",
        "సరైన వివరాలు నమోదు చేయండి."
      ));
      return;
    }
    if (selectedProduct) {
  const alreadyAdded = items
    .filter(
      (item) => item.productId === selectedProduct.id
    )
    .reduce(
      (sum, item) => sum + item.stockQuantity,
      0
    );

  const availableStock =
    Number(selectedProduct.stock) - alreadyAdded;

  if (convertedQuantity > availableStock + 0.000000001) {
    setMessage(
      `${t("Insufficient stock. Available")} — ${availableStock} ${selectedProduct.unit}`
    );
    return;
  }
}

    const item = {
  id: crypto.randomUUID(),
  productId: selectedProduct?.id || null,
  name: name.trim(),
  quantity: Number(quantity),
  unit,
  rate: Number(rate),
  rateUnit,
  rawAmount,
  amount: roundAmount(rawAmount),
  stockQuantity: selectedProduct
    ? convertedQuantity
    : 0,
  costPrice: selectedProduct
    ? Number(selectedProduct.costPrice)
    : null,
};

   setItems([...items, item]);
   if (reviewIndex !== null) {
     setSpoken(rows.filter((_,i)=>i!==reviewIndex).map(r=>r.line).join("\n"));
     setReviewIndex(null);
   }
setSelectedProduct(null);
setName("");
setQuantity("");
setRate("");
setUnit("kg");
setMessage("");
  }

  function removeItem(id) {
    setItems(items.filter((item) => item.id !== id));
  }

  function saveBill() {
    if (spoken.trim()) {
      setMessage(t("Voice Billing")+" — "+t("Add to Bill")+" / "+t("Remove"));
      document.querySelector(".bb-voice textarea")?.scrollIntoView({block:"center"});
      return;
    }
    if (items.length === 0) {
      setMessage(t(
        "Add at least one item.",
        "కనీసం ఒక వస్తువును జోడించండి."
      ));
      return;
    }

    if (mobile && !/^[6-9]\d{9}$/.test(mobile)) {
      setMessage(t(
        "Enter a valid 10-digit mobile number.",
        "సరైన మొబైల్ నంబర్ నమోదు చేయండి."
      ));
      return;
    }

    if (payment === "Credit" && (!customer.trim() || !mobile)) {
      setMessage(t(
        "Customer name and mobile are required for credit.",
        "ఖాతా కోసం పేరు, మొబైల్ నంబర్ అవసరం."
      ));
      return;
    }

    if (saving.current) return;
    saving.current = true;
    const billsKey = "bolobill_bills";
    const loyaltyKey = `bolobill_loyalty_${shop.id}`;
    const productsKey = `bolobill_products_${shop.id}`;
    const movementsKey = `bolobill_stock_movements_${shop.id}`;
    const snapshots = new Map();
    let writesStarted = false;
    try {
      const latestReward = selectedCouponId
        ? calculateRewardDiscount(shop, draft, selectedCouponId)
        : null;
      if (selectedCouponId && (!latestReward?.eligible || latestReward.discount !== rewardDiscount)) {
        setMessage(t("Reward changed. Remove and select it again.", "రివార్డ్ మారింది. మళ్లీ ఎంచుకోండి."));
        return;
      }
      if (latestReward?.eligible && payment === "Credit") {
        setMessage(t("Rewards require completed payment.", "రివార్డ్ కోసం చెల్లింపు పూర్తి చేయాలి."));
        return;
      }
      const history = JSON.parse(localStorage.getItem(billsKey) || "[]");
      if (history.some(entry => entry.id === billId)) {
        setMessage(t("This bill is already saved.", "ఈ బిల్లు ఇప్పటికే సేవ్ అయింది."));
        return;
      }
      const bill = {
        id: billId, visitId, shopId: shop.id, businessType: shop.businessType,
        date: new Date().toISOString(), customer: customer.trim() || "Walk-in Customer",
        mobile: mobile.trim(), items, subtotal, rewardDiscount,
        rewardCouponId: latestReward?.eligible ? selectedCouponId : null,
        total, payment, paymentStatus: payment === "Credit" ? "Unpaid" : "Recorded",
      };
      // Validate the latest ledger before changing stock or saving the bill.
      if (payment === "Credit") {
        const credit = validateCreditLimit(shop.id, bill.mobile, bill.total);
        if (!credit.allowed) {
          setMessage(
            credit.availableCredit !== undefined
              ? `${t("Credit limit exceeded. Available credit")} — ${money(credit.availableCredit)}.`
              : t(credit.message, "సరైన అప్పు మొత్తం నమోదు చేయండి.")
          );
          return;
        }
      }
      const currentProducts = getProducts(shop.id);
      const deductions = new Map();
      for (const item of items) {
        if (item.productId) deductions.set(item.productId, (deductions.get(item.productId) || 0) + item.stockQuantity);
      }
      for (const [productId, qty] of deductions) {
        const product = currentProducts.find(p => p.id === productId);
        if (!product || product.archived || !Number.isFinite(Number(product.stock)) ||
            Number(product.stock) + 1e-9 < qty ||
            items.some(item => item.productId === productId && item.rateUnit !== product.unit)) {
          setMessage(t("Product or stock changed. Please review your bill.", "స్టాక్ మారింది. బిల్లును సరిచూడండి."));
          return;
        }
      }
      const updatedProducts = currentProducts.map(product => deductions.has(product.id) ? {
        ...product,
        stock: Math.max(0, Number((Number(product.stock) - deductions.get(product.id)).toFixed(9))),
        updatedAt: new Date().toISOString(),
      } : product);
      const stockMovements = currentProducts.filter(product => deductions.has(product.id)).map(product => {
        const oldStock = Number(product.stock);
        const newStock = updatedProducts.find(p => p.id === product.id).stock;
        return {
          id: crypto.randomUUID(), shopId: shop.id, productId: product.id,
          productName: product.name, type: "Sale", unit: product.unit,
          quantity: deductions.get(product.id), oldStock, newStock,
          change: Number((newStock - oldStock).toFixed(9)),
          billId: bill.id, customer: bill.customer,
          reason: `Sale | Bill: ${bill.id} | Customer: ${bill.customer}`,
          date: bill.date,
        };
      });
      const movementHistory = deductions.size ? getStockMovements(shop.id) : [];
      const nextBillId = crypto.randomUUID();
      const nextVisitId = crypto.randomUUID();
      for (const key of [billsKey, loyaltyKey, productsKey, movementsKey]) snapshots.set(key, localStorage.getItem(key));
      writesStarted = true;
      if (deductions.size) {
        saveProducts(shop.id, updatedProducts);
        localStorage.setItem(movementsKey, JSON.stringify([...movementHistory, ...stockMovements]));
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
      setProducts(updatedProducts.filter(product => !product.archived));
      setSelectedProduct(null);
      setName(""); setQuantity(""); setRate(""); setUnit("kg");
      setItems([]); setCustomer(""); setMobile(""); setPayment("Cash");
      setSelectedCouponId(null); setSpoken(""); setReviewIndex(null); setBillId(nextBillId); setVisitId(nextVisitId);
      setReceipt(bill);
      setMessage([t("Bill saved!"), t("Total"), "₹" + total, customerWarning ? t("Customer registration failed.") : ""].join(" ").trim());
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
        ? t("Storage recovery failed. Check sales and stock before retrying.", "మళ్లీ ప్రయత్నించే ముందు అమ్మకాలు, స్టాక్ తనిఖీ చేయండి.")
        : t("Unable to save bill. Please try again.", "బిల్లు సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి."));
    } finally { saving.current = false; }
  }

  return (
    <div className="billing-page">
      {receipt && <Receipt bill={receipt} shop={shop} onClose={()=>setReceipt(null)} />}

      <div className="billing-heading">
        <p className="eyebrow">{t("SMART BILLING")}</p>
        <h1>{t("Create New Bill", "కొత్త బిల్లు")}</h1>
        <p className="muted">
          {t(
            "Add items and create your bill instantly.",
            "వస్తువులను జోడించి బిల్లు తయారు చేయండి."
          )}
        </p>
      </div>

      <div className="billing-layout">

        <div className="billing-left">
          {shop.businessType === "kirana" && (
  <section className="billing-panel">
    <h2>{t("Select Product", "వస్తువు ఎంచుకోండి")}</h2>

    <input
      className="sales-search"
      value={productSearch}
      onChange={(e) => setProductSearch(e.target.value)}
      placeholder={t(
        "Search product, SKU or barcode...",
        "వస్తువు పేరు లేదా బార్‌కోడ్ వెతకండి..."
      )}
    />

    <div className="payment-options">
      {["retail", "wholesale"].map((type) => (
        <button
          key={type}
          className={`payment-option ${
            priceType === type ? "selected" : ""
          }`}
          onClick={() => changePriceType(type)}
        >
          {type === "retail"
            ? t("Retail", "చిల్లర")
            : t("Wholesale", "టోకు")}
        </button>
      ))}
    </div>

    <div className="billing-product-grid">
      {filteredProducts.map((product) => (
        <button
          key={product.id}
          className={`billing-product-card ${
            selectedProduct?.id === product.id
              ? "selected-product"
              : ""
          }`}
          onClick={() => selectProduct(product)}
          disabled={Number(product.stock) <= 0}
        >
          <strong>
            {telugu
              ? product.teluguName || product.name
              : product.name}
          </strong>

          <span>
            ₹{priceType === "wholesale"
              ? product.wholesalePrice ??
                product.retailPrice
              : product.retailPrice}
            /{product.unit}
          </span>

          <small>
            {t("Stock", "స్టాక్")}: {product.stock}{" "}
            {product.unit}
          </small>
        </button>
      ))}
    </div>

    {filteredProducts.length === 0 && (
      <p className="muted">
        {t("No products found.", "వస్తువులు లేవు.")}
      </p>
    )}
  </section>
)}

          <section className="billing-panel">
            <h2>{t("Voice Billing", "వాయిస్ బిల్లింగ్")}</h2>

            <VoiceInput rows={rows} onAddAll={addAll}
              key={billId}
              transcript={spoken} setTranscript={setSpoken} reviewIndex={reviewIndex}
              onCancel={cancelVoiceReview}
              onReview={(draft,index) => {
                setReviewIndex(index);
                setSelectedProduct(draft.product);
                setName(draft.name);
                setQuantity(draft.quantity);
                setRate(draft.rate);
                setUnit(draft.unit);
                setMessage("");
                document.querySelector(".billing-form input[type=number]")?.focus();
              }}
            />
          </section>

          <section className="billing-panel">
            <h2>{t("Add Item", "వస్తువు జోడించండి")}</h2>

            <form onSubmit={addItem} className="billing-form">

              <label>
                {t("Item Name", "వస్తువు పేరు")}
                <input
                  value={name}
                  readOnly={Boolean(selectedProduct)}
onChange={(e) => {
  setSelectedProduct(null);
  setName(e.target.value);
}}                  placeholder={t("Example: Sugar", "ఉదా: చక్కెర")}
                  required
                />
              </label>

              <div className="billing-fields">

                <label>
                  {t("Quantity", "పరిమాణం")}
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </label>

                <label>
                  {t("Unit", "యూనిట్")}
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="kg">
                      {t("Kilogram", "కిలో")}
                    </option>
                    <option value="g">
                      {t("Gram", "గ్రాము")}
                    </option>
                    <option value="L">
                      {t("Litre", "లీటరు")}
                    </option>
                    <option value="ml">
                      {t("Millilitre", "మిల్లీలీటరు")}
                    </option>
                    <option value="piece">
                      {t("Piece", "ఒక్కటి")}
                    </option>
                    <option value="packet">
  {t("Packet", "ప్యాకెట్")}
</option>

<option value="dozen">
  {t("Dozen", "డజను")}
</option>
                  </select>
                </label>

              </div>

              <label>
                {t("Rate", "ధర")} (₹ / {rateUnit})
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  required
                />
              </label>

              <div className="amount-preview">
                <span>
                  {t("Calculated Amount", "లెక్కించిన మొత్తం")}
                </span>
                <strong>{money(rawAmount)}</strong>
              </div>

              <div className="amount-preview">
                <span>
                  {t("Rounded Amount", "చివరి మొత్తం")}
                </span>
                <strong>₹{roundAmount(rawAmount)}</strong>
              </div>

              <button className="primary-button" type="submit">
                ＋ {t("Add to Bill", "బిల్లులో జోడించండి")}
              </button>

            </form>
          </section>

        </div>

        <div className="billing-right">

          <section className="billing-panel">

            <div className="bill-header">
              <h2>{t("Current Bill", "ప్రస్తుత బిల్లు")}</h2>
              <span className="item-count">
                {items.length} {t("items", "వస్తువులు")}
              </span>
            </div>

            {items.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">▤</span>
                <h3>
                  {t("Your bill is empty", "బిల్లు ఖాళీగా ఉంది")}
                </h3>
                <p>
                  {t("Add your first item.", "మొదటి వస్తువును జోడించండి.")}
                </p>
              </div>
            ) : (
              <div className="bill-items">
                {items.map((item) => (
                  <div className="bill-item" key={item.id}>

                    <div>
                      <h3>{item.name}</h3>
                      <p>
                        {item.quantity} {item.unit}
                        {" × "}₹{item.rate}/{item.rateUnit}
                      </p>
                    </div>

                    <strong>₹{item.amount}</strong>

                    <button
                      className="remove-item"
                      onClick={() => removeItem(item.id)}
                      aria-label={`${t("Remove")} ${item.name}`}
                    >
                      ×
                    </button>

                  </div>
                ))}
              </div>
            )}

            <div className="amount-preview"><span>{t("Subtotal", "ఉప మొత్తం")}</span><strong>{money(subtotal)}</strong></div>
            <div className="amount-preview"><span>{t("Reward discount", "రివార్డ్ తగ్గింపు")}</span><strong>− {money(rewardDiscount)}</strong></div>
            <div className="bill-total">
              <span>{t("Grand Total", "మొత్తం బిల్లు")}</span>
              <strong>₹{total}</strong>
            </div>

          </section>

          <section className="billing-panel">
            <h2>
              {t("Customer Details", "కస్టమర్ వివరాలు")}
            </h2>

            <div className="billing-form">

              <label>
                {t("Customer Name", "కస్టమర్ పేరు")}
                <input
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder={t("Optional", "ఐచ్ఛికం")}
                />
              </label>

              <label>
                {t("Mobile Number", "మొబైల్ నంబర్")}
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) =>
                    { setMobile(e.target.value.replace(/\D/g, "")); setSelectedCouponId(null); }
                  }
                  placeholder="9876543210"
                />
              </label>

            </div>
          </section>

          <RewardSelector shop={shop} telugu={telugu} mobile={mobile} items={items}
            subtotal={subtotal} billId={billId} visitId={visitId}
            selectedCouponId={selectedCouponId} onSelect={setSelectedCouponId} />

          <section className="billing-panel">
            <h2>
              {t("Payment Method", "చెల్లింపు విధానం")}
            </h2>

            <div className="payment-options">

              {["Cash", "UPI", "Card", "Credit"].map((method) => (
                <button
                  key={method}
                  className={`payment-option ${
                    payment === method ? "selected" : ""
                  }`}
                  onClick={() => setPayment(method)}
                  aria-pressed={payment === method}
                >
                  {method === "Cash" && "₹ "}
                  {method === "UPI" && "▣ "}
                  {method === "Credit" && "▤ "}

                  {t(method)}
                </button>
              ))}

            </div>

            <p className="muted">{t("Payments are manually recorded; no online verification.", "చెల్లింపులు మాన్యువల్‌గా నమోదు అవుతాయి.")}</p>
            <button
              className="primary-button save-bill"
              onClick={saveBill}
              disabled={items.length === 0}
            >
              {t(
                "Confirm & Save Bill",
                "బిల్లు నిర్ధారించి సేవ్ చేయండి"
              )}
            </button>

            {message && (
              <p className="billing-message" role="status">
                {message}
              </p>
            )}

          </section>

        </div>
      </div>
    </div>
  );
}

export default Billing;