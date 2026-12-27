import {transact} from "../businessStore.mjs";
import { useLabels } from "../useLabels";
import { useState } from "react";
import { Armchair, Plus, Search, Pencil, Archive, Users, X } from "lucide-react";
import { emptyTable, tableStatuses, getTables, saveTables, updateTableStatus } from "./cafeTableData";

export default function TableManagement({ shop }) {
  const t = useLabels();
  const [tables, setTables] = useState(() => getTables(shop.id));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const active = tables.filter(table => !table.archived);
  const statusLabel = status => ({Available:t("Available","అందుబాటులో ఉంది"),Occupied:t("Occupied","వినియోగంలో ఉంది"),Reserved:t("Reserved","రిజర్వ్ చేయబడింది"),Cleaning:t("Cleaning","శుభ్రపరుస్తున్నారు")})[status] || status;
  const filtered = active.filter(table => table.name.toLowerCase().includes(search.trim().toLowerCase()) && (filter === "All" || table.status === filter));
  function notify(text, failed = false) { setMessage(text); setError(failed); }
  async function persist(next) { await transact(shop.id,()=>saveTables(shop.id, next)); setTables(next); }
  function openForm(table = null) {
    setEditingId(table?.id || null);
    setForm(table ? {...table} : {...emptyTable});
    notify("");
  }
  async function submit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const capacity = Number(form.capacity);
    if (!name || !Number.isInteger(capacity) || capacity < 1 || capacity > 100) {
      notify(t("Enter a table name and capacity from 1 to 100.","టేబుల్ పేరు మరియు 1 నుండి 100 వరకు సీట్లు నమోదు చేయండి."), true); return;
    }
    try {
      const latest = getTables(shop.id);
      if (latest.some(table => !table.archived && table.id !== editingId && table.name.trim().toLowerCase() === name.toLowerCase())) {
        notify(t("Table name already exists.","ఈ టేబుల్ పేరు ఇప్పటికే ఉంది."), true); return;
      }
      const existing = latest.find(table => table.id === editingId && !table.archived);
      if (editingId && !existing) throw new Error(t("Table not found.","టేబుల్ కనుగొనబడలేదు."));
      const now = new Date().toISOString();
      const table = {...(existing || emptyTable), id: existing?.id || crypto.randomUUID(), shopId:shop.id, name, capacity, createdAt:existing?.createdAt || now, updatedAt:now};
      await persist(existing ? latest.map(item => item.id === editingId ? table : item) : [...latest, table]);
      setForm(null); notify(t("Table saved successfully.","టేబుల్ సేవ్ అయింది."));
    } catch (err) { notify(err.message, true); }
  }
  async function changeStatus(id, status) {
    try { await transact(shop.id,()=>updateTableStatus(shop.id,id,status)); setTables(getTables(shop.id)); notify(t("Status updated.","స్థితి మార్చబడింది.")); }
    catch (err) { notify(err.message,true); }
  }
  async function archive(id) {
    if (!window.confirm(t("Archive this table?","ఈ టేబుల్‌ను ఆర్కైవ్ చేయాలా?"))) return;
    try {
      const latest = getTables(shop.id);
      const table = latest.find(item => item.id === id && !item.archived);
      if (!table) throw new Error(t("Table not found.","టేబుల్ కనుగొనబడలేదు."));
      if (table.activeOrderId || ["Occupied","Reserved"].includes(table.status)) throw new Error(t("Release the occupied or reserved table first.","ముందుగా టేబుల్‌ను ఖాళీ చేయండి."));
      await persist(latest.map(item => item.id === id ? {...item, archived:true, updatedAt:new Date().toISOString()} : item));
      notify(t("Table archived.","టేబుల్ ఆర్కైవ్ అయింది."));
    } catch (err) { notify(err.message,true); }
  }
  return (
    <div className="table-management-page">
      <header className="table-management-heading">
        <div><p className="eyebrow">{t("CAFE WORKSPACE")}</p><h1>{t("Table Management","టేబుల్ నిర్వహణ")}</h1><p className="muted">{t("Manage seating and table availability.","సీట్లు మరియు టేబుల్ లభ్యతను నిర్వహించండి.")}</p></div>
        <button className="primary-button" onClick={() => openForm()}><Plus size={18}/> {t("Add Table","టేబుల్ జోడించండి")}</button>
      </header>
      <div className="table-management-stats">
        <article><Armchair size={22}/><p>{t("Total Tables","మొత్తం టేబుల్స్")}</p><h2>{active.length}</h2></article>
        {tableStatuses.map(status => <article key={status}><p>{statusLabel(status)}</p><h2>{active.filter(table => table.status === status).length}</h2></article>)}
        <article><Users size={22}/><p>{t("Total Seats","మొత్తం సీట్లు")}</p><h2>{active.reduce((sum,table) => sum + Number(table.capacity || 0),0)}</h2></article>
      </div>
      {message && !form && <p className={`table-management-message ${error ? "error" : "success"}`} role={error ? "alert" : "status"}>{message}</p>}
      <div className="table-management-filters">
        <label><Search size={18}/><input aria-label={t("Search tables","టేబుల్స్ వెతకండి")} placeholder={t("Search tables...","టేబుల్స్ వెతకండి...")} value={search} onChange={event => setSearch(event.target.value)}/></label>
        <select aria-label={t("Filter status","స్థితి ఫిల్టర్")} value={filter} onChange={event => setFilter(event.target.value)}><option value="All">{t("All statuses","అన్ని స్థితులు")}</option>{tableStatuses.map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}</select>
      </div>
      {!filtered.length && <div className="table-management-empty"><Armchair size={40}/><p>{active.length ? t("No matching tables.","టేబుల్స్ కనుగొనబడలేదు.") : t("Add your first table.","మొదటి టేబుల్ జోడించండి.")}</p></div>}
      <div className="table-management-grid">
        {filtered.map(table => <article key={table.id} className={`table-management-card status-${table.status.toLowerCase()}`}>
          <Armchair size={36}/><h3>{table.name}</h3><p><Users size={16}/> {table.capacity} {t("seats","సీట్లు")}</p>
          <span className="table-status">{statusLabel(table.status)}</span>
          {table.activeOrderId && <p>{t("Active order linked","యాక్టివ్ ఆర్డర్ ఉంది")}</p>}
          <label>{t("Change status","స్థితి మార్చండి")}<select value={table.status} disabled={Boolean(table.activeOrderId)} onChange={event => changeStatus(table.id,event.target.value)}>{tableStatuses.map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></label>
          <div className="table-management-actions"><button onClick={() => openForm(table)}><Pencil size={16}/> {t("Edit","మార్చండి")}</button><button disabled={Boolean(table.activeOrderId) || ["Occupied","Reserved"].includes(table.status)} onClick={() => archive(table.id)}><Archive size={16}/> {t("Archive","ఆర్కైవ్")}</button></div>
        </article>)}
      </div>
      {form && <section className="table-management-form" aria-labelledby="table-form-title">
        <header><h2 id="table-form-title">{editingId ? t("Edit Table","టేబుల్ మార్చండి") : t("Add Table","టేబుల్ జోడించండి")}</h2><button type="button" aria-label={t("Close","మూసివేయండి")} onClick={() => {setForm(null);notify("");}}><X size={20}/></button></header>
        {message && <p role={error ? "alert" : "status"}>{message}</p>}
        <form onSubmit={submit}>
          <label>{t("Table Name","టేబుల్ పేరు")}<input required maxLength={60} value={form.name} placeholder={t("Table 01")} onChange={event => setForm({...form,name:event.target.value})}/></label>
          <label>{t("Seating Capacity","సీట్ల సంఖ్య")}<input required type="number" min="1" max="100" step="1" value={form.capacity} onChange={event => setForm({...form,capacity:event.target.value})}/></label>
          <button type="submit" className="primary-button">{t("Save Table","టేబుల్ సేవ్ చేయండి")}</button>
        </form>
      </section>}
    </div>
  );
}
