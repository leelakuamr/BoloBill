// Only mounted Barber and Cafe pages use these in-memory collections.
// A synchronous mutation stages related writes, then one revision-checked RPC commits them.
const stores=new Map();
const stems={services:"services",menu:"cafe_menu",tables:"tables",ingredients:"ingredients",
 movements:"ingredient_movements",customers:"customers",loyalty:"loyalty",settings:"rewards_settings",payments:"khata_payments"};
function keys(shop){
 const fields=shop.businessType==="barber"?["services"]:["menu","tables","ingredients","movements"];
 return new Map([["bolobill_bills","bills"],...[...fields,"customers","loyalty","settings","payments"]
  .map(k=>["bolobill_"+stems[k]+"_"+shop.id,k])]);
}
export function legacyRecords(shop,source){
 const out={};
 for(const [key,k] of keys(shop)){
  const raw=source.getItem(key);
  if(!raw)continue;
  let value=JSON.parse(raw);
  if(k==="settings"){
   if(!value||Array.isArray(value)||typeof value!=="object")throw Error("Invalid local settings");
   if(Object.keys(value).length)out[k]=value;
  }else{
   if(!Array.isArray(value))throw Error("Invalid local "+k);
   if(k==="bills")value=value.filter(r=>r.shopId===shop.id);
   if(value.some(r=>r.shopId!==undefined&&r.shopId!==shop.id))throw Error("Shop mismatch in "+k);
   if(value.length)out[k]=value;
  }
 }
 return out;
}
export const storageFor=id=>stores.get(id)?.storage??globalThis.localStorage;
export const businessBills=id=>stores.has(id)?JSON.parse(storageFor(id).getItem("bolobill_bills")||"[]"):null;
export function transact(id,change){
 const store=stores.get(id);
 if(!store)throw Error("Cloud session unavailable. Reopen this shop.");
 return store.commit(change);
}
export function mountStore(shop,snapshot,write,status){
 const fields=keys(shop);
 let {revision,records}=snapshot;
 let draft=null,busy=false,blocked=false;
 function field(key){
  if(!fields.has(key))throw Error("Unexpected shop collection");
  return fields.get(key);
 }
 const storage={
  getItem(key){const k=field(key);const value=draft?.[k]??records[k];return value==null?null:JSON.stringify(value);},
  setItem(key,value){if(!draft)throw Error("Write requires transaction");draft[field(key)]=JSON.parse(value);},
  removeItem(key){if(!draft)throw Error("Write requires transaction");draft[field(key)]=field(key)==="settings"?{}:[];}
 };
 const store={storage,get revision(){return revision},get busy(){return busy},
  close(){if(stores.get(shop.id)===store)stores.delete(shop.id);},
  async commit(change){
   if(blocked||busy||stores.get(shop.id)!==store)throw Error("Reopen this shop to verify the latest data.");
   const patch={};
   draft=patch;
   try{
    const result=change(storage);
    if(result?.then)throw Error("Asynchronous changes are not supported.");
   }finally{draft=null;}
   if(!Object.keys(patch).length)return;
   busy=true;status("saving");
   try{
    const next=await write(revision,patch);
    if(next!==revision+1)throw Error("Unable to verify cloud revision");
    records={...records,...patch};revision=next;
    status("saved");
   }catch(error){
    blocked=true;
    status("error",error.message||"Connection lost");
    throw error;
   }finally{busy=false;}
  },
  importLocal(data){
   if(revision!==0)throw Error("Cloud shop already has data.");
   return store.commit(s=>{for(const [key,k] of fields)if(data[k]!=null)s.setItem(key,JSON.stringify(data[k]));});
  }
 };
 stores.set(shop.id,store);
 return store;
}
