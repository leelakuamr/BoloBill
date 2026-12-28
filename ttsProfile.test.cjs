"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {ttsProfile,restBody,socketConfig,personas,modelV4,modelV3}=require("./ttsProfile.cjs");
const v4={BOLO_TTS_MODEL:modelV4};
test("v4 personas: Aparna for Hindi and English, Telugu native, all language codes valid",()=>{
 assert.equal(ttsProfile(v4,"hi","priya").speaker,"aparna_hi_customer");
 assert.equal(ttsProfile(v4,"en","ishita").speaker,"aparna_en_companion");
 assert.equal(ttsProfile(v4,"te","priya").speaker,"pooja_te_conversation");
 assert.equal(Object.keys(personas).length,11);
 for(const lang of Object.keys(personas)){
  const p=ttsProfile(v4,lang,"priya");
  assert.equal(p.model,modelV4);assert.equal(p.language_code,(lang==="or"?"od":lang)+"-IN");
  assert.equal(p.enable_preprocessing,true);
 }
});
test("REST and socket use the same selected persona; preserve PCM 16k contract",()=>{
 const rest=restBody(v4,"te","priya","సరే, మొత్తం 185 రూపాయలు.");
 const live=socketConfig(v4,"te","priya");
 assert.equal(rest.model,live.model);assert.equal(rest.speaker,live.config.speaker);
 assert.equal(rest.speech_sample_rate,24000);assert.equal(live.config.speech_sample_rate,16000);
 assert.equal(live.config.output_audio_codec,"linear16");assert.equal(rest.output_audio_codec,"wav");
 assert.equal(restBody(v4,"hi","priya","नमस्ते","mp3").output_audio_codec,"mp3");
});
test("v3 remains safe default and explicit rollback; old speakers and payload preserved",()=>{
 const old=restBody({},"te","priya","సరే");
 assert.deepEqual(old,{text:"సరే",model:modelV3,speaker:"priya",language_code:"te-IN",output_audio_codec:"wav"});
 assert.equal(socketConfig({BOLO_TTS_MODEL:modelV3},"en","ishita").config.speaker,"ishita");
 assert.equal(ttsProfile({BOLO_TTS_MODEL:"bad"},"hi","priya").model,modelV3);
});
