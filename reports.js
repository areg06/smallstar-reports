// All data stays in the current tab. Values are in AMD. Days are register-local calendar days.
export const catalog = [
 ['Ամփոփում', [
  ['home','Ընդհանուր պատկեր','grid'], ['days','Վաճառք ըստ օրերի','chart'], ['months','Ամսական ամփոփում','cal'], ['hour','Վաճառք ըստ ժամերի','clock']]],
 ['Վաճառք', [
  ['tickets','Կտրոններ','ticket'], ['products','Ըստ ապրանքների','box'], ['groups','Ապրանքախմբեր','layers'],
  ['sections','Ըստ բաժինների','pie'], ['vendors','Ըստ մատակարարների','truck'],
  ['cashiers','Գանձապահներ','person'], ['baskets','Ապրանքներ ըստ գանձապահի','cart'],
  ['returns','Վերադարձներ','back'], ['discounts','Զեղչեր','percent'], ['fiscal','ՀԴՄ առաքումներ','print']]],
 ['Ֆինանսներ', [
  ['money','Ֆինանսական ամփոփում','bar'], ['payments','Վճարման եղանակներ','card'],
  ['cash','Դրամարկղ','wallet'], ['expenses','Ծախսեր և մուտքեր','cash'], ['vat','ԱԱՀ նշումով վաճառք','check']]],
 ['Պահեստ', [
  ['stock','Մնացորդներ','shop',1], ['deficit','Պակասորդ','alert',1], ['prices','Գնացուցակ','tag',1],
  ['scale','Կշռվող ապրանքներ','scale',1], ['turn','Քանակային շարժ','refresh'],
  ['orders','Մուտքի փաստաթղթեր','folder'], ['received','Ստացված ապրանքներ','box'],
  ['suppliers','Մատակարարներ','truck',1], ['supply','Մատակարարման ամփոփում','bar'], ['audit','Գույքագրում','check']]],
 ['Այլ', [['sources','Տվյալների ստուգում','database',1]]]
]
export const list=catalog.flatMap(([group,items])=>items.map(([id,name,icon,snapshot])=>({id,name,icon,group,snapshot})))
export function ymd(date) {
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Yerevan',month:'2-digit',day:'2-digit',year:'numeric'}).formatToParts(date)
 const p=Object.fromEntries(parts.map(v=>[v.type,v.value]))
 return [p.year,p.month,p.day].join('-')
}
export const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
export const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)+1
export function checkData(d) {
 const num=Number.isFinite, str=x=>typeof x==='string'&&x.length<4096
 const date=s=>str(s)&&/^\d{4}-\d\d-\d\d$/.test(s)&&add(s,0)===s
 const idx=(a,i)=>Number.isInteger(i)&&i>=0&&i<a.length
 const ok=cond=>{if(!cond)throw Error('Invalid snapshot')}
 const rows=(k,n,good)=>ok(Array.isArray(d[k])&&d[k].every(r=>Array.isArray(r)&&r.length>=n&&good(r)))
 ok(d.version===1&&str(d.asOf)&&num(Date.parse(d.asOf))&&typeof d.demo==='boolean')
 for(const k of ['groups','sections'])ok(Array.isArray(d[k])&&d[k].every(str))
 rows('suppliers',2,r=>str(r[0])&&num(r[1]))
 rows('products',13,r=>str(r[0])&&str(r[1])&&str(r[5])&&r.slice(2,5).every(num)&&r.slice(6).every(num))
 rows('sales',6,r=>num(r[0])&&date(r[1])&&str(r[2])&&/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(r[2])&&num(r[3])&&num(r[4])&&str(r[5])&&(r.length===6||(str(r[6])&&str(r[7])&&r.slice(8).every(num))))
 rows('lines',6,r=>idx(d.sales,r[0])&&idx(d.products,r[1])&&num(r[2])&&num(r[3])&&num(r[4])&&num(r[5])&&(r[6]==null||num(r[6])))
 rows('orders',5,r=>num(r[0])&&date(r[1])&&r.slice(2).every(num))
 rows('incoming',5,r=>idx(d.orders,r[0])&&idx(d.products,r[1])&&r.slice(2).every(num))
 rows('expenses',4,r=>date(r[0])&&str(r[1])&&num(r[2])&&num(r[3]))
 if(d.audits)rows('audits',8,r=>(!r[0]||date(r[0]))&&r.slice(1,7).every(num)&&str(r[7]))
 if(d.aliases)rows('aliases',2,r=>str(r[0])&&idx(d.products,r[1]))
 if(d.extras)ok(Object.values(d.extras).every(num))
 return d
}
export function indexData(d) {
 const n=d.sales.length,cost=new Float64Array(n),value=new Float64Array(n),count=new Uint32Array(n)
 let first=ymd(new Date(d.asOf)),last=first, future=0,empty=0,marked=0
 for(const r of d.lines){if(!r[2])continue
  const i=r[0];cost[i]+=r[2]*r[4];value[i]+=r[2]*r[3];count[i]++
 }
 for(let i=0;i<n;i++){
  const row=d.sales[i]
  if(row[1]<first)first=row[1]
  if(row[1]>last)future++
  if(!row[3]&&!count[i])empty++
  if(+row[6])marked++
 }
 const aliases=new Map()
 for(const [code,i] of d.aliases||[])aliases.set(code,i)
 return {d,cost,value,count,first,last,future,empty,marked,aliases}
}
const blank=()=>({total:0,n:0,gross:0,refund:0,rn:0,cost:0,earn:0,card:0,cash:0,incoming:0,out:0,in:0})
function plus(a,b){
 for(const k of Object.keys(a))a[k]+=b[k]||0
 return a
}
function agg(map,key,create=blank){
 if(!map.has(key))map.set(key,create())
 return map.get(key)
}
export const avg=a=>a.n?a.gross/a.n:0
const pct=(v,total)=>total?100*v/total:null
function post(b,r,c){
 const x=r[3]
 b.total+=x;b.cost+=c;b.earn+=r[11]??(x-c)
 if(x>0){b.n++;b.gross+=x}
 if(x<0){b.rn++;b.refund-=x}
 b[r[4]?'card':'cash']+=x
}
export function period(ix,start,end){
 const {d,cost,count}=ix
 const len=days(start,end),prev=add(start,-len)
 const current=blank(),before=blank(),daily=new Map(),hours=new Map(),ops=new Map(),tills=new Map()
 const sales=[],ledger=[],selected=new Uint8Array(d.sales.length),orders=[],funds=[]
 const inRange=t=>t>=start&&t<=end
 for(let i=0;i<d.sales.length;i++){
  const r=d.sales[i],t=r[1]
  if(t<prev||t>end)continue
  if(t>=start)ledger.push(i)
  if(!r[3]&&!count[i])continue
  post(agg(daily,t),r,cost[i])
  if(len===1)post(agg(hours,t+' '+r[2].slice(0,2)),r,cost[i])
  if(t<start){post(before,r,cost[i]);continue}
  selected[i]=1;sales.push(i);post(current,r,cost[i]);post(agg(ops,r[5]),r,cost[i]);post(agg(tills,r[7]||'1'),r,cost[i])
 }
 const items=new Map(),baskets=new Map(),received=new Map(),fiscal=new Map(),tax=new Map()
 for(const l of d.lines){
  const [si,pi,q,p,c,nom,sent]=l
  if(!selected[si]||!q)continue
  const r=d.sales[si],item=d.products[pi]
  const x=agg(items,pi,()=>({qty:0,sum:0,cost:0,disc:0,discQty:0}))
  x.qty+=q;x.sum+=q*p;x.cost+=q*c
  if(nom>p&&nom>0&&p>=0){x.disc+=(nom-p)*q;x.discQty+=q}
  const y=agg(agg(baskets,r[5],()=>new Map()),pi,()=>({qty:0,sum:0}))
  y.qty+=q;y.sum+=q*p
  for(const [m,k] of [[fiscal,sent],[tax,item[13]]]){
   const z=agg(m,k,()=>({count:0,sum:0,cost:0}));z.count++;z.sum+=q*p;z.cost+=q*c
  }
 }
 for(let i=0;i<d.orders.length;i++){
  const r=d.orders[i];if(!inRange(r[1]))continue
  orders.push(i);current.incoming+=r[3];agg(daily,r[1]).incoming+=r[3]
 }
 for(const r of d.incoming){
  if(!inRange(d.orders[r[0]][1]))continue
  const x=agg(received,r[1],()=>({qty:0,sum:0}))
  x.qty+=r[2];x.sum+=r[2]*r[3]
 }
 for(const r of d.expenses){
  if(!inRange(r[0]))continue
  funds.push(r)
  for(const a of [current,agg(daily,r[0])]){a.out+=r[2];a.in+=r[3]}
 }
 const dates=[...daily].filter(([k])=>k>=start).sort(([a],[b])=>a<b?1:-1)
 const months=new Map()
 for(const [day,a] of dates)plus(agg(months,day.slice(0,7)),a)
 return {ix,start,end,len,prev,current,before,daily,hours,dates,months,ops,tills,sales,ledger,selected,items,baskets,received,fiscal,tax,orders,funds}
}
export function timeline(ctx,monthly=false){
 const {len,start,end,prev,daily,hours}=ctx,points=[]
 if(len===1){
  for(let i=0;i<24;i++){
   const h=String(i).padStart(2,'0')
   points.push({label:h+':00',a:hours.get(start+' '+h)||blank(),b:hours.get(prev+' '+h)||blank()})
  }
 }else if(monthly||len>120){
  const buckets=new Map()
  for(let i=0;i<len;i++){
   const k=add(start,i),m=k.slice(0,7),b=agg(buckets,m,()=>({label:m,a:blank(),b:blank()}))
   plus(b.a,daily.get(k)||{});plus(b.b,daily.get(add(prev,i))||{})
  }
  points.push(...buckets.values())
 }else{
  for(let i=0;i<len;i++){
   const k=add(start,i)
   points.push({label:k,a:daily.get(k)||blank(),b:daily.get(add(prev,i))||blank()})
  }
 }
 return points
}
const lineNote='Գումարը հաշվված է ապրանքային տողերից՝ մինչև կտրոնի վերջնական կլորացումը։ Խումբը, բաժինը և մատակարարը վերցված են ընթացիկ ապրանքացանկից։'
const terminal='Վճարման եղանակը որոշվում է կտրոնի «Terminal» դաշտով։ Առանց նշման կտրոնները ներառված են կանխիկի մեջ։'
const signNote='Վաճառքի գումարը ներառում է բացասական կտրոնները։ Միջինը հաշվվում է միայն դրական գումարով կտրոններով։'
const op=v=>'Գանձապահ '+(v||'—')
const pay=r=>r[4]?'Քարտ':'Կանխիկ'
const desc=(rows,n)=>rows.sort((a,b)=>b[n]-a[n])
const unit=r=>r[5]
export const supplier=(d,i)=>d.suppliers[i]?.[0]||'Առանց մատակարարի'
export function grouped(ctx,index){
 const {ix:{d},items}=ctx,groups=new Map()
 for(const [i,x] of items){
  const k=d.products[i][index],a=agg(groups,k,()=>({n:0,sum:0,cost:0}))
  a.n++;a.sum+=x.sum;a.cost+=x.cost
 }
 return desc([...groups].map(([k,x])=>[index===7?supplier(d,k):(index===6?d.groups:d.sections)[k]||'Առանց դասակարգման',x.n,x.sum,x.cost,x.sum-x.cost,pct(x.sum-x.cost,x.sum)]),2)
}
const groupCols='Անվանում|Ապրանքներ:n|Վաճառք:m|Ինքնարժեք:m|Շահույթ:m|Մարժա:p'
const summaryCols='Վաճառքի կտրոններ:n|Վերադարձ:m|Կանխիկ:m|Քարտ:m|Վաճառք:m|Միջին կտրոն:m'
const summaryRow=([name,a])=>[name,a.n,a.refund,a.cash,a.card,a.total,avg(a)]
const result=(columns,rows,note='',action='')=>({columns:columns.split('|').map(v=>{const [name,type='s']=v.split(':');return {name,type}}),rows,note,action})
const productCols='Ապրանք|Կոդ|Միավոր'
export function report(ctx,id){
 const {ix:{d,cost,count,value,first,last,future,empty,marked},start,end,items,dates,months,ops,tills,sales,received,fiscal,tax,orders,funds,current,baskets}=ctx
 const products=d.products
 const prod=i=>[products[i][1],products[i][0],unit(products[i])]
 const stockCols=productCols+'|Մնացորդ:q|Շեմ:q|Գին:m|Ինքնարժեք:m|Արժեք վաճառքի գնով:m|Արժեք ինքնարժեքով:m'
 const stockRow=p=>[p[1],p[0],unit(p),p[4],p[9],p[2],p[3],p[4]*p[2],p[4]*p[3]]
 switch(id){
 case 'home':case 'days':return result('Ամսաթիվ:d|'+summaryCols,dates.map(summaryRow),signNote+' '+terminal,'date')
 case 'months':return result('Ամիս|'+summaryCols,[...months].map(summaryRow),signNote+' '+terminal,'month')
 case 'hour':{
  const h=new Map()
  for(const i of sales){const x=d.sales[i];post(agg(h,x[2].slice(0,2)+':00'),x,cost[i])}
  return result('Ժամ|'+summaryCols,[...h].sort(([a],[b])=>a.localeCompare(b)).map(summaryRow),signNote+' '+terminal)
 }
 case 'cashiers':return result('Գանձապահ|'+summaryCols,[...ops].map(([k,x])=>summaryRow([op(k),x])),terminal+' Փաստացի հանձնված կանխիկը առանձին գրանցված չէ։')
 case 'cash':return result('Դրամարկղ|'+summaryCols,[...tills].map(summaryRow),terminal)
 case 'payments':{
  const map=new Map()
  for(const i of sales){const r=d.sales[i];post(agg(map,pay(r)),r,cost[i])}
  return result('Եղանակ|Կտրոններ:n|Դրական գումար:m|Վերադարձներ:n|Վերադարձ:m|Ընդամենը:m',[...map].map(([k,a])=>[k,a.n,a.gross,a.rn,a.refund,a.total]),terminal)
 }
 case 'tickets':case 'returns':{
  const rows=[]
  for(const i of ctx.ledger){
   const r=d.sales[i];if(id==='returns'&&r[3]>=0)continue
   rows.push([r[0],r[1],r[2],op(r[5]),pay(r),count[i],r[3],r[3]-value[i]])
  }
  rows.sort((a,b)=>b[1].localeCompare(a[1])||b[2].localeCompare(a[2])||b[0]-a[0])
  return result('Կտրոն №|Ամսաթիվ:d|Ժամ|Գանձապահ|Վճարում|Տողեր:n|Գումար:m|Տարբերություն:m',rows,
   (id==='returns'?'Ցուցադրվում են միայն բացասական ընդհանուր գումարով կտրոնները։ ':'')+'Տարբերությունը կտրոնի և տողերի գումարների միջև է։ '+terminal,'ticket')
 }
 case 'products':return result(productCols+'|Քանակ:q|Վաճառք:m|Ինքնարժեք:m|Շահույթ:m|Մարժա:p',desc([...items].map(([i,a])=>[...prod(i),a.qty,a.sum,a.cost,a.sum-a.cost,pct(a.sum-a.cost,a.sum)]),4),lineNote,'product')
 case 'groups':case 'sections':case 'vendors':return result(groupCols,grouped(ctx,{groups:6,vendors:7,sections:8}[id]),lineNote)
 case 'baskets':{
  const rows=[]
  for(const [k,all] of baskets)for(const [i,a] of all)rows.push([...prod(i),op(k),a.qty,a.sum])
  return result(productCols+'|Գանձապահ|Քանակ:q|Վաճառք:m',desc(rows,5),lineNote,'product')
 }
 case 'discounts':return result(productCols+'|Քանակ:q|Զեղչ:m',desc([...items].filter(([,a])=>a.disc).map(([i,a])=>[...prod(i),a.discQty,a.disc]),4),'Միայն անվանականից ցածր գնով տողերը։ Զեղչը գների տարբերությունն է՝ բազմապատկած քանակով։','product')
 case 'money':return result('Ամսաթիվ:d|Վաճառք:m|Ինքնարժեք:m|Համախառն շահույթ:m|Գրանցված եկամուտ:m|Ապրանքի մուտք:m|Դրամական ելք:m|Դրամական մուտք:m',dates.map(([k,a])=>[k,a.total,a.cost,a.total-a.cost,a.earn,a.incoming,a.out,a.in]),'Համախառն շահույթը վաճառքի և տողերի ինքնարժեքի տարբերությունն է։ Գրանցված եկամուտը կտրոնների «Ekamut» դաշտից է։ Դրամական հոսքերը առանձին են։','date')
 case 'fiscal':case 'vat':{
  const flags=id==='vat'?tax:fiscal
  return result('Նշում|Տողեր:n|Գումար:m|Ինքնարժեք:m',[...flags].map(([k,a])=>[k==null?'Տվյալ չկա':id==='vat'?'ԱԱՀ · '+k:k?'Ուղարկված':'Չնշված',a.count,a.sum,a.cost]),
   id==='vat'?'Ապրանքի ԱԱՀ նշումով խմբավորված վաճառք։ Բազայում հարկի գումարը առանձին նշված չէ։':'Կտրոնի տողերի «HDMSent» նշումն է։ ՀԴՄ սարքի հաստատումը չի ստուգվում։')
 }
 case 'expenses':return result('Ամսաթիվ:d|Խումբ|Ելք:m|Մուտք:m|Զուտ ելք:m',funds.map(([k,g,o,i])=>[k,g,o,i,o-i]),'Մատյանի դրամական ելքերն ու մուտքերը կարող են ներառել նաև ոչ գործառնական շարժեր։')
 case 'stock':case 'deficit':case 'scale':return result(stockCols,products.filter(p=>id==='stock'||(id==='scale'?p[10]:p[4]<=p[9])).map(stockRow),id==='deficit'?'Մնացորդը փոքր է սահմանված շեմից կամ հավասար է դրան։':'Ընթացիկ մնացորդներ՝ պատճենի պահի դրությամբ։','product')
 case 'prices':return result(productCols+'|Գին:m|Ինքնարժեք:m|Մեծածախ:m|Զեղչ:p|Խումբ|Մատակարար',products.map((p,i)=>[...prod(i),p[2],p[3],p[12],p[11],d.groups[p[6]]||'—',supplier(d,p[7])]),'','product')
 case 'turn':return result(productCols+'|Մուտք:q|Վաճառք:q|Զուտ շարժ:q|Մուտքի արժեք:m|Վաճառքի արժեք:m',[...new Set([...items.keys(),...received.keys()])].map(i=>{const a=items.get(i),b=received.get(i),x=b?.qty||0,y=a?.qty||0;return [...prod(i),x,y,x-y,b?.sum||0,a?.sum||0]}),'Ներառված են միայն ապրանքների մուտքերն ու վաճառքի տողերը՝ վերադարձները հանած։','product')
 case 'orders':return result('Փաստաթուղթ №|Ամսաթիվ:d|Մատակարար|Գումար:m|Վճարված:m|Տարբերություն:m',orders.map(i=>{const [k,t,s,v,p]=d.orders[i];return [k,t,supplier(d,s),v,p,v-p]}),'Գումարները մուտքի փաստաթղթերից են։','order')
 case 'received':return result(productCols+'|Քանակ:q|Արժեք:m',desc([...received].map(([i,a])=>[...prod(i),a.qty,a.sum]),4),'Արժեքը քանակի և մուտքի գնի արտադրյալն է։','product')
 case 'suppliers':return result('Մատակարար|Հաշվեկշիռ:m|Ապրանքներ:n|Պաշարի ինքնարժեք:m',d.suppliers.map(([name,b],i)=>{const a=products.filter(p=>p[7]===i);return [name,b,a.length,a.reduce((v,p)=>v+p[3]*p[4],0)]}),'Հաշվեկշիռը մատակարարի գրանցված ընթացիկ մնացորդն է։')
 case 'supply':{
  const by=new Map()
  for(const i of orders){const [,,k,v,p]=d.orders[i],a=agg(by,k,()=>[0,0,0]);a[0]++;a[1]+=v;a[2]+=p}
  return result('Մատակարար|Փաստաթղթեր:n|Գումար:m|Վճարված:m|Տարբերություն:m',[...by].map(([k,x])=>[supplier(d,k),...x,x[1]-x[2]]),'Վճարումները վերցված են միայն մուտքի փաստաթղթերից։')
 }
 case 'audit':return result('Ամսաթիվ:d|№|Ապրանք|Կոդ|Հաշվարկված:q|Գրանցված:q|Ուղղում:q|Գին:m',(d.audits||[]).filter(r=>!r[0]||(r[0]>=start&&r[0]<=end)).map(([t,k,i,a,b,c,p,code])=>[t||'—',k||'—',products[i]?.[1]||'Չնույնականացված',products[i]?.[0]||code,a,b,c,p]),'Առանց ամսաթվի տողերը երևում են բոլոր ժամանակահատվածներում։ Ապրանքի կամ փաստաթղթի հետ չկապված տողեր՝ '+(d.extras?.unlinkedAudits||0)+'։')
 case 'sources':{
  const x=d.extras||{}
  return result('Բաժին|Գրառումներ:n|Բացատրություն',[
   ['Կտրոններ',d.sales.length,'Առաջին գրառումը՝ '+first],['Տողեր',d.lines.length,'Ներառյալ զրոյական քանակով տողերը'],
   ['Դատարկ կտրոններ',empty,'Դուրս են ամփոփումից'],['Ապագա ամսաթվով կտրոններ',future,'Ավելի ուշ, քան '+last],
   ['Ապրանքներ',products.length,'Ընթացիկ ապրանքացանկ'],['Մատակարարներ',d.suppliers.length,'Ընթացիկ մնացորդներ'],
   ['Ապրանքի մուտքեր',d.orders.length,'Մուտքի փաստաթղթեր'],['Գույքագրում',d.audits?.length??null,'Առանց կապի՝ '+(x.unlinkedAudits??'—')],
   ['Հերթափոխով կտրոններ',marked,'Ոչ զրոյական հերթափոխի համար'],
   ...[['Հաճախորդներ','customers'],['Պարտքով վաճառք','debts'],['Քարտապաններ','cards'],['Մեծածախ վաճառք','wholesale'],['Մեծածախ գնորդներ','buyers'],['Դուրսգրում','writeoffs']].map(([k,v])=>[k,x[v]??null,x[v]===0?'Դատարկ է աղբյուրում':'Միայն քանակը']),
   ['Սպասարկողներ',null,'Կապակցված տվյալ չկա'],['ՀԾ արտահանում',null,'Հասանելի է Մենեջերում'],['ԱԱՀ գումար',null,'Առկա է միայն ապրանքի նշումը']
  ],'Սա տվյալների պատճենն է։ Բուն ծրագրի տպագրական ձևերը և ՀԾ արտահանումը մնում են Մենեջերում։')
 }
 default:throw Error('Unknown report')
 }
}
