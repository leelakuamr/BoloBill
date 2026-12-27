import {transact} from "../businessStore.mjs";
import { useLabels } from "../useLabels";
import { useState } from "react";

import {
  Users,
  UserPlus,
  Search,
  Phone,
  Pencil,
  Archive,
  History,
  Wallet,
  X,
} from "lucide-react";

import {
  emptyCustomer,
  getCustomers,
  saveCustomers,
  getCustomerSummary,
  getCustomerBills,
} from "./customerData";

import "./Customers.css";

export default function Customers({ shop }) {
  const t = useLabels();

  const [customers, setCustomers] = useState(() =>
    getCustomers(shop.id)
  );

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyCustomer });
  const [editingId, setEditingId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [message, setMessage] = useState("");

  const activeCustomers = customers.filter(
    (customer) => !customer.archived
  );

  const filteredCustomers = activeCustomers.filter(
    (customer) =>
      `${customer.name} ${customer.mobile}`
        .toLowerCase()
        .includes(search.toLowerCase().trim())
  );

  const totalOpeningBalance = activeCustomers.reduce(
    (sum, customer) =>
      sum + Number(customer.openingBalance || 0),
    0
  );

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyCustomer });
    setMessage("");
    setShowForm(true);
  }

  function editCustomer(customer) {
    setEditingId(customer.id);
    setForm({ ...customer });
    setMessage("");
    setShowForm(true);
  }

  async function persistCustomers(updatedCustomers) {
    try {
      if(shop.cloud){
        const changed=updatedCustomers.find(c=>!customers.includes(c));
        if(!changed)return false;
        await shop.cloud.write("customer",changed);
        setCustomers(shop.cloud.customers);
        return true;
      }
      await transact(shop.id,()=>saveCustomers(shop.id, updatedCustomers));
      setCustomers(updatedCustomers);
      return true;
    } catch {
      setMessage(
        t(
          "Unable to save customer data.",
          "కస్టమర్ వివరాలు సేవ్ కాలేదు."
        )
      );

      return false;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      setMessage(
        t("Enter customer name.", "కస్టమర్ పేరు నమోదు చేయండి.")
      );
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setMessage(
        t(
          "Enter a valid Indian mobile number.",
          "సరైన మొబైల్ నంబర్ నమోదు చేయండి."
        )
      );
      return;
    }

    const duplicate = customers.find(
      (customer) =>
        customer.mobile === form.mobile &&
        customer.id !== editingId
    );

    if (duplicate) {
      setMessage(
        t(
          "This mobile number already exists, including archived customers.",
          "ఈ మొబైల్ నంబర్ ఇప్పటికే ఉంది."
        )
      );
      return;
    }

    const creditLimit = Number(form.creditLimit || 0);
    const openingBalance = Number(form.openingBalance || 0);

    if (
      !Number.isFinite(creditLimit) ||
      !Number.isFinite(openingBalance) ||
      creditLimit < 0 ||
      openingBalance < 0
    ) {
      setMessage(
        t(
          "Enter valid credit amounts.",
          "సరైన అప్పు మొత్తాలు నమోదు చేయండి."
        )
      );
      return;
    }

    const existing = customers.find(
      (customer) => customer.id === editingId
    );

    const customer = {
      ...form,
      id: editingId || crypto.randomUUID(),
      shopId: shop.id,
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      creditLimit,
      openingBalance,
      archived: false,
      createdAt:
        existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedCustomers = editingId
      ? customers.map((item) =>
          item.id === editingId ? customer : item
        )
      : [...customers, customer];

    if (await persistCustomers(updatedCustomers)) {
      setShowForm(false);

      setMessage(
        t(
          "Customer saved successfully!",
          "కస్టమర్ వివరాలు సేవ్ అయ్యాయి!"
        )
      );
    }
  }

  async function archiveCustomer(customer) {
    const confirmed = window.confirm(
      `${t("Archive", "ఆర్కైవ్")} ${customer.name}?`
    );

    if (!confirmed) return;

    const updatedCustomers = customers.map((item) =>
      item.id === customer.id
        ? { ...item, archived: true }
        : item
    );

    if (await persistCustomers(updatedCustomers)) {
      setMessage(
        t(
          "Customer archived.",
          "కస్టమర్ ఆర్కైవ్ చేయబడ్డారు."
        )
      );
    }
  }

  function formatMoney(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
    });
  }

  function formatDate(date) {
    return date
      ? new Date(date).toLocaleDateString("en-IN")
      : "—";
  }

  return (
    <div className="customers-page">

      {/* Page heading */}

      <div className="customers-heading">
        <div>
          <p className="eyebrow">{t("CUSTOMER MANAGEMENT")}</p>

          <h1>{t("Customers", "కస్టమర్లు")}</h1>

          <p className="muted">
            {t(
              "Manage customers and their purchase history.",
              "కస్టమర్లు మరియు వారి కొనుగోళ్లను నిర్వహించండి."
            )}
          </p>
        </div>

        <button
          className="customer-add-button"
          onClick={openAddForm}
        >
          <UserPlus size={20} />
          {t("Add Customer", "కస్టమర్ జోడించండి")}
        </button>
      </div>

      {/* Statistics */}

      <div className="customer-stats">

        <article className="customer-stat-card">
          <Users size={25} />
          <p>{t("Total Customers", "మొత్తం కస్టమర్లు")}</p>
          <h2>{activeCustomers.length}</h2>
        </article>

        <article className="customer-stat-card">
          <Wallet size={25} />
          <p>{t("Opening Balances", "ప్రారంభ బకాయిలు")}</p>
          <h2>{formatMoney(totalOpeningBalance)}</h2>
        </article>

        <article className="customer-stat-card">
          <History size={25} />
          <p>{t("Returning Customers", "తిరిగి వచ్చిన కస్టమర్లు")}</p>

          <h2>
            {
              activeCustomers.filter(
                (customer) =>
                  getCustomerSummary(
                    shop.id,
                    customer.mobile
                  ).totalBills > 1
              ).length
            }
          </h2>
        </article>

      </div>

      {message && !showForm && (
        <div className="customer-message" role="status">
          {message}
        </div>
      )}

      {/* Search */}

      <div className="customer-search">
        <Search size={20} />

        <input
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder={t(
            "Search by name or mobile number...",
            "పేరు లేదా మొబైల్ నంబర్ ద్వారా వెతకండి..."
          )}
        />
      </div>

      {/* Empty state */}

      {filteredCustomers.length === 0 && (
        <div className="customer-empty">
          <Users size={45} />

          <h3>
            {t("No customers found", "కస్టమర్లు లేరు")}
          </h3>

          <p>
            {t(
              "Add a customer to get started.",
              "మొదటి కస్టమర్‌ను జోడించండి."
            )}
          </p>

          <button
            className="customer-add-button"
            onClick={openAddForm}
          >
            <UserPlus size={18} />
            {t("Add Customer", "కస్టమర్ జోడించండి")}
          </button>
        </div>
      )}

      {/* Customer cards */}

      <div className="customer-grid">

        {filteredCustomers.map((customer) => {
          const summary = getCustomerSummary(
            shop.id,
            customer.mobile
          );

          return (
            <article
              className="customer-card"
              key={customer.id}
            >

              <div className="customer-card-header">

                <div className="customer-avatar">
                  {customer.name.charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3>{customer.name}</h3>

                  <span className="customer-phone">
                    <Phone size={14} />
                    {customer.mobile}
                  </span>
                </div>

              </div>

              <div className="customer-card-stats">

                <div>
                  <small>{t("Total Bills", "మొత్తం బిల్లులు")}</small>
                  <strong>{summary.totalBills}</strong>
                </div>

                <div>
                  <small>{t("Purchases", "కొనుగోళ్లు")}</small>
                  <strong>
                    {formatMoney(summary.totalPurchases)}
                  </strong>
                </div>

              </div>

              <div className="customer-card-details">

                <p>
                  <span>{t("Credit Limit", "అప్పు పరిమితి")}</span>
                  <strong>{formatMoney(customer.creditLimit)}</strong>
                </p>

                <p>
                  <span>{t("Opening Balance", "ప్రారంభ బకాయి")}</span>
                  <strong>{formatMoney(customer.openingBalance)}</strong>
                </p>

                <p>
                  <span>{t("Last Visit", "చివరి సందర్శన")}</span>
                  <strong>{formatDate(summary.lastVisit)}</strong>
                </p>

              </div>

              <div className="customer-card-actions">

                <button
                  onClick={() =>
                    setSelectedCustomer(customer)
                  }
                >
                  <History size={16} />
                  {t("History", "చరిత్ర")}
                </button>

                <button
                  onClick={() => editCustomer(customer)}
                >
                  <Pencil size={16} />
                  {t("Edit", "మార్చండి")}
                </button>

                <button
                  className="customer-archive-button"
                  onClick={() => archiveCustomer(customer)}
                  aria-label={`${t("Archive")} ${customer.name}`}
                >
                  <Archive size={16} />
                </button>

              </div>

            </article>
          );
        })}

      </div>

      {/* Add and edit modal */}

      {showForm && (
        <div className="customer-modal-overlay">

          <section
            className="customer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-form-title"
          >

            <div className="customer-modal-header">

              <h2 id="customer-form-title">
                {editingId
                  ? t("Edit Customer", "కస్టమర్ వివరాలు మార్చండి")
                  : t("Add Customer", "కస్టమర్ జోడించండి")}
              </h2>

              <button
                onClick={() => {
                  setShowForm(false);
                  setMessage("");
                }}
                aria-label={t("Close")}
              >
                <X size={22} />
              </button>

            </div>

            {message && (
              <div className="customer-message" role="alert">
                {message}
              </div>
            )}

            <form
              className="customer-form"
              onSubmit={handleSubmit}
            >

              <label>
                {t("Customer Name", "కస్టమర్ పేరు")} *

                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                {t("Mobile Number", "మొబైల్ నంబర్")} *

                <input
                  name="mobile" readOnly={Boolean(shop.cloud && editingId)}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobile}
                  readOnly={Boolean(editingId)}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      mobile: event.target.value.replace(/\D/g, ""),
                    }))
                  }
                  required
                />
              </label>

              <label>
                {t("Email", "ఈమెయిల్")}

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={updateField}
                />
              </label>

              <label>
                {t("Credit Limit (₹)", "అప్పు పరిమితి (₹)")}

                <input
                  name="creditLimit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.creditLimit}
                  onChange={updateField}
                />
              </label>

              <label>
                {t("Opening Balance (₹)", "ప్రారంభ బకాయి (₹)")}

                <input
                  name="openingBalance"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.openingBalance}
                  onChange={updateField}
                />
              </label>

              <label className="customer-form-full">
                {t("Address", "చిరునామా")}

                <textarea
                  name="address"
                  value={form.address}
                  onChange={updateField}
                  rows={2}
                />
              </label>

              <label className="customer-form-full">
                {t("Notes", "గమనికలు")}

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  rows={3}
                />
              </label>

              <div className="customer-modal-actions">

                <button
                  type="button"
                  className="customer-cancel-button"
                  onClick={() => {
                    setShowForm(false);
                    setMessage("");
                  }}
                >
                  {t("Cancel", "రద్దు")}
                </button>

                <button
                  type="submit"
                  className="customer-add-button"
                >
                  {t("Save Customer", "సేవ్ చేయండి")}
                </button>

              </div>

            </form>

          </section>

        </div>
      )}

      {/* Purchase history modal */}

      {selectedCustomer && (
        <div className="customer-modal-overlay">

          <section
            className="customer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-history-title"
          >

            <div className="customer-modal-header">

              <div>
                <h2 id="customer-history-title">
                  {selectedCustomer.name}
                </h2>

                <p className="muted">
                  {selectedCustomer.mobile}
                </p>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                aria-label={t("Close history")}
              >
                <X size={22} />
              </button>

            </div>

            <h3>
              {t("Purchase History", "కొనుగోళ్ల చరిత్ర")}
            </h3>

            {getCustomerBills(
              shop.id,
              selectedCustomer.mobile
            ).length === 0 && (
              <div className="customer-empty">
                <History size={35} />

                <p>
                  {t("No purchases yet.", "కొనుగోళ్లు లేవు.")}
                </p>
              </div>
            )}

            <div className="customer-history-list">

              {getCustomerBills(
                shop.id,
                selectedCustomer.mobile
              )
                .sort(
                  (a, b) =>
                    new Date(b.date) - new Date(a.date)
                )
                .map((bill) => (
                  <details
                    className="customer-history-card"
                    key={bill.id}
                  >

                    <summary>

                      <div>
                        <strong>
                          {formatDate(bill.date)}
                        </strong>

                        <p>{t(bill.payment)}</p>
                      </div>

                      <strong>
                        {formatMoney(bill.total)}
                      </strong>

                    </summary>

                    {(bill.items || []).map((item) => (
                      <div
                        className="customer-history-item"
                        key={item.id}
                      >

                        <span>
                          {item.name} × {item.quantity} {item.unit}
                        </span>

                        <strong>
                          {formatMoney(item.amount)}
                        </strong>

                      </div>
                    ))}
                    {bill.rewardDiscount > 0 && <div className="customer-history-item"><span>{t("Reward Discount", "రివార్డ్ తగ్గింపు")}</span><strong>-{formatMoney(bill.rewardDiscount)}</strong></div>}

                  </details>
                ))}

            </div>

          </section>

        </div>
      )}

    </div>
  );
}