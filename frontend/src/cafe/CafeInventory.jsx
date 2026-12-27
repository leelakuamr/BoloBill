import {transact} from "../businessStore.mjs";
import { useLabels } from "../useLabels";
import { useState } from "react";
import { Package, IndianRupee, AlertTriangle, PackageX, CalendarClock, Search, History } from "lucide-react";
import { ingredientCategories, ingredientUnits, emptyIngredient, getIngredients, saveIngredients, getIngredientMovements, getCafeInventorySummary, updateIngredientStock } from "./cafeInventoryData";
import "../inventory/Inventory.css";

export default function CafeInventory({ shop, telugu }) {
  const t = useLabels();
  const money = n => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState({ ...emptyIngredient });
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedId, setSelectedId] = useState("");
  const [type, setType] = useState("Stock In");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const ingredients = getIngredients(shop.id).filter(i => !i.archived);
  const summary = getCafeInventorySummary(shop.id);
  const movements = getIngredientMovements(shop.id);
  const selected = ingredients.find(i => i.id === selectedId);
  const refresh = () => setRevision(v => v + 1);
  const notify = (msg, failed = false) => { setMessage(msg); setError(failed); };
  const reset = () => { setForm({ ...emptyIngredient }); setEditing(null); };
  const change = (key, value) => setForm(f => ({ ...f, [key]: value }));
  async function save(event) {
    event.preventDefault();
    try {
      const all = getIngredients(shop.id);
      const old = all.find(i => i.id === editing && !i.archived);
      if (editing && !old) throw new Error(t("Ingredient no longer exists.", "పదార్థం అందుబాటులో లేదు."));
      const name = form.name.trim();
      if (!name || !ingredientUnits.includes(form.unit) || !ingredientCategories.includes(form.category)) throw new Error(t("Enter valid ingredient details.", "సరైన వివరాలు నమోదు చేయండి."));
      if (all.some(i => !i.archived && i.id !== editing && i.name.trim().toLowerCase() === name.toLowerCase())) throw new Error(t("Ingredient already exists.", "పదార్థం ఇప్పటికే ఉంది."));
      for (const key of ["lowStock", "costPrice", ...(!editing ? ["stock"] : [])]) {
        if (String(form[key]).trim() === "" || !Number.isFinite(Number(form[key])) || Number(form[key]) < 0) throw new Error(t("Enter valid non-negative numbers.", "సరైన సంఖ్యలు నమోదు చేయండి."));
      }
      const now = new Date().toISOString();
      const item = { ...old, ...form, id: old?.id || crypto.randomUUID(), shopId: shop.id, name, teluguName: form.teluguName.trim(), supplier: form.supplier.trim(), stock: old ? old.stock : Number(form.stock), unit: old ? old.unit : form.unit, lowStock: Number(form.lowStock), costPrice: Number(form.costPrice), archived: false, createdAt: old?.createdAt || now, updatedAt: now };
      await transact(shop.id,()=>saveIngredients(shop.id, old ? all.map(i => i.id === old.id ? item : i) : [...all, item]));
      reset(); refresh(); notify(t("Ingredient saved.", "పదార్థం సేవ్ అయింది."));
    } catch (e) { notify(e.message, true); }
  }
  async function archive(item) {
    if (!window.confirm(`${t("Archive", "ఆర్కైవ్")} ${item.name}?`)) return;
    try {
      await transact(shop.id,()=>saveIngredients(shop.id, getIngredients(shop.id).map(i => i.id === item.id ? { ...i, archived: true, updatedAt: new Date().toISOString() } : i)));
      if (editing === item.id) reset();
      if (selectedId === item.id) setSelectedId("");
      refresh(); notify(t("Ingredient archived.", "పదార్థం ఆర్కైవ్ అయింది."));
    } catch (e) { notify(e.message, true); }
  }
  async function move(event) {
    event.preventDefault();
    try {
      await transact(shop.id,()=>updateIngredientStock(shop.id, selectedId, type, quantity, reason));
      setQuantity(""); setReason(""); refresh(); notify(t("Stock updated.", "స్టాక్ నవీకరించబడింది."));
    } catch (e) { notify(e.message, true); }
  }
  const filters = [["All", "అన్నీ"], ["Low Stock", "తక్కువ స్టాక్"], ["Out of Stock", "స్టాక్ లేదు"], ["Expiring Soon", "త్వరలో గడువు"], ["Expired", "గడువు ముగిసింది"]];
  const filterLists = { "Low Stock": summary.lowStock, "Out of Stock": summary.outOfStock, "Expiring Soon": summary.expiringSoon, "Expired": summary.expired };
  const visible = ingredients.filter(i => `${i.name} ${i.teluguName} ${i.supplier}`.toLowerCase().includes(search.toLowerCase()) && (filter === "All" || filterLists[filter].some(x => x.id === i.id)));
  const stats = [[Package,t("Ingredients","పదార్థాలు"),summary.totalIngredients,"green"],[IndianRupee,t("Stock Value","స్టాక్ విలువ"),money(summary.stockValue),"green"],[AlertTriangle,t("Low Stock","తక్కువ స్టాక్"),summary.lowStock.length,"orange"],[PackageX,t("Out of Stock","స్టాక్ లేదు"),summary.outOfStock.length,"red"],[CalendarClock,t("Expiring Soon","త్వరలో గడువు"),summary.expiringSoon.length,"orange"],[CalendarClock,t("Expired","గడువు ముగిసింది"),summary.expired.length,"red"]];
  return <div className="inventory-page" data-revision={revision}>
    <div className="inventory-heading"><p className="eyebrow">{t("CAFE STOCK","కేఫే స్టాక్")}</p><h1>{t("Ingredient Inventory","పదార్థాల స్టాక్")}</h1><p className="muted">{t("Manage ingredients, packaging and stock movements.","పదార్థాలు మరియు స్టాక్ మార్పులను నిర్వహించండి.")}</p></div>
    <div className="inventory-stats">{stats.map(([Icon,label,value,color]) => <div className="inventory-stat" key={label}><div className={`inventory-stat-icon ${color}`}><Icon size={24}/></div><span>{label}</span><strong>{value}</strong></div>)}</div>
    {message && <p role="status" className={`inventory-message ${error ? "error" : "success"}`}>{message}</p>}
    <div className="inventory-layout">
      <section className="inventory-panel"><h2>{t("Current Ingredients","ప్రస్తుత పదార్థాలు")}</h2><div className="inventory-search"><Search size={20}/><input aria-label={t("Search ingredients","పదార్థాలను వెతకండి")} value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("Search ingredients or suppliers...","పదార్థాలు లేదా సరఫరాదారులు...")}/></div>
      <div className="inventory-filters">{filters.map(([en,te])=><button type="button" key={en} className={filter===en?"active":""} onClick={()=>setFilter(en)}>{t(en,te)}</button>)}</div>
      <div className="inventory-table-wrapper"><table className="inventory-table"><thead><tr>{[t("Ingredient","పదార్థం"),t("Stock","స్టాక్"),t("Value","విలువ"),t("Status","స్థితి"),t("Expiry","గడువు"),t("Actions","చర్యలు")].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{visible.map(i=>{const out=Number(i.stock)<=0;const low=Number(i.stock)<=Number(i.lowStock);return <tr key={i.id}><td><strong>{telugu?i.teluguName||i.name:i.name}</strong><small>{t(i.category)}</small><small>{i.supplier}</small></td><td>{i.stock} {i.unit}</td><td>{money(Number(i.stock)*Number(i.costPrice))}</td><td><span className={`inventory-status ${out?"danger":low?"warning":"success"}`}>{out?t("Out of Stock","స్టాక్ లేదు"):low?t("Low Stock","తక్కువ స్టాక్"):t("In Stock","స్టాక్ ఉంది")}</span></td><td>{i.expiryDate||"—"}</td><td><button className="inventory-manage" onClick={()=>{setEditing(i.id);setForm({...i});}}>{t("Edit","మార్చండి")}</button>{" "}<button className="inventory-manage" onClick={()=>{setSelectedId(i.id);setQuantity("");setReason("");}}>{t("Stock","స్టాక్")}</button>{" "}<button className="inventory-manage" onClick={()=>archive(i)}>{t("Archive","ఆర్కైవ్")}</button></td></tr>})}</tbody></table>{!visible.length&&<p className="inventory-empty">{t("No ingredients found.","పదార్థాలు లేవు.")}</p>}</div></section>
      <section className="inventory-panel"><h2>{editing?t("Edit Ingredient","పదార్థం మార్చండి"):t("Add Ingredient","పదార్థం జోడించండి")}</h2><form className="inventory-form" onSubmit={save}>
      <label>{t("Name","పేరు")}<input required value={form.name} onChange={e=>change("name",e.target.value)}/></label>
      <label>{t("Telugu Name","తెలుగు పేరు")}<input value={form.teluguName} onChange={e=>change("teluguName",e.target.value)}/></label>
      <label>{t("Category","వర్గం")}<select value={form.category} onChange={e=>change("category",e.target.value)}>{ingredientCategories.map(c=><option key={c} value={c}>{t(c)}</option>)}</select></label>
      <label>{t("Unit","యూనిట్")}<select disabled={!!editing} value={form.unit} onChange={e=>change("unit",e.target.value)}>{ingredientUnits.map(u=><option key={u} value={u}>{t(u)}</option>)}</select></label>
      {[["stock",t("Opening Stock","ప్రారంభ స్టాక్")],["lowStock",t("Low Stock Limit","తక్కువ స్టాక్ పరిమితి")],["costPrice",t("Cost Price (₹)") + " / " + form.unit ]].filter(([k])=>!editing||k!=="stock").map(([k,label])=><label key={k}>{label}<input type="number" min="0" step="any" required value={form[k]} onChange={e=>change(k,e.target.value)}/></label>)}
      <label>{t("Supplier","సరఫరాదారు")}<input value={form.supplier} onChange={e=>change("supplier",e.target.value)}/></label><label>{t("Expiry Date","గడువు తేదీ")}<input type="date" value={form.expiryDate} onChange={e=>change("expiryDate",e.target.value)}/></label><button className="primary-button" type="submit">{t("Save Ingredient","పదార్థం సేవ్ చేయండి")}</button>{editing&&<button type="button" className="inventory-manage" onClick={reset}>{t("Cancel","రద్దు")}</button>}</form></section>
    </div>
    <div className="inventory-layout"><section className="inventory-panel"><h2>{t("Stock Movement","స్టాక్ మార్పు")}</h2><form className="inventory-form" onSubmit={move}><label>{t("Ingredient","పదార్థం")}<select required value={selectedId} onChange={e=>{setSelectedId(e.target.value);setQuantity("");}}><option value="">{t("Choose ingredient","పదార్థం ఎంచుకోండి")}</option>{ingredients.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label>{selected&&<div className="inventory-current-stock"><span>{t("Available Stock","అందుబాటులో ఉన్న స్టాక్")}</span><strong>{selected.stock} {selected.unit}</strong></div>}<label>{t("Movement Type","మార్పు రకం")}<select value={type} onChange={e=>{setType(e.target.value);setQuantity("");}}><option value="Stock In">{t("Stock In","స్టాక్ జోడించండి")}</option><option value="Stock Out">{t("Stock Out","స్టాక్ తగ్గించండి")}</option><option value="Adjustment">{t("Adjustment","స్టాక్ సరిచేయండి")}</option></select></label><label>{type==="Adjustment"?t("New Stock Quantity","కొత్త స్టాక్ పరిమాణం"):t("Quantity","పరిమాణం")} {selected?.unit}<input required type="number" min={type==="Adjustment"?"0":"0.000000001"} step="any" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label>{t("Reason","కారణం")}<textarea required rows={3} value={reason} onChange={e=>setReason(e.target.value)}/></label><button type="submit" disabled={!selected} className="primary-button">{t("Update Stock","స్టాక్ నవీకరించండి")}</button></form></section>
    <section className="inventory-panel"><div className="inventory-history-heading"><History size={22}/><h2>{t("Movement History","స్టాక్ చరిత్ర")}</h2></div><div className="inventory-table-wrapper"><table className="inventory-table"><thead><tr>{[t("Ingredient","పదార్థం"),t("Type","రకం"),t("Previous","మునుపటి"),t("Change","మార్పు"),t("New Stock","కొత్త స్టాక్"),t("Reason","కారణం"),t("Date","తేదీ")].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{[...movements].reverse().map(m=><tr key={m.id}><td>{m.ingredientName}</td><td>{m.type}</td><td>{m.oldStock} {m.unit}</td><td className={m.change>=0?"inventory-positive":"inventory-negative"}>{m.change>0?"+":""}{m.change} {m.unit}</td><td>{m.newStock} {m.unit}</td><td>{m.reason}</td><td>{new Date(m.date).toLocaleString("en-IN")}</td></tr>)}</tbody></table>{!movements.length&&<p className="inventory-empty">{t("No movements yet.","స్టాక్ మార్పులు లేవు.")}</p>}</div></section></div>
  </div>;
}
