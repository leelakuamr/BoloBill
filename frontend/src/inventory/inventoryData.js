import { getProducts, saveProducts } from "../products/productData";

export function getStockMovements(shopId) {
  return JSON.parse(
    localStorage.getItem(
      `bolobill_stock_movements_${shopId}`
    ) || "[]"
  );
}

export function getInventory(shopId) {
  return getProducts(shopId).filter(
    (product) => !product.archived
  );
}

export function getInventorySummary(shopId) {
  const products = getInventory(shopId);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const next30Days = new Date(today);
  next30Days.setDate(today.getDate() + 30);

  return {
    totalProducts: products.length,

    stockValue: products.reduce(
      (sum, product) =>
        sum +
        Number(product.stock || 0) *
          Number(product.costPrice || 0),
      0
    ),

    lowStock: products.filter(
      (product) =>
        Number(product.stock) > 0 &&
        Number(product.stock) <= Number(product.lowStock)
    ),

    outOfStock: products.filter(
      (product) => Number(product.stock) <= 0
    ),

    expired: products.filter(
      (product) =>
        product.expiryDate &&
        new Date(`${product.expiryDate}T00:00:00`) < today
    ),

    expiringSoon: products.filter(
      (product) =>
        product.expiryDate &&
        new Date(`${product.expiryDate}T00:00:00`) >= today &&
        new Date(`${product.expiryDate}T00:00:00`) <= next30Days
    ),
  };
}

export function updateStock(
  shopId,
  productId,
  type,
  quantity,
  reason = ""
) {
  const products = getProducts(shopId);

  const product = products.find(
    (item) =>
      item.id === productId && !item.archived
  );

  if (!product) {
    throw new Error("Product not found.");
  }

  const qty = Number(quantity);

  if (
    String(quantity).trim() === "" ||
    !Number.isFinite(qty) ||
    qty < 0 ||
    (type !== "Adjustment" && qty === 0)
  ) {
    throw new Error("Enter a valid quantity.");
  }

  const oldStock = Number(product.stock || 0);

  if (!Number.isFinite(oldStock) || oldStock < 0) {
    throw new Error("Invalid existing stock.");
  }

  let newStock;

  if (type === "Stock In") {
    newStock = oldStock + qty;
  } else if (type === "Stock Out") {
    newStock = oldStock - qty;
  } else if (type === "Adjustment") {
    newStock = qty;
  } else {
    throw new Error("Invalid stock movement type.");
  }

  if (newStock < 0 || !Number.isFinite(newStock)) {
    throw new Error("Insufficient stock or invalid quantity.");
  }

  newStock = Number(newStock.toFixed(6));

  const movement = {
    id: crypto.randomUUID(),
    shopId,
    productId,
    productName: product.name,
    type,
    quantity: qty,
    unit: product.unit,
    oldStock,
    newStock,
    change: Number((newStock - oldStock).toFixed(6)),
    reason: reason.trim(),
    date: new Date().toISOString(),
  };

  const updatedProducts = products.map((item) =>
    item.id === productId
      ? {
          ...item,
          stock: newStock,
          updatedAt: new Date().toISOString(),
        }
      : item
  );

  const movements = getStockMovements(shopId);

  try {
    saveProducts(shopId, updatedProducts);

    localStorage.setItem(
      `bolobill_stock_movements_${shopId}`,
      JSON.stringify([...movements, movement])
    );
  } catch (error) {
    saveProducts(shopId, products);
    throw error;
  }

  return movement;
}