'use strict'
const $=s=>document.querySelector(s),paper=$('#paper'),panel=$('#panel'),dialog=$('dialog')
const fonts=['Georgia','Arial','Verdana','Trebuchet MS','Courier New','Times New Roman','serif','sans-serif','monospace']
const palettes=[['#fffdf8','#142f4d','#ca4933'],['#f3f6eb','#164338','#a4502e'],['#171d32','#ffffff','#f8bb81'],['#fff4f7','#592345','#be3364']]
const layouts=['Horizon','Classic','Split','Planner','Minimal','Backdrop']
const tabs=['Layout','Photo','Style','Dates','Layers']
const clone=v=>structuredClone(v),uid=()=>crypto.randomUUID()
function layer(kind,x=20,y=40,w=60,h=12,text=kind){
 return {kind,x,y,w,h,text,opacity:kind==='Watermark'?22:100,angle:0,turn:0,zoom:100,panX:0,panY:0,tint:'#112d46',overlay:0,color:['Block','Circle'].includes(kind)?'#ff684a':'',font:'',size:kind==='Title'?39:20,tracking:0,bold:kind==='Title',italic:kind==='Quote',align:'center'}
}
function template(s,name){
 let photo=s.layers.find(l=>l.kind==='Photo')||layer('Photo')
 let [pic,title,cal]=({
 Horizon:[[0,0,100,38],[0,40,100,11],[0,52,100,48]],
 Classic:[null,[0,2,100,15],[0,19,100,80]],
 Split:[[0,0,39,100],[42,9,58,14],[42,26,58,62]],
 Planner:[null,[0,0,100,10],[0,11,100,89]],
 Minimal:[null,[0,12,100,16],[5,32,90,56]],
 Backdrop:[[0,0,100,100],[4,6,92,14],[4,23,92,72]]
 })[name]
 s.layout=name;s.planner=name==='Planner';s.stroke=['Minimal','Backdrop'].includes(name)?0:2
 s.layers=[...(pic?[{...photo,...layer('Photo',...pic),overlay:name==='Backdrop'?78:0,tint:'#ffffff'}]:[]),layer('Title',...title,'{month}   {year}'),layer('Calendar',...cal),...s.layers.filter(l=>!['Photo','Title','Calendar'].includes(l.kind))]
 if(!pic&&photo.src)s.stash=photo.src
 if(pic&&!photo.src&&s.stash)s.layers[0].src=s.stash
}
function fresh(){
 let s={layout:'',layers:[],bg:'#fffdf8',ink:'#142f4d',sun:'#c94832',sat:'#326476',accent:'#ce4327',line:'#d6d9d6',font:'Arial',titleFont:'Georgia',dateSize:100,weekSize:100,bold:false,format:'Upper',labels:'Sun,Mon,Tue,Wed,Thu,Fri,Sat',monday:false,gap:0}
 template(s,'Horizon')
 return {id:uid(),name:'My calendar',year:2027,size:'A4',horizontal:false,margin:12,edge:'Top',binding:0,bleed:0,marks:false,count:1,ph:false,events:[],pages:Array.from({length:12},()=>clone(s))}
}
let p=fresh(),m=0,sel=-1,tab='Layout',past=[],future=[],scope='Current',picked=[],db,timer,seq=0,drag,busy=false
const page=()=>p.pages[m],item=()=>page().layers[sel],starts=()=>months.map((_,i)=>i).filter(i=>i%p.count===0)
const targets=()=>scope==='All'?starts():scope==='Selected'?[...new Set([m,...picked])]:[m]
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(label,action,active=false)=>'<button data-do="'+action+'" class="'+(active?'active':'')+'">'+esc(label)+'</button>'
const row=html=>'<div class=row>'+html+'</div>',head=t=>'<h3>'+t+'</h3>'
function field(label,key,v,type='text',min=0,max=100){
 let k=' data-k="'+key+'" ',input
 if(Array.isArray(type))input='<select'+k+'>'+type.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>'
 else if(type==='area')input='<textarea '+k+'>'+esc(v)+'</textarea>'
 else input='<input '+k+' type="'+type+'" '+(type==='checkbox'?v?'checked':'':'value="'+esc(v)+'"')+' min="'+min+'" max="'+max+'">'
 return '<label>'+label+input+'</label>'
}
const F=(label,k,...a)=>field(label,'p.'+k,p[k],...a),S=(label,k,...a)=>field(label,'s.'+k,page()[k],...a),L=(label,k,...a)=>field(label,'l.'+k,item()[k],...a)
function request(method,...args){return new Promise((ok,no)=>{
 const tx=db.transaction('projects','readwrite'),r=tx.objectStore('projects')[method](...args)
 tx.oncomplete=()=>ok(r.result);tx.onabort=()=>no(tx.error)
})}
async function save(){
 clearTimeout(timer)
 try{await request('put',p);localStorage.last=p.id;$('#status').textContent='Saved'}catch{$('#status').textContent='Unsaved';ask('Local save failed. Export a project backup before closing.');return false}
 return true
}
function remember(){past.push(clone(p));if(past.length>20)past.shift();future=[]}
function changed(rebuild=true){
 clearTimeout(timer);timer=setTimeout(save,500);$('#status').textContent='Saving…'
 if(rebuild)ui();else preview()
}
function fit(){
 let box=$('article'),{W,H}=dims(),scale=Math.min(box.clientWidth/W,box.clientHeight/H)
 paper.style.width=W*scale+'px';paper.style.height=H*scale+'px'
}
async function preview(){
 const n=++seq;fit();$('#undo').disabled=!past.length;$('#redo').disabled=!future.length
 try{
 let c=await render(document.createElement('canvas'),m,135,tab==='Layers'||tab==='Photo'?sel:-1)
 if(n!==seq)return
 paper.width=c.width;paper.height=c.height;paper.getContext('2d').drawImage(c,0,0)
 }catch(e){if(n===seq)$('#status').textContent='Preview failed'}
}
const title=i=>p.count===1?months[i]:p.count===3?'Quarter '+(i/3+1):'Full year'
function ui(reset=false){
 const draft=$('#event')&&tab==='Dates'&&$('#event').dataset.page===p.id+'-'+m?Array.from($('#event').querySelectorAll('input,select'),v=>v.type==='checkbox'?v.checked:v.value):null
 $('#top').innerHTML='<button aria-label="Previous page" data-do=prev>'+icon('prev')+'</button><strong>'+title(m)+' · '+p.year+' · '+p.size+'</strong><button aria-label="Next page" data-do=next>'+icon('next')+'</button>'
 $('#strip').innerHTML=starts().map(i=>btn(p.count===1?months[i].slice(0,3):p.count===3?'Q'+(1+i/3):title(i),'go:'+i,i===m)).join('')
 const strip=$('#strip'),active=$('#strip .active')
 strip.scrollLeft=active.offsetLeft-(strip.clientWidth-active.offsetWidth)/2
 $('nav').innerHTML=tabs.map(t=>'<button data-do="tab:'+t+'" aria-pressed="'+(tab===t)+'" class="'+(tab===t?'active':'')+'">'+icon(t)+t+'</button>').join('')
 let old=panel.scrollTop,s=page(),l=item(),html=''
 if(tab==='Layout'||tab==='Style')html+=head('Apply design to')+field('Pages to update','scope',scope,['Current','Selected','All'])+(scope==='Selected'?row(starts().map(i=>btn(title(i).slice(0,p.count===1?3:12),'pick:'+i,targets().includes(i))).join('')):'')
 if(tab==='Layout'){
 html=head('Page setup')+F('Year','year','number',1000,9999)+field('Pages','count',({1:'Monthly',3:'Quarterly',12:'Annual'})[p.count],['Monthly','Quarterly','Annual'])+F('Paper','size',Object.keys(sizes))+field('Orientation','orientation',p.horizontal?'Landscape':'Portrait',['Portrait','Landscape'])+head('Templates')+row(layouts.map(t=>btn(t,'layout:'+t,t===s.layout)).join(''))+html+head('Print settings')+F('Margin · mm','margin','number',0,45)+F('Binding edge','edge',['Top','Left'])+F('Binding · mm','binding','number',0,30)+F('Bleed · mm','bleed','number',0,10)+F('Crop marks','marks','checkbox')+'<small>Bleed extends the background. Marks add 5 mm on each side. Print the PDF at actual size.</small>'
 }
 if(tab==='Style'){
 html+=head('Palette')+row(palettes.map((a,i)=>'<button data-do="colors:'+i+'" style="background:'+a[0]+';color:'+a[1]+'">'+['Cali','Fern','Dusk','Rose'][i]+'</button>').join(''))+row(btn('From photo','auto')+btn('Save theme','theme'))+row(themes().map((v,i)=>btn(v.name,'themeLoad:'+i)).join(''))
 html+=head('Custom colors')
 for(let [k,label] of Object.entries({bg:'Paper',ink:'Text',sun:'Sunday',sat:'Saturday',accent:'Events',line:'Grid'}))html+=S(label,k,'color')
 html+=head('Typography')+S('Heading','titleFont',fonts)+S('Calendar','font',fonts)+S('Date size %','dateSize','number',40,160)+S('Weekday size %','weekSize','number',40,160)+S('Bold dates','bold','checkbox')+head('Grid')+S('Line · 0.1 mm','stroke','range',0,10)+S('Cell gap %','gap','range',0,35)+S('Writing space','planner','checkbox')
 }
 if(tab==='Dates'){
 html+=head('Weekdays')+S('Monday first','monday','checkbox')+S('Weekdays','format',['Full','Short','Two','One','Upper','Lower','Filipino','Custom'])+(s.format==='Custom'?S('Sun to Sat','labels','area'):'')+row(btn('Copy weekdays to all','copyDays'))+head('Project events')+F('Philippine holidays','ph','checkbox')+'<small>2027 follows Proclamation 1427. Other years use recurring dates only. Add separately declared dates such as Eid below. Compact pages mark event dates.</small>'+head('Add event')+'<form id=event novalidate>'+field('Type','type','Birthday',['Birthday','Anniversary','Custom'])+field('Name','name','')+'<label>Date<input id=date required type=date value="'+p.year+'-'+pad(m+1)+'-01"></label>'+field('Annual','repeat',true,'checkbox')+'<button>Add event</button></form>'+(p.events.length?head('Saved events'):'')+p.events.map((e,i)=>row(esc(pretty(e.date)+' · '+e.type+' · '+e.name)+btn('×','event:'+i))).join('')
 }
 if(tab==='Photo'){
 html+=row(btn('Choose photo','upload')+btn('Distribute photos','multi'))+'<small>Multiple photos fill consecutive pages starting here. Drag the image to crop within its frame.</small>'
 if(l?.kind==='Photo')html+=head('Crop & rotate')+L('Zoom','zoom','range',100,500)+L('Horizontal','panX','range',-200,200)+L('Vertical','panY','range',-200,200)+L('Rotate image °','turn','range',-180,180)+head('Overlay')+L('Overlay','tint','color')+L('Strength','overlay','range')+row(btn('Reset crop','reset')+btn('Photo on all pages','photoAll'))
 }
 if(tab==='Layers'){
 html+=head('Add a layer')+row(['Photo','Calendar','Title','Text','Quote','Notes','Watermark','Logo','Block','Circle','Star'].map(t=>btn('+ '+t,'add:'+t)).join(''))+head('Your layers')+'<small>Drag to move. Use the corner to resize.</small>'+row(s.layers.map((a,i)=>btn(a.kind,'select:'+i,i===sel)).join(''))
 if(l){
 html+=head('Edit layer')+row(btn('Lower','lower')+btn('Raise','raise')+btn('Duplicate','duplicate')+btn('Remove','remove'))
 if(['Photo','Logo'].includes(l.kind))html+=row(btn('Replace image','replace')+(l.kind==='Photo'?btn('Crop','tab:Photo'):L('Zoom','zoom','range',10,300)))
 else if(l.kind!=='Calendar'){
 if(!['Block','Circle'].includes(l.kind))html+=L('Text','text','area')+field('Font','l.font',l.font||'Inherit',['Inherit',...fonts])+L('Size · pt','size','number',4,200)+L('Spacing','tracking','number',0,10)+L('Alignment','align',['left','center','right'])+L('Bold','bold','checkbox')+L('Italic','italic','checkbox')
 html+=field('Color','l.color',l.color||s.ink,'color')
 }
 html+=head('Position & size')
 for(let [k,label] of Object.entries({x:'Left',y:'Top',w:'Width',h:'Height'}))html+=L(label+' %',k,'number',k==='x'||k==='y'?-100:1,200)
 html+=L('Rotation °','angle','range',-180,180)+L('Opacity','opacity','range')+row(btn('Copy layer to all','copyLayer'))
 }}
 panel.innerHTML=groups(html)
 if($('#event')){
  $('#event').dataset.page=p.id+'-'+m
  if(draft)$('#event').querySelectorAll('input,select').forEach((v,i)=>{if(v.type==='checkbox')v.checked=draft[i];else v.value=draft[i]})
 }
 prepare(panel)
 panel.scrollTop=reset?0:old
 preview()
}
const themes=()=>JSON.parse(localStorage.themes||'[]')
function colors([bg,ink,sun]){
 for(let i of targets())Object.assign(p.pages[i],{bg,ink,sun,sat:ink,accent:sun,line:ink})
}
function go(i){
 m=i;sel=tab==='Photo'?page().layers.findIndex(l=>l.kind==='Photo'):-1;ui(true)
}
function update(e){
 let el=e.target,k=el.dataset.k
 if(!k||!k.includes('.')||el.closest('form'))return
 let [group,key]=k.split('.'),v=el.type==='checkbox'?el.checked:el.type==='number'||el.type==='range'?Number(el.value):el.value
 if(!el.validity.valid||el.type==='number'&&el.value===''){if(e.type==='change'){el.value=el.defaultValue;ask('Enter a whole number from '+el.min+' to '+el.max+'.')}return}
 if(e.type==='input'&&el.type==='number')return
 if(e.type==='change'&&['range','color','text','textarea'].includes(el.type))return
 if(el.dataset.edit!=='1'){remember();if(['range','textarea','text','color'].includes(el.type))el.dataset.edit='1'}
 let list=group==='p'?[p]:group==='l'?[item()]:tab==='Style'?targets().map(i=>p.pages[i]):[page()]
 if(el.type==='number')el.defaultValue=el.value
 for(let obj of list)obj[key]=v==='Inherit'?'':v
 changed(el.type==='select-one')
}
panel.oninput=e=>{if(e.target.type!=='select-one')update(e)}
panel.onchange=e=>{
 let k=e.target.dataset.k
 if(k==='scope'){scope=e.target.value;ui()}
 else if(k==='orientation'){remember();p.horizontal=e.target.value==='Landscape';changed()}
 else if(k==='count'){remember();p.count={Monthly:1,Quarterly:3,Annual:12}[e.target.value];picked=[];m-=m%p.count;sel=-1;changed()}
 else if(['select-one','number'].includes(e.target.type))update(e)
}
panel.onfocusout=e=>delete e.target.dataset.edit
panel.onsubmit=e=>{
 e.preventDefault()
 let val=k=>panel.querySelector('[data-k="'+k+'"]'),name=val('name').value.trim()
 if(!name)return ask('Enter an event name.')
 $('#event').reset();remember();p.events.push({type:val('type').value,name,date:$('#date').value,repeat:val('repeat').checked});changed()
}
function choose(accept,multiple,fn){
 let input=document.createElement('input');input.type='file';input.accept=accept;input.multiple=multiple
 input.onchange=async()=>{try{if(input.files.length)await fn([...input.files])}catch(err){ask('Could not load file. '+err.message)}}
 input.click()
}
async function photo(file){
 let src=await new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})
 let img=await picture(src),scale=Math.min(1,3600/Math.max(img.width,img.height))
 if(scale===1&&/^image\/(png|jpeg|webp)$/.test(file.type))return src
 let c=document.createElement('canvas');c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 return file.type==='image/png'?c.toDataURL():c.toDataURL('image/jpeg',.95)
}
function upload(mode){
 choose('image/*',mode==='multi',async files=>{
 let ids=starts().filter(i=>i>=m),data=[]
 if(files.length>ids.length&&!await ask('Only '+ids.length+' pages remain. Use the first '+ids.length+' photos?','confirm'))return
 for(let f of files.slice(0,ids.length))data.push(await photo(f))
 remember()
 data.forEach((src,j)=>{
 let s=p.pages[ids[j]]
 if(mode==='Logo'){sel=s.layers.push({...layer('Logo',75,5,20,15),src})-1}
 else if(mode==='replace')item().src=src
 else{
 let a=j===0&&item()?.kind==='Photo'?item():s.layers.find(l=>l.kind==='Photo')
 if(!a){a=layer('Photo',5,5,50,32);s.layers.push(a)}
 Object.assign(a,{src,zoom:100,panX:0,panY:0,turn:0})
 if(!j)sel=s.layers.indexOf(a)
 }
 });changed()
 })
}
function modal(html){
 $('#body').innerHTML=html;prepare($('#body'))
 if(!dialog.open)dialog.showModal()
}
function download(blob,name){
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.textContent='Download '+name
 $('#body').replaceChildren(a);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),300000)
}
async function projects(){
 let list=await request('getAll')
 modal(head('My projects')+'<input id=projectName style="width:100%" value="'+esc(p.name)+'">'+row(btn('Rename','rename')+btn('New','new')+btn('Duplicate','copy'))+row(btn('Import','import')+btn('Export project','backup'))+'<hr>'+list.map(a=>row(btn(a.name+' · '+a.year,'open:'+a.id,p.id===a.id)+(a.id!==p.id?btn('Delete','delete:'+a.id):''))).join('')+'<p>Projects stay in this browser. Export a backup before clearing site data. To install, choose Add to Home Screen or Install app in your browser menu.</p><small>CalenDraft v2.1</small>')
}
async function switchTo(project){
 if(!await save())return
 p=project;past=[];future=[];scope='Current';picked=[];tab='Layout';dialog.close();go(0);await save()
}
function importProject(){
 choose('.json,application/json',false,async([f])=>{
 let a=JSON.parse(await f.text())
 if(typeof a.size!=='string'||!Object.hasOwn(sizes,a.size)||![1,3,12].includes(a.count)||!Array.isArray(a.events)||a.pages?.length!==12||!Number.isInteger(a.year))throw Error('Invalid project')
 for(let s of a.pages){
 if(!Number.isFinite(a.margin)||!Number.isFinite(a.bleed)||!Number.isFinite(a.binding)||a.bleed<0||a.bleed>10||!Array.isArray(s.layers)||typeof s.labels!=='string')throw Error('Invalid page')
 for(let l of [...s.layers,{src:s.stash}])if(l.src&&!/^data:image\/(png|jpeg|webp);base64,/.test(l.src))throw Error('Invalid image')
 }
 if(a.events.some(e=>typeof e.date!=='string')||a.pages.some(s=>s.layers.some(l=>typeof l.text!=='string'||typeof l.kind!=='string')))throw Error('Invalid content')
 a.id=uid();await switchTo(a)
 })
}
function exportMenu(){
 let {W,H}=dims()
 const checks=starts().map(i=>'<label><input class=pick type=checkbox value="'+i+'" '+(i===m?'checked':'')+'>'+ (p.count===1?months[i].slice(0,3):p.count===3?'Q'+(1+i/3):'Full year')+'</label>').join('')
 modal(head('Export calendar')+'<p>'+p.size+' · '+W.toFixed(1)+' × '+H.toFixed(1)+' mm</p><div class=fields>'+field('Format','output','PDF',['PDF','PNG','ZIP'])+field('Resolution · dpi','dpi','300',['150','300'])+'</div>'+row(btn('Current','current')+btn('All pages','all'))+'<div id=checks class="pages'+p.count+'">'+checks+'</div><small>Multiple PNGs download as a ZIP. Print PDFs at 100% scale.</small><footer><button class=primary data-do="build">Create file</button></footer>')
 $('#checks').onchange=selectionCount
 selectionCount()
}
function selectionCount(){
 const n=document.querySelectorAll('.pick:checked').length,b=$('[data-do=build]')
 b.disabled=!n;b.textContent=n?'Create file · '+n+(n===1?' page':' pages'):'Select pages'
}
async function build(){
 let ids=[...document.querySelectorAll('.pick:checked')].map(el=>+el.value)
 if(!ids.length)return ask('Select a page.')
 let fmt=$('[data-k=output]').value,dpi=+$('[data-k=dpi]').value,{W,H}=dims(),pages=[],base='CalenDraft-'+p.year
 busy=true;$('#close').disabled=true
 try{
 for(let i of ids){
 modal(head('Preparing '+title(i)+'…'))
 let c=await render(document.createElement('canvas'),i,dpi)
 let blob=await new Promise(ok=>c.toBlob(ok,fmt==='PDF'?'image/jpeg':'image/png',.98))
 if(!blob)throw Error('Try 150 dpi.')
 if(fmt!=='PDF')blob=await density(blob,dpi)
 pages.push({blob,width:c.width,height:c.height,name:base+'-'+pad(i+1)+'.png'});c.width=c.height=1
 }
 if(fmt==='PDF')download(await pdf(pages,W*72/25.4,H*72/25.4),base+'.pdf')
 else if(fmt==='ZIP'||pages.length>1)download(await zip(pages),base+'.zip')
 else download(pages[0].blob,pages[0].name)
 }finally{busy=false;$('#close').disabled=false}
}
async function action(key){
 let [op,arg]=key.split(':'),i=Number(arg),s=page(),l=item(),a=s.layers
 switch(op){
 case 'go':return go(i)
 case 'next':return go((m+p.count)%12)
 case 'prev':return go((m+12-p.count)%12)
 case 'pick':picked=picked.includes(i)?picked.filter(x=>x!==i):[...picked,i];return ui()
 case 'tab':tab=arg;if(tab==='Photo'&&l?.kind!=='Photo')sel=a.findIndex(x=>x.kind==='Photo');return ui(true)
 case 'select':sel=i;return ui()
 case 'upload':case 'replace':case 'multi':return upload(op)
 case 'add':if(arg==='Logo')return upload('Logo');break
 case 'theme':{
 let name=await ask('Theme name','text')
 if(name){let {bg,ink,sun,sat,accent,line,font,titleFont,bold,dateSize,weekSize,gap,stroke}=s
 localStorage.themes=JSON.stringify([...themes(),{name,style:{bg,ink,sun,sat,accent,line,font,titleFont,bold,dateSize,weekSize,gap,stroke}}])}
 return ui()
 }
 case 'new':return switchTo(fresh())
 case 'rename':p.name=$('#projectName').value.trim()||p.name;await save();return projects()
 case 'open':return switchTo(await request('get',arg))
 case 'copy':return switchTo({...clone(p),id:uid(),name:p.name+' copy'})
 case 'delete':if(await ask('Delete this saved project?','confirm'))await request('delete',arg);return projects()
 case 'backup':return download(new Blob([JSON.stringify(p)],{type:'application/json'}),'CalenDraft-'+p.year+'.json')
 case 'import':return importProject()
 case 'current':case 'all':document.querySelectorAll('.pick').forEach(x=>x.checked=op==='all'||+x.value===m);selectionCount();return
 case 'build':return build()
 }
 remember()
 switch(op){
 case 'layout':targets().forEach(j=>template(p.pages[j],arg));sel=-1;break
 case 'colors':colors(palettes[i]);break
 case 'auto':{
 let src=a.find(v=>v.kind==='Photo')?.src
 if(!src)return ask('Choose a photo first.')
 let c=document.createElement('canvas').getContext('2d');c.drawImage(await picture(src),0,0,24,24)
 let data=c.getImageData(0,0,24,24).data,rgb=[0,0,0]
 for(let j=0;j<data.length;j+=4)for(let k=0;k<3;k++)rgb[k]+=data[j+k]/576
 let hex=fn=>'#'+rgb.map(x=>Math.round(fn(x)).toString(16).padStart(2,'0')).join('')
 colors([hex(x=>222+x*.12),hex(x=>12+x*.27),hex(x=>155-x*.48)])
 break
 }
 case 'themeLoad':targets().forEach(j=>Object.assign(p.pages[j],themes()[i].style));break
 case 'copyDays':p.pages.forEach(v=>Object.assign(v,{format:s.format,labels:s.labels,monday:s.monday}));break
 case 'event':if(!await ask('Remove this event?','confirm'))return;p.events.splice(i,1);break
 case 'reset':Object.assign(l,{turn:0,zoom:100,panX:0,panY:0});break
 case 'photoAll':for(let j of starts())if(j!==m){let ls=p.pages[j].layers,k=ls.findIndex(v=>v.kind==='Photo');if(k<0)ls.unshift(clone(l));else ls[k]=clone(l)}break
 case 'add':sel=a.push(layer(arg,15,35,70,['Photo','Calendar'].includes(arg)?45:15,arg==='Star'?'★':arg==='Title'?'{month}   {year}':arg==='Notes'?'Notes __________________':arg))-1;break
 case 'lower':if(sel>0){a.splice(sel,1);a.splice(--sel,0,l)}break
 case 'raise':if(sel<a.length-1){a.splice(sel,1);a.splice(++sel,0,l)}break
 case 'remove':if(!await ask('Remove this layer?','confirm'))return;a.splice(sel,1);sel=-1;break
 case 'duplicate':sel=a.push({...l,x:l.x+3,y:l.y+3})-1;break
 case 'copyLayer':for(let j of starts())if(j!==m)p.pages[j].layers.push(clone(l));break
 }
 changed()
}
document.addEventListener('click',e=>{
 let k=e.target.closest('[data-do]')?.dataset.do
 if(k)action(k).catch(err=>{console.error(err);dialog.close();ask(err.message)})
})
function pos(e){
 let r=paper.getBoundingClientRect(),{W,H,x,y,cw,ch}=dims()
 return [((e.clientX-r.left)*W/r.width-x)*100/cw,((e.clientY-r.top)*H/r.height-y)*100/ch]
}
paper.onpointerdown=e=>{
 if(busy)return
 if(drag)return
 let [x,y]=pos(e),ls=page().layers,l=item(),resize=l&&['Photo','Layers'].includes(tab)&&Math.abs(x-l.x-l.w)<4&&Math.abs(y-l.y-l.h)<4
 if(!resize&&!(tab==='Photo'&&l?.kind==='Photo'&&x>=l.x&&x<=l.x+l.w&&y>=l.y&&y<=l.y+l.h)){
 sel=ls.findLastIndex(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h)
 l=item()
 }
 if(!l)return ui()
 if(tab!=='Photo'||l.kind!=='Photo')tab='Layers'
 drag={x,y,l:clone(l),resize};paper.setPointerCapture(e.pointerId);ui()
}
paper.onpointermove=e=>{
 if(!drag)return
 let [x,y]=pos(e),dx=x-drag.x,dy=y-drag.y,l=drag.l
 if(!drag.dirty){remember();drag.dirty=true}
 let clamp=(v,min=-100)=>Math.min(200,Math.max(min,Math.round(v)))
 Object.assign(item(),drag.resize?{w:clamp(l.w+dx,2),h:clamp(l.h+dy,2)}:tab==='Photo'?{panX:clamp(l.panX+dx*100/l.w,-200),panY:clamp(l.panY+dy*100/l.h,-200)}:{x:clamp(l.x+dx),y:clamp(l.y+dy)})
 preview()
}
paper.onlostpointercapture=()=>{if(drag?.dirty)changed();drag=null}
function historyStep(from,to){
 if(!from.length)return
 to.push(p);p=from.pop();m-=m%p.count;picked=[];sel=-1;changed()
}
$('#undo').onclick=()=>historyStep(past,future)
$('#redo').onclick=()=>historyStep(future,past)
$('#out').onclick=exportMenu
$('#menu').onclick=menuOpen
$('#close').onclick=()=>dialog.close()
dialog.oncancel=e=>{if(busy)e.preventDefault()}
new ResizeObserver(fit).observe($('article'))
for(let k of ['menu','undo','redo','close'])$('#'+k).innerHTML=icon(k)
panel.addEventListener('toggle',e=>{if(e.target.dataset.fold)foldState[e.target.dataset.fold]=e.target.open},true)
let opening=indexedDB.open('calendraft',1)
opening.onupgradeneeded=()=>opening.result.createObjectStore('projects',{keyPath:'id'})
opening.onsuccess=async()=>{
 db=opening.result
 if(localStorage.last)p=await request('get',localStorage.last)||p
 ui();await save()
}
opening.onerror=()=>{ui();ask('Device storage unavailable. Export backups before leaving.')}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&db)save()})
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')
