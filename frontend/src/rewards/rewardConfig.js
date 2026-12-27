import {storageFor} from "../businessStore.mjs";
export const rewardConfig = {
  kirana: {
    enabled: true,
    requiredVisits: 12,
    minimumQualifyingAmount: 0,
    rewardType: "discount",
    rewardAmount: 100,
    minimumRedemptionAmount: 2000,
    rewardName: "₹100 Discount",
  },

  barber: {
    enabled: true,
    requiredVisits: 12,
    minimumQualifyingAmount: 0,
    rewardType: "free_service",
    rewardName: "Free Haircut",
    eligibleService: "owner_selected",
  },

  cafe: {
    enabled: true,
    requiredVisits: 12,
    minimumQualifyingAmount: 0,
    rewardType: "free_product",
    rewardName: "Free Juice",
    eligibleCategory: "Fresh Juice",
  },
};

export function getRewardSettings(shop) {
  const defaults = rewardConfig[shop.businessType];
  if(shop.cloud && shop.businessType==="kirana")return defaults;

  const savedSettings = JSON.parse(
    storageFor(shop.id).getItem(
      `bolobill_rewards_settings_${shop.id}`
    ) || "{}"
  );

  return {
    ...defaults,
    ...savedSettings,
  };
}

export function saveRewardSettings(shopId, settings) {
  storageFor(shopId).setItem(
    `bolobill_rewards_settings_${shopId}`,
    JSON.stringify(settings)
  );
}