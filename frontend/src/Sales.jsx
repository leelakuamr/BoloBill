import Receipt, { ReceiptButton } from "./Receipt";
import { useLabels } from "./useLabels";
import { useState } from "react";
import "./App.css";

function Sales({ telugu, shop }) {
  const t = useLabels();

  const [receipt,setReceipt] = useState(null);
  const [search, setSearch] = useState("");

  const bills = JSON.parse(
  localStorage.getItem("bolobill_bills") || "[]"
).filter((bill) => bill.shopId === shop.id);

  const filteredBills = [...bills]
    .reverse()
    .filter((bill) =>
      `${bill.customer === "Walk-in Customer" && bill.mobile ? "" : bill.customer || ""} ${bill.mobile || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  const totalSales = bills.reduce(
    (sum, bill) => sum + Number(bill.total),
    0
  );

  return (
    <div className="sales-page">
      {receipt && <Receipt history shop={shop} bill={receipt} onClose={()=>setReceipt(null)} />}
      <div className="billing-heading">
        <h1>{t("Sales History", "అమ్మకాల చరిత్ర")}</h1>
        <p>
          {t(
            "View and manage your shop bills.",
            "మీ షాపు బిల్లులను చూడండి."
          )}
        </p>
      </div>

      <div className="sales-summary">
        <div className="billing-panel">
          <p>{t("Total Sales", "మొత్తం అమ్మకాలు")}</p>
          <h1>₹{totalSales.toLocaleString("en-IN")}</h1>
        </div>

        <div className="billing-panel">
          <p>{t("Total Bills", "మొత్తం బిల్లులు")}</p>
          <h1>{bills.length}</h1>
        </div>
      </div>

      <section className="billing-panel">
        <h2>{t("All Bills", "అన్ని బిల్లులు")}</h2>

        <input
          className="sales-search"
          placeholder={t(
            "Search customer or mobile number",
            "పేరు లేదా మొబైల్ నంబర్ వెతకండి"
          )}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {filteredBills.length === 0 ? (
          <p>{t("No bills found.", "బిల్లులు లేవు.")}</p>
        ) : (
          <div className="sales-list">
            {filteredBills.map((bill) => (
              <details className="sales-item" key={bill.id}>
                <summary>
                  <div>
                    <h3>
                      {(bill.customer && bill.customer !== "Walk-in Customer" ? bill.customer : bill.mobile) ||
                        t("Walk-in Customer", "సాధారణ కస్టమర్")}
                    </h3>

                    <p>
                      {new Date(bill.date).toLocaleString("en-IN")}
                    </p>

                    <span>{t(bill.payment)}</span>
                  </div>

                  <strong>₹{bill.total}</strong>
                </summary>

                <div className="sales-details">
                  {bill.items.map((item) => (
                    <div className="sales-detail-row" key={item.id}>
                      <div>
                        <h4>{item.name}</h4>
                        <p>
                          {item.quantity} {item.unit}
                        </p>
                      </div>

                      <strong>₹{item.amount}</strong>
                    </div>
                  ))}
                  {bill.rewardDiscount > 0 && <p>{t("Reward Discount", "రివార్డ్ తగ్గింపు")}: -₹{bill.rewardDiscount}</p>}
                  <ReceiptButton onClick={()=>setReceipt(bill)} />
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Sales;