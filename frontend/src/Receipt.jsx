import {useEffect, useRef} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {Printer, MessageCircle, X, ReceiptText} from "lucide-react";
import {useLabels} from "./useLabels";
import "./Receipt.css";

const names = {
  en:["Receipt","Print / Save PDF","Share on WhatsApp"],
  te:["రసీదు","ప్రింట్ / PDF సేవ్","WhatsAppలో పంచుకోండి"],
  hi:["रसीद","प्रिंट / PDF सहेजें","WhatsApp पर साझा करें"],
  ta:["ரசீது","அச்சிடு / PDF சேமி","WhatsApp இல் பகிரவும்"],
  kn:["ರಸೀದಿ","ಮುದ್ರಿಸಿ / PDF ಉಳಿಸಿ","WhatsApp ನಲ್ಲಿ ಹಂಚಿ"],
  ml:["രസീത്","പ്രിന്റ് / PDF സൂക്ഷിക്കുക","WhatsApp വഴി പങ്കിടുക"],
  mr:["पावती","प्रिंट / PDF जतन करा","WhatsApp वर शेअर करा"],
  gu:["રસીદ","પ્રિન્ટ / PDF સાચવો","WhatsApp પર શેર કરો"],
  pa:["ਰਸੀਦ","ਪ੍ਰਿੰਟ / PDF ਸੰਭਾਲੋ","WhatsApp ਉੱਤੇ ਸਾਂਝਾ ਕਰੋ"],
  bn:["রসিদ","প্রিন্ট / PDF সংরক্ষণ","WhatsApp এ শেয়ার করুন"],
  or:["ରସିଦ","ପ୍ରିଣ୍ଟ / PDF ସଞ୍ଚୟ","WhatsApp ରେ ସେୟାର କରନ୍ତୁ"]
};
const money = n => '₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
export function ReceiptButton({onClick}) {
  const {i18n}=useTranslation();
  return <button className="br-link" type="button" onClick={onClick}>
    <ReceiptText size={18}/>{(names[i18n.resolvedLanguage]||names.en)[0]}
  </button>;
}

export default function Receipt({shop,bill,onClose,history=false}) {
  const t=useLabels();
  const {i18n}=useTranslation();
  const [label,print,share]=names[i18n.resolvedLanguage]||names.en;
  const panel=useRef(null);
  useEffect(()=>{
    const previous=document.activeElement;
    const root=document.getElementById("root");
    const inert=root?.inert;
    if(root)root.inert=true;
    const old=document.body.style.overflow;
    document.body.classList.add("br-open");
    document.body.style.overflow="hidden";
    panel.current?.focus();
    return ()=>{
      if(root)root.inert=inert;
      document.body.classList.remove("br-open");
      document.body.style.overflow=old;
      previous?.focus?.();
    };
  },[]);
  if(!bill || bill.shopId!==shop.id) return null;
  const number=String(bill.id).slice(0,12).toUpperCase();
  const date=new Date(bill.date).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
  const customer=bill.customer && bill.customer!=="Walk-in Customer" ? bill.customer : t("Walk-in Customer");
  const lines=(bill.items||[]).map(item=>({
    name:item.name,
    detail:[item.quantity??1,item.unit, item.rate!=null ? '@ '+money(item.rate)+(item.rateUnit?'/'+item.rateUnit:''):''].filter(Boolean).join(' '),
    amount:money(item.amount)
  }));
  const discount=Number(bill.rewardDiscount||0);
  const subtotal=money(bill.subtotal??(Number(bill.total)+discount));
  const loyalty=bill.receiptStars!=null ? '★ '+t("Stars")+' '+bill.receiptStars : '';
  const payment=t(bill.payment||'')||'—';
  const text=[shop.shopName,label+' #'+number,date,
    ...lines.map(row=>row.name+' · '+row.detail+' = '+row.amount),
    t("Subtotal")+' '+subtotal,discount?t("Reward Discount")+' −'+money(discount):'',
    t("Grand Total")+' '+money(bill.total), t("Payment Method")+' · '+payment,loyalty,
    bill.receiptUnlocked?t("Reward Unlocked"):''].filter(Boolean).join('\n');
  const phone=/^[6-9]\d{9}$/.test(bill.mobile||'')?'91'+bill.mobile:'';
  const url='https://wa.me/'+phone+'?text='+encodeURIComponent(text);
  return createPortal(
    <div className="br-layer" onKeyDown={e=>{if(e.key==='Escape')onClose();}}>
      <section ref={panel} className="br-window" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="br-title">
        <div className="br-top">
          <strong id="br-title"><ReceiptText size={20}/>{label}</strong>
          <button type="button" onClick={onClose} aria-label={t("Close")}><X size={21}/></button>
        </div>
        <article className="br-paper">
          <header>
            {shop.logo && <img src={shop.logo} alt=""/>}
            <h2>{shop.shopName}</h2>
            {shop.address && <p>{shop.address}</p>}
            {shop.mobile && <p>{shop.mobile}</p>}
          </header>
          <div className="br-row br-meta"><span>{label} #{number}</span><span>{date}</span></div>
          <div className="br-row"><strong>{customer}</strong><span>{bill.mobile}</span></div>
          {bill.orderType && <div className="br-row"><span>{t(bill.orderType)}</span><span>{bill.tableNumber}</span></div>}
          <div className="br-items">
            {lines.map((row,i)=><div key={i} className="br-row">
              <div><strong>{row.name}</strong><small>{row.detail}</small></div><strong>{row.amount}</strong>
            </div>)}
          </div>
          <div className="br-row"><span>{t("Subtotal")}</span><span>{subtotal}</span></div>
          {discount>0 && <div className="br-row"><span>{t("Reward Discount")}</span><span>−{money(discount)}</span></div>}
          <div className="br-row br-total"><strong>{t("Grand Total")}</strong><strong>{money(bill.total)}</strong></div>
          <div className="br-row"><span>{t("Payment Method")}</span><strong>{payment}</strong></div>
          {loyalty && <div className="br-row br-star"><strong>{loyalty}</strong>{bill.receiptUnlocked&&<span>{t("Reward Unlocked")}</span>}</div>}
        </article>
        <footer className="br-tools">
          <button type="button" onClick={()=>window.print()}><Printer size={18}/>{print}</button>
          <a href={url} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/>{share}</a>
          <button type="button" className="br-done" onClick={onClose}>{t(history?"Close":bill.businessType==="cafe"?"New Order":"New Bill")}</button>
        </footer>
      </section>
    </div>,document.body
  );
}
