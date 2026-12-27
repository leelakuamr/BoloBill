import {storageFor} from "../businessStore.mjs";
export const cafeCategories = [
  "Tea",
  "Coffee",
  "Fresh Juice",
  "Milkshakes",
  "Snacks",
  "Sandwiches",
  "Desserts",
  "Combos",
  "Others",
];

export const emptyMenuItem = {
  name: "",
  teluguName: "",
  category: "Tea",
  price: "",
  costPrice: "",
  preparationTime: "",
  description: "",
  available: true,
  rewardEligible: false,
  archived: false,
};

export function getMenuItems(shopId) {
  return JSON.parse(
    storageFor(shopId).getItem(
      `bolobill_cafe_menu_${shopId}`
    ) || "[]"
  );
}

export function saveMenuItems(shopId, items) {
  storageFor(shopId).setItem(
    `bolobill_cafe_menu_${shopId}`,
    JSON.stringify(items)
  );
}