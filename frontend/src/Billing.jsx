import {useWhatsApp} from "./useWhatsApp";
import WhatsAppConsent from "./WhatsAppConsent";
import ScanList from "./ScanList";
import {scanRows} from "./scanRows";
import {stockLabel} from "./stockDisplay.mjs";
import {matchesShopAlias} from "./voiceItem.js";
import Receipt from "./Receipt";
import { useLabels } from "./useLabels";
import { reviewRows, voiceBillItems } from "./voiceItem";
import TalkBill from "./TalkBill";
import AgentPanel from "./AgentPanel";
import { useState, useRef } from "react";


import { validateCreditLimit } from "./khata/khataData";
import {

  calculateRewardDiscount,

} from "./rewards/loyaltyEngine";

import RewardSelector from "./rewards/RewardSelector";

const money = (value) => `₹${value.toFixed(2)}`;

function Billing({ telugu, shop, onNavigate, entryMode, scanDraft, voiceRequest }) {
  const t = useLabels();
  const wa=useWhatsApp();
  const [receipt,setReceipt] = useState(null);
const [products, setProducts] = useState(() =>
    shop.cloud.products.filter(
    (product) => !product.archived
  )
);

const [productSearch, setProductSearch] = useState("");
const [selectedProduct, setSelectedProduct] = useState(null);
const [priceType, setPriceType] = useState("retail");

const filteredProducts = products.filter((product) =>
  `${product.name} ${product.teluguName} ${product.aliases} ${product.sku} ${product.barcode}`
    .toLowerCase()
    .includes(productSearch.toLowerCase()) || matchesShopAlias(productSearch,product)
);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [rate, setRate] = useState("");
  const [initialScan] = useState(()=>{
    if(!scanDraft?.length)return {items:[],error:""};
    const checked=scanRows(scanDraft,shop.cloud.products,"retail",[]);
    const batch=voiceBillItems(checked);
    const same=batch.length===scanDraft.length&&batch.every((r,i)=>["productId","quantity","unit","rate","rateUnit","amount","stockQuantity"].every(k=>r[k]===scanDraft[i][k]));
    return same?{items:batch,error:""}:{items:[],error:"Stock or prices changed. Return to Dashboard and scan again."};
  });
  const [items, setItems] = useState(initialScan.items);
  const [customer, setCustomer] = useState("");
  const [mobile, setMobile] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [message, setMessage] = useState(initialScan.error);

  const [selectedCouponId, setSelectedCouponId] = useState(null);
  const [billId, setBillId] = useState(() => crypto.randomUUID());
  const [visitId, setVisitId] = useState(() => crypto.randomUUID());
  const saving = useRef(false);
  const [savingNow,setSavingNow]=useState(false);
  const [spoken, setSpoken] = useState("");
  const [reviewIndex, setReviewIndex] = useState(null);


  const rows = reviewRows(spoken, products, priceType, items);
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
      `${t("Insufficient stock. Available")} — ${stockLabel(availableStock)} ${selectedProduct.unit}`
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

  function saveBill(){return commitReviewed(items,subtotal,total);}
  function saveSpoken(batch,amount){
    if(saving.current||items.length||spoken.trim()||selectedCouponId)return;
    setItems(batch);
    setMessage("");
    return commitReviewed(batch,amount,amount);
  }
  async function commitReviewed(items,subtotal,total) {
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

    if (!shop.guest && mobile && !/^[6-9]\d{9}$/.test(mobile)) {
      setMessage(t(
        "Enter a valid 10-digit mobile number.",
        "సరైన మొబైల్ నంబర్ నమోదు చేయండి."
      ));
      return;
    }

    if(shop.guest && payment==="Credit"){setMessage("Credit is available after signing in.");return;}
    if (payment === "Credit" && (!customer.trim() || !mobile)) {
      setMessage(t(
        "Customer name and mobile are required for credit.",
        "ఖాతా కోసం పేరు, మొబైల్ నంబర్ అవసరం."
      ));
      return;
    }

    if (saving.current) return;
    saving.current = true; setSavingNow(true);


    let cloudSaved = false;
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
      const history = shop.cloud.bills;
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
      const currentProducts = shop.cloud.products;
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
      const nextBillId = crypto.randomUUID();
      const nextVisitId = crypto.randomUUID();
      await shop.cloud.write("sale",bill);
      cloudSaved=true;
      const updatedProducts=shop.cloud.products;
      const receipt=shop.cloud.bills.find(b=>b.id===bill.id);
      if(receipt)Object.assign(bill,receipt);
      setProducts(updatedProducts.filter(product => !product.archived));
      setSelectedProduct(null);
      setName(""); setQuantity(""); setRate(""); setUnit("kg");
      setItems([]); setCustomer(""); setMobile(""); setPayment("Cash");
      setSelectedCouponId(null); setSpoken(""); setReviewIndex(null); setBillId(nextBillId); setVisitId(nextVisitId);
      setReceipt(bill);
      if(!shop.guest)wa.afterSave(bill);
      setMessage([t("Bill saved!"), t("Total"), "₹" + total, ""].join(" ").trim());
      return true;
    } catch (error) {
      console.error(error);
      if(cloudSaved){
        setItems([]);setBillId(crypto.randomUUID());setVisitId(crypto.randomUUID());
        setProducts(shop.cloud.products.filter(p=>!p.archived));
        setMessage("Bill saved online. Check Sales and Rewards before continuing. Do not bill again.");
      } else setMessage(error.message || "Verify Sales before retrying.");
    } finally { saving.current = false; setSavingNow(false); }
  }

  return (
    <div className="billing-page">
      {receipt && <Receipt whatsapp={wa.result?.id===receipt.id?wa.result.status:null} bill={receipt} shop={shop} onClose={()=>setReceipt(null)} />}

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

      <div className="billing-layout" data-entry={entryMode}>

        <div className="billing-left" style={entryMode === "Voice Billing" ? {display:"flex",flexDirection:"column"} : undefined}>
          {!shop.guest && shop.businessType === "kirana" && entryMode === "Scan & Bill" && <ScanList key={shop.id+billId} shop={shop} priceType={priceType} items={items} telugu={telugu} blocked={!!(savingNow||spoken.trim()||reviewIndex!==null||receipt||name||quantity||rate)} onAdd={batch=>{setItems(old=>[...old,...batch]);setSelectedCouponId(null);setMessage("");}}/>}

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
            {t("Stock", "స్టాక్")}: <span title={String(product.stock)}>{stockLabel(product.stock)}</span>{" "}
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


          <section className="billing-panel" style={entryMode === "Voice Billing" ? {order:-1} : undefined}>
            <h2>{t("Voice Billing", "వాయిస్ బిల్లింగ్")}</h2>

            <TalkBill key={JSON.stringify([billId,shop.id,customer,mobile,wa.approved,priceType,payment,selectedCouponId,items,spoken])}
              voiceRequest={voiceRequest} busy={savingNow} cloud={shop.cloud} payment={payment} priceType={priceType}
              blocked={!!(items.length||selectedCouponId||spoken.trim()||reviewIndex!==null||receipt||name||quantity||rate)}
              onReview={setSpoken} onSave={saveSpoken} onNavigate={onNavigate}
              onDraft={(batch,reason)=>{setItems(batch);setMessage((telugu?"సేవ్ కాలేదు. బిల్లు సరిచూడండి. ":"Unsaved draft. Review before saving. ")+reason);}}/>
            {!shop.guest && <AgentPanel key={shop.id} shop={shop} />}
          </section>

          <section className="billing-panel">
            <h2>{t("Manual Billing", "మాన్యువల్ బిల్లింగ్")}</h2>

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

              {shop.guest ? <label>{t("Sample customer","నమూనా కస్టమర్")}
                <select value={mobile} onChange={e=>{
                  const c=shop.cloud.customers.find(c=>c.mobile===e.target.value);
                  setCustomer(c?.name||"");setMobile(c?.mobile||"");setSelectedCouponId(null);
                }}>
                  <option value="">{t("Walk-in Customer")}</option>
                  {shop.cloud.customers.map(c=><option key={c.id} value={c.mobile}>{c.name}</option>)}
                </select>
              </label> : <>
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
                    { wa.approve(""); setMobile(e.target.value.replace(/\D/g, "")); setSelectedCouponId(null); }
                  }
                  placeholder="9876543210"
                />
              </label>
              </>}

            </div>
          </section>

          {!shop.guest && <><WhatsAppConsent mobile={mobile} wa={wa} telugu={telugu}/>
          <RewardSelector shop={shop} telugu={telugu} mobile={mobile} items={items}
            subtotal={subtotal} billId={billId} visitId={visitId}
            selectedCouponId={selectedCouponId} onSelect={setSelectedCouponId} /></>}

          <section className="billing-panel">
            <h2>
              {t("Payment Method", "చెల్లింపు విధానం")}
            </h2>

            <div className="payment-options">

              {(shop.guest?["Cash","UPI","Card"]:["Cash", "UPI", "Card", "Credit"]).map((method) => (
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