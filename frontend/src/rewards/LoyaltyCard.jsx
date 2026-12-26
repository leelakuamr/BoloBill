import { useLabels } from "../useLabels";
import { Star, Gift, Phone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import {
  getCustomerLoyalty,
  getAvailableCoupons,
} from "./loyaltyEngine";

import { getRewardSettings } from "./rewardConfig";

import "./LoyaltyCard.css";

export default function LoyaltyCard({
  shop,
  customer,
  telugu,
}) {
  const t = useLabels();

  const loyalty = getCustomerLoyalty(
    shop.id,
    customer.mobile
  );

  const settings = getRewardSettings(shop);

  const coupons = getAvailableCoupons(
    shop.id,
    customer.mobile
  );

  const requiredVisits = Number(settings.requiredVisits);

  const remaining = Math.max(
    0,
    requiredVisits - loyalty.stars
  );

  const redeemedCoupons = loyalty.coupons.filter(
    (coupon) => coupon.status === "Redeemed"
  );

  const qrValue = JSON.stringify({
    type: "bolobill_loyalty",
    shopId: shop.id,
    customerId: customer.id,
  });

  return (
    <article className="loyalty-card">

      {/* Shop branding */}

      <div className="loyalty-card-header">

        <div className="loyalty-shop-logo">

          {shop.logo ? (
            <img src={shop.logo} alt={shop.shopName} />
          ) : (
            <Gift size={28} />
          )}

        </div>

        <div>
          <h3>{shop.shopName}</h3>

          <small>
            {t("LOYALTY REWARDS", "లాయల్టీ రివార్డ్స్")}
          </small>
        </div>

      </div>

      {/* Customer details */}

      <div className="loyalty-customer">

        <h2>{customer.name}</h2>

        <p>
          <Phone size={14} />
          {customer.mobile}
        </p>

      </div>

      {/* Reward information */}

      <div className="loyalty-reward-name">

        <Gift size={22} />

        <strong>{settings.rewardType === "discount" ? "₹" + settings.rewardAmount + " " + t("Discount") : t(settings.rewardName)}</strong>

      </div>

      {!settings.enabled && (
        <p>
          {t(
            "Rewards are currently disabled.",
            "రివార్డ్స్ ప్రస్తుతం నిలిపివేయబడ్డాయి."
          )}
        </p>
      )}

      {/* Star progress */}

      <div className="loyalty-stars">

        {Array.from(
          { length: requiredVisits },
          (_, index) => (
            <div
              key={index}
              className={
                index < loyalty.stars
                  ? "loyalty-star earned"
                  : "loyalty-star"
              }
            >

              <Star
                size={30}
                fill={
                  index < loyalty.stars
                    ? "currentColor"
                    : "none"
                }
              />

            </div>
          )
        )}

      </div>

      <div className="loyalty-progress-text">

        <strong>
          {loyalty.stars}/{requiredVisits}{" "}
          {t("Stars", "స్టార్స్")}
        </strong>

        <span>
          {remaining}{" "}
          {t("visits remaining", "సందర్శనలు మిగిలాయి")}
        </span>

      </div>

      <div
        className="loyalty-progress-track"
        role="progressbar"
        aria-label={t("Loyalty progress")}
        aria-valuemin={0}
        aria-valuemax={requiredVisits}
        aria-valuenow={loyalty.stars}
      >

        <div
          className="loyalty-progress-fill"
          style={{
            width: `${Math.min(
              100,
              (loyalty.stars / requiredVisits) * 100
            )}%`,
          }}
        />

      </div>

      {/* Customer reward statistics */}

      <div className="loyalty-card-stats">

        <div>
          <strong>{loyalty.totalVisits}</strong>
          <small>{t("Paid Visits", "సందర్శనలు")}</small>
        </div>

        <div>
          <strong>{coupons.length}</strong>
          <small>{t("Available", "అందుబాటులో")}</small>
        </div>

        <div>
          <strong>{redeemedCoupons.length}</strong>
          <small>{t("Redeemed", "వాడినవి")}</small>
        </div>

      </div>

      {/* Available rewards */}

      {coupons.length > 0 && (
        <div className="loyalty-coupons">

          <h4>
            {t("Available Rewards", "అందుబాటులో ఉన్న రివార్డ్స్")}
          </h4>

          {coupons.map((coupon) => (
            <div
              className="loyalty-coupon"
              key={coupon.id}
            >

              <Gift size={20} />

              <div>
                <strong>{t(coupon.name)}</strong>

                <small>
                  {coupon.minimumRedemptionAmount > 0
                    ? `${t("Minimum purchase", "కనీస కొనుగోలు")} ₹${coupon.minimumRedemptionAmount}`
                    : t(
                        "Eligible item required",
                        "అర్హత ఉన్న ఐటమ్ అవసరం"
                      )}
                </small>
              </div>

              <span>
                {t("Available", "అందుబాటులో")}
              </span>

            </div>
          ))}

        </div>
      )}

      {/* Customer QR code */}

      <div className="loyalty-card-footer">

        <div>
          <small>BOLOBILL AI</small>

          <p>
            {t(
              "Scan to identify customer",
              "కస్టమర్ గుర్తింపు కోసం స్కాన్ చేయండి"
            )}
          </p>
        </div>

        <div className="loyalty-qr">

          <QRCodeSVG
            value={qrValue}
            size={85}
            level="M"
            marginSize={2}
          />

        </div>

      </div>

    </article>
  );
}