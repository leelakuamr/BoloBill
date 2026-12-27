// Sample rates only. Stock and retail price use the same unit.
export const samples = [
 ["Sugar","చక్కెర","suger, cheeni, chini, పంచదార, షుగర్",200,65,"Others"],
 ["Oil","నూనె","cooking oil, ఆయిల్, వంట నూనె",100,100,"Cooking Oil"],
 ["Tea Powder","టీ పొడి","tea, tea powder, టీ, టీపొడి, టీ పౌడర్, తేయాకు",150,360,"Beverages"],
 ["Kandi Pappu","కందిపప్పు","కంది పప్పు, kandipappu, toor dal, kandi pappu, కంది",200,160,"Pulses"],
 ["Senaga Pappu","సెనగపప్పు","సెనగ పప్పు, శనగపప్పు, శనగ పప్పు, సనగపప్పు, సనగ పప్పు, chana dal, sanaga pappu, senagapappu",300,95,"Pulses"],
 ["Salt","ఉప్పు","salt, ఉప్పు, సాల్ట్",100,22,"Spices"],
 ["Rice","బియ్యం","బియ్యము, రైస్, biyyam",500,60,"Grains"],
 ["Moong Dal","పెసరపప్పు","పెసర పప్పు, pesara pappu",100,125,"Pulses"],
 ["Urad Dal","మినపప్పు","మినప పప్పు, మినప్పప్పు, minapa pappu",100,140,"Pulses"],
 ["Masoor Dal","మసూర్ పప్పు","ఎర్ర పప్పు, ఎర్రపప్పు",80,105,"Pulses"],
 ["Chickpeas","శనగలు","సెనగలు, chick peas, chana",60,90,"Pulses"],
 ["Wheat Flour","గోధుమ పిండి","గోధుమపిండి, atta, ఆట్టా, ఆటా",120,50,"Grains"],
 ["Maida","మైదా","మైదా పిండి, refined flour",70,48,"Grains"],
 ["Gram Flour","శనగపిండి","శనగ పిండి, సెనగపిండి, బేసన్, besan",60,95,"Grains"],
 ["Rava","రవ్వ","ఉప్మా రవ్వ, suji, sooji",80,55,"Grains"],
 ["Poha","అటుకులు","flattened rice, atukulu",50,58,"Grains"],
 ["Jaggery","బెల్లం","bellam, gur",75,75,"Others"],
 ["Tamarind","చింతపండు","చింత పండు, chintapandu",40,135,"Others"],
 ["Chilli Powder","కారం","కారం పొడి, chili powder, కారం పౌడర్",30,280,"Spices"],
 ["Turmeric","పసుపు","పసుపు పొడి, turmeric powder, haldi",25,230,"Spices"],
 ["Cumin","జీలకర్ర","jeera, జీరా",20,410,"Spices"],
 ["Mustard Seeds","ఆవాలు","mustard, aavalu",25,110,"Spices"],
 ["Coriander Seeds","ధనియాలు","coriander, dhaniya",30,135,"Spices"],
 ["Groundnuts","వేరుశెనగ","వేరుశనగ, పల్లీలు, peanuts",50,130,"Others"],
 ["Coffee Powder","కాఫీ పొడి","coffee, కాఫీ, కాఫీ పౌడర్",25,550,"Beverages"],
 ["Milk","పాలు","మిల్క్, paalu",60,60,"Dairy","L"],
 ["Ghee","నెయ్యి","neyyi",20,650,"Dairy"],
 ["Eggs","గుడ్లు","egg, గుడ్డు, కోడిగుడ్లు",240,7,"Others","piece"],
 ["Biscuits","బిస్కెట్లు","biscuit, బిస్కెట్",100,10,"Snacks","packet"],
 ["Soap","సబ్బు","సోప్, sabbu",80,35,"Personal Care","piece"]
];
export function createDemo(owner,storage) {
 const id="demo-kirana-"+owner;
 const key="bolobill.demo.v1."+owner;
 const seed=()=>({products:samples.map(([name,teluguName,aliases,stock,retailPrice,category,unit="kg"],i)=>({
   name,teluguName,aliases,stock,retailPrice,category,unit,shopId:id,id:"sample-"+i,
   costPrice:Math.floor(retailPrice*.8),wholesalePrice:null,lowStock:5,archived:false,
   sku:"DEMO-"+String(i+1).padStart(2,"0"),barcode:"",supplier:"",expiryDate:""
 })),bills:[],moves:[],customers:[],loyalty:[],payments:[]});
 const cloud=JSON.parse(storage.getItem(key)||"null")||seed();
 const check=b=>{if(!b)throw Error("Check the demo item, stock and unit.")};
 function commit(next){
   storage.setItem(key,JSON.stringify(next));
   Object.assign(cloud,next);
 }
 function write(action,x){
   const next=structuredClone(cloud);
   const move=(p,n,type,reason)=>{
     check(p&&Number.isFinite(n)&&n>=-1e-9);
     const stock=Math.max(0,Number(n.toFixed(9)));
     next.moves.push({id:crypto.randomUUID(),date:new Date().toISOString(),productName:p.name,productId:p.id,
       unit:p.unit,oldStock:p.stock,newStock:stock,change:Number((stock-p.stock).toFixed(9)),type,reason});
     p.stock=stock;
   };
   if(action==="sale"){
     check(x.shopId===id && x.items.length && !next.bills.some(b=>b.id===x.id) && !x.mobile && x.payment!=="Credit");
     for(const i of x.items){
       if(!i.productId)continue;
       const p=next.products.find(p=>p.id===i.productId&&!p.archived);
       check(p&&p.unit===i.rateUnit&&Number.isFinite(i.stockQuantity)&&i.stockQuantity>0);
       move(p,p.stock-i.stockQuantity,"Stock Out","Demo sale");
     }
     next.bills.push(structuredClone(x));
   }else if(action==="product"){
     check(x.shopId===id&&x.id&&Number.isFinite(x.stock)&&x.stock>=0&&x.retailPrice>0);
     const p=next.products.find(p=>p.id===x.id);
     if(p){check(x.unit===p.unit||p.stock===0);move(p,x.stock,"Adjustment","Demo edit");Object.assign(p,x);}
     else next.products.push({...x});
   }else if(action==="stock"){
     const p=next.products.find(p=>p.id===x.productId&&!p.archived);
     check(p&&Number.isFinite(x.quantity)&&x.quantity>=0&&["Stock In","Stock Out","Adjustment"].includes(x.type));
     move(p,x.type==="Adjustment"?x.quantity:p.stock+(x.type==="Stock In"?1:-1)*x.quantity,x.type,x.reason);
   }else throw Error("Outside demo mode");
   commit(next);
 }
 Object.defineProperty(cloud,"write",{value:write});
 return {id,cloud,demo:true,businessType:"kirana",shopName:"DEMO · BoloBill Kirana",ownerName:"Demo",reset:()=>commit(seed())};
}
