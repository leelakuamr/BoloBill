import {storageFor} from "../businessStore.mjs";
import {accounts} from "../cloudAccounts.js";
import { getRewardSettings } from "./rewardConfig.js";

// Get shop-wise loyalty records

export function getLoyaltyRecords(shopId) {
  if(accounts.has(shopId))return accounts.get(shopId).loyalty;
  return JSON.parse(
    storageFor(shopId).getItem(
      `bolobill_loyalty_${shopId}`
    ) || "[]"
  );
}

// Save loyalty records

export function saveLoyaltyRecords(shopId, records) {
  storageFor(shopId).setItem(
    `bolobill_loyalty_${shopId}`,
    JSON.stringify(records)
  );
}

// Get individual customer loyalty

export function getCustomerLoyalty(shopId, mobile) {
  return getLoyaltyRecords(shopId).find(
    (record) => record.mobile === mobile
  ) || {
    shopId,
    mobile,
    stars: 0,
    totalVisits: 0,
    coupons: [],
    history: [],
    processedBillIds: [],
    processedVisitIds: [],
  };
}

// Get available coupons

export function getAvailableCoupons(shopId, mobile) {
  const loyalty = getCustomerLoyalty(shopId, mobile);

  return loyalty.coupons.filter(
    (coupon) =>
      coupon.status === "Available" &&
      (
        !coupon.expiresAt ||
        new Date(coupon.expiresAt).getTime() > Date.now()
      )
  );
}

// Award one star after an eligible paid visit

export function awardLoyaltyStar(shop, bill) {
  const settings = getRewardSettings(shop);
  const mobile = String(bill.mobile || "").trim();
  const amount = Number(bill.total);

  if (!settings.enabled) return null;

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return null;
  }

  if (!bill.id || bill.shopId !== shop.id) {
    return null;
  }

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount < Number(settings.minimumQualifyingAmount)
  ) {
    return null;
  }

  if (
    !["Cash", "UPI", "Card"].includes(bill.payment) ||
    ["Unpaid", "Pending", "Failed", "Refunded"]
      .includes(bill.paymentStatus) ||
    ["Cancelled", "Refunded"].includes(bill.status) ||
    (bill.orderStatus && bill.orderStatus !== "Completed")
  ) {
    return null;
  }

  const requiredVisits = Number(settings.requiredVisits);

  if (
    !Number.isInteger(requiredVisits) ||
    requiredVisits < 1
  ) {
    return null;
  }

  const records = getLoyaltyRecords(shop.id);

  const loyalty = getCustomerLoyalty(
    shop.id,
    mobile
  );

  const visitId = bill.visitId || bill.id;

  // Prevent duplicate stars

  if (
    loyalty.processedBillIds.includes(bill.id) ||
    loyalty.processedVisitIds.includes(visitId)
  ) {
    return loyalty;
  }

  const now = new Date().toISOString();

  loyalty.stars += 1;
  loyalty.totalVisits += 1;

  loyalty.processedBillIds.push(bill.id);
  loyalty.processedVisitIds.push(visitId);

  loyalty.history.push({
    id: crypto.randomUUID(),
    type: "Star Earned",
    billId: bill.id,
    visitId,
    amount,
    date: now,
  });

  // Unlock reward

  if (loyalty.stars >= requiredVisits) {
    const coupon = {
      id: crypto.randomUUID(),
      name: settings.rewardName,
      rewardType: settings.rewardType,
      rewardAmount: settings.rewardAmount || 0,
      minimumRedemptionAmount:
        settings.minimumRedemptionAmount || 0,
      eligibleService:
        settings.eligibleService || null,
      eligibleCategory:
        settings.eligibleCategory || null,
      status: "Available",
      issuedAt: now,
      issuedBillId: bill.id,
      issuedVisitId: visitId,
      redeemedAt: null,
      redeemedBillId: null,
      expiresAt: null,
    };

    loyalty.coupons.push(coupon);

    loyalty.history.push({
      id: crypto.randomUUID(),
      type: "Reward Unlocked",
      couponId: coupon.id,
      billId: bill.id,
      date: now,
    });

    // Start next reward cycle

    loyalty.stars -= requiredVisits;
  }

  loyalty.updatedAt = now;

  const exists = records.some(
    (record) => record.mobile === mobile
  );

  const updatedRecords = exists
    ? records.map((record) =>
        record.mobile === mobile ? loyalty : record
      )
    : [...records, loyalty];

  saveLoyaltyRecords(shop.id, updatedRecords);

  return loyalty;
}
export function calculateRewardDiscount(shop, bill, couponId) {
  const mobile = String(bill.mobile || "").trim();
  const total = Number(bill.total);

  const result = {
    eligible: false,
    discount: 0,
    finalAmount: total,
    couponId: null,
    reason: "",
  };

  if (
    bill.shopId !== shop.id ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return {
      ...result,
      reason: "Invalid bill.",
    };
  }

  const coupon = getAvailableCoupons(
    shop.id,
    mobile
  ).find((item) => item.id === couponId);

  if (!coupon) {
    return {
      ...result,
      reason: "No valid reward coupon found.",
    };
  }

  if (
    coupon.issuedBillId === bill.id ||
    coupon.issuedVisitId === (bill.visitId || bill.id)
  ) {
    return {
      ...result,
      reason: "Reward is available from the next visit.",
    };
  }

  let discount = 0;

  // Kirana reward

  if (
    shop.businessType === "kirana" &&
    coupon.rewardType === "discount"
  ) {
    if (total < coupon.minimumRedemptionAmount) {
      return {
        ...result,
        reason: `Minimum purchase ₹${coupon.minimumRedemptionAmount} required.`,
      };
    }

    discount = Number(coupon.rewardAmount);
  }

  // Barber reward

  if (
    shop.businessType === "barber" &&
    coupon.rewardType === "free_service"
  ) {
    const service = (bill.items || []).find(
      (item) =>
        item.rewardEligible === true &&
        Number(item.amount) > 0
    );

    if (!service) {
      return {
        ...result,
        reason: "Add an eligible haircut service.",
      };
    }

    discount = Number(service.amount);
  }

  // Cafe reward

  if (
    shop.businessType === "cafe" &&
    coupon.rewardType === "free_product"
  ) {
    const juice = (bill.items || []).find(
      (item) =>
        item.category === coupon.eligibleCategory &&
        item.rewardEligible === true &&
        Number(item.quantity) > 0 &&
        Number(item.rate) > 0
    );

    if (!juice) {
      return {
        ...result,
        reason: "Add an eligible fresh juice.",
      };
    }

    // Only one juice is free

    discount = Number(juice.rate);
  }

  if (!Number.isFinite(discount) || discount <= 0) {
    return {
      ...result,
      reason: "Reward is not applicable.",
    };
  }

  discount = Math.min(discount, total);
  discount = Math.round(discount * 100) / 100;

  return {
    eligible: true,
    discount,
    finalAmount:
      Math.round((total - discount) * 100) / 100,
    couponId: coupon.id,
    reason: "Reward applied successfully!",
  };
}
export function redeemLoyaltyCoupon(shop, bill, couponId) {
  const mobile = String(bill.mobile || "").trim();

  // Validate customer and bill

  if (
    !/^[6-9]\d{9}$/.test(mobile) ||
    !bill.id ||
    bill.shopId !== shop.id
  ) {
    return {
      success: false,
      message: "Invalid customer or bill.",
    };
  }

  // Verify that the bill is saved

  const bills = JSON.parse(
    storageFor(shop.id).getItem("bolobill_bills") || "[]"
  );

  const savedBill = bills.find(
    (item) =>
      item.id === bill.id &&
      item.shopId === shop.id &&
      item.mobile === mobile
  );

  if (!savedBill) {
    return {
      success: false,
      message: "Save the bill before redeeming the reward.",
    };
  }

  if (
    ["Cancelled", "Refunded"].includes(savedBill.status) ||
    ["Unpaid", "Pending", "Failed", "Refunded"]
      .includes(savedBill.paymentStatus) ||
    savedBill.payment === "Credit" ||
    (savedBill.orderStatus &&
      savedBill.orderStatus !== "Completed")
  ) {
    return {
      success: false,
      message: "Bill is not eligible for redemption.",
    };
  }

  const records = getLoyaltyRecords(shop.id);

  const loyalty = records.find(
    (record) => record.mobile === mobile
  );

  if (!loyalty) {
    return {
      success: false,
      message: "Customer loyalty record not found.",
    };
  }

  const coupon = loyalty.coupons.find(
    (item) => item.id === couponId
  );

  // Prevent duplicate redemption

  if (!coupon || coupon.status !== "Available") {
    return {
      success: false,
      message: "Coupon is unavailable or already redeemed.",
    };
  }

  if (
    loyalty.coupons.some(
      (item) =>
        item.redeemedBillId === savedBill.id ||
        item.redeemedVisitId ===
          (savedBill.visitId || savedBill.id)
    )
  ) {
    return {
      success: false,
      message: "A reward was already used for this visit.",
    };
  }

  // Verify saved reward details

  const reward = calculateRewardDiscount(
    shop,
    {
      ...savedBill,
      total: savedBill.subtotal,
    },
    couponId
  );

  if (
    !reward.eligible ||
    savedBill.rewardCouponId !== couponId ||
    Number(savedBill.rewardDiscount) !== reward.discount ||
    Number(savedBill.total) !== reward.finalAmount
  ) {
    return {
      success: false,
      message: "Invalid reward discount.",
    };
  }

  const now = new Date().toISOString();

  coupon.status = "Redeemed";
  coupon.redeemedAt = now;
  coupon.redeemedBillId = savedBill.id;
  coupon.redeemedVisitId =
    savedBill.visitId || savedBill.id;

  loyalty.history.push({
    id: crypto.randomUUID(),
    type: "Reward Redeemed",
    couponId,
    billId: savedBill.id,
    discount: reward.discount,
    date: now,
  });

  loyalty.updatedAt = now;

  saveLoyaltyRecords(shop.id, records);

  return {
    success: true,
    message: "Reward redeemed successfully!",
    discount: reward.discount,
  };
}