import {icon} from './icons.js'
import {avg,timeline,grouped} from './reports.js'
export const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const formats=Array.from({length:7},(_,maximumFractionDigits)=>new Intl.NumberFormat('en-US',{maximumFractionDigits}))
export const num=(n,d=0)=>formats[d].format(+n||0).replaceAll(',','\u202f')
export const money=n=>num(n)+' ֏'
export const date=s=>s?.length===10?s.split('-').reverse().join('.'):s
export const show=(v,t)=>v==null?'—':t==='m'?num(v,2)+' ֏':t==='q'?num(v,6):t==='p'?num(v,2)+'%':t==='d'?date(v):t==='n'?num(v):String(v)
const compact=x=>Math.abs(x)>=1000000?num(x/1000000,2)+' մլն':Math.abs(x)>=1000?num(x/1000,1)+' հզ․':num(x,1)
const kpis=[
 ['Վաճառք','wallet',a=>a.total,'days'],
 ['Վաճառքի կտրոններ','ticket',a=>a.n,'tickets'],
 ['Միջին կտրոն','cart',avg,'cashiers'],
 ['Համախառն շահույթ','chart',a=>a.total-a.cost,'money']
]
function coords(values,w,h,pad=0){
 const hi=Math.max(...values),lo=Math.min(...values)
 return values.map((v,i)=>[+(i*w/Math.max(1,values.length-1)).toFixed(2),+(h-pad-(v-lo)*(h-pad*2)/(hi-lo||1)).toFixed(2)])
}
function path(points){
 // Cubic interpolation with horizontal extrema, bounded within each interval.
 let s='M'+points[0]
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],c=(b[0]-a[0])*.34
  s+=' C'+(a[0]+c).toFixed(1)+','+a[1]+' '+(b[0]-c).toFixed(1)+','+b[1]+' '+b
 }
 return s
}
const gradient=(id,color)=>`<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".23"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`
const palette=['#069e83','#5575ed','#dd9034','#9063e8','#41bad0','#a5b0c4']
export function cards(ctx){
 const t=timeline(ctx),ref=date(ctx.prev)+' – '+date(new Date(Date.parse(ctx.start)-86400000).toISOString().slice(0,10))
 return '<div class="cards">'+kpis.map(([label,ic,fn,id],i)=>{
  const x=fn(ctx.current),b=fn(ctx.before),rate=b?(x-b)/Math.abs(b)*100:null
  const trend=path(coords(t.map(e=>fn(e.a)),90,32,4)),col=palette[i]
  const v=i===1?num(x):money(x)
  return `<button class="panel kpi k${i}" data-go="${id}"><span class="klabel"><i>${icon(ic,17)}</i>${label}</span>
    <strong class="${v.length>13?'long':''}">${v}</strong>
    <span class="kfoot"><span class="delta ${rate===null?'na':rate<0?'minus':''}" title="${ref}">${rate===null?'—':icon('up',13)+num(Math.abs(rate),1)+'%'}</span>
    <svg class="spark" viewBox="0 0 90 32" aria-hidden="true">${gradient('fade'+i,col)}<path d="${trend} L90,32H0Z" fill="url(#fade${i})"/><path d="${trend}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"/></svg></span></button>`
 }).join('')+'</div>'
}
export function charts(){
 return `<div class="charts"><section class="panel trend">
 <div class="panel-title"><h2>Վաճառքի շարժը</h2><select id="metric" aria-label="Ցուցանիշ"><option value="0">Գումար</option><option value="1">Կտրոններ</option><option value="3">Շահույթ</option></select></div>
 <div class="keys"><span><i class="dot c0"></i>Ընտրված շրջան</span><button id="compare" aria-pressed="true"><i class="dash"></i>Նախորդ շրջան</button></div>
 <div id="plot" tabindex="0" role="img" aria-label="Վաճառքի գրաֆիկ։ Օգտագործեք ձախ ու աջ սլաքները։"></div></section>
 <section class="panel split"><div class="panel-title"><h2 id="split-label">Վճարումներ</h2><button class="plain" data-go="payments" aria-label="Բացել վճարումները">${icon('arrow',20)}</button></div>
 <div id="donut"></div></section></div>`
}
export function drawDonut(ctx){
 const rows=[['Կանխիկ',ctx.current.cash],['Քարտ',ctx.current.card]]
 const all=rows.reduce((a,r)=>a+Math.max(0,r[1]),0)
 let offset=0
 const strokes=rows.map(([,v],i)=>{
  const w=all?100*Math.max(0,v)/all:0
  const p=`<circle cx="100" cy="100" r="83" stroke="${palette[i]}" pathLength="100" stroke-dasharray="${w===100?100:Math.max(.01,w-Math.min(1,w/8))} 100" stroke-dashoffset="-${offset}" transform="rotate(-90 100 100)"/>`
  offset+=w
  return w?p:''
 }).join('')
 document.querySelector('#donut').innerHTML=`<div class="ring"><svg viewBox="0 0 200 200" fill="none" stroke-width="21" aria-hidden="true"><circle cx="100" cy="100" r="83" stroke="#edf1f5"/>${strokes}</svg>
 <div><small>Ընդամենը</small><strong title="${money(ctx.current.total)}">${compact(ctx.current.total)} ֏</strong></div></div>
 <div class="paylist">${rows.map(([label,x],i)=>`<div><i class="dot c${i}"></i>${label}<b>${money(x)}</b><span>${all&&x>=0?num(x/all*100,1)+'%':'—'}</span></div>`).join('')}</div>`
}
const ticks=v=>{
 const pow=10**Math.floor(Math.log10(v||1))
 return ([1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*pow>=v)||10)*pow
}
export function plot(ctx){
 const node=document.querySelector('#plot')
 if(!node)return
 const m=+document.querySelector('#metric').value,fmt=m===1?n=>num(n):money
 const compare=document.querySelector('#compare').getAttribute('aria-pressed')==='true'
 const points=timeline(ctx),n=points.length
 const a=points.map(x=>kpis[m][2](x.a)),b=points.map(x=>kpis[m][2](x.b))
 const values=compare?a.concat(b):a
 const w=Math.max(200,Math.round(node.clientWidth)),h=Math.max(160,Math.round(node.clientHeight)),left=w<365?52:65,right=12,top=12,bottom=h-33
 const low=Math.min(0,...values),high=Math.max(0,...values)
 const step=ticks((high-low||4)/4),min=Math.floor(low/step)*step,max=Math.ceil((high||(!low?1:0))/step)*step
 const x=i=>left+(w-left-right)*i/(n-1||1), y=v=>top+(max-v)*(bottom-top)/(max-min)
 const line=arr=>path(arr.map((v,i)=>[+x(i).toFixed(1),+y(v).toFixed(1)]))
 const short=s=>s.length===10?date(s).slice(0,5):s.length===7?s.slice(5)+'.'+s.slice(2,4):s
 const steps=Math.max(1,Math.min(n-1,Math.floor((w-left)/68)))
 let grid=''
 for(let i=0;i<=Math.round((max-min)/step);i++){
  const v=min+i*step
  grid+=`<line x1="${left}" y1="${y(v)}" x2="${w-right}" y2="${y(v)}" stroke="#e2e8f0" stroke-dasharray="4 4"/><text x="${left-10}" y="${y(v)+4}" text-anchor="end">${compact(v)}</text>`
 }
 for(let i=0;i<=steps;i++){
  const j=Math.round(i*(n-1)/steps)
  grid+=`<text x="${x(j)}" y="${h-6}" text-anchor="${i===steps?'end':i?'middle':'start'}">${short(points[j].label)}</text>`
 }
 node.innerHTML=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%">${gradient('sea',palette[0])}${grid}
 <path d="${line(a)} L${x(n-1)},${y(0)}H${left}Z" fill="url(#sea)"/>
 ${compare?`<path d="${line(b)}" stroke="#9ba9c3" stroke-width="1.8" fill="none" stroke-dasharray="5 5"/>`:''}
 <path d="${line(a)}" stroke="${palette[0]}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
 <circle cx="${x(n-1)}" cy="${y(a[n-1])}" r="4" fill="${palette[0]}" stroke="white" stroke-width="1.5"/>
 <g id="guide"></g></svg><div id="tip" hidden></div>`
 const tip=node.querySelector('#tip'),guide=node.querySelector('#guide')
 let j=n-1
 function at(i){
  j=Math.max(0,Math.min(n-1,i))
  guide.innerHTML=`<line x1="${x(j)}" x2="${x(j)}" y1="${top}" y2="${bottom}" stroke="#82bdb6"/><circle cx="${x(j)}" cy="${y(a[j])}" r="5" fill="${palette[0]}" stroke="white" stroke-width="2"/>`
  tip.innerHTML=`<small>${date(points[j].label)}</small><b>${fmt(a[j])}</b>${compare?'Նախորդ՝ '+fmt(b[j]):''}`
  tip.hidden=false
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(j)+(x(j)>w/2?-tip.offsetWidth-12:12)))+'px'
 }
 const hide=()=>{guide.innerHTML='';tip.hidden=true}
 node.onpointermove=e=>at(Math.round((e.clientX-node.getBoundingClientRect().left-left)*(n-1)/(w-left-right)))
 node.onpointerleave=node.onblur=hide
 node.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();at(j+(e.key==='ArrowLeft'?-1:1))}if(e.key==='Escape')hide()}
}
