const words={
 items:["Say the quantity and product, or say done for the total.","పరిమాణం, వస్తువు చెప్పండి. మొత్తం కోసం చాలు అనండి."],
 more:["Anything else? Say another item, or say done.","ఇంకేమైనా కావాలా? మరో వస్తువు చెప్పండి లేదా చాలు అనండి."],
 unknown:["I couldn't match that. Nothing changed. Repeat the quantity, unit and product.","వస్తువు లేదా యూనిట్ గుర్తించలేదు. బిల్లు మారలేదు. పరిమాణం, వస్తువు మళ్లీ చెప్పండి."],
 price:["I use shop prices. Repeat the quantity and product without a price.","షాపులో ఉన్న ధర తీసుకుంటాను. ధర లేకుండా పరిమాణం, వస్తువు మళ్లీ చెప్పండి."],
 short:["Not enough stock. Nothing changed. Try a smaller quantity.","తగినంత స్టాక్ లేదు. బిల్లు మారలేదు. తక్కువ పరిమాణంతో మళ్లీ చెప్పండి."],
 missing:["I couldn't find that item in this bill. Please try again.","బిల్లులో ఆ వస్తువు కనిపించలేదు. మళ్లీ చెప్పండి."],
 empty:["Removed. Your bill is empty. What should I add?","తీసేశాను. బిల్లు ఖాళీగా ఉంది. ఏం జోడించాలి?"],
 quantity:["How much? Say a quantity and unit, like two kilograms.","ఎంత కావాలి? రెండు కిలోలు అని పరిమాణం, యూనిట్ చెప్పండి."],
 edit:["Say change sugar to two kilograms, or remove sugar.","షుగర్ రెండు కిలోలకు మార్చు లేదా షుగర్ తీసేయి అని చెప్పండి."],
 changed:["Please check the price and stock again. Nothing saved.","ధర, స్టాక్ మళ్లీ సరిచూడండి. బిల్లు సేవ్ కాలేదు."],
 limit:["Twelve lines maximum. Say done or remove an item.","పన్నెండు వస్తువుల వరకు మాత్రమే. చాలు అనండి లేదా ఒక వస్తువు తీసేయండి."],
 saved:["Bill saved. Thank you.","బిల్లు సేవ్ అయింది. ధన్యవాదాలు."],
 silent:["I couldn't hear you. Please repeat the item or say done.","సరిగా వినిపించలేదు. వస్తువు మళ్లీ చెప్పండి లేదా చాలు అనండి."]
};
module.exports=(prompt,lang)=>Object.hasOwn(words,prompt)&&["en","te"].includes(lang)?words[prompt][Number(lang==="te")]:null;
