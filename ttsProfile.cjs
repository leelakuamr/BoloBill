"use strict";
// V4 persona IDs from Sarvam's official catalog and best practices.
// Native Telugu/English/Hindi voices are chosen for BoloBill; Aparna
// is also supported cross-language where a preferred native persona
// is not listed here. Audition each language on real speech before launch.
const modelV4="bulbul:v4-flash";
const modelV3="bulbul:v3";
const personas=Object.freeze({
 en:"aparna_en_companion",hi:"aparna_hi_customer",te:"pooja_te_conversation",
 gu:"pooja_gu_customer",or:"ipsita_or_customer",
 ta:"aparna_hi_customer",kn:"aparna_hi_customer",ml:"aparna_hi_customer",
 mr:"aparna_hi_customer",bn:"aparna_hi_customer",pa:"aparna_hi_customer"
});
function ttsProfile(env,lang,legacySpeaker){
 const model=env.BOLO_TTS_MODEL===modelV4?modelV4:modelV3;
 const v4=model===modelV4;
 return {model,speaker:v4?(personas[lang]||personas.en):legacySpeaker,
  language_code:(lang==="or"?"od":lang)+"-IN",
  // Keep previous v3 synthesis configuration unchanged for rollback.
  ...(v4?{pace:1.0,enable_preprocessing:true}:{})};
}
function restBody(env,lang,legacySpeaker,text,codec="wav"){
 return {text,...ttsProfile(env,lang,legacySpeaker),output_audio_codec:codec,
  ...(env.BOLO_TTS_MODEL===modelV4?{speech_sample_rate:24000}:{})};
}
function socketConfig(env,lang,legacySpeaker){
 const {model,...config}=ttsProfile(env,lang,legacySpeaker);
 // The existing web clients decode 16-kHz mono PCM. Do not change
 // this rate without changing and versioning that wire contract.
 return {model,config:{...config,output_audio_codec:"linear16",speech_sample_rate:16000}};
}
module.exports={ttsProfile,restBody,socketConfig,personas,modelV4,modelV3};
