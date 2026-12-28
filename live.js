import {checkData} from './reports.js'

// The daily snapshot is immutable. A recent snapshot replaces the complete sales
// range from "since" and carries fresh inventory, supplier and ledger data.
// Joins use persistent product codes. Array offsets can change with every read.
export function mergeSnapshots(base,patch){
 if(!patch||Date.parse(patch.asOf)<=Date.parse(base.asOf))return base
 if(!/^\d{4}-\d\d-\d\d$/.test(patch.since)||patch.since>patch.asOf.slice(0,10)||
    patch.sales.some(r=>r[1]<patch.since))throw Error('Invalid range')
 const products=new Map(patch.products.map((r,i)=>[r[0],i]))
 const mapped=base.products.map(p=>products.get(p[0]))
 const saleMap=new Int32Array(base.sales.length).fill(-1)
 const sales=[],lines=[]
 const ids=new Set(patch.sales.map(r=>r[0]))
 for(let i=0;i<base.sales.length;i++){
  const r=base.sales[i]
  if(r[1]<patch.since&&!ids.has(r[0])){
   saleMap[i]=sales.length
   sales.push(r)
  }
 }
 for(const row of base.lines){
  const sale=saleMap[row[0]]
  if(sale<0)continue
  const product=mapped[row[1]]
  if(product===undefined)throw Error('Missing product')
  if(sale===row[0]&&product===row[1])lines.push(row)
  else{const n=row.slice();n[0]=sale;n[1]=product;lines.push(n)}
 }
 const offset=sales.length
 for(const sale of patch.sales)sales.push(sale)
 for(const row of patch.lines){const n=row.slice();n[0]+=offset;lines.push(n)}
 const combined={...patch,sales,lines}
 if(patch.orderSource==='base'){
  // SELL has no receiving headers. Keep the last full receiving ledger,
  // mapping keys again because Access does not guarantee a stable row order.
  const vendors=new Map()
  patch.suppliers.forEach(([name],i)=>vendors.set(name,vendors.has(name)?-1:i))
  combined.orders=base.orders.map(([id,t,k,...rest])=>
    [id,t,vendors.get(base.suppliers[k]?.[0])??-1,...rest])
  combined.incoming=base.incoming.map(row=>{
   const product=mapped[row[1]]
   if(product===undefined)throw Error('Missing receiving item')
   if(product===row[1])return row
   const next=row.slice();next[1]=product;return next
  })
  combined.ordersAsOf=base.asOf
 }
 return combined
}
export async function unpack(file){
 if(!file||file.size>100*1024*1024)throw Error('Size')
 const reader=file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
 let size=0,text=''
 const decoder=new TextDecoder('utf-8',{fatal:true})
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.length
  if(size>240*1024*1024){await reader.cancel();throw Error('Limit')}
  text+=decoder.decode(value,{stream:true})
 }
 const raw=JSON.parse(text+decoder.decode())
 if(raw.demo!==false)throw Error('Expected private snapshot')
 return checkData(raw)
}
export const REFRESH_MS=10*60*1000
export function isConnected(status,now=Date.now()){
 return !!(status?.hot && status.ping && now-status.ping<15*60*1000)
}
export function connection(fragment,onData,onStatus,loopback=false,onProgress=()=>{}){
 if(loopback&&location.hostname!=='127.0.0.1')throw Error('Invalid local endpoint')
 // The ordinary shared URL contains an independent, revocable invitation.
 // The owner's read credential never enters a recipient's browser.
 const shared=fragment.startsWith('r=')
 const [host,bearer,encoded,...other]=shared
  ?['smallstar-report-sync.areg06-services.workers.dev','',fragment.slice(2)]
  :fragment.split('~')
 if(other.length||!/^smallstar-report-sync\.[a-z0-9-]+\.workers\.dev$/.test(host)||
    (shared?loopback:!/^[a-f0-9]{64}$/.test(bearer))||!/^[\w-]{43}$/.test(encoded))throw Error('Invalid connection')
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const raw=decode(encoded)
 const importKey=bytes=>crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
 let token=bearer,key=shared?null:importKey(raw)
 async function unlock(){
  const hash=await crypto.subtle.digest('SHA-256',raw)
  if(stopped)return
  token=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
  const wrapped=await get('share')
  if(!/^[\w-]{80}$/.test(wrapped))throw Error('Invalid invitation')
  const packet=decode(wrapped)
  const clear=await crypto.subtle.decrypt({
   name:'AES-GCM',iv:packet.subarray(0,12),additionalData:new TextEncoder().encode('SmallStar reports v1')
  },await importKey(raw),packet.subarray(12))
  key=importKey(clear)
  await key
 }
 let base,baseVersion,hotVersion,working=false,next,stopped=false,due=0,active
 async function get(path){
  const abort=active=new AbortController()
  const timeout=setTimeout(()=>abort.abort(),path==='base'?480000:path==='hot'?95000:20000)
  try{
   const url=loopback?'./cloud/'+path:'https://'+host+'/'+path
   const response=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
    headers:loopback?{'X-SmallStar':'1'}:{Authorization:'Bearer '+token},signal:abort.signal})
   if(!response.ok)throw Error('Unavailable')
   if(path==='status')return await response.json()
   if(path==='share')return await response.text()
   const size=Number(response.headers.get('Content-Length'))
   let packet
   if(path==='base'&&response.body&&size>0&&size<=24*1024*1024){
    const reader=response.body.getReader()
    packet=new Uint8Array(size)
    let received=0,percent=-1
    for(;;){
     const {done,value}=await reader.read()
     if(done)break
     packet.set(value,received);received+=value.length
     const step=Math.floor(100*received/size)
     if(step>percent&&!stopped){onProgress(step);percent=step}
    }
    if(received!==size)throw Error('Incomplete report')
   }else packet=new Uint8Array(await response.arrayBuffer())
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.subarray(0,12)},await key,packet.subarray(12))
   return {rev:response.headers.get('X-Revision'),data:await unpack(new Blob([clear]))}
  }finally{clearTimeout(timeout)}
 }
 function schedule(){
  clearTimeout(next)
  if(stopped||working||document.hidden)return
  const delay=due-Date.now()
  if(delay>0)next=setTimeout(schedule,delay)
  else return sync()
 }
 async function sync(){
  if(working||stopped)return
  clearTimeout(next);working=true
  try{
   if(shared&&!key)await unlock()
   // A sale may arrive during a large history download. Keep that verified
   // history in memory and retry only the changing part of the report.
   for(let attempt=0;attempt<2&&!stopped;attempt++){
    const status=await get('status')
    if(stopped)return
    if(!status.base)throw Error('Waiting for initial upload')
    if(baseVersion!==status.base||hotVersion!==status.hot){
     if(baseVersion!==status.base){
      const main=await get('base')
      if(stopped)return
      if(main.rev!==status.base)continue
      base=main.data;baseVersion=main.rev;hotVersion=undefined
     }
     const patch=status.hot&&status.hotTime>=status.baseTime?await get('hot'):null
     if(stopped)return
     if(patch&&patch.rev!==status.hot)continue
     onData(mergeSnapshots(base,patch?.data))
     hotVersion=status.hot
    }
    if(!stopped)onStatus(status)
    return true
   }
   throw Error('Changed during download')
  }catch{if(!stopped)onStatus(null);return false}
  finally{
   working=false;active=null
   due=Date.now()+REFRESH_MS
   schedule()
  }
 }
 document.addEventListener('visibilitychange',schedule)
 function stop(){
  stopped=true;active?.abort();clearTimeout(next)
  document.removeEventListener('visibilitychange',schedule);base=null
 }
 return {sync,stop}
}
