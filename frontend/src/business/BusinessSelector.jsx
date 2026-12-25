import { useState } from "react";
import {
  Store,
  Scissors,
  Coffee,
  Mic,
  ArrowRight,
  CheckCircle2,
  Utensils,
  Shirt,
  Pill,
  Cake,
  Briefcase,
  Globe,
  Lock,
} from "lucide-react";

import { businesses } from "./businessConfig";
import "./BusinessSelector.css";

const icons = {
  kirana: Store,
  barber: Scissors,
  cafe: Coffee,
  restaurant: Utensils,
  clothing: Shirt,
  medical: Pill,
  bakery: Cake,
  other: Briefcase,
};

function BusinessSelector({ onContinue }) {
  const [selected, setSelected] = useState(null);

  const [telugu, setTelugu] = useState(
    localStorage.getItem("bolobill_language") === "te"
  );

  const t = (en, te) => (telugu ? te : en);

  const descriptions = {
    kirana: "కిరాణా మరియు జనరల్ స్టోర్స్",
    barber: "హెయిర్ సెలూన్లు మరియు గ్రూమింగ్",
    cafe: "కాఫీ, జ్యూస్ మరియు స్నాక్స్",
  };

  function changeLanguage() {
    localStorage.setItem(
      "bolobill_language",
      telugu ? "en" : "te"
    );
    setTelugu(!telugu);
  }

  function handleContinue() {
    if (!selected) return;

    localStorage.setItem(
      "bolobill_business",
      selected
    );

    onContinue(selected);
  }

  return (
    <div className="business-selector">
      <header className="selector-header">
        <div className="selector-brand">
          <div className="selector-logo">
            <Mic size={26} />
          </div>

          <div>
            <h2>
              BoloBill <span>AI</span>
            </h2>

            <p>Speak. Calculate. Verify. Bill.</p>
          </div>
        </div>

        <button
          className="selector-language"
          onClick={changeLanguage}
        >
          <Globe size={18} />
          {telugu ? "English" : "తెలుగు"}
        </button>
      </header>

      <main className="selector-main">
        <div className="selector-intro">
          <span className="selector-tag">
            {t("GET STARTED", "ప్రారంభించండి")}
          </span>

          <h1>
            {t(
              "What type of business do you run?",
              "మీరు ఏ రకమైన వ్యాపారం చేస్తున్నారు?"
            )}
          </h1>

          <p>
            {t(
              "Choose your business to personalize your experience.",
              "మీ వ్యాపారానికి అనుగుణంగా సేవలను ఎంచుకోండి."
            )}
          </p>
        </div>

        <div className="business-grid">
          {businesses
            .filter((business) => business.available)
            .map((business) => {
              const Icon = icons[business.id];

              return (
                <button
                  key={business.id}
                  type="button"
                  aria-pressed={selected === business.id}
                  className={`business-card ${
                    selected === business.id
                      ? "business-selected"
                      : ""
                  }`}
                  style={{
                    "--business-color": business.color,
                    "--business-bg": business.background,
                  }}
                  onClick={() => setSelected(business.id)}
                >
                  <div className="business-illustration">
                    <Icon size={64} strokeWidth={1.5} />

                    {selected === business.id && (
                      <CheckCircle2
                        className="business-check"
                        size={26}
                      />
                    )}
                  </div>

                  <div className="business-info">
                    <h2>
                      {telugu
                        ? business.telugu
                        : business.name}
                    </h2>

                    <p>
                      {telugu
                        ? descriptions[business.id]
                        : business.description}
                    </p>

                    <span className="business-reward">
                      {t("12 visits", "12 సందర్శనలు")}
                      {" = "}
                      {telugu
                        ? {
                            kirana: "₹100 తగ్గింపు",
                            barber: "ఉచిత హెయిర్‌కట్",
                            cafe: "ఉచిత జ్యూస్",
                          }[business.id]
                        : business.reward}
                    </span>
                  </div>
                </button>
              );
            })}
        </div>

        <button
          className="selector-continue"
          disabled={!selected}
          onClick={handleContinue}
        >
          {t("Continue", "కొనసాగించండి")}
          <ArrowRight size={20} />
        </button>

        <section className="future-businesses">
          <h3>
            {t(
              "More businesses in the future",
              "భవిష్యత్తులో మరిన్ని వ్యాపారాలు"
            )}
          </h3>

          <div className="future-grid">
            {businesses
              .filter((business) => !business.available)
              .map((business) => {
                const Icon = icons[business.id];

                return (
                  <div
                    className="future-card"
                    key={business.id}
                  >
                    <Icon size={25} />

                    <span>
                      {telugu
                        ? business.telugu
                        : business.name}
                    </span>

                    <Lock size={13} />
                  </div>
                );
              })}
          </div>
        </section>
      </main>

      <footer className="selector-footer">
        BoloBill AI · Built for Indian Businesses
      </footer>
    </div>
  );
}

export default BusinessSelector;