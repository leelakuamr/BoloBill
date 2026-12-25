export const productCategories = [
  "Grains",
  "Pulses",
  "Cooking Oil",
  "Dairy",
  "Spices",
  "Snacks",
  "Beverages",
  "Personal Care",
  "Household",
  "Others",
];

export const productUnits = [
  "kg",
  "g",
  "L",
  "ml",
  "piece",
  "packet",
  "dozen",
];

export const emptyProduct = {
  name: "",
  teluguName: "",
  aliases: "",
  category: "Grains",
  sku: "",
  barcode: "",
  costPrice: "",
  retailPrice: "",
  wholesalePrice: "",
  unit: "kg",
  stock: "",
  lowStock: "5",
  expiryDate: "",
  supplier: "",
  archived: false,
};

export function getProducts(shopId) {
  return JSON.parse(
    localStorage.getItem(
      `bolobill_products_${shopId}`
    ) || "[]"
  );
}

export function saveProducts(shopId, products) {
  localStorage.setItem(
    `bolobill_products_${shopId}`,
    JSON.stringify(products)
  );
}