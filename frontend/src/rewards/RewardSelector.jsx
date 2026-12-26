import { useLabels } from "../useLabels";
import { Gift, CheckCircle, X } from "lucide-react";

import {
  getAvailableCoupons,
  calculateRewardDiscount,
} from "./loyaltyEngine";

import "./RewardSelector.css";

export default function RewardSelector({
  shop,
  telugu,
  mobile,
  items,
  subtotal,
  billId,
  visitId,
  selectedCouponId,
  onSelect,
}) {
  const t = useLabels();

  if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
    return null;
  }

  const coupons = getAvailableCoupons(
    shop.id,
    mobile.trim()
  );

  if (coupons.length === 0) {
    return null;
  }

  const draftBill = {
    id: billId,
    visitId,
    shopId: shop.id,
    mobile: mobile.trim(),
    items,
    total: subtotal,
  };

  return (
    <section className="reward-selector">

      <div className="reward-selector-heading">

        <Gift size={23} />

        <div>
          <h3>
            {t(
              "Available Rewards",
              "అందుబాటులో ఉన్న రివార్డ్స్"
            )}
          </h3>

          <small>
            {coupons.length}{" "}
            {t("coupons available", "కూపన్లు అందుబాటులో ఉన్నాయి")}
          </small>
        </div>

      </div>

      {coupons.map((coupon) => {
        const reward = calculateRewardDiscount(
          shop,
          draftBill,
          coupon.id
        );

        const selected =
          selectedCouponId === coupon.id;

        return (
          <div
            key={coupon.id}
            className={
              selected
                ? "reward-option selected"
                : "reward-option"
            }
          >

            <div className="reward-option-info">

              <strong>{t(coupon.name)}</strong>

              {coupon.minimumRedemptionAmount > 0 && (
                <small>
                  {t(
                    "Minimum purchase",
                    "కనీస కొనుగోలు"
                  )}: ₹{coupon.minimumRedemptionAmount}
                </small>
              )}

              {reward.eligible ? (
                <span className="reward-eligible">
                  {t("You save", "మీ ఆదా")} ₹
                  {reward.discount}
                </span>
              ) : (
                <span className="reward-ineligible">
                  {t(reward.reason)}
                </span>
              )}

            </div>

            {selected ? (
              <button
                type="button"
                className="reward-remove-button"
                onClick={() => onSelect(null)}
              >
                <X size={16} />
                {t("Remove", "తొలగించు")}
              </button>
            ) : (
              <button
                type="button"
                className="reward-apply-button"
                disabled={!reward.eligible}
                onClick={() => onSelect(coupon.id)}
              >
                {t("Apply", "వర్తించు")}
              </button>
            )}

          </div>
        );
      })}

      {selectedCouponId &&
        coupons.some(
          (coupon) =>
            coupon.id === selectedCouponId &&
            calculateRewardDiscount(
              shop,
              draftBill,
              coupon.id
            ).eligible
        ) && (
          <div className="reward-applied-message">

            <CheckCircle size={18} />

            {t(
              "Reward selected successfully!",
              "రివార్డ్ విజయవంతంగా ఎంచుకున్నారు!"
            )}

          </div>
        )}

    </section>
  );
}