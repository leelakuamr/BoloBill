import {useState,useRef,useEffect} from 'react';
import {voiceRequest} from './voiceApi';
import {findNamedProduct,previewAmount,voiceBillItems} from './voiceItem.js';
const units=['kg','g','L','ml','piece','packet','dozen'];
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
export default function ScanList({shop,priceType,items,onAdd,blocked,telugu,proceedLabel}){
 const [file,setFile]=useState(null),[language,setLanguage]=useState(telugu?'te-IN':'en-IN'),[rows,setRows]=useState([]),[text,setText]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false),[image,setImage]=useState('');
 const controller=useRef(null);useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{if(!file?.type.startsWith('image/')){setImage('');return;}const url=URL.createObjectURL(file);setImage(url);return()=>URL.revokeObjectURL(url);},[file]);
 const products=shop.cloud.products.filter(p=>!p.archived), checked=scanRows(rows,products,priceType,items);
 const valid=checked.length>0&&checked.every(r=>r.draft&&!r.short);
 function edit(i,patch){setRows(old=>old.map((r,j)=>j===i?{...r,...patch}:r));setConfirmed(false);}
 function choose(f){setFile(f||null);setRows([]);setText('');setConfirmed(false);setError('');}
 async function scan(){if(!file||busy||blocked)return;if(file.size>5*1024*1024||!['image/jpeg','image/png','application/pdf'].includes(file.type)){setError('Choose JPEG, PNG or PDF under 5 MB.');return;}setBusy(true);setError('');setRows([]);setText('');setConfirmed(false);const c=new AbortController();controller.current=c;const timer=setTimeout(()=>c.abort(),110000);try{const res=await voiceRequest('scan-list?language='+language,file,file.type,c.signal);const data=await res.json();setText(data.text);setRows(data.items.map(r=>({...r,productId:findNamedProduct(r.name,shop.cloud.products)?.id||''})));if(!data.items.length)setError('Text read. Add rows manually from the extracted list.');}catch(e){setError(e.name==='AbortError'?'Scan timed out. Try a clearer, smaller photo.':e.message);}finally{clearTimeout(timer);setBusy(false);}}
 function add(){if(blocked||busy||!confirmed||!valid)return;const fresh=scanRows(rows,shop.cloud.products,priceType,items);if(JSON.stringify(fresh)!==JSON.stringify(checked)){setError('Stock or prices changed. Review again.');setConfirmed(false);return;}const batch=voiceBillItems(fresh);if(batch.length){onAdd(batch);choose(null);}}
 return <section className="billing-panel" style={{display:'grid',gap:12}}><h2>📷 {telugu?'AI లిస్ట్ స్కానర్':'AI Bill Scanner'}</h2><p className="muted">Scan a shopping list. Review every item against your shop prices before adding.</p>
 <label>List language <select value={language} disabled={busy} onChange={e=>setLanguage(e.target.value)}><option value="te-IN">Telugu</option><option value="en-IN">English</option><option value="hi-IN">Hindi</option></select></label>
 <label className="primary-button" style={{position:"relative",cursor:busy?"wait":"pointer",textAlign:"center",padding:18}}>📷 Take photo <input type="file" accept="image/jpeg,image/png" capture="environment" style={{position:"absolute",inset:0,opacity:0,width:"100%",cursor:"pointer"}} disabled={busy} onChange={e=>choose(e.target.files[0])}/></label><label className="primary-button" style={{position:"relative",cursor:busy?"wait":"pointer",textAlign:"center",padding:18}}>↑ Upload photo / PDF <input type="file" accept="image/jpeg,image/png,application/pdf" style={{position:"absolute",inset:0,opacity:0,width:"100%",cursor:"pointer"}} disabled={busy} onChange={e=>choose(e.target.files[0])}/></label>
 {image&&<img src={image} alt="Shopping list preview" style={{maxWidth:'100%',maxHeight:240,objectFit:'contain'}}/>}{file&&<small>{file.name}</small>}
 <button type="button" className="primary-button" disabled={!file||busy||blocked} onClick={scan}>{busy?'Reading list with Sarvam AI…':'Generate Bill Preview'}</button>{error&&<p role="alert">{error}</p>}
 {text&&<><details open><summary>Extracted text — compare with original</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{text}</pre></details>{rows.map((r,i)=><div key={i} style={{border:'1px solid #8885',borderRadius:10,padding:10,display:'grid',gap:8}}><strong>{r.name||'New item'}</strong><select aria-label="Product" value={r.productId||''} onChange={e=>edit(i,{productId:e.target.value})}><option value="">Match product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} · {p.teluguName}</option>)}</select><label>Quantity <input type="number" min="0.001" step="any" value={r.quantity} onChange={e=>edit(i,{quantity:e.target.value})}/></label><label>Unit <select value={r.unit} onChange={e=>edit(i,{unit:e.target.value})}><option value="">Select unit</option>{units.map(u=><option key={u}>{u}</option>)}</select></label><span>{checked[i].draft?`₹${checked[i].draft.rate}/${checked[i].draft.base} · ₹${previewAmount(checked[i].draft)}${checked[i].short?' — insufficient stock':''}`:'Review product, quantity and unit'}</span><button type="button" onClick={()=>{setRows(old=>old.filter((_,j)=>i!==j));setConfirmed(false);}}>Remove row</button></div>)}<button type="button" onClick={()=>{setRows(old=>[...old,{name:'',productId:'',quantity:'',unit:''}]);setConfirmed(false);}}>+ Add missing item</button><strong>Estimated total: ₹{checked.reduce((s,r)=>s+(r.draft?previewAmount(r.draft):0),0)}{!valid?' (incomplete)':''}</strong><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I compared every row with the original list.</label><button type="button" className="primary-button" disabled={!valid||!confirmed||blocked||busy} onClick={add}>{proceedLabel||"Add reviewed items to bill"}</button></>}
 </section>;
}
