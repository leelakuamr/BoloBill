import { useLabels } from "../useLabels";
import { useState } from "react";
import {
  Package,
  Plus,
  Search,
  Pencil,
  Archive,
  X,
  AlertTriangle,
  IndianRupee,
} from "lucide-react";

import {
  productCategories,
  productUnits,
  emptyProduct,
  getProducts,
  saveProducts,
} from "./productData";

import "./Products.css";

export default function Products({ shop, telugu }) {
  const t = useLabels();

  const [products, setProducts] = useState(
    () => getProducts(shop.id)
  );

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyProduct });
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const activeProducts = products.filter(
    (product) => !product.archived
  );

  const lowStockProducts = activeProducts.filter(
    (product) =>
      Number(product.stock) <= Number(product.lowStock)
  );

  const inventoryValue = activeProducts.reduce(
    (sum, product) =>
      sum + Number(product.costPrice) * Number(product.stock),
    0
  );

  const filteredProducts = activeProducts.filter(
    (product) => {
      const matchesSearch = `
        ${product.name}
        ${product.teluguName}
        ${product.aliases}
        ${product.sku}
        ${product.barcode}
      `
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "All" ||
        product.category === category;

      return matchesSearch && matchesCategory;
    }
  );

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddForm() {
    setForm({ ...emptyProduct });
    setEditingId(null);
    setMessage("");
    setShowForm(true);
  }

  function editProduct(product) {
    setForm({ ...product });
    setEditingId(product.id);
    setMessage("");
    setShowForm(true);
  }

  function persistProducts(updatedProducts) {
    try {
      saveProducts(shop.id, updatedProducts);
      setProducts(updatedProducts);
      return true;
    } catch {
      setMessage(
        t("Unable to save products.", "వస్తువులు సేవ్ కాలేదు.")
      );
      return false;
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (
      !form.name.trim() ||
      form.retailPrice === "" ||
      Number(form.retailPrice) <= 0 ||
      Number(form.costPrice) < 0 ||
      Number(form.stock) < 0 ||
      Number(form.lowStock) < 0
    ) {
      setMessage(
        t(
          "Enter valid product details.",
          "సరైన వస్తువు వివరాలు నమోదు చేయండి."
        )
      );
      return;
    }

    const product = {
      ...form,
      id: editingId || crypto.randomUUID(),
      shopId: shop.id,
      name: form.name.trim(),
      costPrice: Number(form.costPrice),
      retailPrice: Number(form.retailPrice),
      wholesalePrice:
        form.wholesalePrice === ""
          ? null
          : Number(form.wholesalePrice),
      stock: Number(form.stock),
      lowStock: Number(form.lowStock),
      updatedAt: new Date().toISOString(),
    };

    const updatedProducts = editingId
      ? products.map((item) =>
          item.id === editingId ? product : item
        )
      : [...products, product];

    if (persistProducts(updatedProducts)) {
      setShowForm(false);
      setEditingId(null);

      setMessage(
        t(
          "Product saved successfully!",
          "వస్తువు సేవ్ అయింది!"
        )
      );
    }
  }

  function archiveProduct(id) {
    const confirmed = window.confirm(
      t(
        "Archive this product?",
        "ఈ వస్తువును ఆర్కైవ్ చేయాలా?"
      )
    );

    if (!confirmed) return;

    const updatedProducts = products.map((product) =>
      product.id === id
        ? { ...product, archived: true }
        : product
    );

    if (persistProducts(updatedProducts)) {
      setMessage(
        t("Product archived.", "వస్తువు ఆర్కైవ్ అయింది.")
      );
    }
  }

  return (
    <div className="products-page">
      <div className="products-heading">
        <div>
          <p className="eyebrow">{t("PRODUCT MANAGEMENT")}</p>

          <h1>{t("Products", "వస్తువులు")}</h1>

          <p>
            {t(
              "Manage your products, prices and stock.",
              "వస్తువులు, ధరలు మరియు స్టాక్ నిర్వహించండి."
            )}
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          {t("Add Product", "వస్తువు జోడించండి")}
        </button>
      </div>

      <div className="product-stats">
        <div className="product-stat">
          <Package size={25} />

          <p>{t("Total Products", "మొత్తం వస్తువులు")}</p>

          <h2>{activeProducts.length}</h2>
        </div>

        <div className="product-stat">
          <AlertTriangle size={25} />

          <p>{t("Low Stock", "తక్కువ స్టాక్")}</p>

          <h2>{lowStockProducts.length}</h2>
        </div>

        <div className="product-stat">
          <IndianRupee size={25} />

          <p>{t("Inventory Value", "స్టాక్ విలువ")}</p>

          <h2>
            ₹{inventoryValue.toLocaleString("en-IN")}
          </h2>
        </div>
      </div>

      {message && !showForm && (
        <p className="product-message" role="status">
          {message}
        </p>
      )}

      <div className="product-toolbar">
        <div className="product-search">
          <Search size={20} />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder={t(
              "Search products...",
              "వస్తువులు వెతకండి..."
            )}
          />
        </div>

        <select
          value={category}
          onChange={(event) =>
            setCategory(event.target.value)
          }
        >
          <option value="All">
            {t("All Categories", "అన్ని విభాగాలు")}
          </option>

          {productCategories.map((item) => (
            <option key={item} value={item}>{t(item)}</option>
          ))}
        </select>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="product-empty">
          <Package size={48} />

          <h2>{t("No products found", "వస్తువులు లేవు")}</h2>

          <p>
            {t(
              "Add products or change your search.",
              "వస్తువులు జోడించండి లేదా వెతకండి."
            )}
          </p>

          <button
            className="primary-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            {t("Add Product", "వస్తువు జోడించండి")}
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <div className="product-card" key={product.id}>
              <div className="product-card-top">
                <div className="product-icon">
                  <Package size={25} />
                </div>

                <span
                  className={`stock-badge ${
                    product.stock === 0
                      ? "out-stock"
                      : product.stock <= product.lowStock
                      ? "low-stock"
                      : "in-stock"
                  }`}
                >
                  {product.stock === 0
                    ? t("Out of Stock", "స్టాక్ లేదు")
                    : product.stock <= product.lowStock
                    ? t("Low Stock", "తక్కువ స్టాక్")
                    : t("In Stock", "స్టాక్ ఉంది")}
                </span>
              </div>

              <h3>
                {telugu
                  ? product.teluguName || product.name
                  : product.name}
              </h3>

              <p>{t(product.category)}</p>

              <div className="product-price">
                ₹{product.retailPrice}/{product.unit}
              </div>

              <div className="product-details">
                <span>
                  {t("Cost", "కొనుగోలు ధర")}: ₹
                  {product.costPrice}
                </span>

                <span>
                  {t("Wholesale", "టోకు ధర")}:{" "}
                  {product.wholesalePrice === null
                    ? "—"
                    : `₹${product.wholesalePrice}`}
                </span>

                <span>
                  {t("Stock", "స్టాక్")}: {product.stock}{" "}
                  {product.unit}
                </span>
              </div>

              <div className="product-card-actions">
                <button
                  onClick={() => editProduct(product)}
                >
                  <Pencil size={16} />
                  {t("Edit", "మార్చండి")}
                </button>

                <button
                  onClick={() => archiveProduct(product.id)}
                >
                  <Archive size={16} />
                  {t("Archive", "ఆర్కైవ్")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="product-modal-overlay">
          <div
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-title"
          >
            <div className="product-modal-heading">
              <h2 id="product-form-title">
                {editingId
                  ? t("Edit Product", "వస్తువు మార్చండి")
                  : t("Add New Product", "కొత్త వస్తువు")}
              </h2>

              <button
                type="button"
                aria-label={t("Close")}
                onClick={() => setShowForm(false)}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="product-form-grid">
                {[
                  ["name", "Product Name", "వస్తువు పేరు"],
                  ["teluguName", "Telugu Name", "తెలుగు పేరు"],
                  ["aliases", "Alternative Names", "ఇతర పేర్లు"],
                  ["sku", "SKU", "SKU"],
                  ["barcode", "Barcode", "బార్‌కోడ్"],
                  ["supplier", "Supplier", "సరఫరాదారు"],
                ].map(([name, en, te]) => (
                  <label key={name}>
                    {t(en, te)}{name === "name" && " *"}

                    <input
                      name={name}
                      value={form[name]}
                      onChange={updateField}
                      required={name === "name"}
                    />
                  </label>
                ))}

                <label>
                  {t("Category", "విభాగం")}

                  <select
                    name="category"
                    value={form.category}
                    onChange={updateField}
                  >
                    {productCategories.map((item) => (
                      <option key={item} value={item}>{t(item)}</option>
                    ))}
                  </select>
                </label>

                <label>
                  {t("Unit", "యూనిట్")}

                  <select
                    name="unit"
                    value={form.unit}
                    onChange={updateField}
                  >
                    {productUnits.map((item) => (
                      <option key={item} value={item}>{t(item)}</option>
                    ))}
                  </select>
                </label>

                {[
                  ["costPrice", "Cost Price (₹)", "కొనుగోలు ధర"],
                  ["retailPrice", "Retail Price (₹)", "అమ్మకం ధర"],
                  ["wholesalePrice", "Wholesale Price (₹)", "టోకు ధర"],
                  ["stock", "Stock Quantity", "స్టాక్ పరిమాణం"],
                  ["lowStock", "Low Stock Limit", "కనీస స్టాక్"],
                ].map(([name, en, te]) => (
                  <label key={name}>
                    {t(en, te)}{name !== "wholesalePrice" && " *"}

                    <input
                      type="number"
                      name={name}
                      min={name === "retailPrice" ? "0.01" : "0"}
                      step="any"
                      value={form[name]}
                      onChange={updateField}
                      required={name !== "wholesalePrice"}
                    />
                  </label>
                ))}

                <label>
                  {t("Expiry Date", "గడువు తేదీ")}

                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={updateField}
                  />
                </label>
              </div>

              {message && (
                <p role="status">{message}</p>
              )}

              <div className="product-form-actions">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  {t("Cancel", "రద్దు")}
                </button>

                <button
                  className="primary-button"
                  type="submit"
                >
                  {t("Save Product", "సేవ్ చేయండి")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}