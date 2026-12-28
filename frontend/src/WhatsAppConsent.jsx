export default function WhatsAppConsent({mobile,wa,telugu}){
 if(import.meta.env.VITE_WA_RECEIPTS!=="1"||!/^[6-9]\d{9}$/.test(mobile))return null;
 return <label style={{display:"flex",alignItems:"center",gap:10,padding:12,background:"#e3f6ee",borderRadius:12,color:"#134e38"}}>
  <input type="checkbox" style={{width:22,height:22,flexShrink:0}} checked={wa.approved===mobile}
   onChange={e=>wa.approve(e.target.checked?mobile:"")}/>
  <span>{telugu?"ఈ బిల్లు వివరాలు, స్టార్స్ WhatsAppలో పొందడానికి కస్టమర్ ఒప్పుకున్నారు. సేవ్ చేసిన వెంటనే పంపండి.":"Customer agreed to receive this receipt summary and stars on WhatsApp. Send after saving."} +91 {mobile}</span>
 </label>;
}
