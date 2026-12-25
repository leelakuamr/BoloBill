    import { useState } from "react";
import {
  Store,
  ArrowLeft,
  ArrowRight,
  Upload,
  User,
  MapPin,
  CreditCard,
} from "lucide-react";

import { businesses } from "../business/businessConfig";
import "./Register.css";

function Register({ business, onRegister, onBack }) {
  const config = businesses.find(
    (item) => item.id === business
  );

  const [error, setError] = useState("");

  const [telugu, setTelugu] = useState(
    localStorage.getItem("bolobill_language") === "te"
  );

  const [form, setForm] = useState({
    ownerName: "",
    mobile: "",
    shopName: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    gst: "",
    upi: "",
    logo: "",
    language: telugu ? "te" : "en",
  });

  const t = (en, te) => (telugu ? te : en);

  function updateField(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function uploadLogo(e) {
    const file = e.target.files[0];

    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please upload a PNG, JPG or WebP image");
      return;
    }

    if (file.size > 500 * 1024) {
      setError("Logo size must be below 500 KB");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setForm((previous) => ({
        ...previous,
        logo: reader.result,
      }));
      setError("");
    };

    reader.readAsDataURL(file);
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!form.ownerName.trim() || !form.shopName.trim()) {
      setError("Owner name and shop name are required");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setError("Enter a valid mobile number");
      return;
    }

    if (!/^[1-9]\d{5}$/.test(form.pincode)) {
      setError("Enter a valid 6-digit PIN code");
      return;
    }

    const shop = {
      ...form,
      id: crypto.randomUUID(),
      businessType: business,
      createdAt: new Date().toISOString(),
    };

    try {
      const shops = JSON.parse(
        localStorage.getItem("bolobill_shops") || "[]"
      );

      localStorage.setItem(
        "bolobill_shops",
        JSON.stringify([...shops, shop])
      );

      localStorage.setItem(
        "bolobill_active_shop",
        shop.id
      );

      localStorage.setItem(
        "bolobill_language",
        form.language
      );

      setError("");
      onRegister(shop);
    } catch {
      setError("Unable to save shop details. Please try again.");
    }
  }

  return (
    <div
      className="register-page"
      style={{
        "--theme-color": config?.color || "#087F5B",
        "--theme-dark": config?.darkColor || "#064B3B",
        "--theme-light": config?.background || "#E6FCF5",
      }}
    >
      <div className="register-top">
        <button
          className="register-back"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          {t("Back to Login", "లాగిన్‌కు తిరిగి వెళ్ళండి")}
        </button>

        <button
          className="register-language"
          onClick={() => {
            const language = telugu ? "en" : "te";
            setTelugu(!telugu);
            setForm((previous) => ({
              ...previous,
              language,
            }));
          }}
        >
          {telugu ? "English" : "తెలుగు"}
        </button>
      </div>

      <div className="register-container">
        <div className="register-heading">
          <div className="register-icon">
            <Store size={32} />
          </div>

          <h1>
            {t("Register Your Shop", "మీ షాప్ నమోదు చేయండి")}
          </h1>

          <p>
            {t(
              "Start managing your business with BoloBill AI",
              "బోలోబిల్ AI తో మీ వ్యాపారాన్ని నిర్వహించండి"
            )}
          </p>

          <span className="register-business">
            {telugu ? config?.telugu : config?.name}
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="register-section">
            <h3>
              <User size={20} />
              {t("Owner Details", "యజమాని వివరాలు")}
            </h3>

            <div className="register-grid">
              <div className="register-field">
                <label>{t("Owner Name", "యజమాని పేరు")} *</label>
                <input
                  name="ownerName"
                  value={form.ownerName}
                  onChange={updateField}
                  placeholder="Enter owner name"
                  required
                />
              </div>

              <div className="register-field">
                <label>{t("Mobile Number", "మొబైల్ నంబర్")} *</label>
                <input
                  name="mobile"
                  type="tel"
                  maxLength={10}
                  value={form.mobile}
                  onChange={updateField}
                  placeholder="9876543210"
                  required
                />
              </div>
            </div>
          </div>

          <div className="register-section">
            <h3>
              <Store size={20} />
              {t("Shop Details", "షాప్ వివరాలు")}
            </h3>

            <div className="register-field">
              <label>{t("Shop Name", "షాప్ పేరు")} *</label>
              <input
                name="shopName"
                value={form.shopName}
                onChange={updateField}
                placeholder="Enter your shop name"
                required
              />
            </div>

            <label className="logo-upload">
              {form.logo ? (
                <img src={form.logo} alt="Shop logo" />
              ) : (
                <Upload size={30} />
              )}

              <span>
                {t("Upload Shop Logo", "షాప్ లోగో అప్‌లోడ్ చేయండి")}
              </span>

              <small>PNG, JPG, WebP — Max 500 KB</small>

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={uploadLogo}
              />
            </label>
          </div>

          <div className="register-section">
            <h3>
              <MapPin size={20} />
              {t("Shop Address", "షాప్ చిరునామా")}
            </h3>

            <div className="register-field">
              <label>{t("Address", "చిరునామా")} *</label>
              <textarea
                name="address"
                value={form.address}
                onChange={updateField}
                placeholder="Street, area, door number"
                required
              />
            </div>

            <div className="register-grid">
              <div className="register-field">
                <label>{t("City", "నగరం")} *</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="register-field">
                <label>{t("State", "రాష్ట్రం")} *</label>
                <input
                  name="state"
                  value={form.state}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="register-field">
                <label>{t("PIN Code", "పిన్ కోడ్")} *</label>
                <input
                  name="pincode"
                  inputMode="numeric"
                  maxLength={6}
                  value={form.pincode}
                  onChange={updateField}
                  required
                />
              </div>
            </div>
          </div>

          <div className="register-section">
            <h3>
              <CreditCard size={20} />
              {t("Payment & Tax", "చెల్లింపులు మరియు పన్ను")}
            </h3>

            <div className="register-grid">
              <div className="register-field">
                <label>GST Number (Optional)</label>
                <input
                  name="gst"
                  maxLength={15}
                  value={form.gst}
                  onChange={updateField}
                  placeholder="GSTIN"
                />
              </div>

              <div className="register-field">
                <label>UPI ID (Optional)</label>
                <input
                  name="upi"
                  value={form.upi}
                  onChange={updateField}
                  placeholder="shop@upi"
                />
              </div>
            </div>
          </div>

          <div className="register-section">
            <div className="register-field">
              <label>
                {t("Preferred Language", "ఇష్టమైన భాష")}
              </label>

              <select
                name="language"
                value={form.language}
                onChange={updateField}
              >
                <option value="en">English</option>
                <option value="te">తెలుగు</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="register-error">{error}</p>
          )}

          <button
            type="submit"
            className="register-submit"
          >
            {t("Create Shop", "షాప్ సృష్టించండి")}
            <ArrowRight size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default Register;