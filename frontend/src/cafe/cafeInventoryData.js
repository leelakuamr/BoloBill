import {storageFor} from "../businessStore.mjs";
export const ingredientCategories = [
  "Dairy",
  "Fruits",
  "Vegetables",
  "Beverages",
  "Grains",
  "Sweeteners",
  "Spices",
  "Packaging",
  "Others",
];

export const ingredientUnits = [
  "kg",
  "g",
  "L",
  "ml",
  "piece",
  "packet",
  "dozen",
];

export const emptyIngredient = {
  name: "",
  teluguName: "",
  category: "Dairy",
  unit: "L",
  stock: "",
  lowStock: "",
  costPrice: "",
  supplier: "",
  expiryDate: "",
  archived: false,
};

export function getIngredients(shopId) {
  return JSON.parse(
    storageFor(shopId).getItem(
      `bolobill_ingredients_${shopId}`
    ) || "[]"
  );
}

export function saveIngredients(shopId, ingredients) {
  storageFor(shopId).setItem(
    `bolobill_ingredients_${shopId}`,
    JSON.stringify(ingredients)
  );
}

export function getIngredientMovements(shopId) {
  return JSON.parse(
    storageFor(shopId).getItem(
      `bolobill_ingredient_movements_${shopId}`
    ) || "[]"
  );
}

export function getCafeInventorySummary(shopId) {
  const ingredients = getIngredients(shopId).filter(
    (item) => !item.archived
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const next30Days = new Date(today);
  next30Days.setDate(today.getDate() + 30);

  return {
    totalIngredients: ingredients.length,

    stockValue: ingredients.reduce(
      (sum, item) =>
        sum +
        Number(item.stock || 0) *
          Number(item.costPrice || 0),
      0
    ),

    lowStock: ingredients.filter(
      (item) =>
        Number(item.stock) > 0 &&
        Number(item.stock) <= Number(item.lowStock)
    ),

    outOfStock: ingredients.filter(
      (item) => Number(item.stock) <= 0
    ),

    expired: ingredients.filter(
      (item) =>
        item.expiryDate &&
        new Date(`${item.expiryDate}T00:00:00`) < today
    ),

    expiringSoon: ingredients.filter(
      (item) =>
        item.expiryDate &&
        new Date(`${item.expiryDate}T00:00:00`) >= today &&
        new Date(`${item.expiryDate}T00:00:00`) <= next30Days
    ),
  };
}

export function updateIngredientStock(
  shopId,
  ingredientId,
  type,
  quantity,
  reason = ""
) {
  const ingredients = getIngredients(shopId);

  const ingredient = ingredients.find(
    (item) =>
      item.id === ingredientId && !item.archived
  );

  if (!ingredient) {
    throw new Error("Ingredient not found.");
  }

  if (
    !["Stock In", "Stock Out", "Adjustment"].includes(type)
  ) {
    throw new Error("Invalid movement type.");
  }

  const qty = Number(quantity);

  if (
    quantity === null ||
    String(quantity).trim() === "" ||
    !Number.isFinite(qty) ||
    qty < 0 ||
    (type !== "Adjustment" && qty === 0)
  ) {
    throw new Error("Enter a valid quantity.");
  }

  if (!reason.trim()) {
    throw new Error("Enter a reason.");
  }

  const oldStock = Number(ingredient.stock || 0);

  if (!Number.isFinite(oldStock) || oldStock < 0) {
    throw new Error("Invalid existing stock.");
  }

  let newStock;

  if (type === "Stock In") {
    newStock = oldStock + qty;
  } else if (type === "Stock Out") {
    newStock = oldStock - qty;
  } else {
    newStock = qty;
  }

  if (!Number.isFinite(newStock) || newStock < -1e-9) {
    throw new Error("Insufficient stock.");
  }

  newStock = Math.max(
    0,
    Number(newStock.toFixed(9))
  );

  const movement = {
    id: crypto.randomUUID(),
    shopId,
    ingredientId,
    ingredientName: ingredient.name,
    type,
    quantity: qty,
    unit: ingredient.unit,
    oldStock,
    newStock,
    change: Number((newStock - oldStock).toFixed(9)),
    reason: reason.trim(),
    date: new Date().toISOString(),
  };

  const updatedIngredients = ingredients.map((item) =>
    item.id === ingredientId
      ? {
          ...item,
          stock: newStock,
          updatedAt: new Date().toISOString(),
        }
      : item
  );

  const movements = getIngredientMovements(shopId);

  const ingredientsKey =
    `bolobill_ingredients_${shopId}`;

  const movementsKey =
    `bolobill_ingredient_movements_${shopId}`;

  const snapshots = new Map([
    [ingredientsKey, storageFor(shopId).getItem(ingredientsKey)],
    [movementsKey, storageFor(shopId).getItem(movementsKey)],
  ]);

  try {
    saveIngredients(shopId, updatedIngredients);

    storageFor(shopId).setItem(
      movementsKey,
      JSON.stringify([...movements, movement])
    );
  } catch (error) {
    let rollbackFailed = false;

    for (const [key, value] of snapshots) {
      try {
        if (value === null) {
          storageFor(shopId).removeItem(key);
        } else {
          storageFor(shopId).setItem(key, value);
        }
      } catch (restoreError) {
        rollbackFailed = true;
        console.error(restoreError);
      }
    }

    if (rollbackFailed) {
      throw new Error(
        "Storage recovery failed. Check stock before retrying.", {cause:error}
      );
    }

    throw error;
  }

  return movement;
}

const unitFactors = {
  kg: 1000,
  g: 1,
  L: 1000,
  ml: 1,
  piece: 1,
  packet: 1,
  dozen: 12,
};

const unitGroups = {
  kg: "weight",
  g: "weight",
  L: "volume",
  ml: "volume",
  piece: "count",
  dozen: "count",
  packet: "packet",
};

export function convertIngredientQuantity(
  quantity,
  fromUnit,
  toUnit
) {
  const qty = Number(quantity);

  if (
    quantity === null ||
    String(quantity).trim() === "" ||
    !Number.isFinite(qty) ||
    qty < 0
  ) {
    throw new Error("Invalid quantity.");
  }

  if (
    !ingredientUnits.includes(fromUnit) ||
    !ingredientUnits.includes(toUnit) ||
    unitGroups[fromUnit] !== unitGroups[toUnit]
  ) {
    throw new Error("Incompatible ingredient units.");
  }

  return Number(
    (
      (qty * unitFactors[fromUnit]) /
      unitFactors[toUnit]
    ).toFixed(9)
  );
}