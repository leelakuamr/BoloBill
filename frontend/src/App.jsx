import WelcomeIntro from "./WelcomeIntro";
import GuestCatalog from "./GuestCatalog";
import {createGuestShop,guestPages} from "./guestStore.mjs";
import {createGuestVoiceRequest} from "./voiceApi";
import BusinessAssistant from "./BusinessAssistant";
import {useState,useRef,useEffect} from "react";
import ScanList from "./ScanList";
import {shopSales} from "./shopSales";
import KiranaCloud from "./KiranaCloud";
import { useTranslation } from "react-i18next";
import LanguageSelector from "./LanguageSelector";
import "./dashboardTranslations";
import { businesses } from "./business/businessConfig";
import { businessMenus } from "./business/businessMenus";
import Billing from "./Billing";
import Sales from "./Sales";
import BusinessSelector from "./business/BusinessSelector";
import "./App.css";
import OwnerGate from "./auth/OwnerGate";
import Register from "./auth/Register";
import BarberDashboard from "./barber/BarberDashboard";
import CafeDashboard from "./cafe/CafeDashboard";
import Products from "./products/Products";
import ServiceManagement from "./services/ServiceManagement";
import BarberBilling from "./barber/BarberBilling";
import TableManagement from "./cafe/TableManagement";
import CafeMenu from "./cafe/CafeMenu";
import CafeBilling from "./cafe/CafeBilling";
import Customers from "./customers/Customers";
import Rewards from "./rewards/Rewards";  
import Khata from "./khata/Khata";
import Inventory from "./inventory/Inventory";
import CafeInventory from "./cafe/CafeInventory";
import "./supabaseClient";

function App() {
  return <><OwnerGate Guest={GuestWorkspace} Dashboard={CloudDashboard} Register={Register} Selector={BusinessSelector} /><WelcomeIntro/></>;
}

function GuestWorkspace({onExit}){
 const [shop,setShop]=useState(()=>createGuestShop());
 const [voiceRequest]=useState(()=>createGuestVoiceRequest());
 const [active,setActive]=useState("Dashboard");
 const [notice,setNotice]=useState("");
 function navigate(page){
   if(!guestPages.includes(page)){setNotice("Sign in to use "+page+".");return;}
   setNotice("");setActive(page);
 }
 function exit(){if(confirm("Exit demo? Sample changes will be discarded."))onExit();}
 function reset(){if(confirm("Reset the sample products and bills?")){setShop(createGuestShop());setActive("Dashboard");setNotice("");}}
 return <Dashboard key={shop.id} shop={shop} active={active} setActive={navigate}
   logout={exit} switchBusiness={exit} voiceRequest={voiceRequest} guestReset={reset} guestNotice={notice}/>;
}

function CloudDashboard(props){
 const [draft,setDraft]=useState(null);
 const navigate=page=>{setDraft(null);props.setActive(page);};
 return <KiranaCloud View={Dashboard} {...props} setActive={navigate} scanDraft={draft?.shopId===props.shop.id?draft.items:null} onScanProceed={items=>{setDraft({shopId:props.shop.id,items});props.setActive("New Bill");}}/>;
}
function DashboardScanner({shop,telugu,onClose,onProceed}){
 const ref=useRef(null);
 useEffect(()=>{ref.current?.showModal();},[]);
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();onClose();}} style={{width:"min(680px,94vw)",maxHeight:"90dvh",overflow:"auto",margin:"auto",padding:16,border:"1px solid #cbd5d1",borderRadius:16,boxShadow:"0 0 0 100vmax #0007",background:"white",color:"#123c32"}}><div style={{display:"flex",justifyContent:"flex-end"}}><button type="button" onClick={onClose} aria-label="Close scanner">✕ Close</button></div><ScanList shop={shop} telugu={telugu} priceType="retail" items={[]} blocked={!!shop.cloud.blocked} onAdd={onProceed} proceedLabel="Proceed to Billing"/></dialog>;
}

function Dashboard({shop, logout, switchBusiness, active, setActive,scanDraft,onScanProceed,voiceRequest,guestReset,guestNotice}) {
 const [scannerOpen,setScannerOpen]=useState(false);
  const business = shop.businessType;
  

  const { t: translate, i18n } = useTranslation();
  const telugu = i18n.resolvedLanguage === "te";
  const t = (en, te) => translate(en, { keySeparator: false, defaultValue: telugu ? te : en });
  const allMenu=businessMenus[business] || businessMenus.kirana;
  const menu=shop.guest?allMenu.filter(item=>guestPages.includes(item.name)):allMenu;

const billingPage =
  business === "cafe" ? "New Order" : "New Bill";
  const businessTheme =
  businesses.find((item) => item.id === business) ||
  businesses[0];

  const bills = shopSales(shop);

  const today = new Date().toDateString();

  const todayBills = bills.filter(
    (bill) => new Date(bill.date).toDateString() === today
  );

  const todaySales = todayBills.reduce(
    (sum, bill) => sum + Number(bill.total),
    0
  );

  const totalCustomers = new Set(
    bills
      .filter((bill) => bill.mobile)
      .map((bill) => bill.mobile)
  ).size;

  const stats = [
    {
      icon: "₹",
      title: t("Today's Sales", "నేటి అమ్మకాలు"),
      value: `₹${todaySales.toLocaleString("en-IN")}`,
    },
    {
      icon: "▤",
      title: t("Today's Bills", "నేటి బిల్లులు"),
      value: todayBills.length,
    },
    {
      icon: "♙",
      title: t("Customers", "కస్టమర్లు"),
      value: shop.cloud?.customers.filter(c=>!c.archived).length ?? totalCustomers,
    },
    {
      icon: "☆",
      title: t("Active Coupons", "కూపన్లు"),
      value: shop.cloud?.loyalty.reduce((n,l)=>n+l.coupons.filter(c=>c.status==="Available").length,0) ?? 0,
    },
  ];
return (
   <div
  className={`app-layout theme-${business}`}
  style={{
    "--business-primary": businessTheme.color,
    "--business-dark": businessTheme.darkColor,
    "--business-light": businessTheme.background,
  }}
>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">B</div>
          <div>
            <h2>BoloBill<span> AI</span></h2>
            <small>{t("Smart Voice Billing", "స్మార్ట్ వాయిస్ బిల్లింగ్")}</small>
          </div>
        </div>

        <p className="menu-label">{t("WORKSPACE", "వర్క్‌స్పేస్")}</p>

        <nav className="navigation">
          {menu.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${active === item.name ? "active" : ""}`}
              onClick={() => setActive(item.name)}
              aria-current={active === item.name ? "page" : undefined}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{t(item.name, item.te)}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
  <div className="workspace-info">
    <span className="status-dot"></span>
    {shop.guest?t("Demo Workspace","నమూనా వర్క్‌స్పేస్"):t("Local Workspace", "స్థానిక వర్క్‌స్పేస్")}
  </div>

  {!shop.guest && <button
    className="switch-business-button"
    onClick={switchBusiness}
  >
    {t("Switch Business", "వ్యాపారం మార్చండి")}
  </button>}

  <button
    className="logout-button"
    onClick={logout}
  >
    {shop.guest?t("Exit Demo / Sign in","డెమో నుంచి బయటకు రండి"):t("Logout", "లాగ్ అవుట్")}
  </button>
</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand">BoloBill AI</div>
          <div className="topbar-title">
            {shop.shopName}
          </div>

          <div className="header-actions">
            <LanguageSelector />
            <div className="avatar">S</div>
          </div>
        </header>

        <div className="page-content">
          {shop.guest && <div className="bb-demo-notice">
            <div><strong>{t("Guest Mode · Demo data only","అతిథి మోడ్ · నమూనా డేటా మాత్రమే")}</strong>
              {t("Try billing and AI. Demo changes disappear on exit or refresh. Voice is quota-limited; use sample details only.","బిల్లింగ్, AI పరీక్షించండి. బయటకు వెళ్తే లేదా రిఫ్రెష్ చేస్తే మార్పులు పోతాయి. వాయిస్ పరిమితంగా ఉంటుంది.")}</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <button onClick={guestReset}>{t("Reset demo","డెమో రీసెట్")}</button>
              <button onClick={logout}>{t("Sign in","లాగిన్")}</button>
            </div>
            {active==="Dashboard"&&<p>{t("Try Voice Billing: “1 kg sugar and 2 kg rice”. Say “done” and confirm the sample bill.","వాయిస్ బిల్లింగ్: “ఒక కిలో చక్కెర, రెండు కిలోల బియ్యం” అని చెప్పండి. తర్వాత బిల్లు నిర్ధారించండి.")}</p>}
            {guestNotice&&<p role="status">{guestNotice}</p>}
          </div>}
{active === "Dashboard" && business === "barber" ? (
  <BarberDashboard
    shop={shop}
    telugu={telugu}
    setActive={setActive}
    bills={bills.filter(
      (bill) => bill.shopId === shop.id
    )}
  />
) : active === "Dashboard" && business === "cafe" ? (
  <CafeDashboard
    shop={shop}
    telugu={telugu}
    setActive={setActive}
    bills={bills.filter(
      (bill) => bill.shopId === shop.id
    )}
  />
) : active === "Dashboard" ? (            <>
              <section className="welcome">
                <div>
                  <p className="eyebrow">
                    {t("YOUR SMART BILLING PARTNER", "మీ స్మార్ట్ బిల్లింగ్ భాగస్వామి")}
                  </p>
                  <h1>
                    {t("Welcome", "నమస్కారం")}, {shop.ownerName}!
                  </h1>
                  <p className="muted">
                    {t(
                      "Manage your shop with confidence.",
                      "మీ దుకాణాన్ని సులభంగా నిర్వహించండి."
                    )}
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActive(billingPage)}
                >
                  ＋ {t("New Bill", "కొత్త బిల్లు")}
                </button>
              </section>

              {business === "kirana" && <>
              <h2 className="section-title">{t("Quick Billing", "త్వరిత బిల్లింగ్")}</h2>
              <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,marginBottom:18}}>
                {!shop.guest && <button className="primary-button" style={{padding:14}} onClick={()=>setScannerOpen(true)}>▣ {t("Scan & Bill", "స్కాన్ చేసి బిల్లు")}</button>}
                <button className="quick-card" style={{padding:14,minHeight:0}} onClick={()=>setActive("Voice Billing")}>🎙 {t("Voice Billing", "వాయిస్ బిల్లింగ్")}</button>
                <button className="quick-card" style={{padding:14,minHeight:0}} onClick={()=>setActive(billingPage)}>＋ {t("Manual Billing", "మాన్యువల్ బిల్లింగ్")}</button>
              </section>
              {scannerOpen && shop.cloud && <DashboardScanner shop={shop} telugu={telugu} onClose={()=>setScannerOpen(false)} onProceed={onScanProceed}/>}
              </>}

              <h2 className="section-title">
                {t("Business Overview", "వ్యాపార వివరాలు")}
              </h2>

              <section className="stats-grid">
                {stats.map((stat) => (
                  <article className="stat-card" key={stat.title}>
                    <div className="stat-icon">{stat.icon}</div>
                    <p>{stat.title}</p>
                    <h2>{stat.value}</h2>
                  </article>
                ))}
              </section>

              <h2 className="section-title">
                {t("Quick Actions", "త్వరిత సేవలు")}
              </h2>

              <section className="quick-grid">
                {menu.slice(1).map((item) => (
                  <button
                    className="quick-card"
                    key={item.name}
                    onClick={() => setActive(item.name)}
                  >
                    <span className="quick-icon">{item.icon}</span>
                    <strong>{t(item.name, item.te)}</strong>
                    <span className="arrow">→</span>
                  </button>
                ))}
              </section>

              <section className="transactions">
                <h2>
                  {t("Recent Transactions", "ఇటీవలి బిల్లులు")}
                </h2>

                <div className="empty-state">
                  <span className="empty-icon">▤</span>
                  <h3>{t("No bills yet", "ఇంకా బిల్లులు లేవు")}</h3>
                  <p>
                    {t(
                      "Create your first bill to get started.",
                      "మీ మొదటి బిల్లును తయారు చేయండి."
                    )}
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => setActive(billingPage)}
                  >
                    {t("Create First Bill", "మొదటి బిల్లు")}
                  </button>
                </div>
              </section>
            </>
) : shop.guest && ["Products","Inventory","Customers"].includes(active) ? (
  <GuestCatalog shop={shop} active={active}/>
) : active === "Products" && business === "kirana" ? (
  <Products
    key={shop.id}
    shop={shop}
    telugu={telugu}
  />
) : active === "Services" && business === "barber" ? (
  <ServiceManagement
    key={shop.id}
    shop={shop}
    telugu={telugu}
  />
) : active === "Table Management" && business === "cafe" ? (
  <TableManagement key={shop.id} shop={shop} telugu={telugu} />
) : active === "Menu Management" && business === "cafe" ? (
  <CafeMenu
    key={shop.id}
    shop={shop}
    telugu={telugu}
  />
) : active === "AI Assistant" ? (
  <BusinessAssistant key={shop.id} voiceRequest={voiceRequest} shop={shop} te={telugu} openBill={()=>setActive(billingPage)} />
) : [billingPage,"Voice Billing"].includes(active) && business === "barber" ? (
  <BarberBilling
    key={shop.id}
    telugu={telugu}
    shop={shop}
  />
) : [billingPage,"Voice Billing"].includes(active) && business === "cafe" ? (
  <CafeBilling
    key={shop.id}
    telugu={telugu}
    shop={shop}
  />
) : (active === billingPage || (["Scan & Bill","Voice Billing"].includes(active) && business==="kirana")) ? (
  <Billing
    key={shop.id}
    telugu={telugu}
    shop={shop}
    onNavigate={setActive}
    entryMode={active}
    scanDraft={scanDraft}
    voiceRequest={voiceRequest}
  />
) : active === "Inventory" && business === "kirana" ? (
  <Inventory key={shop.id} shop={shop} telugu={telugu} />
) : active === "Inventory" && business === "cafe" ? (
  <CafeInventory key={shop.id} shop={shop} telugu={telugu} />
) : active === "Customers" ? (
  <Customers key={shop.id} shop={shop} telugu={telugu} />
) : active === "Rewards" ? (
  <Rewards key={shop.id} shop={shop} telugu={telugu} />
) : active === "Khata" ? (
  <Khata key={shop.id} shop={shop} telugu={telugu} />
) : active === "Sales" ? (
  <Sales telugu={telugu} shop={shop} />
) : (
  <section className="feature-page">
              <h1>
                {t(active, menu.find((item) => item.name === active)?.te || active)}
              </h1>

              <p>
                {t(
                  "This feature is under development.",
                  "ఈ సేవ ఇంకా తయారవుతోంది."
                )}
              </p>

              <button
                className="primary-button"
                onClick={() => setActive("Dashboard")}
              >
                {t("Back to Dashboard", "హోమ్‌కి వెళ్లండి")}
              </button>
            </section>
          )}

          <footer className="footer">
            BoloBill AI · {t("Speak. Calculate. Verify. Bill.", "మాట్లాడండి. బిల్లు పొందండి.")}
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;