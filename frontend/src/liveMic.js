/* global AudioWorkletProcessor, sampleRate, registerProcessor */
// Downsample mono input to 16 kHz. Send 40 ms per frame.
class BoloMic extends AudioWorkletProcessor {
 constructor(){super();this.buf=new Int16Array(640);this.i=this.phase=this.sum=this.n=0}
 process(inputs){
  const samples=inputs[0]?.[0];
  if(samples)for(const v of samples){
   this.sum+=v;this.n++;this.phase+=16000;
   if(this.phase>=sampleRate){
    this.phase-=sampleRate;
    this.buf[this.i++]=Math.min(32767,Math.max(-32768,Math.round(32768*this.sum/this.n)));
    this.sum=this.n=0;
    if(this.i===640){this.port.postMessage(this.buf.buffer);this.i=0}
   }
  }
  return true;
 }
}
registerProcessor("bolo-live",BoloMic);
