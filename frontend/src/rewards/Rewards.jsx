import { useLabels } from "../useLabels";
import { useState } from "react";

import {
  Gift,
  Search,
  Users,
  Star,
  CheckCircle,
  History,
} from "lucide-react";

import { getCustomers } from "../customers/customerData";

import {
  getCustomerLoyalty,
  getAvailableCoupons,
} from "./loyaltyEngine";

import { getRewardSettings } from "./rewardConfig";

import LoyaltyCard from "./LoyaltyCard";

import "./Rewards.css";

export default function Rewards({ shop, telugu }) {
  const t = useLabels();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const customers = getCustomers(shop.id).filter(
    (customer) => !customer.archived
  );

  const settings = getRewardSettings(shop);

  const filteredCustomers = customers.filter(
    (customer) =>
      `${customer.name} ${customer.mobile}`
        .toLowerCase()
        .includes(search.toLowerCase().trim())
  );

  const selectedCustomer = customers.find(
    (customer) => customer.id === selectedId
  );

  const selectedLoyalty = selectedCustomer
    ? getCustomerLoyalty(
        shop.id,
        selectedCustomer.mobile
      )
    : null;

  const totalStars = customers.reduce(
    (sum, customer) =>
      sum +
      getCustomerLoyalty(
        shop.id,
        customer.mobile
      ).stars,
    0
  );

  const availableRewards = customers.reduce(
    (sum, customer) =>
      sum +
      getAvailableCoupons(
        shop.id,
        customer.mobile
      ).length,
    0
  );

  const redeemedRewards = customers.reduce(
    (sum, customer) =>
      sum +
      getCustomerLoyalty(
        shop.id,
        customer.mobile
      ).coupons.filter(
        (coupon) => coupon.status === "Redeemed"
      ).length,
    0
  );

  const stats = [
    {
      icon: Users,
      label: t("Customers", "కస్టమర్లు"),
      value: customers.length,
    },
    {
      icon: Star,
      label: t("Current Stars", "ప్రస్తుత స్టార్స్"),
      value: totalStars,
    },
    {
      icon: Gift,
      label: t("Available Rewards", "అందుబాటులో రివార్డ్స్"),
      value: availableRewards,
    },
    {
      icon: CheckCircle,
      label: t("Redeemed Rewards", "వాడిన రివార్డ్స్"),
      value: redeemedRewards,
    },
  ];

  return (
    <div className="rewards-page">

      {/* Page heading */}

      <div className="rewards-heading">

        <p className="eyebrow">{t("BOLOBILL LOYALTY")}</p>

        <h1>
          {t("Loyalty Rewards", "లాయల్టీ రివార్డ్స్")}
        </h1>

        <p className="muted">
          {t(
            "Reward loyal customers and grow your business.",
            "కస్టమర్లకు రివార్డ్స్ ఇచ్చి వ్యాపారాన్ని అభివృద్ధి చేయండి."
          )}
        </p>

      </div>

      {/* Reward program banner */}

      <div className="rewards-banner">

        <div className="rewards-banner-icon">
          <Gift size={40} />
        </div>

        <div>

          <small>
            {t("CUSTOMER REWARD PROGRAM", "కస్టమర్ రివార్డ్ ప్రోగ్రామ్")}
          </small>

          <h2>{settings.rewardType === "discount" ? "₹" + settings.rewardAmount + " " + t("Discount") : t(settings.rewardName)}</h2>

          <p>
            {settings.requiredVisits}{" "}
            {t(
              "eligible paid visits unlock a reward.",
              "అర్హత ఉన్న సందర్శనలకు రివార్డ్ లభిస్తుంది."
            )}
          </p>

          {settings.minimumRedemptionAmount > 0 && (
            <p>
              {t("Minimum redemption purchase", "కనీస కొనుగోలు")}: ₹
              {settings.minimumRedemptionAmount}
            </p>
          )}

          {!settings.enabled && (
            <p>
              {t(
                "Reward program disabled.",
                "రివార్డ్ ప్రోగ్రామ్ నిలిపివేయబడింది."
              )}
            </p>
          )}

        </div>

      </div>

      {/* Statistics */}

      <div className="rewards-stats">

        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <article
              className="rewards-stat-card"
              key={index}
            >

              <Icon size={25} />

              <p>{stat.label}</p>

              <h2>{stat.value}</h2>

            </article>
          );
        })}

      </div>

      {/* Main rewards layout */}

      <div className="rewards-layout">

        {/* Customer list */}

        <section className="rewards-panel">

          <h2>
            {t("Find Customer", "కస్టమర్‌ను వెతకండి")}
          </h2>

          <div className="rewards-search">

            <Search size={20} />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={t(
                "Search name or mobile...",
                "పేరు లేదా మొబైల్ వెతకండి..."
              )}
            />

          </div>

          {filteredCustomers.length === 0 && (
            <div className="rewards-empty">

              <Users size={40} />

              <h3>
                {t("No customers found", "కస్టమర్లు లేరు")}
              </h3>

              <p>
                {t(
                  "Add customers or save a bill with a mobile number.",
                  "కస్టమర్‌ను జోడించండి లేదా మొబైల్ నంబర్‌తో బిల్లు సేవ్ చేయండి."
                )}
              </p>

            </div>
          )}

          <div className="rewards-customer-list">

            {filteredCustomers.map((customer) => {
              const loyalty = getCustomerLoyalty(
                shop.id,
                customer.mobile
              );

              const coupons = getAvailableCoupons(
                shop.id,
                customer.mobile
              );

              return (
                <button
                  key={customer.id}
                  className={
                    selectedId === customer.id
                      ? "rewards-customer selected"
                      : "rewards-customer"
                  }
                  onClick={() =>
                    setSelectedId(customer.id)
                  }
                >

                  <div className="rewards-avatar">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="rewards-customer-info">

                    <strong>{customer.name}</strong>

                    <small>{customer.mobile}</small>

                    {coupons.length > 0 && (
                      <span className="rewards-available">
                        {coupons.length}{" "}
                        {t("reward available", "రివార్డ్ అందుబాటులో ఉంది")}
                      </span>
                    )}

                  </div>

                  <div className="rewards-customer-stars">

                    <Star size={17} fill="currentColor" />

                    <strong>
                      {loyalty.stars}/{settings.requiredVisits}
                    </strong>

                  </div>

                </button>
              );
            })}

          </div>

        </section>

        {/* Loyalty card and history */}

        <section className="rewards-details">

          {!selectedCustomer ? (
            <div className="rewards-panel rewards-empty">

              <Gift size={48} />

              <h3>
                {t(
                  "Select a customer",
                  "కస్టమర్‌ను ఎంచుకోండి"
                )}
              </h3>

              <p>
                {t(
                  "View their loyalty card and reward history.",
                  "లాయల్టీ కార్డ్ మరియు రివార్డ్ చరిత్ర చూడండి."
                )}
              </p>

            </div>
          ) : (
            <>

              <LoyaltyCard
                shop={shop}
                customer={selectedCustomer}
                telugu={telugu}
              />

              <div className="rewards-panel">

                <div className="rewards-history-heading">

                  <History size={22} />

                  <h2>
                    {t("Reward History", "రివార్డ్ చరిత్ర")}
                  </h2>

                </div>

                {selectedLoyalty.history.length === 0 && (
                  <div className="rewards-empty">

                    <History size={35} />

                    <p>
                      {t(
                        "No reward activity yet.",
                        "ఇంకా రివార్డ్ చరిత్ర లేదు."
                      )}
                    </p>

                  </div>
                )}

                <div className="rewards-history-list">

                  {[...selectedLoyalty.history]
                    .sort(
                      (a, b) =>
                        new Date(b.date) - new Date(a.date)
                    )
                    .map((entry) => (
                      <article
                        className="rewards-history-item"
                        key={entry.id}
                      >

                        <div className="rewards-history-icon">

                          {entry.type === "Star Earned" ? (
                            <Star
                              size={20}
                              fill="currentColor"
                            />
                          ) : entry.type === "Reward Redeemed" ? (
                            <CheckCircle size={20} />
                          ) : (
                            <Gift size={20} />
                          )}

                        </div>

                        <div>

                          <strong>
                            {entry.type === "Star Earned"
                              ? t("Star Earned", "స్టార్ లభించింది")
                              : entry.type === "Reward Unlocked"
                              ? t("Reward Unlocked", "రివార్డ్ లభించింది")
                              : entry.type === "Reward Redeemed"
                              ? t("Reward Redeemed", "రివార్డ్ వాడబడింది")
                              : entry.type}
                          </strong>

                          <small>
                            {new Date(entry.date)
                              .toLocaleString("en-IN")}
                          </small>

                        </div>

                        {entry.type === "Star Earned" && (
                          <strong>+1 ★</strong>
                        )}

                        {entry.type === "Reward Redeemed" && (
                          <strong>
                            ₹{entry.discount}
                          </strong>
                        )}

                      </article>
                    ))}

                </div>

              </div>

            </>
          )}

        </section>

      </div>

    </div>
  );
}