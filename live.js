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
export function connection(fragment,onData,onStatus,loopback=false){
 if(loopback&&location.hostname!=='127.0.0.1')throw Error('Invalid local endpoint')
 // No key or bearer credential is persisted, and the original fragment is
 // removed from browser history by the caller before the first request.
 const [host,token,encoded,...other]=fragment.split('~')
 if(other.length||!/^smallstar-report-sync\.[a-z0-9-]+\.workers\.dev$/.test(host)||
    !/^[a-f0-9]{64}$/.test(token)||!/^[\w-]{43}$/.test(encoded))throw Error('Invalid connection')
 const raw=Uint8Array.from(atob(encoded.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))
 const key=crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
 let base,baseVersion,hotVersion,working=false,next,stopped=false
 async function get(path){
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),60000)
  try{
   const url=loopback?'./cloud/'+path:'https://'+host+'/'+path
   const response=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
    headers:loopback?{'X-SmallStar':'1'}:{Authorization:'Bearer '+token},signal:abort.signal})
   if(!response.ok)throw Error('Unavailable')
   if(path==='status')return await response.json()
   const packet=new Uint8Array(await response.arrayBuffer())
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.subarray(0,12)},await key,packet.subarray(12))
   return {rev:response.headers.get('X-Revision'),data:await unpack(new Blob([clear]))}
  }finally{clearTimeout(timeout)}
 }
 async function sync(){
  if(working||stopped)return
  clearTimeout(next);working=true
  try{
   const status=await get('status')
   if(!status.base)throw Error('Waiting for initial upload')
   if(baseVersion!==status.base||hotVersion!==status.hot){
    const main=baseVersion===status.base?{rev:baseVersion,data:base}:await get('base')
    const patch=status.hot&&status.hotTime>=status.baseTime?await get('hot'):null
    if(main.rev!==status.base||patch&&patch.rev!==status.hot)throw Error('Retry newer revision')
    const joined=mergeSnapshots(main.data,patch?.data)
    if(!stopped){
     onData(joined)
     base=main.data;baseVersion=status.base;hotVersion=status.hot
    }
   }
   if(!stopped)onStatus(status)
  }catch{if(!stopped)onStatus(null)}
  finally{working=false;if(!stopped)next=setTimeout(sync,document.hidden?120000:25000)}
 }
 function wake(){if(!document.hidden)sync()}
 document.addEventListener('visibilitychange',wake)
 function stop(){stopped=true;clearTimeout(next);document.removeEventListener('visibilitychange',wake);base=null}
 return {sync,stop}
}
