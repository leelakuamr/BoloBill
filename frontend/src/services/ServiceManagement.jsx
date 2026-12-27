import {transact} from "../businessStore.mjs";
import { useLabels } from "../useLabels";
import { useState } from "react";
import {
  Scissors,
  Plus,
  Search,
  Pencil,
  Archive,
  Clock,
  Gift,
  X,
} from "lucide-react";

import {
  emptyService,
  getServices,
  saveServices,
} from "./serviceData";

import "./ServiceManagement.css";

export default function ServiceManagement({
  shop,
  telugu,
}) {
  const t = useLabels();

  const [services, setServices] = useState(() =>
    getServices(shop.id)
  );

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyService });
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const activeServices = services.filter(
    (service) => !service.archived
  );

  const rewardServices = activeServices.filter(
    (service) => service.rewardEligible
  );

  const filteredServices = activeServices.filter(
    (service) =>
      `${service.name} ${service.teluguName} ${service.staff}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function openAddForm() {
    setForm({ ...emptyService });
    setEditingId(null);
    setMessage("");
    setShowForm(true);
  }

  function editService(service) {
    setForm({ ...service });
    setEditingId(service.id);
    setMessage("");
    setShowForm(true);
  }

  async function persistServices(updatedServices) {
    try {
      await transact(shop.id,()=>saveServices(shop.id, updatedServices));
      setServices(updatedServices);
      return true;
    } catch {
      setMessage(
        t(
          "Unable to save services.",
          "సేవలను సేవ్ చేయలేకపోయాము."
        )
      );
      return false;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const price = Number(form.price);
    const duration = Number(form.duration);

    if (
      !form.name.trim() ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isInteger(duration) ||
      duration <= 0
    ) {
      setMessage(
        t(
          "Enter valid service details.",
          "సరైన సేవ వివరాలు నమోదు చేయండి."
        )
      );
      return;
    }

    const service = {
      ...form,
      id: editingId || crypto.randomUUID(),
      shopId: shop.id,
      name: form.name.trim(),
      price,
      duration,
      updatedAt: new Date().toISOString(),
    };

    const updatedServices = editingId
      ? services.map((item) =>
          item.id === editingId ? service : item
        )
      : [...services, service];

    if (await persistServices(updatedServices)) {
      setShowForm(false);

      setMessage(
        t(
          "Service saved successfully!",
          "సేవ విజయవంతంగా సేవ్ అయింది!"
        )
      );
    }
  }

  async function archiveService(id) {
    const confirmed = window.confirm(
      t(
        "Archive this service?",
        "ఈ సేవను తొలగించాలా?"
      )
    );

    if (!confirmed) return;

    const updatedServices = services.map((service) =>
      service.id === id
        ? { ...service, archived: true }
        : service
    );

    if (await persistServices(updatedServices)) {
      setMessage(
        t("Service archived.", "సేవ ఆర్కైవ్ అయింది.")
      );
    }
  }

  return (
    <div className="service-page">

      <div className="service-heading">
        <div>
          <p className="eyebrow">{t("BARBER MANAGEMENT")}</p>

          <h1>
            {t("Service Management", "సేవల నిర్వహణ")}
          </h1>

          <p className="muted">
            {t(
              "Manage your services and pricing.",
              "మీ సేవలు మరియు ధరలను నిర్వహించండి."
            )}
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          {t("Add Service", "సేవ జోడించండి")}
        </button>
      </div>

      <div className="service-stats">

        <div className="service-stat">
          <Scissors size={24} />

          <p>{t("Total Services", "మొత్తం సేవలు")}</p>

          <h2>{activeServices.length}</h2>
        </div>

        <div className="service-stat">
          <Gift size={24} />

          <p>{t("Reward Services", "రివార్డ్ సేవలు")}</p>

          <h2>{rewardServices.length}</h2>
        </div>

      </div>

      <div className="service-search">
        <Search size={20} />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t(
            "Search services...",
            "సేవలను వెతకండి..."
          )}
        />
      </div>

      {message && !showForm && (
        <p className="service-message" role="status">
          {message}
        </p>
      )}

      {filteredServices.length === 0 ? (
        <div className="service-empty">
          <Scissors size={48} />

          <h2>
            {t("No services found", "సేవలు లేవు")}
          </h2>

          <p>
            {t(
              "Add your services with your own prices.",
              "మీ సేవలను మీ ధరలతో జోడించండి."
            )}
          </p>

          <button
            className="primary-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            {t("Add Service", "సేవ జోడించండి")}
          </button>
        </div>
      ) : (
        <div className="service-grid">

          {filteredServices.map((service) => (
            <div
              className="service-card"
              key={service.id}
            >
              <div className="service-card-icon">
                <Scissors size={24} />
              </div>

              <h2>
                {telugu
                  ? service.teluguName || service.name
                  : service.name}
              </h2>

              <p className="service-price">
                ₹{service.price}
              </p>

              <p className="service-duration">
                <Clock size={16} />
                {service.duration}{" "}
                {t("minutes", "నిమిషాలు")}
              </p>

              {service.staff && (
                <p>
                  {t("Staff", "సిబ్బంది")}: {service.staff}
                </p>
              )}

              {service.description && (
                <p>{service.description}</p>
              )}

              {service.rewardEligible && (
                <span className="service-reward">
                  <Gift size={15} />
                  {t("Reward Eligible", "రివార్డ్ అర్హత")}
                </span>
              )}

              <div className="service-card-actions">

                <button
                  onClick={() => editService(service)}
                >
                  <Pencil size={16} />
                  {t("Edit", "మార్చండి")}
                </button>

                <button
                  onClick={() =>
                    archiveService(service.id)
                  }
                >
                  <Archive size={16} />
                  {t("Archive", "ఆర్కైవ్")}
                </button>

              </div>
            </div>
          ))}

        </div>
      )}

      {showForm && (
        <div className="service-modal-overlay">

          <div
            className="service-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-modal-title"
          >

            <div className="service-modal-heading">

              <h2 id="service-modal-title">
                {editingId
                  ? t("Edit Service", "సేవ మార్చండి")
                  : t("Add New Service", "కొత్త సేవ")}
              </h2>

              <button
                type="button"
                aria-label={t("Close")}
                onClick={() => setShowForm(false)}
              >
                <X size={22} />
              </button>

            </div>

            <form
              className="service-form"
              onSubmit={handleSubmit}
            >

              <label>
                {t("Service Name", "సేవ పేరు")}

                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder={t("e.g. Haircut")}
                  required
                />
              </label>

              <label>
                {t("Telugu Name", "తెలుగు పేరు")}

                <input
                  name="teluguName"
                  value={form.teluguName}
                  onChange={updateField}
                  placeholder="హెయిర్ కట్"
                />
              </label>

              <div className="service-form-row">

                <label>
                  {t("Price (₹)", "ధర (₹)")}

                  <input
                    type="number"
                    name="price"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={updateField}
                    placeholder={t("Enter price")}
                    required
                  />
                </label>

                <label>
                  {t("Duration (min)", "సమయం (నిమిషాలు)")}

                  <input
                    type="number"
                    name="duration"
                    min="1"
                    step="1"
                    value={form.duration}
                    onChange={updateField}
                    placeholder={t("Enter duration")}
                    required
                  />
                </label>

              </div>

              <label>
                {t("Staff Name", "సిబ్బంది పేరు")}

                <input
                  name="staff"
                  value={form.staff}
                  onChange={updateField}
                  placeholder={t("Optional")}
                />
              </label>

              <label>
                {t("Description", "వివరణ")}

                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  rows={3}
                />
              </label>

              <label className="service-checkbox">

                <input
                  type="checkbox"
                  name="rewardEligible"
                  checked={form.rewardEligible}
                  onChange={updateField}
                />

                {t(
                  "Eligible for loyalty reward",
                  "లాయల్టీ రివార్డ్ అర్హత"
                )}

              </label>

              {message && (
                <p className="service-message" role="status">
                  {message}
                </p>
              )}

              <div className="service-form-actions">

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  {t("Cancel", "రద్దు")}
                </button>

                <button
                  type="submit"
                  className="primary-button"
                >
                  {t("Save Service", "సేవ సేవ్ చేయండి")}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}