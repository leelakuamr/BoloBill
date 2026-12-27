import {transact} from "../businessStore.mjs";
import { useLabels } from "../useLabels";
import { useState } from "react";
import { Gift, Save, RotateCcw } from "lucide-react";

import {
  rewardConfig,
  getRewardSettings,
  saveRewardSettings,
} from "./rewardConfig";

import "./RewardSettings.css";

export default function RewardSettings({ shop }) {
  const t = useLabels();

  const [form, setForm] = useState(
    () => getRewardSettings(shop)
  );

  const [message, setMessage] = useState("");

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
  }

  async function handleSave(event) {
    event.preventDefault();

    const requiredVisits = Number(form.requiredVisits);
    const minimumQualifyingAmount =
      Number(form.minimumQualifyingAmount);

    if (
      !Number.isInteger(requiredVisits) ||
      requiredVisits < 1 ||
      requiredVisits > 100 ||
      !Number.isFinite(minimumQualifyingAmount) ||
      minimumQualifyingAmount < 0
    ) {
      setMessage(
        t(
          "Enter valid reward settings.",
          "సరైన రివార్డ్ వివరాలు నమోదు చేయండి."
        )
      );
      return;
    }

    const settings = {
      ...form,
      requiredVisits,
      minimumQualifyingAmount,
    };

    if (shop.businessType === "kirana") {
      const rewardAmount = Number(form.rewardAmount);
      const minimumRedemptionAmount =
        Number(form.minimumRedemptionAmount);

      if (
        !Number.isFinite(rewardAmount) ||
        rewardAmount <= 0 ||
        !Number.isFinite(minimumRedemptionAmount) ||
        minimumRedemptionAmount < rewardAmount
      ) {
        setMessage(
          t(
            "Enter valid discount and purchase amounts.",
            "సరైన తగ్గింపు మరియు కొనుగోలు మొత్తం నమోదు చేయండి."
          )
        );
        return;
      }

      settings.rewardAmount = rewardAmount;
      settings.minimumRedemptionAmount =
        minimumRedemptionAmount;

      settings.rewardName = `₹${rewardAmount} Discount`;
    }

    try {
      if(shop.businessType==="kirana") saveRewardSettings(shop.id,settings);
      else await transact(shop.id,()=>saveRewardSettings(shop.id,settings));
      setForm(settings);

      setMessage(
        t(
          "Reward settings saved successfully!",
          "రివార్డ్ సెట్టింగ్స్ సేవ్ అయ్యాయి!"
        )
      );
    } catch (error) {
      console.error(error);

      setMessage(
        t(
          "Unable to save settings.",
          "సెట్టింగ్స్ సేవ్ కాలేదు."
        )
      );
    }
  }

  function resetDefaults() {
    setForm({
      ...rewardConfig[shop.businessType],
    });

    setMessage(
      t(
        "Defaults restored. Click Save to confirm.",
        "డిఫాల్ట్ సెట్టింగ్స్ కోసం సేవ్ చేయండి."
      )
    );
  }

  return (
    <section className="reward-settings">

      <div className="reward-settings-header">
        <Gift size={30} />

        <div>
          <h2>
            {t("Reward Settings", "రివార్డ్ సెట్టింగ్స్")}
          </h2>

          <p>
            {t(
              "Customize your customer loyalty program.",
              "కస్టమర్ రివార్డ్స్ మార్చుకోండి."
            )}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave}>

        <label className="reward-settings-toggle">
          <span>
            {t(
              "Enable Loyalty Program",
              "లాయల్టీ ప్రోగ్రామ్ ప్రారంభించండి"
            )}
          </span>

          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) =>
              updateField("enabled", e.target.checked)
            }
          />
        </label>

        <div className="reward-settings-grid">

          <label>
            {t("Required Paid Visits", "అవసరమైన సందర్శనలు")}

            <input
              type="number"
              min="1"
              max="100"
              step="1"
              required
              value={form.requiredVisits}
              onChange={(e) =>
                updateField(
                  "requiredVisits",
                  e.target.value
                )
              }
            />
          </label>

          <label>
            {t(
              "Minimum Qualifying Amount (₹)",
              "కనీస బిల్లు మొత్తం (₹)"
            )}

            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={form.minimumQualifyingAmount}
              onChange={(e) =>
                updateField(
                  "minimumQualifyingAmount",
                  e.target.value
                )
              }
            />
          </label>

          {shop.businessType === "kirana" && (
            <>
              <label>
                {t("Reward Discount (₹)", "రివార్డ్ తగ్గింపు (₹)")}

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.rewardAmount}
                  onChange={(e) =>
                    updateField(
                      "rewardAmount",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                {t(
                  "Minimum Redemption Purchase (₹)",
                  "రివార్డ్ కోసం కనీస కొనుగోలు (₹)"
                )}

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.minimumRedemptionAmount}
                  onChange={(e) =>
                    updateField(
                      "minimumRedemptionAmount",
                      e.target.value
                    )
                  }
                />
              </label>
            </>
          )}

        </div>

        <div className="reward-settings-preview">

          <Gift size={24} />

          <div>
            <h3>
              {shop.businessType === "kirana"
                ? `₹${form.rewardAmount} ${t("Discount")}`
                : t(form.rewardName)}
            </h3>

            <p>
              {form.requiredVisits + " " + t("eligible paid visits unlock a reward.")}
            </p>

            {shop.businessType === "barber" && (
              <small>
                {t(
                  "Configure eligible haircuts in Services.",
                  "సేవలలో అర్హమైన హెయిర్ కట్ ఎంచుకోండి."
                )}
              </small>
            )}

            {shop.businessType === "cafe" && (
              <small>
                {t(
                  "Configure eligible juices in Menu Management.",
                  "మెనూలో అర్హమైన జ్యూస్ ఎంచుకోండి."
                )}
              </small>
            )}
          </div>

        </div>

        <div className="reward-settings-actions">

          <button
            type="button"
            className="reward-reset-button"
            onClick={resetDefaults}
          >
            <RotateCcw size={18} />
            {t("Reset Defaults", "డిఫాల్ట్ సెట్టింగ్స్")}
          </button>

          <button
            type="submit"
            className="primary-button"
          >
            <Save size={18} />
            {t("Save Settings", "సెట్టింగ్స్ సేవ్ చేయండి")}
          </button>

        </div>

        {message && (
          <p
            className="reward-settings-message"
            role="status"
          >
            {message}
          </p>
        )}

      </form>

    </section>
  );
}   