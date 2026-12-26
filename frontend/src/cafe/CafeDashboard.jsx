import { Coffee, Users, IndianRupee, ShoppingBag, Armchair, ClipboardList, Gift, Plus, ArrowRight, Utensils } from "lucide-react";
import { useBusinessTranslation } from "../business/businessTranslations";
import "../business/BusinessDashboard.css";

export default function CafeDashboard({ shop, setActive, bills = [] }) {
  const t = useBusinessTranslation();

  const today = new Date().toDateString();
  const todayBills = bills.filter(
    (bill) => new Date(bill.date).toDateString() === today
  );
  const revenue = todayBills.reduce(
    (sum, bill) => sum + Number(bill.total),
    0
  );
  const customers = new Set(
    todayBills.filter((bill) => bill.mobile).map((bill) => bill.mobile)
  ).size;

  const stats = [
    { icon: IndianRupee, title: t("revenue"), value: `₹${revenue.toLocaleString("en-IN")}` },
    { icon: ShoppingBag, title: t("bills"), value: todayBills.length },
    { icon: ClipboardList, title: t("activeOrders"), value: "—" },
    { icon: Armchair, title: t("tablesAvailable"), value: "—" },
    { icon: Users, title: t("customersToday"), value: customers },
    { icon: Gift, title: t("juiceRewards"), value: "—" },
  ];

  const actions = [
    { icon: Plus, title: t("newOrder"), page: "New Order" },
    { icon: Utensils, title: t("manageMenu"), page: "Menu Management" },
    { icon: Armchair, title: t("manageTables"), page: "Table Management" },
    { icon: ShoppingBag, title: t("takeaway"), page: "Takeaway Orders" },
    { icon: ClipboardList, title: t("activeOrders"), page: "Active Orders" },
    { icon: Gift, title: t("loyalty"), page: "Rewards" },
  ];

  return (
    <div className="business-dashboard">
      <section className="business-welcome">
        <div>
          <p className="business-eyebrow">{t("cafeWorkspace")}</p>
          <h1>{t("welcome")}, {" "}{shop.ownerName}!</h1>
          <p>{t("cafeWelcome")}</p>
        </div>
        <button className="primary-button" onClick={() => setActive("New Order")}>
          + {t("newOrder")}
        </button>
      </section>

      <section className="business-hero">
        <div>
          <span className="business-hero-label">{t("cafeLabel")}</span>
          <h2>{t("cafeHeadline")}</h2>
          <p>{t("cafeDescription")}</p>
          <button className="business-hero-button" onClick={() => setActive("New Order")}>
            <Coffee size={20} />
            {t("createOrder")}
          </button>
        </div>
        <div className="business-hero-icon">
          <Coffee size={65} />
        </div>
      </section>

      <h2 className="section-title">{t("overview")}</h2>
      <section className="business-stats-grid">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <article className="business-stat-card" key={index}>
              <div className="business-stat-icon"><Icon size={24} /></div>
              <p>{stat.title}</p>
              <h2>{stat.value}</h2>
            </article>
          );
        })}
      </section>

      <h2 className="section-title">{t("quickActions")}</h2>
      <section className="business-actions-grid">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button className="business-action-card" key={action.page}
              onClick={() => setActive(action.page)}>
              <div className="business-stat-icon"><Icon size={24} /></div>
              <strong>{action.title}</strong>
              <ArrowRight size={18} />
            </button>
          );
        })}
      </section>

      <section className="business-reward-banner">
        <Gift size={40} />
        <div>
          <h2>{t("customerLoyalty")}</h2>
          <p>{t("juiceRule")}</p>
        </div>
        <button className="primary-button" onClick={() => setActive("Rewards")}>
          {t("viewRewards")}
        </button>
      </section>
    </div>
  );
}
