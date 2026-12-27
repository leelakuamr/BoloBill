import {stockLabel} from "../stockDisplay.mjs";
import {matchesShopAlias} from "../voiceItem.js";
import { useLabels } from "../useLabels";
import { useState } from "react";
import {
  Package,
  IndianRupee,
  AlertTriangle,
  PackageX,
  CalendarClock,
  Search,
  History,
  Warehouse,
} from "lucide-react";

import {getInventorySummary} from "./inventoryData";

import "./Inventory.css";

const money = (value) =>
  `₹${Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export default function Inventory({ shop, telugu }) {
  const t = useLabels();

  const [products, setProducts] = useState(
    () => shop.cloud.products.filter(p=>!p.archived)
  );

  const [summary, setSummary] = useState(
    () => getInventorySummary(shop.id,shop.cloud.products.filter(p=>!p.archived))
  );

  const [movements, setMovements] = useState(
    () => shop.cloud.moves
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedId, setSelectedId] = useState("");
  const [type, setType] = useState("Stock In");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const selected = products.find(
    (item) => item.id === selectedId
  );

  const filtered = products.filter((product) => {
    const matchesSearch =
      `${product.name} ${product.teluguName || ""} ${product.supplier || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()) || matchesShopAlias(search,product);

    let matchesFilter = true;

    if (filter === "Low Stock") {
      matchesFilter = summary.lowStock.some(
        (item) => item.id === product.id
      );
    }

    if (filter === "Out of Stock") {
      matchesFilter = summary.outOfStock.some(
        (item) => item.id === product.id
      );
    }

    if (filter === "Expiring Soon") {
      matchesFilter = summary.expiringSoon.some(
        (item) => item.id === product.id
      );
    }

    if (filter === "Expired") {
      matchesFilter = summary.expired.some(
        (item) => item.id === product.id
      );
    }

    return matchesSearch && matchesFilter;
  });

  function refreshInventory() {
    setProducts(shop.cloud.products.filter(p=>!p.archived));
    setSummary(getInventorySummary(shop.id,shop.cloud.products.filter(p=>!p.archived)));
    setMovements(shop.cloud.moves);
  }

  async function handleUpdate(event) {
    event.preventDefault();

    setMessage("");
    setError(false);

    if (!selected) return;

    if (!reason.trim()) {
      setError(true);
      setMessage(
        t("Enter a reason.", "కారణం నమోదు చేయండి.")
      );
      return;
    }

    try {
      if(!String(quantity).trim() || !Number.isFinite(Number(quantity)) || Number(quantity)<0 || (Number(quantity)===0 && type!=="Adjustment"))throw Error("Enter a valid quantity.");
      await shop.cloud.write("stock",{productId:selectedId,type,quantity:Number(quantity),reason});

      refreshInventory();
      setQuantity("");
      setReason("");

      setMessage(
        t(
          "Stock updated successfully!",
          "స్టాక్ విజయవంతంగా నవీకరించబడింది!"
        )
      );
    } catch (err) {
      setError(true);
      setMessage(err.message);
    }
  }

  function selectProduct(productId) {
    setSelectedId(productId);
    setQuantity("");
    setReason("");
    setMessage("");
    setError(false);
  }

  function stockStatus(product) {
    if (Number(product.stock) <= 0) {
      return {
        label: t("Out of Stock", "స్టాక్ లేదు"),
        className: "danger",
      };
    }

    if (
      Number(product.stock) <= Number(product.lowStock)
    ) {
      return {
        label: t("Low Stock", "తక్కువ స్టాక్"),
        className: "warning",
      };
    }

    return {
      label: t("In Stock", "స్టాక్ ఉంది"),
      className: "success",
    };
  }

  const stats = [
    {
      icon: Package,
      label: t("Total Products", "మొత్తం ఉత్పత్తులు"),
      value: summary.totalProducts,
      color: "green",
    },
    {
      icon: IndianRupee,
      label: t("Stock Value", "స్టాక్ విలువ"),
      value: money(summary.stockValue),
      color: "green",
    },
    {
      icon: AlertTriangle,
      label: t("Low Stock", "తక్కువ స్టాక్"),
      value: summary.lowStock.length,
      color: "orange",
    },
    {
      icon: PackageX,
      label: t("Out of Stock", "స్టాక్ లేదు"),
      value: summary.outOfStock.length,
      color: "red",
    },
    {
      icon: CalendarClock,
      label: t("Expiring Soon", "త్వరలో గడువు ముగుస్తుంది"),
      value: summary.expiringSoon.length,
      color: "orange",
    },
    {
      icon: CalendarClock,
      label: t("Expired", "గడువు ముగిసింది"),
      value: summary.expired.length,
      color: "red",
    },
  ];

  const filters = [
    ["All", "అన్నీ"],
    ["Low Stock", "తక్కువ స్టాక్"],
    ["Out of Stock", "స్టాక్ లేదు"],
    ["Expiring Soon", "త్వరలో గడువు"],
    ["Expired", "గడువు ముగిసింది"],
  ];

  return (
    <div className="inventory-page">
      <div className="inventory-heading">
        <p className="eyebrow">{t("STOCK MANAGEMENT")}</p>

        <h1>
          {t("Inventory Management", "స్టాక్ నిర్వహణ")}
        </h1>

        <p className="muted">
          {t(
            "Track stock, manage inventory and monitor expiry dates.",
            "స్టాక్ మరియు గడువు తేదీలను నిర్వహించండి."
          )}
        </p>
      </div>

      <div className="inventory-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className="inventory-stat"
              key={stat.label}
            >
              <div
                className={`inventory-stat-icon ${stat.color}`}
              >
                <Icon size={24} />
              </div>

              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          );
        })}
      </div>

      <div className="inventory-layout">
        <section className="inventory-panel">
          <h2>{t("Current Stock", "ప్రస్తుత స్టాక్")}</h2>

          <div className="inventory-search">
            <Search size={20} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                "Search products or suppliers...",
                "ఉత్పత్తులు లేదా సరఫరాదారులను వెతకండి..."
              )}
            />
          </div>

          <div className="inventory-filters">
            {filters.map(([en, te]) => (
              <button
                type="button"
                key={en}
                className={filter === en ? "active" : ""}
                onClick={() => setFilter(en)}
              >
                {t(en, te)}
              </button>
            ))}
          </div>

          <div className="inventory-table-wrapper">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>{t("Product", "ఉత్పత్తి")}</th>
                  <th>{t("Stock", "స్టాక్")}</th>
                  <th>{t("Value", "విలువ")}</th>
                  <th>{t("Status", "స్థితి")}</th>
                  <th>{t("Expiry", "గడువు")}</th>
                  <th>{t("Action", "చర్య")}</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((product) => {
                  const status = stockStatus(product);

                  return (
                    <tr key={product.id}>
                      <td>
                        <strong>
                          {telugu && product.teluguName
                            ? product.teluguName
                            : product.name}
                        </strong>

                        <small>
                          {t(product.category)}
                        </small>

                        {product.supplier && (
                          <small>{product.supplier}</small>
                        )}
                      </td>

                      <td>
                        <span title={String(product.stock)}>{stockLabel(product.stock)}</span> {product.unit}
                      </td>

                      <td>
                        {money(
                          Number(product.stock || 0) *
                          Number(product.costPrice || 0)
                        )}
                      </td>

                      <td>
                        <span
                          className={`inventory-status ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td>
                        {product.expiryDate || "—"}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="inventory-manage"
                          onClick={() =>
                            selectProduct(product.id)
                          }
                        >
                          {t("Manage", "నిర్వహించండి")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filtered.length === 0 && (
              <div className="inventory-empty">
                <Warehouse size={42} />
                <p>
                  {t(
                    "No products found.",
                    "ఉత్పత్తులు కనుగొనబడలేదు."
                  )}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="inventory-panel">
          <h2>
            {t("Stock Movement", "స్టాక్ మార్పులు")}
          </h2>

          <form
            className="inventory-form"
            onSubmit={handleUpdate}
          >
            <label>
              {t("Select Product", "ఉత్పత్తిని ఎంచుకోండి")}

              <select
                value={selectedId}
                onChange={(e) =>
                  selectProduct(e.target.value)
                }
                required
              >
                <option value="">
                  {t("Choose product", "ఉత్పత్తిని ఎంచుకోండి")}
                </option>

                {products.map((product) => (
                  <option
                    key={product.id}
                    value={product.id}
                  >
                    {product.name}
                  </option>
                ))}
              </select>
            </label>

            {selected && (
              <div className="inventory-current-stock">
                <span>
                  {t("Available Stock", "అందుబాటులో ఉన్న స్టాక్")}
                </span>

                <strong>
                  <span title={String(selected.stock)}>{stockLabel(selected.stock)}</span> {selected.unit}
                </strong>
              </div>
            )}

            <label>
              {t("Movement Type", "మార్పు రకం")}

              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setQuantity("");
                  setMessage("");
                }}
              >
                <option value="Stock In">
                  {t("Stock In", "స్టాక్ జోడించండి")}
                </option>

                <option value="Stock Out">
                  {t("Stock Out", "స్టాక్ తగ్గించండి")}
                </option>

                <option value="Adjustment">
                  {t("Adjustment", "స్టాక్ సరిచేయండి")}
                </option>
              </select>
            </label>

            <label>
              {type === "Adjustment"
                ? t("New Stock Quantity", "కొత్త స్టాక్ పరిమాణం")
                : t("Quantity", "పరిమాణం")}

              {selected && ` (${selected.unit})`}

              <input
                type="number"
                min={type === "Adjustment" ? "0" : "0.000001"}
                step="0.000001"
                value={quantity}
                onChange={(e) =>
                  setQuantity(e.target.value)
                }
                required
              />
            </label>

            <label>
              {t("Reason", "కారణం")}

              <textarea
                rows={3}
                value={reason}
                onChange={(e) =>
                  setReason(e.target.value)
                }
                placeholder={t(
                  "New purchase, damaged, expired...",
                  "కొత్త కొనుగోలు, పాడైన స్టాక్..."
                )}
                required
              />
            </label>

            <button
              type="submit"
              className="primary-button"
              disabled={!selected}
            >
              {t("Update Stock", "స్టాక్ నవీకరించండి")}
            </button>

            {message && (
              <p
                role="status"
                className={`inventory-message ${
                  error ? "error" : "success"
                }`}
              >
                {message}
              </p>
            )}
          </form>
        </section>
      </div>

      <section className="inventory-panel">
        <div className="inventory-history-heading">
          <History size={23} />

          <h2>
            {t("Stock Movement History", "స్టాక్ మార్పుల చరిత్ర")}
          </h2>
        </div>

        <div className="inventory-table-wrapper">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>{t("Product", "ఉత్పత్తి")}</th>
                <th>{t("Type", "రకం")}</th>
                <th>{t("Previous", "మునుపటి స్టాక్")}</th>
                <th>{t("Change", "మార్పు")}</th>
                <th>{t("New Stock", "కొత్త స్టాక్")}</th>
                <th>{t("Reason", "కారణం")}</th>
                <th>{t("Date", "తేదీ")}</th>
              </tr>
            </thead>

            <tbody>
              {[...movements].reverse().map((item) => (
                <tr key={item.id}>
                  <td>{item.productName}</td>
                  <td>{t(item.type)}</td>

                  <td>
                    <span title={String(item.oldStock)}>{stockLabel(item.oldStock)}</span> {item.unit}
                  </td>

                  <td
                    className={
                      item.change >= 0
                        ? "inventory-positive"
                        : "inventory-negative"
                    }
                  >
                    {item.change > 0 ? "+" : ""}
                    <span title={String(item.change)}>{stockLabel(item.change)}</span> {item.unit}
                  </td>

                  <td>
                    <span title={String(item.newStock)}>{stockLabel(item.newStock)}</span> {item.unit}
                  </td>

                  <td>{item.reason}</td>

                  <td>
                    {new Date(item.date).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {movements.length === 0 && (
            <div className="inventory-empty">
              <History size={38} />

              <p>
                {t(
                  "No stock movements yet.",
                  "ఇంకా స్టాక్ మార్పులు లేవు."
                )}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}