import {
  Scissors,
  Users,
  CalendarDays,
  Clock,
  IndianRupee,
  Gift,
  Mic,
  Plus,
  ArrowRight,
  UserRound,
} from "lucide-react";

import "../business/BusinessDashboard.css";

export default function BarberDashboard({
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
      icon: Users,
      title: t("Today's Customers", "నేటి కస్టమర్లు"),
      value: customers,
    },
    {
      icon: Scissors,
      title: t("Today's Bills", "నేటి బిల్లులు"),
      value: todayBills.length,
    },
    {
      icon: CalendarDays,
      title: t("Appointments", "అపాయింట్‌మెంట్లు"),
      value: "—",
    },
    {
      icon: Clock,
      title: t("Waiting Queue", "వేచి ఉన్నవారు"),
      value: "—",
    },
    {
      icon: Gift,
      title: t("Rewards Unlocked", "రివార్డ్స్"),
      value: "—",
    },
  ];

  const actions = [
    {
      icon: Plus,
      title: t("New Bill", "కొత్త బిల్లు"),
      page: "New Bill",
    },
    {
      icon: CalendarDays,
      title: t("Book Appointment", "అపాయింట్‌మెంట్"),
      page: "Appointments",
    },
    {
      icon: Scissors,
      title: t("Manage Services", "సేవలు"),
      page: "Services",
    },
    {
      icon: Users,
      title: t("Walk-in Queue", "క్యూ"),
      page: "Walk-in Queue",
    },
    {
      icon: UserRound,
      title: t("Customers", "కస్టమర్లు"),
      page: "Customers",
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
            BARBER BUSINESS WORKSPACE
          </p>

          <h1>
            {t("Welcome", "నమస్కారం")},
            {" "}{shop.ownerName}!
          </h1>

          <p>
            {t(
              "Manage your salon, customers and appointments.",
              "మీ సెలూన్ మరియు కస్టమర్లను నిర్వహించండి."
            )}
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActive("New Bill")}
        >
          + {t("New Bill", "కొత్త బిల్లు")}
        </button>
      </section>

      <section className="business-hero">
        <div>
          <span className="business-hero-label">
            SMART SALON BILLING
          </span>

          <h2>
            {t(
              "Great Style. Smarter Business.",
              "మెరుగైన సేవలు. స్మార్ట్ వ్యాపారం."
            )}
          </h2>

          <p>
            {t(
              "Manage services, appointments and customer loyalty in one place.",
              "సేవలు, అపాయింట్‌మెంట్లు మరియు రివార్డ్స్ ఒకే చోట."
            )}
          </p>

          <button
            className="business-hero-button"
            onClick={() => setActive("New Bill")}
          >
            <Mic size={20} />
            {t("Open Billing", "బిల్లింగ్ ప్రారంభించండి")}
          </button>
        </div>

        <div className="business-hero-icon">
          <Scissors size={65} />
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
            {t("Customer Loyalty", "కస్టమర్ రివార్డ్స్")}
          </h2>

          <p>
            {t(
              "12 eligible paid visits unlock a free standard haircut.",
              "12 అర్హత కలిగిన సందర్శనలకు ఉచిత హెయిర్‌కట్."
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