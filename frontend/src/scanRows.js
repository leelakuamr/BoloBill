import {findNamedProduct,previewAmount} from "./voiceItem.js";
export const units=['kg','g','L','ml','piece','packet','dozen'];
const factors={kg:1000,g:1,L:1000,ml:1,piece:1,packet:1,dozen:12};
const group={kg:1,g:1,L:2,ml:2,piece:3,dozen:3,packet:4};
export function scanRows(rows,products,priceType,items){
 const stock=new Map(products.map(p=>[p.id,Number(p.stock)]));
 for(const i of items)if(i.productId)stock.set(i.productId,stock.get(i.productId)-Number(i.stockQuantity));
 return rows.map(r=>{
 const p=products.find(p=>!p.archived&&p.id===r.productId)||(!r.productId?findNamedProduct(r.name,products):null);
 const q=Number(r.quantity), rate=Number(priceType==='wholesale'&&Number(p?.wholesalePrice)>0?p.wholesalePrice:p?.retailPrice);
 if(!p||!units.includes(r.unit)||group[r.unit]!==group[p.unit]||!Number.isFinite(q)||q<0.001||!Number.isFinite(rate)||rate<=0)return {draft:null};
 const used=q*factors[r.unit]/factors[p.unit],before=stock.get(p.id);stock.set(p.id,before-used);
 const draft={product:p,name:p.name,quantity:q,unit:r.unit,base:p.unit,rate};
 return {draft,short:!Number.isFinite(before)||used>before+1e-9||!Number.isSafeInteger(previewAmount(draft))};
 });
}
