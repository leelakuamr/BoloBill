
import {
  Coffee,
  Users,
  IndianRupee,
  ShoppingBag,
  Armchair,
  ClipboardList,
  Gift,
  Plus,
  ArrowRight,
  Utensils,
} from "lucide-react";

import "../business/BusinessDashboard.css";

export default function CafeDashboard({
  shop,
  telugu,
  setActive,
  bills = [],
}) {
  const t = (en, te) => (telugu ? te : en);

  const today = new Date().toDateString();

  const todayBills = bills.filter(
    (bill) =>
      new Date(bill.date).toDateString() === today
  );

  const revenue = todayBills.reduce(
    (sum, bill) => sum + Number(bill.total),
    0
  );

  const customers = new Set(
    todayBills
      .filter((bill) => bill.mobile)
      .map((bill) => bill.mobile)
  ).size;

  const stats = [
    {
      icon: IndianRupee,
      title: t("Today's Revenue", "నేటి ఆదాయం"),
      value: `₹${revenue.toLocaleString("en-IN")}`,
    },
    {
      icon: ShoppingBag,
      title: t("Today's Bills", "నేటి బిల్లులు"),
      value: todayBills.length,
    },
    {
      icon: ClipboardList,
      title: t("Active Orders", "ప్రస్తుత ఆర్డర్లు"),
      value: "—",
    },
    {
      icon: Armchair,
      title: t("Available Tables", "ఖాళీ టేబుల్స్"),
      value: "—",
    },
    {
      icon: Users,
      title: t("Today's Customers", "నేటి కస్టమర్లు"),
      value: customers,
    },
    {
      icon: Gift,
      title: t("Free Juice Rewards", "ఉచిత జ్యూస్ రివార్డ్స్"),
      value: "—",
    },
  ];

  const actions = [
    {
      icon: Plus,
      title: t("New Order", "కొత్త ఆర్డర్"),
      page: "New Order",
    },
    {
      icon: Utensils,
      title: t("Manage Menu", "మెనూ నిర్వహణ"),
      page: "Menu Management",
    },
    {
      icon: Armchair,
      title: t("Manage Tables", "టేబుల్స్"),
      page: "Table Management",
    },
    {
      icon: ShoppingBag,
      title: t("Takeaway Orders", "పార్సెల్ ఆర్డర్లు"),
      page: "Takeaway Orders",
    },
    {
      icon: ClipboardList,
      title: t("Active Orders", "ప్రస్తుత ఆర్డర్లు"),
      page: "Active Orders",
    },
    {
      icon: Gift,
      title: t("Loyalty Rewards", "రివార్డ్స్"),
      page: "Rewards",
    },
  ];

  return (
    <div className="business-dashboard">

      <section className="business-welcome">
        <div>
          <p className="business-eyebrow">
            CAFE BUSINESS WORKSPACE
          </p>

          <h1>
            {t("Welcome", "నమస్కారం")},
            {" "}{shop.ownerName}!
          </h1>

          <p>
            {t(
              "Manage your cafe, orders and customers.",
              "మీ కేఫ్, ఆర్డర్లు మరియు కస్టమర్లను నిర్వహించండి."
            )}
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActive("New Order")}
        >
          + {t("New Order", "కొత్త ఆర్డర్")}
        </button>
      </section>

      <section className="business-hero">
        <div>
          <span className="business-hero-label">
            SMART CAFE MANAGEMENT
          </span>

          <h2>
            {t(
              "Fresh Orders. Smarter Business.",
              "తాజా ఆర్డర్లు. స్మార్ట్ వ్యాపారం."
            )}
          </h2>

          <p>
            {t(
              "Manage your menu, tables, takeaway orders and customer rewards in one place.",
              "మెనూ, టేబుల్స్, ఆర్డర్లు మరియు రివార్డ్స్ ఒకే చోట."
            )}
          </p>

          <button
            className="business-hero-button"
            onClick={() => setActive("New Order")}
          >
            <Coffee size={20} />
            {t("Create Order", "ఆర్డర్ సృష్టించండి")}
          </button>
        </div>

        <div className="business-hero-icon">
          <Coffee size={65} />
        </div>
      </section>

      <h2 className="section-title">
        {t("Business Overview", "వ్యాపార వివరాలు")}
      </h2>

      <section className="business-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              className="business-stat-card"
              key={stat.title}
            >
              <div className="business-stat-icon">
                <Icon size={24} />
              </div>

              <p>{stat.title}</p>
              <h2>{stat.value}</h2>
            </article>
          );
        })}
      </section>

      <h2 className="section-title">
        {t("Quick Actions", "త్వరిత సేవలు")}
      </h2>

      <section className="business-actions-grid">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              className="business-action-card"
              key={action.page}
              onClick={() => setActive(action.page)}
            >
              <div className="business-stat-icon">
                <Icon size={24} />
              </div>

              <strong>{action.title}</strong>
              <ArrowRight size={18} />
            </button>
          );
        })}
      </section>

      <section className="business-reward-banner">
        <Gift size={40} />

        <div>
          <h2>
            {t(
              "Customer Loyalty",
              "కస్టమర్ రివార్డ్స్"
            )}
          </h2>

          <p>
            {t(
              "12 eligible paid visits unlock a free eligible juice on the next visit.",
              "12 అర్హత కలిగిన సందర్శనల తర్వాత ఉచిత జ్యూస్ పొందండి."
            )}
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActive("Rewards")}
        >
          {t("View Rewards", "రివార్డ్స్ చూడండి")}
        </button>
      </section>

    </div>
  );
}