// Guest data is created anew for each visit. No browser storage or Supabase.
const catalogue = [
 ["Sugar","చక్కెర","sugar,chekkera,panchadara","kg",65,50,100],
 ["Rice","బియ్యం","rice,biyyam","kg",60,48,200],
 ["Toor Dal","కందిపప్పు","kandi pappu,kandipappu,toor dal","kg",160,130,80],
 ["Chana Dal","శనగపప్పు","senaga pappu,sanaga pappu,chana dal","kg",90,70,80],
 ["Besan","శనగపిండి","senaga pindi,sanaga pindi,gram flour","kg",90,70,35],
 ["Sunflower Oil","సన్‌ఫ్లవర్ ఆయిల్","oil,ayil,nune,noone,sunflower oil","L",180,150,60],
 ["Tea Powder","టీ పొడి","tea,tea powder,tea podi","kg",400,320,20],
 ["Salt","ఉప్పు","salt,uppu","kg",25,18,100],
 ["Wheat Flour","గోధుమ పిండి","atta,godhuma pindi,wheat flour","kg",55,40,50],
 ["Moong Dal","పెసరపప్పు","pesara pappu,moong dal","kg",130,110,50],
 ["Urad Dal","మినప్పప్పు","minapa pappu,urad dal","kg",140,115,45],
 ["Turmeric Powder","పసుపు","pasupu,turmeric","kg",200,150,20],
 ["Chilli Powder","కారం","karam,chilli powder","kg",280,220,18],
 ["Milk","పాలు","paalu,milk","L",60,48,30],
 ["Biscuits","బిస్కెట్లు","biscuit,biscuits","packet",20,15,120],
 ["Soap","సబ్బు","soap,sabbu","piece",35,28,50],
 ["Tomato","టమాటా","tomato,tamata","kg",40,28,25],
 ["Onion","ఉల్లిపాయ","onion,ullipaya","kg",35,25,40],
 ["Potato","బంగాళాదుంప","potato,bangala dumpa","kg",40,30,40],
 ["Jaggery","బెల్లం","jaggery,bellam","kg",80,62,25],
 ["Rava","రవ్వ","rava,ravva,sooji","kg",55,40,30],
 ["Poha","అటుకులు","atukulu,poha","kg",65,50,25],
 ["Groundnuts","వేరుశనగ","verusenaga,peanuts","kg",130,105,40],
 ["Cashews","జీడిపప్పు","jeedipappu,cashews","kg",850,700,8],
 ["Coffee Powder","కాఫీ పొడి","coffee,coffee powder","kg",500,420,12],
 ["Cumin","జీలకర్ర","jeelakarra,cumin","kg",450,360,10],
 ["Mustard Seeds","ఆవాలు","avalu,mustard","kg",150,120,12],
 ["Coriander Powder","ధనియాల పొడి","dhaniya,coriander powder","kg",180,145,14],
 ["Detergent","డిటర్జెంట్","detergent,washing powder","kg",110,85,30],
 ["Eggs","గుడ్లు","egg,eggs,gudlu","piece",7,5,90]
];
const factors={kg:1000,g:1,L:1000,ml:1,piece:1,dozen:12,packet:1};
const groups={kg:1,g:1,L:2,ml:2,piece:3,dozen:3,packet:4};
const clone=value=>structuredClone(value);
export const guestPages=Object.freeze(["Dashboard","New Bill","Voice Billing","Products","Inventory","Customers","Sales","AI Assistant"]);
export function createGuestShop(now=Date.now()){
 const id="guest-"+crypto.randomUUID();
 const products=catalogue.map(([name,teluguName,aliases,unit,retailPrice,costPrice,stock],i)=>({
  id:id+"-p"+i,shopId:id,name,teluguName,aliases,unit,retailPrice,costPrice,
  wholesalePrice:Math.max(1,Math.round(retailPrice*.93)),stock,lowStock:5,archived:false,sku:"DEMO-"+(i+1),barcode:""
 }));
 // Deliberately invalid telephone numbers: never real recipients.
 const customers=["Ravi","Lakshmi","Sita"].map((name,i)=>({
  id:id+"-c"+i,shopId:id,name,mobile:"000000000"+(i+1),openingBalance:0,archived:false
 }));
 const cloud={products,customers,loyalty:[],payments:[],bills:[],revision:0,blocked:false};
 const seeded=(index,quantity,days,customer)=>{
  const p=products[index],amount=quantity*p.retailPrice;
  const bill={id:crypto.randomUUID(),shopId:id,businessType:"kirana",date:new Date(now-days*86400000).toISOString(),
   customer:customer.name,mobile:customer.mobile,payment:"Cash",paymentStatus:"Recorded",
   total:amount,subtotal:amount,rewardDiscount:0,items:[{id:crypto.randomUUID(),productId:p.id,name:p.name,
   quantity,unit:p.unit,rate:p.retailPrice,rateUnit:p.unit,amount,stockQuantity:quantity,costPrice:p.costPrice}]};
  cloud.bills.push(bill);
 };
 seeded(1,5,1,customers[0]);seeded(0,2,0,customers[1]);seeded(2,2,0,customers[2]);
 cloud.write=async(action,bill)=>{
  if(action!=="sale"||bill?.shopId!==id||bill.businessType!=="kirana")throw Error("Demo only supports sample sales.");
  if(cloud.bills.some(b=>b.id===bill.id))throw Error("Demo bill already saved.");
  if(!bill.id||!Array.isArray(bill.items)||!bill.items.length||bill.items.length>100||!["Cash","UPI","Card"].includes(bill.payment))throw Error("Invalid demo bill.");
  if(bill.mobile&&!customers.some(c=>c.mobile===bill.mobile&&c.name===bill.customer))throw Error("Choose a sample customer.");
  const stock=new Map(cloud.products.map(p=>[p.id,p.stock]));
  let total=0;
  for(const item of bill.items){
   const qty=Number(item.quantity),amount=Number(item.amount);
   if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(amount)||amount<0||!Number.isFinite(Number(item.rate))||Number(item.rate)<=0)throw Error("Invalid sample item.");
   total+=amount;
   if(item.productId){
    const p=cloud.products.find(p=>p.id===item.productId);
    if(!p||p.archived||item.rateUnit!==p.unit||!groups[item.unit]||groups[item.unit]!==groups[p.unit])throw Error("Invalid sample product.");
    const used=qty*factors[item.unit]/factors[p.unit];
    if(!Number.isFinite(used)||Math.abs(used-Number(item.stockQuantity))>1e-8||!Number.isFinite(Number(item.stockQuantity))||used>stock.get(p.id)+1e-9)throw Error("Insufficient demo stock.");
    stock.set(p.id,Math.max(0,stock.get(p.id)-used));
   }
  }
  if(!Number.isFinite(total)||Math.abs(total-Number(bill.total))>0.005||!Number.isFinite(Number(bill.total)))throw Error("Demo bill total changed.");
  if(cloud.bills.length>=103)throw Error("Demo history is full. Reset demo.");
  const saved=clone({...bill,demo:true,paymentStatus:"Recorded"});
  cloud.products=cloud.products.map(p=>({...p,stock:stock.get(p.id)}));
  cloud.bills=[...cloud.bills,saved];cloud.revision++;
 };
 return {id,guest:true,shopName:"BoloBill Demo Kirana",ownerName:"Guest",businessType:"kirana",cloud};
}
