import init,{WasmPhonemizer} from './phon.js'
import * as ort from './ort.js'
let engine,ph,total=0
async function part(name){
 const path=new URL(name+'.bin',import.meta.url)
 let cache,response
 try{cache=await caches.open('n5-piper-css10-1');response=await cache.match(path)}catch{}
 if(!response){
  response=await fetch(path)
  if(!response.ok)throw Error('download')
  if(cache)try{await cache.put(path,response.clone())}catch{}
 }
 try{
  const b=await response.arrayBuffer()
  const unpack=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  total+=b.byteLength
  postMessage({msg:'准备语音模型 · '+Math.min(99,Math.round(100*total/59121432))+'%'})
  return new Uint8Array(unpack)
 }catch(e){if(cache)await cache.delete(path);throw e}
}
async function setup(){
 const cfg=await (await fetch(new URL('config.json',import.meta.url))).text()
 const [g2p,wasm,left,right]=await Promise.all(['phon','runtime','css_part00','css_part01'].map(part))
 postMessage({msg:'正在启动日语朗读…'})
 await init({module_or_path:g2p});ph=new WasmPhonemizer(cfg)
 ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm
 const model=new Uint8Array(left.length+right.length)
 model.set(left);model.set(right,left.length)
 engine=await ort.InferenceSession.create(model,{executionProviders:['wasm'],enableMemPattern:false})
}
const tensor=(a,d)=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),d)
async function run(text){
 const p=ph.phonemize(text,'ja')
 const ids=p.phonemeIds,prosody=p.prosodyFeatures
 p.free()
 if(ids.length<4 || ids.length>520)throw Error('length')
 // Pad both boundaries to protect first and last syllables of short words.
 const pad=10,n=ids.length+pad*2
 const x=new Int32Array(n),y=new Int32Array(n*3)
 x[0]=ids[0];x[n-1]=ids[ids.length-1];x.set(ids.slice(1,-1),1+pad);y.set(prosody,pad*3)
 const inputs={input:tensor(x,[1,n]),input_lengths:tensor([n],[1]),lid:tensor([0],[1]),
  scales:new ort.Tensor('float32',Float32Array.of(.45,1.18,.32),[3]),
  prosody_features:tensor(y,[1,n,3]),speaker_embedding:new ort.Tensor('float32',new Float32Array(256),[1,256]),speaker_embedding_mask:tensor([0],[1,1])}
 const result=await engine.run(inputs)
 const wave=result[engine.outputNames[0]].data
 let peak=0
 for(const v of wave)peak=Math.max(peak,Math.abs(v))
 if(!(peak>.0005))throw Error('silent')
 const pcm=new Int16Array(wave.length+4200)
 for(let i=0;i<wave.length;i++)pcm[1500+i]=Math.round(27600*wave[i]/peak*Math.min(1,i/900,(wave.length-i)/1400))
 return pcm
}
self.onmessage=async e=>{
 try{
  if(!engine)await setup()
  postMessage({msg:'正在合成…'})
  const parts=[]
  for(const t of e.data.match(/[^。！？!?\n]+[。！？!?]?/g)||[]){
   if(t.trim())parts.push(await run(t.trim()))
  }
  if(!parts.length)throw Error('length')
  postMessage({parts},parts.map(p=>p.buffer))
 }catch(err){postMessage({error:err.message==='length'?'请换成较短的日语词句再试。':'模型未能完成朗读，请重试或选用设备朗读。'})}
}
