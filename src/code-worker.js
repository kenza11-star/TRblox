import {generateModel} from './code-engine.js';
// This bundle is launched only inside an opaque-origin iframe. It has no
// application data or authenticated API bridge.
const send=self.postMessage.bind(self);
self.addEventListener('message',async function once(e){self.removeEventListener('message',once);try{const {bytes,stats}=await generateModel(e.data?.source,text=>send({kind:'log',text}));send({kind:'result',bytes,stats},[bytes]);}catch(err){send({kind:'error',message:String(err?.message||err).slice(0,1000)});}});
