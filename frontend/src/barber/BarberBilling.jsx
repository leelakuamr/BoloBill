import {useWhatsApp} from "../useWhatsApp";
import WhatsAppConsent from "../WhatsAppConsent";
import {transact,businessBills} from "../businessStore.mjs";
import Receipt from "../Receipt";
import MenuVoice from "../MenuVoice.jsx";
import { getCustomerLoyalty, getAvailableCoupons } from "../rewards/loyaltyEngine";
import { shopSales } from "../shopSales";
import { useLabels } from "../useLabels";
import { useState, useRef } from "react";
import { registerCustomerFromBill } from "../customers/customerData";
import { awardLoyaltyStar, calculateRewardDiscount, redeemLoyaltyCoupon } from "../rewards/loyaltyEngine";
import RewardSelector from "../rewards/RewardSelector";
import { validateCreditLimit } from "../khata/khataData";
import {
  Scissors,
  Search,
  Plus,
  Trash2,
  Clock,
} from "lucide-react";

import { getServices } from "../services/serviceData";
import "./BarberBilling.css";

export default function BarberBilling({ shop, telugu }) {
  const t = useLabels();
  const wa=useWhatsApp();
  const [receipt,setReceipt] = useState(null);

  const [services] = useState(() =>
    getServices(shop.id).filter(
      (service) => !service.archived
    )
  );

  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [customer, setCustomer] = useState("");
  const [mobile, setMobile] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [message, setMessage] = useState("");

  const [selectedCouponId, setSelectedCouponId] = useState(null);
  const [billId, setBillId] = useState(() => crypto.randomUUID());
  const [visitId, setVisitId] = useState(() => crypto.randomUUID());
  const saving = useRef(false);

  const filteredServices = services.filter((service) =>
    `${service.name} ${service.teluguName}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const subtotal = Math.round(
    items.reduce(
      (sum, item) => sum + Number(item.amount),
      0
    ) * 100
  ) / 100;

  const draft = { id: billId, visitId, shopId: shop.id, mobile, items, total: subtotal };
  const reward = selectedCouponId ? calculateRewardDiscount(shop, draft, selectedCouponId) : null;
  const rewardDiscount = reward?.eligible ? reward.discount : 0;
  const total = Math.round((subtotal - rewardDiscount) * 100) / 100;

  function serviceLine(service) {
    return {
      id: crypto.randomUUID(),
      serviceId: service.id,
      name: service.name,
      teluguName: service.teluguName,
      quantity: 1,
      unit: "service",
      rateUnit: "service",
      originalPrice: Number(service.price),
      rate: Number(service.price),
      amount: Number(service.price),
      duration: service.duration,
      staff: service.staff || "",
      rewardEligible: service.rewardEligible,
    };
  }

  function addService(service) {
    setItems((previous) => [...previous, serviceLine(service)]);
    setMessage("");
  }

  function updatePrice(id, value) {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              rate: value,
              amount: value,
            }
          : item
      )
    );
  }

  function updateStaff(id, value) {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, staff: value }
          : item
      )
    );
  }

  function removeItem(id) {
    setItems((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  async function saveBill() {
    if (items.length === 0) {
      setMessage(
        t(
          "Select at least one service.",
          "కనీసం ఒక సేవను ఎంచుకోండి."
        )
      );
      return;
    }

    if (
      items.some(
        (item) =>
          String(item.amount).trim() === "" ||
          !Number.isFinite(Number(item.amount)) ||
          Number(item.amount) <= 0
      )
    ) {
      setMessage(
        t(
          "Enter valid service prices.",
          "సరైన సేవల ధరలను నమోదు చేయండి."
        )
      );
      return;
    }

    if (mobile && !/^[6-9]\d{9}$/.test(mobile)) {
      setMessage(
        t(
          "Enter a valid mobile number.",
          "సరైన మొబైల్ నంబర్ నమోదు చేయండి."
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
          "ఖాతా కోసం పేరు మరియు మొబైల్ నంబర్ అవసరం."
        )
      );
      return;
    }

    if (saving.current) return;
    saving.current = true;
    const billsKey = "bolobill_bills";
    try {
      const latestReward = selectedCouponId
        ? calculateRewardDiscount(shop, draft, selectedCouponId) : null;
      if (selectedCouponId && (!latestReward?.eligible || latestReward.discount !== rewardDiscount)) {
        setMessage(t("Reward changed. Remove and select it again.", "రివార్డ్ మారింది. మళ్లీ ఎంచుకోండి."));
        return;
      }
      if (latestReward?.eligible && payment === "Credit") {
        setMessage(t("Rewards require completed payment.", "రివార్డ్ కోసం చెల్లింపు పూర్తి చేయాలి."));
        return;
      }
      if (payment === "Credit") {
        const credit = validateCreditLimit(shop.id, mobile.trim(), total);
        if (!credit.allowed) {
          const available = credit.availableCredit;
          setMessage(Number.isFinite(available)
            ? `${t("Credit limit exceeded. Available credit")} — ₹${available.toFixed(2)}`
            : t(credit.message, "సరైన అప్పు మొత్తం నమోదు చేయండి."));
          return;
        }
      }
      const history = businessBills(shop.id);
      if (history.some(entry => entry.id === billId)) {
        setMessage(t("This bill is already saved.", "ఈ బిల్లు ఇప్పటికే సేవ్ అయింది."));
        return;
      }
      const bill = {
        id: billId, visitId, shopId: shop.id, businessType: "barber",
        date: new Date().toISOString(), customer: customer.trim() || "Walk-in Customer",
        mobile: mobile.trim(),
        items: items.map(item => ({ ...item, rate: Number(item.rate), amount: Number(item.amount) })),
        subtotal, rewardDiscount, rewardCouponId: latestReward?.eligible ? selectedCouponId : null,
        total, payment, paymentStatus: payment === "Credit" ? "Unpaid" : "Recorded",
      };
      const nextBillId = crypto.randomUUID();
      const nextVisitId = crypto.randomUUID();
      await transact(shop.id,store=>{
        store.setItem(billsKey, JSON.stringify([...history, bill]));
        if (bill.rewardCouponId) {
          const redemption = redeemLoyaltyCoupon(shop, bill, bill.rewardCouponId);
          if (!redemption.success) throw new Error(redemption.message);
        }
        const earned = awardLoyaltyStar(shop, bill);
        if (earned) {
          bill.receiptStars = earned.stars;
          bill.receiptUnlocked = earned.history.some(e => e.billId === bill.id && e.type === "Reward Unlocked");
          store.setItem(billsKey, JSON.stringify([...history,bill]));
        }
        registerCustomerFromBill(shop.id,bill);
      });
      setItems([]); setCustomer(""); setMobile(""); setPayment("Cash");
      setSelectedCouponId(null); setBillId(nextBillId); setVisitId(nextVisitId);
      setReceipt(bill);
      wa.afterSave(bill);
      setMessage([t("Bill saved!"), t("Total"), "₹" + total].join(" ").trim());
      return true;
    } catch (error) {
      console.error(error);
      setMessage(error.message || t("Unable to save bill. Please try again."));
      return false;
    } finally { saving.current = false; }
  }

  return (
    <div className="barber-billing">
      {receipt && <Receipt whatsapp={wa.result?.id===receipt.id?wa.result.status:null} bill={receipt} shop={shop} onClose={()=>setReceipt(null)} />}

      <div className="barber-billing-heading">
        <p className="eyebrow">{t("BARBER BILLING")}</p>

        <h1>
          {t("Create New Bill", "కొత్త బిల్లు")}
        </h1>

        <p className="muted">
          {t(
            "Select services and complete billing.",
            "సేవలను ఎంచుకొని బిల్లు తయారు చేయండి."
          )}
        </p>
      </div>

      <div className="barber-billing-layout">

        <div className="barber-billing-left">

          <section className="barber-panel">

            <MenuVoice
                business="barber" mobile={mobile} catalog={services} items={items} setItems={setItems}
                itemKey="serviceId" total={total} payment={payment} setPayment={setPayment} bills={shopSales(shop)}
                perLine make={id => { const s = services.find(x => x.id === id); return s && serviceLine(s); }}
                save={saveBill}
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

          <section className="barber-panel">

            <h2>
              {t("Select Services", "సేవలను ఎంచుకోండి")}
            </h2>

            <div className="barber-search">

              <Search size={20} />

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder={t(
                  "Search services...",
                  "సేవలను వెతకండి..."
                )}
              />

            </div>

            <div className="barber-service-grid">

              {filteredServices.map((service) => (
                <button
                  key={service.id}
                  className="barber-service-card"
                  onClick={() => addService(service)}
                >

                  <div className="barber-service-icon">
                    <Scissors size={24} />
                  </div>

                  <strong>
                    {telugu
                      ? service.teluguName || service.name
                      : service.name}
                  </strong>

                  <small>
                    <Clock size={14} />
                    {service.duration}{" "}
                    {t("min", "నిమి")}
                  </small>

                  <div className="barber-service-price">
                    <strong>₹{service.price}</strong>
                    <Plus size={20} />
                  </div>

                </button>
              ))}

            </div>

            {filteredServices.length === 0 && (
              <div className="barber-empty">

                <Scissors size={36} />

                <p>
                  {services.length === 0
                    ? t(
                        "Add services in Service Management first.",
                        "ముందుగా సేవల నిర్వహణలో సేవలను జోడించండి."
                      )
                    : t(
                        "No matching services.",
                        "సేవలు కనుగొనబడలేదు."
                      )}
                </p>

              </div>
            )}

          </section>

        </div>

        <div className="barber-billing-right">

          <section className="barber-panel">

            <h2>
              {t("Current Bill", "ప్రస్తుత బిల్లు")}
            </h2>

            {items.length === 0 && (
              <div className="barber-empty">
                <p>
                  {t(
                    "Select a service to get started.",
                    "మొదట ఒక సేవను ఎంచుకోండి."
                  )}
                </p>
              </div>
            )}

            {items.map((item) => (
              <div
                className="barber-cart-item"
                key={item.id}
              >

                <div className="barber-cart-heading">

                  <strong>
                    {telugu
                      ? item.teluguName || item.name
                      : item.name}
                  </strong>

                  <button
                    className="barber-remove"
                    aria-label={`${t("Remove")} ${item.name}`}
                    onClick={() => removeItem(item.id)}
                  >
                    <Trash2 size={18} />
                  </button>

                </div>

                <label>
                  {t("Amount (₹)", "మొత్తం (₹)")}

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={item.amount}
                    onChange={(e) =>
                      updatePrice(
                        item.id,
                        e.target.value
                      )
                    }
                  />

                </label>

                <label>
                  {t("Staff Name", "సిబ్బంది పేరు")}

                  <input
                    value={item.staff}
                    onChange={(e) =>
                      updateStaff(
                        item.id,
                        e.target.value
                      )
                    }
                    placeholder={t("Optional")}
                  />

                </label>

              </div>
            ))}

            <div className="amount-preview"><span>{t("Subtotal", "ఉప మొత్తం")}</span><strong>₹{subtotal.toFixed(2)}</strong></div>
            <div className="amount-preview"><span>{t("Reward discount", "రివార్డ్ తగ్గింపు")}</span><strong>− ₹{rewardDiscount.toFixed(2)}</strong></div>
            <div className="barber-total">

              <span>
                {t("Grand Total", "మొత్తం బిల్లు")}
              </span>

              <strong>₹{total.toFixed(2)}</strong>

            </div>

          </section>

          <section className="barber-panel">

            <h2>
              {t("Customer Details", "కస్టమర్ వివరాలు")}
            </h2>

            <div className="barber-form">

              <label>
                {t("Customer Name", "కస్టమర్ పేరు")}

                <input
                  value={customer}
                  onChange={(e) =>
                    setCustomer(e.target.value)
                  }
                  placeholder={t("Optional")}
                />

              </label>

              <label>
                {t("Mobile Number", "మొబైల్ నంబర్")}

                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    wa.approve(""); setMobile(e.target.value.replace(/\D/g, ""));
                    setSelectedCouponId(null);
                  }}
                  placeholder="9876543210"
                />

              </label>

            </div>

          </section>

          <WhatsAppConsent mobile={mobile} wa={wa} telugu={telugu}/>
          <RewardSelector shop={shop} telugu={telugu} mobile={mobile} items={items}
            subtotal={subtotal} billId={billId} visitId={visitId}
            selectedCouponId={selectedCouponId} onSelect={setSelectedCouponId} />

          <section className="barber-panel">

            <h2>
              {t("Payment Method", "చెల్లింపు విధానం")}
            </h2>

            <div className="barber-payment-options">

              {["Cash", "UPI", "Card", "Credit"].map((method) => (
                <button
                  key={method}
                  className={
                    payment === method ? "selected" : ""
                  }
                  aria-pressed={payment === method}
                  onClick={() => setPayment(method)}
                >
                  {t(method)}
                </button>
              ))}

            </div>

            <p className="muted">{t("Payments are manually recorded; no online verification.", "చెల్లింపులు మాన్యువల్‌గా నమోదు అవుతాయి.")}</p>
            <button
              className="primary-button barber-save"
              disabled={items.length === 0}
              onClick={saveBill}
            >
              {t(
                "Confirm & Save Bill",
                "బిల్లు నిర్ధారించి సేవ్ చేయండి"
              )}
            </button>

            {message && (
              <p
                className="barber-message"
                role="status"
              >
                {message}
              </p>
            )}

          </section>

        </div>

      </div>

    </div>
  );
}
