import {useLabels} from "./useLabels";
import {stockLabel} from "./stockDisplay.mjs";
import "./GuestDemo.css";
export default function GuestCatalog({shop,active}){
 const t=useLabels(),customers=active==="Customers";
 return <section className="billing-panel bb-demo-catalog">
  <h1>{customers?t("Sample customers","నమూనా కస్టమర్లు"):active==="Inventory"?t("Sample stock","నమూనా స్టాక్"):t("Sample products","నమూనా వస్తువులు")}</h1>
  <p className="muted">{t("Read-only sample catalogue. Demo sales update sample stock.","నమూనా వివరాలు మాత్రమే. డెమో బిల్లులు నమూనా స్టాక్‌ను మారుస్తాయి.")}</p>
  <div className="bb-demo-table">
   <table>
    <thead><tr>{(customers?[t("Customer"),t("Type","రకం")]:[t("Product"),t("Retail"),t("Stock")]).map(x=><th key={x}>{x}</th>)}</tr></thead>
    <tbody>{customers?shop.cloud.customers.map(c=><tr key={c.id}><td>{c.name}</td><td>{t("Sample customer","నమూనా కస్టమర్")}</td></tr>):
      shop.cloud.products.map(p=><tr key={p.id}><td>{p.name}<small>{p.teluguName}</small></td><td>₹{p.retailPrice}/{p.unit}</td><td>{stockLabel(p.stock)} {p.unit}</td></tr>)}</tbody>
   </table>
  </div>
 </section>;
}
