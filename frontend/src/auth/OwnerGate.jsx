import {useState,useEffect} from "react";
import {supabase} from "../supabaseClient";
import {useLabels} from "../useLabels";
import LanguageSelector from "../LanguageSelector";
import "./OwnerGate.css";
import DemoShop from "../DemoShop";
const demoRequested=new URLSearchParams(location.search).get("demo")==="1";

function Panel({children}){
 return <main className="bb-owner"><section>
   <header><strong>BoloBill AI</strong><LanguageSelector/></header>
   {children}
 </section></main>;
}
async function logout(){
 const {error}=await supabase.auth.signOut({scope:"local"});
 if(error) window.alert(error.message);
}
export default function OwnerGate(props){
 const [session,setSession]=useState(undefined);
 const [reset,setReset]=useState(()=>location.hash.includes("type=recovery") ||
   new URLSearchParams(location.search).has("reset"));
 const t=useLabels();
 useEffect(()=>{
   const {data:{subscription}}=supabase.auth.onAuthStateChange((event,value)=>{
     if(event==="PASSWORD_RECOVERY")setReset(true);
     if(event==="SIGNED_OUT"){
       history.replaceState({}, "", location.pathname);
       setReset(false);
     }
     if(value && history.state?.bbAccount)history.replaceState({}, "", location.pathname);
     setSession(value);
   });
   return ()=>subscription.unsubscribe();
 },[]);
 if(session===undefined)return <Panel>{t("Checking session…","లాగిన్ తనిఖీ చేస్తున్నాం…")}</Panel>;
 if(!session || reset)return <Account reset={!!session && reset} finish={()=>{
    history.replaceState(null,"",location.pathname);
    setReset(false);
 }}/>;
 if(demoRequested)return <DemoShop key={session.user.id} owner={session.user.id} logout={logout}/>;
 return <Shops key={session.user.id} user={session.user} {...props}/>;
}

function Account({reset,finish}){
 const t=useLabels();
 const [mode,change]=useState(()=>{
   const choice=history.state?.bbAccount;
   return ["signup","forgot"].includes(choice) ? choice : "login";
 });
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [show,toggle]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,say]=useState("");
 const current=reset?"reset":mode;
 const title={login:t("Sign in","లాగిన్ అవ్వండి"),signup:t("Create account","ఖాతా సృష్టించండి"),
 forgot:t("Send reset link","రీసెట్ లింక్ పంపండి"),reset:t("Save new password","కొత్త పాస్‌వర్డ్ సేవ్ చేయండి")}[current];
 useEffect(()=>{
   function sync(){
     const choice=history.state?.bbAccount;
     change(["signup","forgot"].includes(choice) ? choice : "login");
     setPassword(""); toggle(false); say("");
   }
   window.addEventListener("popstate",sync);
   return ()=>window.removeEventListener("popstate",sync);
 },[]);
 function choose(next){
   if(next==="login" && history.state?.bbAccount){history.back();return;}
   if(next!==mode)history.pushState({bbAccount:next},"",location.pathname);
   change(next);setPassword("");toggle(false);say("");
 }
 async function run(action){
   if(busy)return;
   setBusy(true);say("");
   const redirect=location.origin+"/";
   const credentials={email:email.trim(),password};
   try{
     let result;
     if(action==="google")result=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:redirect}});
     else if(action==="login")result=await supabase.auth.signInWithPassword(credentials);
     else if(action==="signup")result=await supabase.auth.signUp({...credentials,options:{emailRedirectTo:redirect}});
     else if(action==="forgot")result=await supabase.auth.resetPasswordForEmail(credentials.email,{redirectTo:redirect+"?reset=1"});
     else result=await supabase.auth.updateUser({password});
     if(result.error)throw result.error;
     if(action==="signup"||action==="forgot"){
       history.replaceState({}, "",location.pathname);change("login");setPassword("");toggle(false);say(t("Check your email for a link.","లింక్ కోసం మీ ఈమెయిల్ చూడండి."));
     }
     if(action==="reset"){setPassword("");finish();}
   }catch(err){say(err.message || "Please try again.");}
   finally{setBusy(false);}
 }
 return <Panel><h1>{title}</h1>
 <form onSubmit={e=>{e.preventDefault();run(current);}}>
  {!reset && <label>{t("Email","ఈమెయిల్")}<input type="email" autoComplete="email" value={email} required onChange={e=>setEmail(e.target.value)}/></label>}
  {current!=="forgot" && <><label>{t("Password","పాస్‌వర్డ్")}
   <input type={show?"text":"password"} autoComplete={current==="login"?"current-password":"new-password"} minLength={current==="login"?1:8} value={password} required onChange={e=>setPassword(e.target.value)}/></label>
   <label className="bb-show"><input type="checkbox" checked={show} onChange={e=>toggle(e.target.checked)}/>{t("Show password","పాస్‌వర్డ్ చూపించు")}</label></>}
  {notice && <p role="status">{notice}</p>}
  <button disabled={busy}>{busy?"…":title}</button>
 </form>
 {current==="login" && <>
 {import.meta.env.VITE_GOOGLE_LOGIN==="true" && <button disabled={busy} className="bb-alt" onClick={()=>run("google")}>{t("Continue with Google","Googleతో లాగిన్")}</button>}
 <button disabled={busy} className="bb-alt" onClick={()=>choose("signup")}>{t("Create account","ఖాతా సృష్టించండి")}</button>
 <button disabled={busy} className="bb-alt" onClick={()=>choose("forgot")}>{t("Forgot password?","పాస్‌వర్డ్ మర్చిపోయారా?")}</button></>}
 {!reset && current!=="login" && <button disabled={busy} className="bb-alt" onClick={()=>choose("login")}>{t("Back to login","లాగిన్‌కు తిరిగి వెళ్ళండి")}</button>}
 {reset && <button className="bb-alt" onClick={async()=>{await logout();finish();}}>{t("Logout","లాగ్ అవుట్")}</button>}
 </Panel>;
}

function mapShop(row){
 const {shop_name,owner_name,business_type,created_at,...rest}=row;
 return {...rest,shopName:shop_name,ownerName:owner_name,businessType:business_type,createdAt:created_at};
}
function Shops({user,Dashboard,Register,Selector}){
 const t=useLabels();
 const [list,setList]=useState(null);
 const readRoute=()=>{
   const r=window.history.state?.bbRoute;
   return r?.owner===user.id ? r : {owner:user.id,page:"shops"};
 };
 const [route,setRoute]=useState(readRoute);
 useEffect(()=>{
   function sync(){
     const r=window.history.state?.bbRoute;
     setRoute(r?.owner===user.id ? r : {owner:user.id,page:"shops"});
   }
   window.addEventListener("popstate",sync);
   return ()=>window.removeEventListener("popstate",sync);
 },[user.id]);
 function go(page,extra={},replace=false){
   const next={owner:user.id,page,...extra};
   const h=window.history;
   h[replace?"replaceState":"pushState"]({bbRoute:next},"",location.pathname);
   setRoute(next);
 }
 const shop=route.page==="shop" && list?.find(item=>item.id===route.id);
 const choose=()=>go("choose");
 const back=()=>window.history.back();
 const [error,setError]=useState("");
 const [retry,reload]=useState(0);
 useEffect(()=>{
   let live=true;
   async function load(){
    try{
      const {data,error}=await supabase.from("bb_shops").select("*").eq("owner_id",user.id).order("created_at");
      if(error)throw error;
      if(live)setList(data.map(mapShop));
    }catch(err){if(live)setError(err.message);}
   }
   load();
   return ()=>{live=false;};
 },[user.id,retry]);
 async function save(form){
   const start=window.history.state?.bbRoute;
   const {ownerName,shopName,businessType,createdAt,id,...rest}=form;
   const {data,error}=await supabase.from("bb_shops").insert({
     ...rest,id,owner_name:ownerName,shop_name:shopName,business_type:businessType,
     created_at:createdAt,owner_id:user.id
   }).select().single();
   if(error)throw error;
   const saved=mapShop(data);
   setList(previous=>[saved,...previous]);
   // Replace the submitted form so Back cannot reopen the saved registration.
   const current=window.history.state?.bbRoute;
   if(current?.owner===user.id && current.page==="register" && current.step===start?.step)
     go("shop",{id:saved.id},true);
 }
 if(shop){
   const screen=route.screen || "Dashboard";
   function visit(next){
     if(typeof next!=="string" || !next || next===screen)return;
     go("shop",{id:shop.id,screen:next});
   }
   return <Dashboard key={shop.id} shop={shop} logout={logout}
     active={screen} setActive={visit} switchBusiness={()=>go("shops")}/>;
 }
 if(list && route.page==="choose")return <>
   <button className="bb-back" onClick={back}>← {t("My shops","నా షాపులు")}</button>
   <Selector onContinue={business=>go("register",{business,step:crypto.randomUUID()})}/>
 </>;
 if(list && route.page==="register" && ["kirana","cafe","barber"].includes(route.business))
   return <Register key={route.step} business={route.business} onRegister={save} onBack={back}/>;
 return <Panel><h1>{t("My shops","నా షాపులు")}</h1><p>{user.email}</p>
 {error ? <><p role="alert">{error}</p><button onClick={()=>{setError("");reload(n=>n+1);}}>{t("Retry","మళ్లీ ప్రయత్నించండి")}</button></> :
 list===null ? <p>{t("Loading…","లోడ్ అవుతోంది…")}</p> :
 <>
 {!list.length && <p>{t("No cloud shops yet. Your old device records are unchanged.","క్లౌడ్‌లో షాపులు లేవు. పాత డేటా మీ డివైస్‌లోనే ఉంది.")}</p>}
 {list.map(s=><button key={s.id} onClick={()=>go("shop",{id:s.id})}>{s.shopName} · {s.businessType} →</button>)}
 <button className="bb-alt" onClick={choose}>+ {t("Add shop","షాప్ జోడించండి")}</button>
 </>}
 <button className="bb-alt" onClick={logout}>{t("Logout","లాగ్ అవుట్")}</button>
 </Panel>;
}
