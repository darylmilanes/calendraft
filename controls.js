const paths={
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
const foldState={}
function groups(html){
 const chunks=html.split(/<h3>(.*?)<\/h3>/g)
 let out=chunks.shift()
 while(chunks.length){
  const name=chunks.shift(),content=chunks.shift(),key=tab+name
  const expanded=foldState[key]??['Page setup','Palette','Weekdays','Crop & rotate','Your layers','Edit layer'].includes(name)
  out+='<details data-fold="'+key+'" '+(expanded?'open':'')+'><summary>'+name+icon('down')+'</summary><div class="fields">'+content+'</div></details>'
 }
 return out
}
function prepare(root){
 for(let el of root.querySelectorAll('select,input[type=color],input[type=date]')){
  el.hidden=true
  const b=document.createElement('button'),label=el.parentElement.firstChild.textContent
  b.type='button';b.className='picker';b.setAttribute('aria-haspopup','dialog')
  el.after(b)
  function paint(){
   let value=el.type==='date'?pretty(el.value):el.value
   b.setAttribute('aria-label',label+', '+value)
   b.innerHTML=(el.type==='color'?'<i style="background:'+el.value+'"></i>':'')+'<em>'+esc(value)+'</em>'+icon('down')
  }
  paint()
  b.onclick=async()=>{
   let v
   if(el.type==='select-one')v=await ask(label,'options',el.value,Array.from(el.options,o=>o.value))
   else v=await ask(label,el.type,el.value)
   if(v==null||v===el.value)return
   el.value=v;paint()
   el.dispatchEvent(new Event(el.type==='select-one'?'change':'input',{bubbles:true}))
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
 pop.innerHTML='<h3 id=question>'+esc(message)+'</h3><div id=choices></div><div class=row><button id=cancel type=button>Cancel</button><button class=primary id=accept>OK</button></div>'
 const box=$('#choices'),ok=$('#accept'),cancel=$('#cancel')
 const finish=v=>{result=v;pop.close()}
 cancel.onclick=()=>finish(null)
 ok.onclick=()=>finish(true)
 if(mode==='message')cancel.hidden=true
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
  let [year,month]=value.split('-').map(Number);month--
  function draw(){
   box.innerHTML='<div class=row><button aria-label="Previous month">'+icon('prev')+'</button>'+months[month]+' '+year+'<button aria-label="Next month">'+icon('next')+'</button></div><div class=days></div>'
   box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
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
 drawer.innerHTML='<b>Calen<span>Draft</span></b>'+[['new','New calendar'],['Layout','My projects'],['import','Import project'],['backup','Export project'],['help','Help & installation'],['refresh','Refresh app']].map(([k,t])=>'<button data-menu="'+k+'">'+icon(k)+t+'</button>').join('')+'<small>CalenDraft v2.1</small>'
 drawer.onclick=async e=>{
  let k=e.target.closest('button')?.dataset.menu
  drawer.close()
  if(!k)return
  try{
   if(k==='Layout'){await save();await projects()}
   else if(k==='backup'){modal('');await action(k)}
   else if(k==='help')modal(head('Getting started')+'<p>Choose the page size and orientation in Layout. Open Templates to style a page. Drag a layer to move it, or use Photo to crop.</p><p>Use Safari’s Share menu or your browser menu to add CalenDraft to your Home Screen. Open online once for offline use.</p><p>Projects stay on this device. Export a project backup before clearing site data.</p>')
   else if(k==='refresh'){
    if(!await save())return
    const reg=await navigator.serviceWorker?.getRegistration()
    if(reg)await reg.update()
    const worker=reg?.installing||reg?.waiting
    if(worker)await new Promise(done=>{navigator.serviceWorker.addEventListener('controllerchange',done,{once:true});setTimeout(done,5000)})
    const res=await fetch('./index.html?refresh='+Date.now(),{cache:'no-store'})
    if(!res.ok)throw Error('Refresh failed. Check your connection.')
    location.reload()
   }else await action(k)
  }catch(err){ask(err.message)}
 }
 drawer.showModal()
}
for(let event of ['gesturestart','gesturechange','gestureend'])document.addEventListener(event,e=>e.preventDefault(),{passive:false})
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
document.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})
