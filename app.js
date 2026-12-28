import {connection,unpack,isConnected} from './live.js?view=1'
import {icon} from './icons.js'
import {checkData,indexData,period,report,days,add,list,ymd,avg,supplier} from './reports.js'
import {cards,charts,drawDonut,plot,esc,num,money,date,show} from './chart.js'

const $=s=>document.querySelector(s)
const local=location.hostname==='127.0.0.1'&&location.hash==='#snapshot'
let online,health,visit=0
let ownerView=false

let ix,ctx,view=list[0],data,visible=[],page=0,sort=-1,dir=1,query='',pending=false,timer,blob
const size=35
const fmtTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Yerevan',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const stamp=()=>date(ix.last)+' · '+fmtTime.format(new Date(ix.d.asOf))
const collate=new Intl.Collator('hy',{numeric:true,sensitivity:'base'})
const latin=Object.fromEntries([...'աբգդեզէըթժիլխծկհձղճմյնշտոպչռսվտրցւփքօֆջ'].map((x,i)=>[x,'a b g d e z e y t zh i l kh ts k h dz gh ch m y n sh t o p ch r s v t r ts v p q o f j'.split(' ')[i]]))
function fold(x){
 return String(x).toLowerCase().replaceAll('ու','u').replace(/եւ|և/g,'ev').replace(/[ա-ֆ]/g,k=>latin[k]||k).replace(/kh/g,'x').replace(/q/g,'k').replace(/[^a-zа-я0-9]+/giu,'')
}
const matches=(s,q)=>s.toLowerCase().includes(q.toLowerCase())||(fold(q)&&fold(s).includes(fold(q)))
function nav(){
 const q=$('#find').value.trim()
 let group='',html=''
 for(const item of list){
  if(q&&!matches(item.name+' '+item.group,q))continue
  if(group!==item.group)html+=`<h3>${group=item.group}</h3>`
  html+=`<button data-go="${item.id}" ${item===view?'aria-current="page"':''}>${icon(item.icon,18)}<span>${item.name}</span></button>`
 }
 $('#links').innerHTML=html||'<p>Ոչինչ չի գտնվել</p>'
}
function notify(message,persist=false){
 clearTimeout(timer)
 $('#notice').hidden=false;$('#notice').textContent=message
 if(!persist)timer=setTimeout(()=>$('#notice').hidden=true,5500)
}
function dialog(name,html,wide=false){
 const el=$('#modal')
 el.classList.toggle('wide',wide)
 el.innerHTML=`<div class="modal-top"><h2>${esc(name)}</h2><button class="plain" id="close" aria-label="Փակել">${icon('close',21)}</button></div>${html}`
 el.showModal()
 $('#close').onclick=()=>el.close()
 el.onclick=e=>{if(e.target===el&&!(e.clientX>el.getBoundingClientRect().left&&e.clientX<el.getBoundingClientRect().right&&e.clientY>el.getBoundingClientRect().top&&e.clientY<el.getBoundingClientRect().bottom))el.close()}
}
function screen(welcome){
 $('#welcome').hidden=!welcome
 $('#dashboard').hidden=$('#side').hidden=welcome
}
function closeReport(){
 if(online&&!local)deviceAccess('forget').catch(()=>notify('Չհաջողվեց ջնջել այս դիտարկիչի կապը։'))
 ownerView=false
 welcome()
}
function welcome(message='',clear=true){
 if(clear&&!local&&location.hash)history.replaceState(null,'',location.pathname)
 visit++
 online?.stop()
 online=health=ix=ctx=data=blob=undefined
 visible=[];query='';view=list[0];page=0;sort=-1;dir=1
 $('#modal').close();$('#modal').replaceChildren();$('#fresh').hidden=true
 for(const id of ['output','fresh','footnote','period','links','source','status'])$('#'+id).replaceChildren()
 $('#find').value=$('#file').value=''
 $('#bad-link').hidden=!message
 $('#bad-link').textContent=message
 $('#notice').hidden=true
 $('#exit').hidden=true
 $('#refresh').disabled=false
 $('#open').hidden=false
 $('#open').onclick=()=>$('#file').click()
 document.title='SmallStar · Հաշվետվություններ'
 toggle(false);screen(true);window.scrollTo(0,0)
}
async function example(){
 if(pending||online||local)return
 const currentVisit=visit
 pending=true
 $('#try-demo').disabled=$('#welcome-file').disabled=true
 try{
  const {demo}=await import('./demo.js')
  if(currentVisit===visit)install(checkData(demo()))
 }catch{notify('Չհաջողվեց բացել օրինակը։ Կրկին փորձեք։')}
 finally{$('#try-demo').disabled=$('#welcome-file').disabled=pending=false}
}
function sourceInfo(){
 if(online)return liveInfo()
 dialog('Տվյալների աղբյուր',`<p>${ix.d.demo?'Փորձնական տվյալները հորինված են։':local?'Բացված է վաճառքի ծրագրի տեղային պատճենը։ Սեղմեք «Թարմացնել»՝ առցանց տվյալներին վերադառնալու համար։':'Բացված է այս սարքից ընտրված պատճենը։'}<br>${stamp()} · ${num(ix.d.sales.length)} կտրոն</p>
 <p>Հաշվետվությունները մշակվում են այս ներդիրում։ Ֆայլը GitHub չի ուղարկվում։ Պատճենը գաղտնագրված չէ։ Պահեք այն ապահով տեղում։</p>
 <p>${local?'Այլ սարքում դիտելու համար պահեք պատճենը և բացեք այն SmallStar Reports կայքում։':'Ընտրեք SmallStar Reports ծրագրից պահված .ssrep ֆայլը։ Ներդիրը վերաբացելիս կրկին ընտրեք ֆայլը։'}</p>
 <div class="dialog-actions"><button class="btn" data-go="sources">Տվյալների ստուգում</button>
 ${local?'<button class="btn" id="readShop">Կարդալ խանութի ցանցից</button><button class="btn primary" id="savepack">Պահել պատճենը</button>':'<button class="btn primary" id="pick">Բացել ֆայլը</button>'}${!local?'<button class="btn" id="forget">Փակել տվյալները</button>':''}</div>`)
 if($('#pick'))$('#pick').onclick=()=>{$('#modal').close();$('#file').click()}
 if($('#forget'))$('#forget').onclick=()=>welcome()
 if($('#readShop'))$('#readShop').onclick=()=>{$('#modal').close();openFile(null,true)}
 if($('#savepack'))$('#savepack').onclick=()=>download(blob,'SmallStar-'+ix.last+'.ssrep')
}
function choose(start,end){
 if(!Number.isFinite(days(start,end))||days(start,end)<1||days(start,end)>36600){notify('Ստուգեք օրերի հերթականությունը և ընտրեք մինչև 100 տարի։');return}
 $('#modal').close()
 ctx=period(ix,start,end)
 render()
}
function periodBar(){
 if(view.snapshot){$('#period').replaceChildren();return}
 const end=ix.last
 const presets=[['Այսօր',end],['7 օր',add(end,-6)],['30 օր',add(end,-29)],['Այս ամիս',end.slice(0,8)+'01']]
 if(ymd(new Date())!==end){presets[0][0]='Վերջին օր';presets[3][0]='Վերջին ամիս'}
 $('#period').innerHTML=`<div class="presets">${presets.map(([k,s])=>`<button data-start="${s}" aria-pressed="${ctx.start===s&&ctx.end===end}">${k}</button>`).join('')}</div>
 <button class="btn" id="calendar" aria-label="Ընտրված ժամանակահատված՝ ${date(ctx.start)} – ${date(ctx.end)}">${icon('cal',16)} ${date(ctx.start)} – ${date(ctx.end)} ${icon('down',15)}</button>`
 $('#calendar').onclick=()=>{
  dialog('Ժամանակահատված',`<div class="dates"><label>Սկիզբ<input type="date" id="start" required value="${ctx.start}"></label><label>Ավարտ<input type="date" id="end" required value="${ctx.end}"></label></div>
  <div class="dialog-actions"><button class="btn" data-start="${ix.first}">Ամբողջը</button><button class="btn" data-start="${end.slice(0,4)}-01-01">Այս տարի</button><button class="btn primary" id="apply">Կիրառել</button></div>`)
  $('#apply').onclick=()=>choose($('#start').value,$('#end').value)
 }
}
const noteText=()=>online?'Առցանց հաշվետվություններ':ix.d.demo?'Փորձնական տվյալներ':'Տեղային պատճեն'
function freshness(){
 const line=$('#fresh')
 const connected=isConnected(health)
 const stale=!!online&&!connected
 const label=ix.d.demo?'Օրինակի բոլոր թվերը հորինված են։':online?'Առցանց տվյալներ':'Տեղային պատճեն'
 const asOf=ix.d.demo?'':(stale?' · Տվյալները կարող են հնացած լինել։ ':' · ')+'Վերջին պատճենը՝ '+stamp()+' (Երևան)'
 line.hidden=false
 line.className=ix.d.demo?'sample':stale?'stale':''
 const historical=ix.d.ordersAsOf&&['turn','orders','supply','received','money','sources'].includes(view.id)
 const orderInfo=historical?' · Մուտքերի պատճենը՝ '+date(ymd(new Date(ix.d.ordersAsOf))):''
 const range=view.snapshot?'':`<span>Ընտրված օրերը՝ <b>${date(ctx.start)} – ${date(ctx.end)}</b></span>`
 line.innerHTML=`<span>${icon(ix.d.demo?'info':'clock',15)}<span><b>${label}</b>${asOf}${orderInfo}</span></span>${range}`
}
function install(d,file){
 const index=indexData(d)
 const keep=!!(online&&ix)
 const advance=keep&&ctx.end===ix.last
 const start=keep?(advance?add(index.last,1-ctx.len):ctx.start):add(index.last,-29)
 const end=keep&&!advance?ctx.end:index.last
 const next=period(index,start,end)
 const saved=keep?{query,page,sort,dir,y:scrollY,focus:document.activeElement.id,left:$('#sheet')?.scrollLeft,metric:$('#metric')?.value}:null
 ix=index;ctx=next;blob=file;if(!keep)view=list[0]
 screen(false)
 $('#exit').hidden=local
 $('#status').classList.toggle('private',!d.demo)
 $('#status').innerHTML=`<i></i>${noteText()}`
 $('#source').innerHTML=`<button id="sourceBtn">${icon('database',19)}<span>${noteText()}<small>${stamp()}</small></span>${icon('info',15)}</button>`
 $('#sourceBtn').onclick=sourceInfo
 $('#open').hidden=!!online&&!local;$('#refresh').hidden=!(local||online)
 if(local){
  $('#open').className='btn'
  $('#open').innerHTML=icon('share',16)+'<span>Կիսվել</span>'
  $('#open').setAttribute('aria-label','Կիսվել')
  $('#open').onclick=pair
 }
 if(!keep){$('#find').value='';window.scrollTo(0,0)}
 render()
 if(keep){
  if(view.id!=='home'){
   query=saved.query;sort=saved.sort;dir=saved.dir
   $('#query').value=query;filter();page=Math.max(0,Math.min(saved.page,Math.ceil(visible.length/size)-1));table()
   $('#sheet').scrollLeft=saved.left
   if(saved.focus==='query')$('#query').focus({preventScroll:true})
  }else if(saved.metric){$('#metric').value=saved.metric;plot(ctx)}
  window.scrollTo(0,saved.y)
 }
}
async function openFile(file,renew=false){
 if(pending)return
 const currentVisit=visit
 pending=true
 $('#try-demo').disabled=$('#welcome-file').disabled=$('#exit').disabled=$('#refresh').disabled=$('#open').disabled=true
 notify(renew?'Տվյալները թարմացվում են… Պատուհանը բաց պահեք։':'Պատճենը բացվում է…',true)
 try{
  if(local){
   const r=await fetch(renew?'./refresh':'./Reports.ssrep',{method:renew?'POST':'GET',headers:renew?{'X-SmallStar':'1'}:{},cache:'no-store',mode:'same-origin',redirect:'error'})
   if(!r.ok)throw Error('Local data unavailable')
   file=await r.blob()
  }
  const raw=await unpack(file)
  if(currentVisit!==visit)return
  install(raw,file)
  notify(renew?'Պատճենը թարմացվեց։':'Բացվեց տեղային պատճենը։')
 }catch{
  if(currentVisit!==visit)return
  const message=local?'Կապը չհաջողվեց։ Ստուգեք խանութի ցանցը և նորից բացեք SmallStar Reports-ը։':'Չհաջողվեց բացել ֆայլը։ Ընտրեք վավեր .ssrep պատճեն։'
  notify(message)
  if(!ix)$('#output').innerHTML=`<div class="blank">${message}</div>`
 }finally{
  $('#try-demo').disabled=$('#welcome-file').disabled=$('#exit').disabled=$('#refresh').disabled=$('#open').disabled=pending=false;$('#file').value=''
 }
}
function go(id){
 const next=list.find(x=>x.id===id);if(!next||!ix)return
 view=next
 $('#modal').close();$('#find').value='';toggle(false);render()
 const current=$('#links [aria-current]')
 if(current)current.scrollIntoView({block:'nearest'})
 window.scrollTo(0,0)
}
function top(){
 const r=report(ctx,'products').rows.slice(0,6)
 const max=Math.max(1,r[0]?.[4]||1)
 return `<section class="panel top"><div class="panel-title"><h2>Ամենավաճառվող ապրանքներ</h2>
 <button class="link" data-go="products">Տեսնել բոլորը ${icon('arrow',16)}</button></div>
 <div class="scroll"><table><thead><tr><th>Ապրանք</th><th>Կոդ</th><th class="num">Քանակ</th><th class="num">Վաճառք</th><th>Ծավալ</th></tr></thead><tbody>${r.map((row,i)=>`<tr><td><button class="cell-link" data-item="${esc(row[1])}"><span class="rank">${i+1}</span>${esc(row[0])}</button></td><td>${esc(row[1])}</td><td class="num">${num(row[3],4)} ${esc(row[2])}</td><td class="num"><strong>${money(row[4])}</strong></td><td><progress max="${max}" value="${Math.max(0,row[4])}"></progress></td></tr>`).join('')}</tbody></table></div>${!r.length?empty():''}</section>`
}
const empty=()=>`<div class="blank">${icon('search',25)} <strong>Տվյալներ չկան</strong>${query?'Փոխեք որոնման բառը։':view.snapshot?'Այս բաժնում գրառումներ չեն գտնվել։':'Ընտրեք այլ ժամանակահատված։'}${!view.snapshot&&!query?`<button class="link" data-start="${ix.first}">Ցույց տալ ամբողջը ${icon('arrow')}</button>`:''}</div>`
function render(){
 query='';sort=-1;dir=1;page=0
 $('#crumb').textContent=view.group
 $('#title').textContent=view.name
 document.title=view.name+' · SmallStar'
 nav();periodBar();freshness()
 data=report(ctx,view.id);visible=data.rows
 $('#print').disabled=false;$('#download').disabled=!visible.length
 $('#footnote').textContent=noteText()+' · '+stamp()+'  /  '+data.note
 if(view.id==='home'){
  $('#output').innerHTML=cards(ctx)+charts()+top()
  $('#compare').onclick=()=>{const a=$('#compare');a.setAttribute('aria-pressed',a.getAttribute('aria-pressed')!=='true');plot(ctx)}
  $('#metric').onchange=()=>plot(ctx)
  drawDonut(ctx);plot(ctx)
 }else{
  $('#output').innerHTML=`<section class="panel report"><div class="table-header"><label class="filter">${icon('search',17)}<input id="query" type="search" placeholder="Անվանում, կոդ կամ բառ" aria-label="Որոնել աղյուսակում"></label><div class="count" id="count"></div></div><div class="scroll" id="sheet"></div><div id="pager"></div></section>`
  $('#query').oninput=e=>{query=e.target.value.trim();filter()}
  table()
 }
}
function filter(){
 const code=ix.d.products[ix.aliases.get(query)]?.[0]
 visible=query?data.rows.filter(row=>(code&&data.action==='product'&&row[1]===code)||matches(row.join(' '),query)):[...data.rows]
 if(sort>=0)visible.sort((a,b)=>dir*(typeof a[sort]==='number'?a[sort]-b[sort]:collate.compare(a[sort],b[sort])))
 page=0;table()
}
const numeric=t=>['n','q','m','p'].includes(t)
const td=(v,type)=>`<td class="${numeric(type)?'num':''} ${numeric(type)&&v<0?'red':''}">${esc(show(v,type))}</td>`
function table(print=false){
 const n=visible.length,a=page*size,b=Math.min(n,a+size)
 $('#count').textContent=num(n)+' գրառում'
 $('#download').disabled=!n
 const offset=print?0:a
 const rows=print?visible:visible.slice(a,b)
 const headings=data.columns.map(({name,type},i)=>`<th class="${numeric(type)?'num':''}" aria-sort="${sort!==i?'none':dir===1?'ascending':'descending'}"><button data-sort="${i}">${esc(name)}${sort===i?(dir===1?'↑':'↓'):icon('sort',12)}</button></th>`).join('')
 const body=rows.map((r,i)=>'<tr>'+r.map((v,j)=>!j&&data.action?`<td><button class="cell-link" data-row="${i+offset}">${esc(show(v,data.columns[j].type))}</button></td>`:td(v,data.columns[j].type)).join('')+'</tr>').join('')
 const sum=data.columns.map(({type,name},i)=>{
  if(!i)return '<td>Ընդամենը</td>'
  const skip=type==='p'||['Գին','Միջին կտրոն','Շեմ','Մեծածախ','Մարժա'].includes(name)||(name==='Ինքնարժեք'&&['stock','deficit','scale','prices'].includes(view.id))||(type==='q'&&data.action==='product'&&new Set(visible.map(r=>r[2])).size>1)||view.id==='sources'
  if(!numeric(type)||skip)return '<td></td>'
  return td(visible.reduce((x,r)=>x+(r[i]??0),0),type)
 }).join('')
 $('#sheet').innerHTML=`<table><thead><tr>${headings}</tr></thead><tbody>${body}</tbody>${n>1&&view.id!=='sources'?'<tfoot><tr>'+sum+'</tr></tfoot>':''}</table>${!n?empty():''}`
 $('#pager').innerHTML=n>size?`<span>${num(a+1)}–${num(b)} / ${num(n)}</span><div><button class="btn" id="prev" aria-label="Նախորդ էջ" ${!page?'disabled':''}>${icon('left')}</button><button class="btn" id="next" aria-label="Հաջորդ էջ" ${b>=n?'disabled':''}>${icon('right')}</button></div>`:''
 if(n>size){
  $('#prev').onclick=()=>{page--;table();window.scrollTo(0,0)}
  $('#next').onclick=()=>{page++;table();window.scrollTo(0,0)}
 }
}
function detail(title,info,headers,rows){
 const cols=headers.split('|').map(x=>x.split(':'))
 const html=`<p>${esc(info)}</p><div class="scroll"><table><thead><tr>${cols.map(([v,t])=>`<th class="${numeric(t)?'num':''}">${v}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map((v,i)=>td(v,cols[i][1])).join('')+'</tr>').join('')}</tbody></table></div>${!rows.length?'<p>Տողեր չկան։</p>':''}`
 dialog(title,html,true)
}
function product(code){
 const d=ix.d,i=d.products.findIndex(r=>r[0]===code),p=d.products[i]
 if(!p)return
 const sold=ctx.items.get(i),rec=ctx.received.get(i)
 detail(p[1],p[0]+' · '+supplier(d,p[7])+' · '+(d.groups[p[6]]||'—'),'Ցուցանիշ|Արժեք',[
  ['Մնացորդ',num(p[4],6)+' '+p[5]],['Գին',show(p[2],'m')],['Ինքնարժեք',show(p[3],'m')],
  ['Ընտրված շրջան',date(ctx.start)+' – '+date(ctx.end)],['Քանակ',num(sold?.qty,6)+' '+p[5]],['Վաճառք',show(sold?.sum||0,'m')],['Մուտք',num(rec?.qty,6)+' '+p[5]]
 ])
}
function drill(row){
 const d=ix.d
 switch(data.action){
 case 'product':return product(row[1])
 case 'date':view=list.find(r=>r.id==='tickets');return choose(row[0],row[0])
 case 'month':{
  const start=row[0]+'-01',end=add(add(start,32).slice(0,8)+'01',-1)
  view=list.find(r=>r.id==='days');return choose(start<ctx.start?ctx.start:start,end>ctx.end?ctx.end:end)
 }
 case 'ticket':case 'order':{
  const t=data.action==='ticket',ar=t?d.sales:d.orders
  const i=ar.findIndex(r=>r[0]===row[0]),r=ar[i]
  const lines=[]
  for(const [parent,j,q,p] of (t?d.lines:d.incoming))if(parent===i)lines.push([d.products[j][1],d.products[j][0],q,p,q*p])
  detail((t?'Կտրոն № ':'Մուտք № ')+r[0],date(r[1])+' · '+(t?r[2]:supplier(d,r[2]))+' · '+show(r[3],'m'),'Ապրանք|Կոդ|Քանակ:q|Գին:m|Գումար:m',lines)
 }
 }
}
function download(file,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function exportCSV(){
 const csv=v=>{
  const s=typeof v==='number'?String(+v.toFixed(6)):String(v??'').replace(/^(\s*[=+\-@\t\r\n])/,"'$1")
  return '"'+s.replaceAll('"','""')+'"'
 }
 const parts=['\uFEFF',data.columns.map(c=>csv(c.name)).join(',')+'\r\n']
 for(let i=0;i<visible.length;i+=2000)parts.push(visible.slice(i,i+2000).map(r=>r.map(csv).join(',')+'\r\n').join(''))
 download(new Blob(parts,{type:'text/csv;charset=utf-8'}),'SmallStar-'+(ix.d.demo?'demo-':'')+view.id+'-'+(view.snapshot?ix.last:ctx.start+'_'+ctx.end)+'.csv')
}
function toggle(state){
 document.body.classList.toggle('menu-open',state)
 $('#shade').hidden=!state;$('#menu').setAttribute('aria-expanded',state)
}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
$('#shut').innerHTML=icon('close')
$('#welcome-file').onclick=()=>$('#file').click()
$('#try-demo').onclick=example
$('#exit').onclick=closeReport
$('#menu').onclick=()=>toggle(true)
$('#shut').onclick=$('#shade').onclick=()=>toggle(false)
$('#find').oninput=nav
$('#find').onkeydown=e=>{if(e.key==='Enter')$('#links button')?.click()}
$('#status').onclick=()=>ix&&sourceInfo()
$('#open').onclick=()=>$('#file').click()
$('#refresh').onclick=async()=>{
 if(!online)return local?startLocal():openFile(null,true)
 const client=online,previous=ix
 const btn=$('#refresh')
 btn.disabled=true
 btn.setAttribute('aria-busy','true')
 const result=await client.sync()
 btn.removeAttribute('aria-busy')
 if(online!==client)return
 btn.disabled=false
 if(result===false)notify('Կապը չհաջողվեց։ Կրկին փորձեք։')
 if(result===true)notify(previous!==ix?'Տվյալները թարմացվեցին։':'Նոր տվյալներ չկան։')
}
$('#file').onchange=e=>{if(e.target.files[0])openFile(e.target.files[0])}
$('#download').onclick=()=>data&&exportCSV()
$('#print').onclick=()=>{
 if(view.id!=='home'&&visible.length>1500){notify('Տպելու համար ընտրեք մինչև 1 500 տող։ Բոլոր տողերը հասանելի են CSV ֆայլում։');return}
 if(view.id!=='home')table(true)
 window.print()
}
window.addEventListener('afterprint',()=>{if(view.id!=='home')table()})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||!ix)return
 const x=b.dataset
 if(x.go)go(x.go)
 if(x.start)choose(x.start,ix.last)
 if(x.item!==undefined)product(x.item)
 if(x.sort!==undefined){dir=sort===+x.sort?-dir:1;sort=+x.sort;filter()}
 if(x.row!==undefined)drill(visible[+x.row])
})
document.addEventListener('keydown',e=>{
 if(!ix||$('#modal').open)return
 if(e.key==='Escape')toggle(false)
 if(e.key==='/'&&!e.target.matches('input,select')){
  e.preventDefault()
  if(matchMedia('(max-width: 980px)').matches)toggle(true)
  $('#find').focus()
 }
})
if(!local){
 document.addEventListener('dragover',e=>e.preventDefault())
 document.addEventListener('drop',e=>{e.preventDefault();if(!online&&e.dataTransfer.files[0])openFile(e.dataTransfer.files[0])})
}
let resize
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{if(ctx&&view.id==='home')plot(ctx)},100)})
function liveInfo(){
 const last=health?.ping?new Date(health.ping):null
 dialog('Առցանց հաշվետվություններ',`<p>Վերջին պատճենը՝ ${stamp()}<br>Սերվերի վերջին կապը՝ ${last?date(ymd(last))+' · '+fmtTime.format(last):'անհայտ'}</p>
 <p>Բաց էջը թարմացումները ստուգում է 10 րոպեն մեկ։ Հիմա ստուգելու համար սեղմեք «Թարմացնել»։</p>
 <p>Հղումն ունեցող յուրաքանչյուր ոք կարող է դիտել և ներբեռնել հաշվետվությունները։</p>
 <div class="dialog-actions"><button class="btn" data-go="sources">Տվյալների ստուգում</button><button class="btn" id="leave">Անջատել</button></div>`)
 if(local)$('#leave').textContent='Բացել տեղային պատճենը'
 if(ownerView)$('#leave').textContent='Մոռանալ այս սարքը'
 $('#leave').onclick=()=>local?cachedCopy():closeReport()
}
function heartbeat(status){
 health=status
 // A preloaded historical snapshot alone cannot establish a live connection.
 const connected=isConnected(status)
 const label=!status?'Կապն ընդհատված է':!status.hot?'Սպասում է դրամարկղին':connected?'Կապն ակտիվ է':'Անցանց'
 $('#status').classList.toggle('private',!!connected)
 $('#status').innerHTML='<i></i>'+label
 $('#refresh').disabled=false
 if(!ix){
  $('#output').innerHTML='<div class="panel blank">Կապը չհաջողվեց։ Ստուգեք ինտերնետը և սեղմեք «Թարմացնել»։'+
    (local?'<p><button class="btn" id="offlineCopy">Բացել պահված տեղային պատճենը</button></p>':'')+'</div>'
  if(local)$('#offlineCopy').onclick=cachedCopy
 }else{
  freshness()
 }
}
function startLive(fragment,remember=false){
 screen(false)
 $('#exit').hidden=local
 $('#open').hidden=true;$('#refresh').hidden=false;$('#refresh').disabled=true
 $('#status').textContent='Միացում…'
 $('#title').textContent='Առցանց հաշվետվություններ'
 $('#output').innerHTML='<div class="panel blank">Հաշվետվությունները բեռնվում են…</div>'
 $('#download').disabled=$('#print').disabled=true
 try{
  const shared=fragment.startsWith('#r=')
  if(!shared&&!fragment.startsWith('#live='))throw Error()
  online=connection(fragment.slice(shared?1:6),live=>{
   install(live)
   if(remember){
    remember=false
    deviceAccess('save',fragment).catch(()=>notify('Հղումը բաց է։ Այս դիտարկիչում այն պահել չհաջողվեց։'))
   }
  },heartbeat,local,percent=>{
   if(ix)return
   const box=$('#output .blank')
   if(box)box.textContent=percent<100?'Բեռնվում է պատմությունը՝ '+percent+'%':'Հաշվետվությունները պատրաստվում են…'
  })
  online.sync()
 }catch{
  if(local){heartbeat(null);return}
  welcome('Հղումն անվավեր է։ Բացեք հաշվետվությունների ամբողջական հղումը։')
 }
}
async function cachedCopy(){
 $('#modal').close();online?.stop();online=health=undefined
 await openFile()
}
async function startLocal(){
 screen(false);$('#open').hidden=true
 $('#refresh').disabled=true
 if(ix){
  $('#modal').close()
  ix=ctx=data=blob=undefined;visible=[];view=list[0]
  for(const id of ['output','fresh','footnote','period','links','source'])$('#'+id).replaceChildren()
 }
 try{
  const r=await fetch('./connect.json',{mode:'same-origin',cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error()
  const config=await r.json()
  if(!config.link.startsWith('https://areg06.github.io/smallstar-reports/#live='))throw Error()
  startLive(new URL(config.link).hash)
 }catch{heartbeat(null)}
}
// Only the desktop shortcut opts this browser into automatic reopening.
// Shared links open independently. Neither report rows nor a clear link are stored.
let deviceQueue=Promise.resolve()
function deviceAccess(action,fragment){
 const result=deviceQueue.then(async()=>{
  if(location.hostname!=='areg06.github.io')return
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('smallstar-reports-device',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('access')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=req.onblocked=()=>reject(Error('Device storage unavailable'))
  })
  try{
   let value
   if(action==='save'){
    const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const packet=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(fragment))
    value={key,iv,packet}
   }
   const row=await new Promise((resolve,reject)=>{
    const tx=db.transaction('access',action==='load'?'readonly':'readwrite')
    const store=tx.objectStore('access')
    const req=action==='save'?store.put(value,'reports'):action==='forget'?store.delete('reports'):store.get('reports')
    tx.oncomplete=()=>resolve(req.result)
    tx.onabort=tx.onerror=()=>reject(Error('Device storage unavailable'))
   })
   if(action==='load'&&row){
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},row.key,row.packet)
    const link=new TextDecoder().decode(plain)
    if(link.startsWith('#live=')||link.startsWith('#r='))return link
   }
  }finally{db.close()}
 })
 deviceQueue=result.catch(()=>{})
 return result
}
async function openShared(){
 const ticket=++visit
 let fragment=location.hash
 const provision=location.search==='?desktop=1'&&(fragment.startsWith('#live=')||fragment.startsWith('#r='))
 ownerView=false
 if(!fragment){
  fragment=await deviceAccess('load').catch(()=>null)
  if(visit!==ticket||location.hash)return
  if(!fragment){welcome();return}
  ownerView=true
 }else if(provision)ownerView=true
 if(ownerView)history.replaceState(null,'',location.pathname+fragment)
 startLive(fragment,provision)
}
if(local)startLocal()
else{
 openShared()
 window.addEventListener('hashchange',()=>{
  welcome('',false)
  openShared()
 })
}

// These two routes only exist on the owner's loopback server.
async function pair(){
 if(!local)return
 try{
  const response=await fetch('./connect.json',{mode:'same-origin',cache:'no-store',redirect:'error'})
  if(!response.ok)throw Error()
  const {view:link,activation}=await response.json()
  if(!/^https:\/\/areg06\.github\.io\/smallstar-reports\/#r=[\w-]{43}$/.test(link))throw Error()
  const setup=activation?`<p>Դրամարկղի համակարգչում բացեք <b>SmallStarLive.exe</b>, մուտքագրեք ակտիվացման կոդը և սեղմեք <b>Install and start</b>։</p>
   <details><summary>Ցույց տալ ակտիվացման կոդը</summary><div id="activation"></div></details>`:''
  dialog('Կիսվել հաշվետվություններով',`${setup}
   <p>Հղումն ունեցող յուրաքանչյուր ոք կարող է դիտել և ներբեռնել բոլոր հաշվետվությունները՝ առանց մուտք գործելու։</p>
   <div class="dialog-actions"><button class="btn" id="visit">Բացել առցանց ${icon('arrow')}</button>
   <button class="btn primary" id="copyLink">${icon('share',16)} Պատճենել հղումը</button></div>
   <p id="copyResult" role="status" hidden></p>
   <details class="phone-qr"><summary>Բացել հեռախոսով</summary><img id="qr" src="./connect.png" alt="Հաշվետվությունների QR կոդ"></details>`)
  if(activation)$('#activation').textContent=activation
  $('#visit').onclick=()=>window.open(link,'_blank','noopener,noreferrer')
  $('#copyLink').onclick=async()=>{
   const label=$('#copyResult')
   try{
    await navigator.clipboard.writeText(link)
    label.textContent='Հղումը պատճենվեց։'
   }catch{
    label.textContent='Պատճենեք հղումը։'
    const field=document.createElement('input')
    field.type='text';field.value=link;field.readOnly=true
    label.append(field);label.hidden=false;field.focus();field.select()
   }
   label.hidden=false
  }
 }catch{notify('Նորից բացեք SmallStar Reports-ը։')}
}
