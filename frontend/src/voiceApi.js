import {guestVoiceClient} from "./guestVoiceClient.mjs";
import {supabase} from "./supabaseClient";

function voiceBase(){
  const base=new URL(import.meta.env.VITE_API_URL || "http://localhost:3000");
  const local=["localhost","127.0.0.1"].includes(base.hostname);
  if(!local && base.protocol!=="https:")throw Error("Use HTTPS for voice.");
  if(local && !["localhost","127.0.0.1"].includes(location.hostname))throw Error("Set VITE_API_URL in Vercel.");
  return base;
}
export function createGuestVoiceRequest(){
  // Resolve configuration lazily so manual demo remains usable without backend setup.
  let request;
  return (...args)=>{request??=guestVoiceClient(voiceBase());return request(...args);};
}
export async function voiceRequest(route,body,type,signal) {
  const base=voiceBase();
  const local=["localhost","127.0.0.1"].includes(base.hostname);
  const {data:{session}}=await supabase.auth.getSession();
  const headers={"Content-Type":type};
  if(session?.access_token)headers.Authorization="Bearer "+session.access_token;
  else if(!local)throw Error("Sign in again.");
  const response=await fetch(new URL("/api/"+route,base),{
    method:"POST",headers,body,redirect:"error",signal:signal||AbortSignal.timeout(40000)
  });
  if(!response.ok)throw Error(({401:"Sign in again.",403:"Check voice owner and frontend origin.",429:"Voice limit reached. Retry in a minute.",503:"Check backend voice settings."})[response.status]||"Voice unavailable. Check the server and try again.");
  return response;
}
