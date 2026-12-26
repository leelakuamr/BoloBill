import { useState } from "react";
import { useTranslation } from "react-i18next";
import LanguageSelector from "./LanguageSelector";
import "./dashboardTranslations";
import { businesses } from "./business/businessConfig";
import { businessMenus } from "./business/businessMenus";
import Billing from "./Billing";
import Sales from "./Sales";
import BusinessSelector from "./business/BusinessSelector";
import "./App.css";
import Login from "./auth/Login";
import Register from "./auth/Register";
import BarberDashboard from "./barber/BarberDashboard";
import CafeDashboard from "./cafe/CafeDashboard";
import Products from "./products/Products";
import ServiceManagement from "./services/ServiceManagement";
import BarberBilling from "./barber/BarberBilling";
import TableManagement from "./cafe/TableManagement";
import CafeMenu from "./cafe/CafeMenu";
import CafeBilling from "./cafe/CafeBilling";
import Customers from "./customers/Customers";
import Rewards from "./rewards/Rewards";  
import Khata from "./khata/Khata";
import Inventory from "./inventory/Inventory";
import CafeInventory from "./cafe/CafeInventory";

function App() {
  const [business, setBusiness] = useState(
    localStorage.getItem("bolobill_business") || null
  );

  const [page, setPage] = useState("login");

  const [shop, setShop] = useState(() => {
    const shops = JSON.parse(
      localStorage.getItem("bolobill_shops") || "[]"
    );

    const activeShopId = localStorage.getItem(
      "bolobill_active_shop"
    );

    return shops.find(
      (item) => item.id === activeShopId
    ) || null;
  });

  const [active, setActive] = useState("Dashboard");

  const { t: translate, i18n } = useTranslation();
  const telugu = i18n.resolvedLanguage === "te";
  const t = (en, te) => translate(en, { keySeparator: false, defaultValue: telugu ? te : en });
  const menu =
  businessMenus[business] || businessMenus.kirana;

const billingPage =
  business === "cafe" ? "New Order" : "New Bill";
  const businessTheme =
  businesses.find((item) => item.id === business) ||
  businesses[0];

  const bills = JSON.parse(
  localStorage.getItem("bolobill_bills") || "[]"
).filter((bill) => shop && bill.shopId === shop.id);

  const today = new Date().toDateString();

  const todayBills = bills.filter(
    (bill) => new Date(bill.date).toDateString() === today
  );

  const todaySales = todayBills.reduce(
    (sum, bill) => sum + Number(bill.total),
    0
  );

  const totalCustomers = new Set(
    bills
      .filter((bill) => bill.mobile)
      .map((bill) => bill.mobile)
  ).size;

  const stats = [
    {
      icon: "₹",
      title: t("Today's Sales", "నేటి అమ్మకాలు"),
      value: `₹${todaySales.toLocaleString("en-IN")}`,
    },
    {
      icon: "▤",
      title: t("Today's Bills", "నేటి బిల్లులు"),
      value: todayBills.length,
    },
    {
      icon: "♙",
      title: t("Customers", "కస్టమర్లు"),
      value: totalCustomers,
    },
    {
      icon: "☆",
      title: t("Active Coupons", "కూపన్లు"),
      value: "0",
    },
  ];
function logout() {
  localStorage.removeItem("bolobill_active_shop");

  setShop(null);
  setPage("login");
  setActive("Dashboard");
}

function switchBusiness() {
  localStorage.removeItem("bolobill_active_shop");
  localStorage.removeItem("bolobill_business");

  setShop(null);
  setBusiness(null);
  setPage("login");
  setActive("Dashboard");
}
function openShop(selectedShop) {
  localStorage.setItem(
    "bolobill_active_shop",
    selectedShop.id
  );

  localStorage.setItem(
    "bolobill_business",
    selectedShop.businessType
  );

  setBusiness(selectedShop.businessType);
  setShop(selectedShop);

  const savedLanguage = localStorage.getItem("bolobill_language") || "en";
  if (savedLanguage !== i18n.language) i18n.changeLanguage(savedLanguage);
}

if (!business) {
  return (
    <BusinessSelector
      onContinue={(selectedBusiness) => {
        setBusiness(selectedBusiness);
        setPage("login");
      }}
    />
  );
}

if (!shop && page === "register") {
  return (
    <Register
      business={business}
      onBack={() => setPage("login")}
      onRegister={openShop}
    />
  );
}

if (!shop) {
  return (
    <Login
      business={business}
      onBack={() => {
        localStorage.removeItem("bolobill_business");
        setBusiness(null);
      }}
      onRegister={() => setPage("register")}
      onLogin={(mobile) => {
        const shops = JSON.parse(
          localStorage.getItem("bolobill_shops") || "[]"
        );

        const existingShop = shops.find(
          (item) =>
            item.mobile === mobile &&
            item.businessType === business
        );

        if (existingShop) {
          openShop(existingShop);
        } else {
          setPage("register");
        }
      }}
    />
  );
}

return (
   <div
  className={`app-layout theme-${business}`}
  style={{
    "--business-primary": businessTheme.color,
    "--business-dark": businessTheme.darkColor,
    "--business-light": businessTheme.background,
  }}
>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">B</div>
          <div>
            <h2>BoloBill<span> AI</span></h2>
            <small>{t("Smart Voice Billing", "స్మార్ట్ వాయిస్ బిల్లింగ్")}</small>
          </div>
        </div>

        <p className="menu-label">{t("WORKSPACE", "వర్క్‌స్పేస్")}</p>

        <nav className="navigation">
          {menu.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${active === item.name ? "active" : ""}`}
              onClick={() => setActive(item.name)}
              aria-current={active === item.name ? "page" : undefined}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{t(item.name, item.te)}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
  <div className="workspace-info">
    <span className="status-dot"></span>
    {t("Local Workspace", "స్థానిక వర్క్‌స్పేస్")}
  </div>

  <button
    className="switch-business-button"
    onClick={switchBusiness}
  >
    {t("Switch Business", "వ్యాపారం మార్చండి")}
  </button>

  <button
    className="logout-button"
    onClick={logout}
  >
    {t("Logout", "లాగ్ అవుట్")}
  </button>
</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand">BoloBill AI</div>
          <div className="topbar-title">
            {shop.shopName}
          </div>

          <div className="header-actions">
            <LanguageSelector />
            <div className="avatar">S</div>
          </div>
        </header>

        <div className="page-content">
{active === "Dashboard" && business === "barber" ? (
  <BarberDashboard
    shop={shop}
    telugu={telugu}
    setActive={setActive}
    bills={bills.filter(
      (bill) => bill.shopId === shop.id
    )}
  />
) : active === "Dashboard" && business === "cafe" ? (
  <CafeDashboard
    shop={shop}
    telugu={telugu}
    setActive={setActive}
    bills={bills.filter(
      (bill) => bill.shopId === shop.id
    )}
  />
) : active === "Dashboard" ? (            <>
              <section className="welcome">
                <div>
                  <p className="eyebrow">
                    {t("YOUR SMART BILLING PARTNER", "మీ స్మార్ట్ బిల్లింగ్ భాగస్వామి")}
                  </p>
                  <h1>
                    {t("Welcome", "నమస్కారం")}, {shop.ownerName}!
                  </h1>
                  <p className="muted">
                    {t(
                      "Manage your shop with confidence.",
                      "మీ దుకాణాన్ని సులభంగా నిర్వహించండి."
                    )}
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActive(billingPage)}
                >
                  ＋ {t("New Bill", "కొత్త బిల్లు")}
                </button>
              </section>

              <section className="voice-card">
                <div className="voice-content">
                  <span className="ai-label">
                    {t("AI POWERED BILLING", "ఏఐ బిల్లింగ్")}
                  </span>

                  <h2>
                    {t(
                      "Speak. Calculate. Verify. Bill.",
                      "మాట్లాడండి. బిల్లు పొందండి."
                    )}
                  </h2>

                  <p>
                    {t(
                      "Create bills using your voice in your own language.",
                      "మీ భాషలో మాట్లాడి బిల్లులు తయారు చేయండి."
                    )}
                  </p>

                  <button
                    className="voice-button"
                    onClick={() => setActive(billingPage)}
                  >
                    {t("Start Voice Billing", "వాయిస్ బిల్లింగ్")} →
                  </button>
                </div>

                <div className="microphone-circle" aria-hidden="true">
                  <svg
                    width="64"
                    height="64"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  >
                    <rect x="9" y="2" width="6" height="13" rx="3" />
                    <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                    <path d="M12 19v3M8 22h8" />
                  </svg>
                </div>
              </section>

              <h2 className="section-title">
                {t("Business Overview", "వ్యాపార వివరాలు")}
              </h2>

              <section className="stats-grid">
                {stats.map((stat) => (
                  <article className="stat-card" key={stat.title}>
                    <div className="stat-icon">{stat.icon}</div>
                    <p>{stat.title}</p>
                    <h2>{stat.value}</h2>
                  </article>
                ))}
              </section>

              <h2 className="section-title">
                {t("Quick Actions", "త్వరిత సేవలు")}
              </h2>

              <section className="quick-grid">
                {menu.slice(1).map((item) => (
                  <button
                    className="quick-card"
                    key={item.name}
                    onClick={() => setActive(item.name)}
                  >
                    <span className="quick-icon">{item.icon}</span>
                    <strong>{t(item.name, item.te)}</strong>
                    <span className="arrow">→</span>
                  </button>
                ))}
              </section>

              <section className="transactions">
                <h2>
                  {t("Recent Transactions", "ఇటీవలి బిల్లులు")}
                </h2>

                <div className="empty-state">
                  <span className="empty-icon">▤</span>
                  <h3>{t("No bills yet", "ఇంకా బిల్లులు లేవు")}</h3>
                  <p>
                    {t(
                      "Create your first bill to get started.",
                      "మీ మొదటి బిల్లును తయారు చేయండి."
                    )}
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => setActive(billingPage)}
                  >
                    {t("Create First Bill", "మొదటి బిల్లు")}
                  </button>
                </div>
              </section>
            </>
) : active === "Products" && business === "kirana" ? (
  <Products
    key={shop.id}
    shop={shop}
    telugu={telugu}
  />
) : active === "Services" && business === "barber" ? (
  <ServiceManagement
    key={shop.id}
    shop={shop}
    telugu={telugu}
  />
) : active === "Table Management" && business === "cafe" ? (
  <TableManagement key={shop.id} shop={shop} telugu={telugu} />
) : active === "Menu Management" && business === "cafe" ? (
  <CafeMenu
    key={shop.id}
    shop={shop}
    telugu={telugu}
  />
) : active === billingPage && business === "barber" ? (
  <BarberBilling
    key={shop.id}
    telugu={telugu}
    shop={shop}
  />
) : active === billingPage && business === "cafe" ? (
  <CafeBilling
    key={shop.id}
    telugu={telugu}
    shop={shop}
  />
) : active === billingPage ? (
  <Billing
    key={shop.id}
    telugu={telugu}
    shop={shop}
  />
) : active === "Inventory" && business === "kirana" ? (
  <Inventory key={shop.id} shop={shop} telugu={telugu} />
) : active === "Inventory" && business === "cafe" ? (
  <CafeInventory key={shop.id} shop={shop} telugu={telugu} />
) : active === "Customers" ? (
  <Customers key={shop.id} shop={shop} telugu={telugu} />
) : active === "Rewards" ? (
  <Rewards key={shop.id} shop={shop} telugu={telugu} />
) : active === "Khata" ? (
  <Khata key={shop.id} shop={shop} telugu={telugu} />
) : active === "Sales" ? (
  <Sales telugu={telugu} shop={shop} />
) : (
  <section className="feature-page">
              <h1>
                {t(active, menu.find((item) => item.name === active)?.te || active)}
              </h1>

              <p>
                {t(
                  "This feature is under development.",
                  "ఈ సేవ ఇంకా తయారవుతోంది."
                )}
              </p>

              <button
                className="primary-button"
                onClick={() => setActive("Dashboard")}
              >
                {t("Back to Dashboard", "హోమ్‌కి వెళ్లండి")}
              </button>
            </section>
          )}

          <footer className="footer">
            BoloBill AI · {t("Speak. Calculate. Verify. Bill.", "మాట్లాడండి. బిల్లు పొందండి.")}
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;