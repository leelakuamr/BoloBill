import { useLabels } from "../useLabels";
import { useState } from "react";
import {
  BookOpen,
  Search,
  Users,
  IndianRupee,
  Wallet,
  History,
  Phone,
  MessageCircle,
} from "lucide-react";

import {
  getKhataCustomers,
  recordKhataPayment,
} from "./khataData";

import "./Khata.css";

const money = (value) =>
  `₹${Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function Khata({ shop, telugu }) {
  const t = useLabels();

  const [ledgers, setLedgers] = useState(
    () => getKhataCustomers(shop.id)
  );

  const [search, setSearch] = useState("");
  const [selectedMobile, setSelectedMobile] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");

  const selected = ledgers.find(
    (item) => item.mobile === selectedMobile
  );

  const [reminderLanguage, setReminderLanguage] = useState("");
  const reminderTelugu = reminderLanguage ? reminderLanguage === "te" : telugu;
  const canRemind = Boolean(selected && Number.isFinite(selected.balance) && selected.balance > 0 && /^[6-9]\d{9}$/.test(selected.mobile));
  const reminderText = !canRemind ? "" : reminderTelugu
    ? `నమస్తే ${selected.name} గారు,\n\n${shop.shopName}లో మీ ఖాతా బాకీ ${money(selected.balance)} ఉంది. దయచేసి వీలైనప్పుడు చెల్లించండి.\n\nధన్యవాదాలు!\n— ${shop.shopName}`
    : `Hello ${selected.name},\n\nYour pending balance at ${shop.shopName} is ${money(selected.balance)}. Please pay when convenient.\n\nThank you!\n— ${shop.shopName}`;

  function openWhatsApp() {
    if (!canRemind) return;
    const latest = getKhataCustomers(shop.id).find(item => item.mobile === selected.mobile);
    if (!latest || latest.balance !== selected.balance || latest.name !== selected.name) {
      setLedgers(getKhataCustomers(shop.id));
      setMessage(t("Account changed. Please review the updated reminder.", "ఖాతా మారింది. కొత్త సందేశాన్ని సరిచూడండి."));
      return;
    }
    window.open(`https://wa.me/91${selected.mobile}?text=${encodeURIComponent(reminderText)}`, "_blank", "noopener,noreferrer");
  }

  const filtered = ledgers.filter((item) =>
    `${item.name} ${item.mobile}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalPending = ledgers.reduce(
    (sum, item) => sum + Math.max(0, item.balance),
    0
  );

  const totalCollected = ledgers.reduce(
    (sum, item) => sum + item.totalPaid,
    0
  );

  const pendingCustomers = ledgers.filter(
    (item) => item.balance > 0
  ).length;

  function selectCustomer(mobile) {
    setSelectedMobile(mobile);
    setAmount("");
    setNotes("");
    setMethod("Cash");
    setMessage("");
  }

  async function collectPayment(event) {
    event.preventDefault();

    if (!selected) return;

    try {
      await recordKhataPayment(
        shop.id,
        selected.mobile,
        amount,
        method,
        notes
      );

      setLedgers(getKhataCustomers(shop.id));

      setAmount("");
      setNotes("");

      setMessage(
        t(
          "Payment recorded successfully!",
          "చెల్లింపు విజయవంతంగా నమోదైంది!"
        )
      );
    } catch (error) {
      setMessage(
        t(
          error.message,
          "చెల్లింపు వివరాలు సరిచూడండి."
        )
      );
    }
  }

  return (
    <div className="khata-page">

      <div className="khata-heading">
        <p className="eyebrow">{t("CUSTOMER CREDIT")}</p>

        <h1>
          {t("Khata Management", "ఖాతా నిర్వహణ")}
        </h1>

        <p className="muted">
          {t(
            "Track credit and collect pending payments.",
            "అప్పులు మరియు పెండింగ్ చెల్లింపులను నిర్వహించండి."
          )}
        </p>
      </div>

      <div className="khata-stats">

        <div className="khata-stat">
          <Wallet size={25} />

          <span>
            {t("Total Pending", "మొత్తం బాకీ")}
          </span>

          <strong className="khata-danger">
            {money(totalPending)}
          </strong>
        </div>

        <div className="khata-stat">
          <IndianRupee size={25} />

          <span>
            {t("Total Collected", "వసూలైన మొత్తం")}
          </span>

          <strong className="khata-success">
            {money(totalCollected)}
          </strong>
        </div>

        <div className="khata-stat">
          <Users size={25} />

          <span>
            {t("Pending Customers", "బాకీ ఉన్న కస్టమర్లు")}
          </span>

          <strong>{pendingCustomers}</strong>
        </div>

      </div>

      <div className="khata-layout">

        <section className="khata-panel">

          <h2>
            {t("Customer Accounts", "కస్టమర్ ఖాతాలు")}
          </h2>

          <div className="khata-search">
            <Search size={20} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                "Search name or mobile...",
                "పేరు లేదా మొబైల్ వెతకండి..."
              )}
            />
          </div>

          <div className="khata-customer-list">

            {filtered.map((item) => (
              <button
                key={item.mobile}
                className={`khata-customer ${
                  selectedMobile === item.mobile
                    ? "selected"
                    : ""
                }`}
                onClick={() => selectCustomer(item.mobile)}
              >

                <div className="khata-avatar">
                  {item.name.charAt(0).toUpperCase()}
                </div>

                <div className="khata-customer-info">
                  <strong>{item.name}</strong>
                  <small>{item.mobile}</small>
                </div>

                <div className="khata-customer-balance">

                  <strong
                    className={
                      item.balance > 0
                        ? "khata-danger"
                        : "khata-success"
                    }
                  >
                    {money(item.balance)}
                  </strong>

                  <small>
                    {item.balance > 0
                      ? t("Pending", "బాకీ")
                      : item.balance < 0
                      ? t("Overpayment", "అధిక చెల్లింపు")
                      : t("Cleared", "పూర్తయింది")}
                  </small>

                </div>

              </button>
            ))}

            {filtered.length === 0 && (
              <div className="khata-empty">
                <BookOpen size={38} />

                <p>
                  {t(
                    "No credit accounts found.",
                    "ఖాతాలు కనుగొనబడలేదు."
                  )}
                </p>
              </div>
            )}

          </div>

        </section>

        <div className="khata-details">

          {!selected ? (
            <section className="khata-panel khata-empty">

              <BookOpen size={48} />

              <h3>
                {t(
                  "Select a Customer",
                  "కస్టమర్‌ను ఎంచుకోండి"
                )}
              </h3>

              <p>
                {t(
                  "View their credit and payment history.",
                  "అప్పు మరియు చెల్లింపు వివరాలు చూడండి."
                )}
              </p>

            </section>
          ) : (
            <>

              <section className="khata-panel">

                <h2>{selected.name}</h2>

                <p className="khata-mobile">
                  <Phone size={16} />
                  {selected.mobile}
                </p>

                <div className="khata-summary">

                  <div>
                    <span>
                      {t("Opening Balance", "ప్రారంభ బాకీ")}
                    </span>
                    <strong>
                      {money(selected.openingBalance)}
                    </strong>
                  </div>

                  <div>
                    <span>
                      {t("Total Credit", "మొత్తం అప్పు")}
                    </span>
                    <strong>
                      {money(selected.totalCredit)}
                    </strong>
                  </div>

                  <div>
                    <span>
                      {t("Total Paid", "చెల్లించిన మొత్తం")}
                    </span>
                    <strong className="khata-success">
                      {money(selected.totalPaid)}
                    </strong>
                  </div>

                </div>

                <div className="khata-balance">
                  <span>
                    {t("Current Balance", "ప్రస్తుత బాకీ")}
                  </span>

                  <strong>
                    {money(selected.balance)}
                  </strong>
                </div>

              </section>

              {canRemind && (
                <section className="khata-panel">
                  <h2><MessageCircle size={20} /> {t("WhatsApp Reminder", "వాట్సాప్ రిమైండర్")}</h2>
                  <div className="khata-form">
                    <label>
                      {t("Message Language", "సందేశ భాష")}
                      <select value={reminderTelugu ? "te" : "en"} onChange={e => setReminderLanguage(e.target.value)}>
                        <option value="en">English</option>
                        <option value="te">తెలుగు</option>
                      </select>
                    </label>
                    <label>
                      {t("Message Preview", "సందేశం ప్రివ్యూ")}
                      <textarea readOnly rows={7} value={reminderText} />
                    </label>
                    <button type="button" className="primary-button" onClick={openWhatsApp}>
                      {t("Open WhatsApp", "వాట్సాప్ తెరవండి")}
                    </button>
                    <p className="muted">{t("Confirm the recipient and press Send in WhatsApp. This does not record a payment.", "వాట్సాప్‌లో నంబర్ సరిచూసి Send నొక్కండి. ఇది చెల్లింపును నమోదు చేయదు.")}</p>
                  </div>
                </section>
              )}

              <section className="khata-panel">

                <h2>
                  {t("Collect Payment", "చెల్లింపు స్వీకరించండి")}
                </h2>

                {selected.balance > 0 ? (
                  <form
                    className="khata-form"
                    onSubmit={collectPayment}
                  >

                    <label>
                      {t("Payment Amount (₹)", "చెల్లింపు మొత్తం")}

                      <input
                        type="number"
                        min="0.01"
                        max={selected.balance}
                        step="0.01"
                        value={amount}
                        onChange={(e) =>
                          setAmount(e.target.value)
                        }
                        required
                      />
                    </label>

                    <button
                      type="button"
                      className="khata-full-payment"
                      onClick={() =>
                        setAmount(String(selected.balance))
                      }
                    >
                      {t("Pay Full Balance", "మొత్తం చెల్లించండి")}
                    </button>

                    <label>
                      {t("Payment Method", "చెల్లింపు విధానం")}

                      <select
                        value={method}
                        onChange={(e) =>
                          setMethod(e.target.value)
                        }
                      >
                        <option value="Cash">
                          {t("Cash", "నగదు")}
                        </option>

                        <option value="UPI">UPI</option>

                        <option value="Card">
                          {t("Card", "కార్డు")}
                        </option>
                      </select>
                    </label>

                    <label>
                      {t("Notes", "గమనికలు")}

                      <textarea
                        value={notes}
                        onChange={(e) =>
                          setNotes(e.target.value)
                        }
                        rows={3}
                        placeholder={t("Optional", "ఐచ్ఛికం")}
                      />
                    </label>

                    <p className="muted">
                      {t(
                        "Payments are manually recorded.",
                        "చెల్లింపులు మాన్యువల్‌గా నమోదు అవుతాయి."
                      )}
                    </p>

                    <button
                      type="submit"
                      className="primary-button"
                    >
                      {t(
                        "Record Payment",
                        "చెల్లింపు నమోదు చేయండి"
                      )}
                    </button>

                  </form>
                ) : (
                  <p className="khata-success">
                    {t(
                      "No pending payments.",
                      "బాకీ చెల్లింపులు లేవు."
                    )}
                  </p>
                )}

                {message && (
                  <p className="khata-message" role="status">
                    {message}
                  </p>
                )}

              </section>

              <section className="khata-panel">

                <div className="khata-history-heading">
                  <History size={22} />

                  <h2>
                    {t(
                      "Transaction History",
                      "లావాదేవీల చరిత్ర"
                    )}
                  </h2>
                </div>

                {selected.transactions.map((item) => (
                  <div
                    className="khata-transaction"
                    key={item.id}
                  >

                    <div>
                      <strong>
                        {item.type === "Credit"
                          ? t("Credit Bill", "అప్పు బిల్లు")
                          : t("Payment Received", "చెల్లింపు స్వీకరించబడింది")}
                      </strong>

                      <small>
                        {new Date(item.date).toLocaleString(
                          "en-IN"
                        )}
                      </small>

                      {item.method && (
                        <small>{item.method}</small>
                      )}

                      {item.notes && (
                        <small>{item.notes}</small>
                      )}
                    </div>

                    <strong
                      className={
                        item.type === "Credit"
                          ? "khata-danger"
                          : "khata-success"
                      }
                    >
                      {item.type === "Credit" ? "+" : "−"}
                      {money(item.amount)}
                    </strong>

                  </div>
                ))}

                {selected.transactions.length === 0 && (
                  <p className="muted">
                    {t(
                      "No transactions yet.",
                      "లావాదేవీలు లేవు."
                    )}
                  </p>
                )}

              </section>

            </>
          )}

        </div>

      </div>

    </div>
  );
}