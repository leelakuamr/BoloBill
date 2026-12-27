import {useState,useEffect} from "react";
import {useTranslation} from "react-i18next";
import {createDemo} from "./demoStore.mjs";
import Billing from "./Billing";
import Products from "./products/Products";
import Inventory from "./inventory/Inventory";
import Sales from "./Sales";
import LanguageSelector from "./LanguageSelector";
import {accounts} from "./cloudAccounts";
import "./DemoShop.css";
const pages=[Billing,Products,Inventory,Sales];
const current=()=>pages[history.state?.bbDemo]?history.state.bbDemo:0;
export default function DemoShop({owner,logout}){
 const [shop]=useState(()=>createDemo(owner,window.sessionStorage));
 const [active,set]=useState(current),[epoch,reload]=useState(0);
 const te=useTranslation().i18n.resolvedLanguage==="te";
 useEffect(()=>{
   accounts.set(shop.id,shop.cloud);
   const sync=()=>set(current());
   window.addEventListener("popstate",sync);
   return ()=>{accounts.delete(shop.id);window.removeEventListener("popstate",sync)};
 },[shop]);
 function go(i){
   if(i===active)return;
   history.pushState({bbDemo:i},"","?demo=1");
   set(i);
 }
 function reset(){
   if(!confirm(te?"డెమో బిల్లులు తొలగించి మొదటి స్టాక్ తిరిగి పెట్టాలా?":"Clear this tab’s demo bills and restore all 30 sample products?"))return;
   try{shop.reset();reload(n=>n+1);go(0);}catch{alert("Check browser session storage.")}
 }
 const View=pages[active];
 return <main className="bb-sandbox">
   <header className="bb-sandbox-head">
     <div><b>DEMO · BoloBill Kirana</b><small>{te?"ఈ ట్యాబ్‌లో మాత్రమే · అసలు స్టాక్ మారదు":"This tab only · Real shop stock stays unchanged"}</small></div>
     <LanguageSelector/>
     <button type="button" onClick={reset}>{te?"డెమో రీసెట్":"Reset demo"}</button>
     <button type="button" onClick={logout}>{te?"లాగ్ అవుట్":"Sign out"}</button>
   </header>
   <nav className="bb-sandbox-nav">{(te?["కొత్త బిల్లు","వస్తువులు","స్టాక్","అమ్మకాలు"]:["New Bill","Products","Inventory","Sales"]).map((s,i)=>
   <button key={i} type="button" aria-current={active===i?"page":undefined} onClick={()=>go(i)}>{s}</button>)}</nav>
   {active===0&&<p className="bb-example">{te?"చెప్పి చూడండి · ఒక కిలో చక్కెర, అర కిలో నూనె":"Try saying “one kg sugar, half kg oil”"} · {te?"నూనె కిలోల్లో":"Oil is sold by kg"}</p>}
   <View key={epoch+"-"+active} shop={shop} telugu={te}/>
 </main>;
}
