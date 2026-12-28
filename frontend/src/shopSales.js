import {businessBills} from "./businessStore.mjs";
export function shopSales(shop){
 if(shop.guest)return [...shop.cloud.bills].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 const remote=businessBills(shop.id);
 if(remote)return remote.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 const local=JSON.parse(localStorage.getItem("bolobill_bills")||"[]").filter(b=>b.shopId===shop.id);
 const byId=new Map(local.map(b=>[b.id,b]));
 for(const b of shop.cloud?.bills||[])byId.set(b.id,{...byId.get(b.id),...b});
 return [...byId.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}
