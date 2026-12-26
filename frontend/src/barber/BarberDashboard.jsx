import { Scissors, Users, CalendarDays, Clock, IndianRupee, Gift, Mic, Plus, ArrowRight, UserRound } from "lucide-react";
import { useBusinessTranslation } from "../business/businessTranslations";
import "../business/BusinessDashboard.css";

export default function BarberDashboard({ shop, setActive, bills = [] }) {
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
    { icon: Users, title: t("customersToday"), value: customers },
    { icon: Scissors, title: t("bills"), value: todayBills.length },
    { icon: CalendarDays, title: t("appointments"), value: "—" },
    { icon: Clock, title: t("waiting"), value: "—" },
    { icon: Gift, title: t("unlocked"), value: "—" },
  ];

  const actions = [
    { icon: Plus, title: t("newBill"), page: "New Bill" },
    { icon: CalendarDays, title: t("bookAppointment"), page: "Appointments" },
    { icon: Scissors, title: t("manageServices"), page: "Services" },
    { icon: Users, title: t("walkIn"), page: "Walk-in Queue" },
    { icon: UserRound, title: t("customers"), page: "Customers" },
    { icon: Gift, title: t("loyalty"), page: "Rewards" },
  ];

  return (
    <div className="business-dashboard">
      <section className="business-welcome">
        <div>
          <p className="business-eyebrow">{t("barberWorkspace")}</p>
          <h1>{t("welcome")}, {" "}{shop.ownerName}!</h1>
          <p>{t("barberWelcome")}</p>
        </div>
        <button className="primary-button" onClick={() => setActive("New Bill")}>
          + {t("newBill")}
        </button>
      </section>

      <section className="business-hero">
        <div>
          <span className="business-hero-label">{t("barberLabel")}</span>
          <h2>{t("barberHeadline")}</h2>
          <p>{t("barberDescription")}</p>
          <button className="business-hero-button" onClick={() => setActive("New Bill")}>
            <Mic size={20} />
            {t("openBilling")}
          </button>
        </div>
        <div className="business-hero-icon">
          <Scissors size={65} />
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
          <p>{t("haircutRule")}</p>
        </div>
        <button className="primary-button" onClick={() => setActive("Rewards")}>
          {t("viewRewards")}
        </button>
      </section>
    </div>
  );
}
