const paths={
 expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 edit:'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14z',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 menu:'M3 6h18M3 12h18M3 18h18',undo:'M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v2',
 redo:'M15 5l6 6-6 6M20 11H10a6 6 0 0 0-6 6v2',close:'M6 6l12 12M6 18 18 6',
 Layout:'M3 3h18v18H3zM3 10h18M10 10v11',Photo:'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 7M8 8h.2',
 Style:'M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4',
 Dates:'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M8 15h1M14 15h1',
 Layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',
 new:'M12 4v16M4 12h16',refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 backup:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',import:'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
 help:'M12 21a9 9 0 1 1 0-18 9 9 0 1 1 0 18M12 11v5M12 8h.1'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const foldState={Layout:'Page setup',Style:'Palette',Dates:'Saved events',Photo:'Crop & rotate',Layers:'Your layers'}
function groups(html){
 const chunks=html.split(/<h3>(.*?)<\/h3>/g)
 let out=chunks.shift()
 while(chunks.length){
  const name=chunks.shift(),content=chunks.shift()
  const expanded=foldState[tab]===name
  out+='<details name="tool" data-fold="'+name+'" '+(expanded?'open':'')+'><summary>'+name+icon('down')+'</summary><div class="fields">'+content+'</div></details>'
 }
 return out
}
function prepare(root){
 for(let el of root.querySelectorAll('select,input[type=color],input[type=date],input[type=number]')){
  el.hidden=true
  const b=document.createElement('button'),label=el.parentElement.firstChild.textContent
  b.type='button';b.className='picker';b.setAttribute('aria-haspopup','dialog')
  el.after(b)
  function paint(){
   let value=el.type==='date'?(el.value?pretty(el.value):'Choose date'):el.value
   b.setAttribute('aria-label',label+', '+value)
   b.innerHTML=(el.type==='color'?'<i style="background:'+el.value+'"></i>':'')+'<em>'+esc(value)+'</em>'+icon('down')
  }
  paint()
  el.addEventListener('input',paint)
  b.onclick=async()=>{
   let v
   if(el.type==='number')v=await numberList(label,+el.min,+el.max,+el.value)
   else if(el.type==='select-one')v=await ask(label,'options',el.value,Array.from(el.options,o=>o.value))
   else v=await ask(label,el.type,el.value||(el.id==='eventEnd'?$('#eventDate').value:''))
   if(v==null||v===el.value)return
   el.value=v;paint()
   el.dispatchEvent(new Event(['select-one','number'].includes(el.type)?'change':'input',{bubbles:true}))
   if(!b.isConnected)panel.querySelector('[data-k="'+el.dataset.k+'"] + button')?.focus({preventScroll:true})
  }
 }
}
const pretty=v=>new Date(v+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
function ask(message,mode='message',value='',options=[]){
 const pop=$('#popup')
 if(pop.open)return Promise.resolve(null)
 return new Promise(resolve=>{
 let result=null
 pop.innerHTML='<h3 id=question>'+esc(message)+'</h3><div id=choices></div><div class=row><button class=primary id=accept>OK</button></div>'
 const box=$('#choices'),ok=$('#accept')
 const finish=v=>{result=v;pop.close()}

 ok.onclick=()=>finish(true)
 if(mode==='confirm')ok.textContent='Confirm'
 if(mode==='options'){
  ok.hidden=true
  options.forEach(v=>{
   let b=document.createElement('button');b.textContent=v;b.className=v===value?'active':''
   b.setAttribute('aria-pressed',v===value);b.onclick=()=>finish(v);box.append(b)
  })
 }
 if(mode==='text'||mode==='color'){
  box.innerHTML='<input aria-labelledby="question" id=entry maxlength="'+(mode==='color'?7:65)+'"><p role=alert></p>'
  const input=$('#entry');input.value=value
  if(mode==='color'){
   const swatch=document.createElement('div');swatch.className='swatches';box.prepend(swatch)
   function sync(){
    input.style.backgroundImage='none'
    if(/^#[a-f0-9]{6}$/i.test(input.value)){
     swatch.style.backgroundColor=input.value
     swatch.querySelectorAll('input').forEach((r,i)=>r.value=parseInt(input.value.slice(1+i*2,3+i*2),16))
    }
   }
   for(let name of ['Red','Green','Blue']){
    const r=document.createElement('input');r.type='range';r.max=255;r.setAttribute('aria-label',name)
    r.oninput=()=>{input.value='#'+Array.from(swatch.children,x=>(+x.value).toString(16).padStart(2,'0')).join('');sync()}
    swatch.append(r)
   }
   input.oninput=sync;sync()
  }
  ok.onclick=()=>{let v=input.value.trim();if(!v||mode==='color'&&!/^#[a-f0-9]{6}$/i.test(v))box.querySelector('p').textContent=mode==='color'?'Use # followed by six hex digits.':'Enter a name.';else finish(v)}
  input.onkeydown=e=>{if(e.key==='Enter')ok.click()}
 }
 if(mode==='date'){
  ok.hidden=true
  let [year,month]=(value||p.year+'-'+pad(m+1)+'-01').split('-').map(Number);month--
  function draw(){
   box.innerHTML='<div class=row><button aria-label="Previous month">'+icon('prev')+'</button>'+months[month]+' <button type="button" class="yearPick" aria-label="Year">'+year+'</button><button aria-label="Next month">'+icon('next')+'</button></div><div class=days></div>'
   box.querySelector('.yearPick').onclick=async()=>{
    const next=await numberList('Year',1000,9999,year)
    if(next){year=+next;draw()}
   }
   box.querySelectorAll('button:not(.yearPick)').forEach((b,i)=>b.onclick=()=>{
    let date=new Date(year,month+(i?1:-1),1)
    if(date.getFullYear()<1000||date.getFullYear()>9999)return
    year=date.getFullYear();month=date.getMonth();draw()
   })
   let days=box.querySelector('.days')
   days.innerHTML='SMTWTFS'.split('').map(d=>'<small>'+d+'</small>').join('')
   for(let d=1;d<=new Date(year,month+1,0).getDate();d++){
    let v=year+'-'+pad(month+1)+'-'+pad(d),b=document.createElement('button')
    if(d===1)b.style.gridColumnStart=new Date(year,month,1).getDay()+1
    b.textContent=d;b.setAttribute('aria-label',pretty(v));if(v===value)b.className='active'
    b.onclick=()=>finish(v);days.append(b)
   }
  }
  draw()
 }
 pop.onclose=()=>resolve(result)
 pop.showModal()
 })
}
function menuOpen(){
 let drawer=$('#drawer')
 drawer.innerHTML='<b>Calen<span>Draft</span></b>'+[['new','New calendar'],['Layout','My projects'],['import','Import project'],['backup','Export project'],['help','Help & installation'],['refresh','Refresh app']].map(([k,t])=>'<button data-menu="'+k+'">'+icon(k)+t+'</button>').join('')+'<small>CalenDraft v2.6.3</small>'
 drawer.onclick=async e=>{
  let k=e.target.closest('button')?.dataset.menu
  drawer.close()
  if(!k)return
  try{
   if(k==='Layout'){await save();await projects()}
   else if(k==='backup'){modal('');await action(k)}
   else if(k==='help')modal(head('Getting started')+'<p>Choose the page size and orientation in Layout. Open Templates to style a page. Drag a layer to move it, or use Photo to crop.</p><p>Use Safari’s Share menu or your browser menu to add CalenDraft to your Home Screen. Open online once for offline use.</p><p>Projects stay on this device. Export a project backup before clearing site data.</p>')
   else if(k==='refresh')await hardRefresh()
   else await action(k)
  }catch(err){ask(err.message)}
 }
 drawer.showModal()
}
for(let event of ['gesturestart','gesturechange','gestureend'])document.addEventListener(event,e=>e.preventDefault(),{passive:false})
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
document.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})

function eventList(){
 const rows=p.events.map((e,i)=>({e,i})).sort((a,b)=>a.e.date.slice(5).localeCompare(b.e.date.slice(5)))
 return '<div class="records"><button data-do="addEvent" class="primary">Add event</button>'+rows.map(({e,i})=>
  '<div class="record"><i style="background:'+eventInk(e,page())+'"></i><div><strong>'+esc(e.name)+'</strong><small>'+esc(category(e)+' · '+pretty(e.date)+(e.endDate&&e.endDate!==e.date?' – '+pretty(e.endDate):'')+(e.repeat?' · Yearly':''))+'</small></div>'+
  '<button aria-label="Edit '+esc(e.name)+'" data-do="editEvent:'+i+'">'+icon('edit')+'</button>'+
  '<button aria-label="Delete '+esc(e.name)+'" data-do="event:'+i+'">'+icon('trash')+'</button></div>').join('')+'</div>'
}
function editEvent(i){
 const old=p.events[i]||{type:'Birthday',name:'',date:'',repeat:true}
 modal(head(i<0?'Add event':'Edit event')+'<form id="entryForm" novalidate>'+
 field('Type','type',category(old),categoryNames())+field('Repeat yearly','repeat',old.repeat,'checkbox')+
 field('Name','name',old.name)+'<label>Start date<input type="date" value="'+esc(old.date)+'" id="eventDate"></label><label>End date<input type="date" value="'+esc(old.endDate||old.date)+'" id="eventEnd"></label>'+
 field('Custom color','override',!!old.color,'checkbox')+field('Event color','eventColor',eventInk(old,page()),'color')+
 '<small id="eventHint"></small><small role="alert" id="error"></small><button class="primary">Save event</button></form>')
 const form=$('#entryForm'),fieldFor=k=>form.querySelector('[data-k="'+k+'"]')
 const type=fieldFor('type'),repeat=fieldFor('repeat'),date=$('#eventDate')
 const end=$('#eventEnd')
 let previous=date.value
 date.oninput=()=>{
  if(!end.value||end.value===previous||end.value<date.value){
   end.value=date.value;end.dispatchEvent(new Event('input'))
  }
  previous=date.value
 }
 const hint=()=>$('#eventHint').textContent='Use the same date for a single day.'+(repeat.checked?' Repeats yearly from the start date.':'')
 const override=fieldFor('override'),color=fieldFor('eventColor')
 function refreshColor(){
  color.parentElement.hidden=!override.checked
  if(!override.checked){color.value=eventInk({type:type.value},page());color.dispatchEvent(new Event('input'))}
 }
 override.onchange=refreshColor;refreshColor()
 type.onchange=()=>{repeat.checked=festive({type:type.value});refreshColor();hint()}
 repeat.onchange=hint;hint()
 form.onsubmit=e=>{
  e.preventDefault()
  const name=fieldFor('name').value.trim()
  if(!name||!date.value){$('#error').textContent='Enter a name and choose a date.';return}
  if(!end.value||end.value<date.value){$('#error').textContent='End date must be on or after the start date.';return}
  const record={name,type:type.value,repeat:repeat.checked,date:date.value,endDate:end.value}
  remember()
  if(override.checked)record.color=color.value
  if(i<0)p.events.push(record);else p.events[i]=record
  const month=Number(record.date.slice(5,7))-1
  m=month-month%p.count;sel=-1;foldState.Dates='Saved events'
  dialog.close();changed()
 }
}

async function hardRefresh(){
 if(busy)return
 busy=true
 const veil=document.createElement('div')
 veil.className='refreshing';veil.setAttribute('role','status')
 veil.innerHTML='<div><img src="icon-192.png" alt="">Refreshing…</div>'
 document.body.append(veil)
 try{
  if(!await save())return
  const reg=await navigator.serviceWorker?.getRegistration()
  if(reg){
   await reg.update()
   const worker=reg.installing||reg.waiting
   if(worker)await new Promise((resolve,reject)=>{
    const check=()=>{
     if(worker.state==='activated'){clearTimeout(limit);resolve()}
     if(worker.state==='redundant'){clearTimeout(limit);reject()}
    }
    const limit=setTimeout(reject,15000)
    worker.addEventListener('statechange',check);check()
   })
  }
  const stamp=Date.now()
  async function fresh(url){
   const target=new URL(url,location.href)
   target.searchParams.set('refresh',stamp)
   const response=await fetch(target,{cache:'no-store'})
   if(!response.ok)throw Error()
   return response
  }
  const html=await fresh('./index.html')
  const doc=new DOMParser().parseFromString(await html.clone().text(),'text/html')
  const links=[...doc.querySelectorAll('script[src],link[rel="stylesheet"],link[rel="manifest"],link[rel="icon"],link[rel="apple-touch-icon"]')].map(el=>el.getAttribute('src')||el.getAttribute('href'))
  const release=doc.querySelector('header small')?.textContent
  if(!/^v[0-9]+(\.[0-9]+)+$/.test(release)||!links.length)throw Error()
  if(reg&&reg.active){
   const files=await Promise.all(links.map(fresh))
   const cache=await caches.open('calendraft-'+release.slice(1))
   await Promise.all(links.map((key,j)=>cache.put(key,files[j])))
   await cache.put('./index.html',html.clone())
   await cache.put('./',html)
  }
  const dest=new URL(location.href)
  dest.searchParams.set('refresh',stamp)
  location.replace(dest.href)
 }catch{
  ask('Couldn’t refresh. Check your connection and try again.')
 }finally{busy=false;veil.remove()}
}
if(typeof location!=='undefined'){
 const clean=new URL(location.href)
 if(clean.searchParams.has('refresh')){clean.searchParams.delete('refresh');history.replaceState(null,'',clean.href)}
}

// Rotate just the preview when the paper and viewport have different orientations.
async function openProof(){
 const box=document.createElement('dialog')
 box.id='proof';box.setAttribute('aria-label','Full-screen calendar preview')
 box.innerHTML='<div class="viewer"><div class="sheet"></div><div class="proofBar"><button aria-label="Previous page">'+icon('prev')+'</button><strong aria-live="polite"></strong><button aria-label="Next page">'+icon('next')+'</button><button aria-label="Close preview">'+icon('close')+'</button></div></div>'
 document.body.append(box)
 const viewer=box.querySelector('.viewer'),sheet=box.querySelector('.sheet'),label=box.querySelector('strong')
 const [prev,next,close]=box.querySelectorAll('button')
 let index=m,serial=0,turned=false
 function fitProof(){
  resetZoom()
  const w=box.clientWidth,h=box.clientHeight
  turned=p.horizontal!==(w>h)
  box.toggleAttribute("rotated",turned)
  viewer.style.width=(turned?h:w)+'px'
  viewer.style.height=(turned?w:h)+'px'
  viewer.style.transform='translate(-50%,-50%) rotate('+(turned?90:0)+'deg)'
 }
 async function show(delta){
  resetZoom()
  index=(index+delta*p.count+12)%12
  const id=++serial
  const canvas=document.createElement('canvas')
  label.textContent=title(index)+' · '+p.year
  canvas.setAttribute('aria-label',label.textContent)
  try{
   await render(canvas,index,175)
   if(id!==serial||!box.open){canvas.width=canvas.height=1;return}
   const old=sheet.firstChild
   sheet.replaceChildren(canvas)
   if(old)old.width=old.height=1
  }catch{if(id===serial)sheet.textContent='Preview unavailable. Try reopening this page.'}
 }
 prev.hidden=next.hidden=p.count===12
 prev.onclick=()=>show(-1);next.onclick=()=>show(1);close.onclick=()=>box.close()
 box.onkeydown=e=>{if(e.key==='ArrowLeft')show(-1);if(e.key==='ArrowRight')show(1)}
 const fingers=new Map()
 let zoom=1,dx=0,dy=0,anchor,swipe=null
 function transform(){
  const canvas=sheet.querySelector('canvas')
  if(!canvas)return
  const w=sheet.clientWidth,h=sheet.clientHeight,fit=Math.min(w/canvas.width,h/canvas.height)
  const bound=(v,max)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,max/2))
  dx=bound(dx,canvas.width*fit*zoom-w);dy=bound(dy,canvas.height*fit*zoom-h)
  canvas.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')'
 }
 function resetZoom(){zoom=1;dx=dy=0;swipe=null;fingers.clear();transform()}
 function point(e){
  const r=sheet.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  return turned?{x:y,y:-x}:{x,y}
 }
 function gesture(){
  const [a,b]=fingers.values()
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1}
 }
 function begin(){anchor={...gesture(),zoom,dx,dy}}
 sheet.onpointerdown=e=>{
  if(fingers.size>=2)return
  fingers.set(e.pointerId,point(e));sheet.setPointerCapture(e.pointerId)
  swipe=fingers.size===1&&zoom===1?point(e):null
  begin()
 }
 sheet.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,point(e))
  const g=gesture()
  if(fingers.size===2)zoom=Math.min(5,Math.max(1,anchor.zoom*g.d/anchor.d))
  dx=g.x-(anchor.x-anchor.dx)*zoom/anchor.zoom
  dy=g.y-(anchor.y-anchor.dy)*zoom/anchor.zoom
  transform()
 }
 sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return
  const start=swipe;swipe=null
  if(fingers.size){begin();return}
  if(!start||e.type!=='pointerup'||p.count===12)return
  const end=point(e),delta=end.x-start.x
  if(Math.abs(delta)>45&&Math.abs(delta)>Math.abs(end.y-start.y))show(delta<0?1:-1)
 }
 const observer=new ResizeObserver(fitProof)
 let owns=false
 box.onclose=()=>{
  serial++;observer.disconnect()
  if(owns&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  if(sheet.firstChild)sheet.firstChild.width=sheet.firstChild.height=1
  box.remove()
 }
 if(!document.fullscreenElement&&document.fullscreenEnabled&&document.documentElement.requestFullscreen){
  try{await document.documentElement.requestFullscreen();owns=true}catch{}
 }
 box.showModal();fitProof();observer.observe(box);show(0)
}

// Reuse a small window of rows even for the full 1000–9999 year range.
function numberList(label,min,max,current){
 return new Promise(resolve=>{
  const modal=document.createElement('dialog')
  modal.className='numberPicker'
  modal.setAttribute('aria-label',label)
  modal.innerHTML='<h3>'+esc(label)+'</h3><div class="numbers" role="listbox" tabindex="0" aria-label="'+esc(label)+'"><div></div></div>'
  document.body.append(modal)
  const list=modal.querySelector('.numbers'),items=list.firstChild,height=44
  items.style.height=(max-min+1)*height+'px'
  const clamp=n=>Math.max(min,Math.min(max,n))
  let cursor=clamp(Math.round(current)),answer=null,first=-1
  const choose=n=>{answer=String(n);modal.close()}
  function paint(){
   const start=clamp(min+Math.floor(list.scrollTop/height)-4)
   if(first===start)return
   first=start;items.replaceChildren()
   for(let n=start;n<=Math.min(max,start+20);n++){
    const option=document.createElement('div')
    option.id='numeric-'+n;option.textContent=n
    option.style.top=(n-min)*height+'px'
    option.setAttribute('role','option')
    option.setAttribute('aria-selected',n===current)
    option.setAttribute('aria-posinset',n-min+1)
    option.setAttribute('aria-setsize',max-min+1)
    option.classList.toggle('cursor',n===cursor)
    option.onclick=()=>choose(n)
    items.append(option)
   }
  }
  function reveal(){
   list.scrollTop=(cursor-min+.5)*height-list.clientHeight/2
   first=-1;paint()
   list.setAttribute('aria-activedescendant','numeric-'+cursor)
  }
  list.onscroll=paint
  list.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(cursor);return}
   const next={ArrowUp:cursor-1,ArrowDown:cursor+1,Home:min,End:max,PageUp:cursor-6,PageDown:cursor+6}[e.key]
   if(next!=null){e.preventDefault();cursor=clamp(next);reveal()}
  }
  modal.onclick=e=>{
   const r=modal.getBoundingClientRect()
   if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
  }
  modal.onclose=()=>{modal.remove();resolve(answer)}
  modal.showModal();reveal()
 })
}

function categoryFields(project){
 let html=row(btn('Add category','newCategory'))
 html+='<small>'+(project?'Project colors apply to every page, including Philippine holidays.':'These colors apply to the pages selected under Apply design to.')+'</small>'
 for(const name of categoryNames()){
  const key=categoryKey(name)
  html+=field(esc(name),(project?'category.':'s.')+key,project?defaultInk(name):eventInk({type:name},page()),'color')
 }
 return html
}
function newCategory(){
 modal(head('Add category')+'<form id="categoryForm">'+field('Name','categoryName','')+field('Color','categoryColor','#7852bb','color')+'<small role="alert"></small><button class="primary">Save category</button></form>')
 const form=$('#categoryForm')
 form.onsubmit=e=>{
  e.preventDefault()
  const name=form.querySelector('[data-k=categoryName]').value.trim().replace(/\s+/g,' ')
  const error=form.querySelector('small')
  if(!name||name.length>36){error.textContent='Enter a name up to 36 characters.';return}
  if([...categoryNames(),'Custom'].some(k=>k.toLowerCase()===name.toLowerCase())){error.textContent='Choose a different category name.';return}
  remember()
  const id=uid()
  ;(p.categories??=[]).push({id,name})
  p['event_'+id]=form.querySelector('[data-k=categoryColor]').value
  dialog.close();changed();toast('Category added')
 }
}
