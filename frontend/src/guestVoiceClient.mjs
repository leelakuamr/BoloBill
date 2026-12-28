// Credentials live only inside this demo instance, never in auth or browser storage.
const allowed=new Set(["transcribe","transcribe/ticket","transcribe/assist","bill-speech"]);
export function guestVoiceClient(base,send=fetch,now=Date.now){
 let pending,credential;
 return async function request(route,body,type,signal){
  if(!allowed.has(route))throw Error("This feature needs a registered account.");
  const deadline=signal||AbortSignal.timeout(40000);
  deadline.throwIfAborted();
  if(!credential){
   if(!pending)pending=(async()=>{
    const response=await send(new URL("/api/guest/session",base),{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(10000)
    });
    if(!response.ok)throw Error(response.status===429?"Guest voice is busy. Try manual billing.":"Guest voice is temporarily unavailable. Try manual billing.");
    const data=await response.json();
    if(!/^bbg_[a-f0-9]{64}$/.test(data.token)||!Number.isFinite(data.expires))throw Error("Invalid guest voice session.");
    credential=data;
   })().finally(()=>{pending=null;});
   await pending;
  }
  deadline.throwIfAborted();
  if(credential.expires<=now())throw Error("Guest voice expired. Exit and reopen the demo.");
  const response=await send(new URL("/api/"+route,base),{
   method:"POST",headers:{"Content-Type":type,Authorization:"Bearer "+credential.token},
   body,redirect:"error",signal:deadline
  });
  if(!response.ok)throw Error(({401:"Guest voice expired. Exit and reopen the demo.",403:"This feature is not available in guest voice.",429:"Guest voice limit reached. Continue with manual billing or try later.",503:"Guest voice is temporarily unavailable."})[response.status]||"Guest voice unavailable. Try manual billing.");
  return response;
 };
}
