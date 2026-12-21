const months='January February March April May June July August September October November December'.split(' ')
const weekdays='Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')
const sizes={A4:[210,297],Letter:[215.9,279.4],Folio:[215.9,330.2]}
const fixed={101:'New Year',409:'Araw ng Kagitingan',501:'Labor Day',612:'Independence Day',821:'Ninoy Aquino Day',1101:'All Saints',1130:'Bonifacio Day',1208:'Immaculate Conception',1225:'Christmas',1230:'Rizal Day',1231:'Year end'}
const extra={2027:{206:'Chinese New Year',225:'EDSA (working)',325:'Maundy Thursday',326:'Good Friday',327:'Black Saturday',1102:'All Souls',1224:'Christmas Eve'}}
const eventColors={Birthday:'#148346',Anniversary:'#148346',PTO:'#1265cc',Holiday:'#cf2828',Celebration:'#987000',Reminder:'#de6200'}
const validInk=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
const categoryNames=()=>[...Object.keys(eventColors),...(p.categories||[]).map(c=>c.name)]
const category=e=>categoryNames().includes(e.type)?e.type:'Celebration'
function categoryKey(name){
 return Object.hasOwn(eventColors,name)?'event'+name:'event_'+p.categories.find(c=>c.name===name).id
}
function defaultInk(name){
 const value=p[categoryKey(name)]
 return validInk(value)?value:eventColors[name]||'#7852bb'
}
function eventInk(e,s){
 const name=category(e),ink=s?.[categoryKey(name)]
 return validInk(e.color)?e.color:validInk(ink)?ink:defaultInk(name)
}
const festive=e=>['Birthday','Anniversary'].includes(e.type)
// Compare local ISO calendar dates, including both endpoints.
function includesDate(e,day){
 const end=e.endDate||e.date
 if(day<e.date)return false
 if(day<=end)return true
 if(!e.repeat)return false
 const startMD=e.date.slice(5),endMD=end.slice(5),md=day.slice(5)
 const years=Number(end.slice(0,4))-Number(e.date.slice(0,4))
 if(!years)return md>=startMD&&md<=endMD
 return years>1||md>=startMD||md<=endMD
}
function events(m,d){
 let k=100*(m+1)+d, list=[]
 if(p.ph){
 let h=fixed[k]||extra[p.year]?.[k]||(m===7&&d>=25&&new Date(p.year,m,d).getDay()===1?'Heroes Day':'')
 if(h)list.push({type:'Holiday',name:h})
 }
 const day=p.year+'-'+pad(m+1)+'-'+pad(d)
 return list.concat(p.events.filter(e=>includesDate(e,day)))
}
const pad=n=>String(n).padStart(2,'0')
function dims(){
 let [w,h]=sizes[p.size],b=p.bleed+(p.marks?5:0)
 if(p.horizontal)[w,h]=[h,w]
 let x=b+p.margin+(p.edge==='Left'?p.binding:0),y=b+p.margin+(p.edge==='Top'?p.binding:0)
 return {W:w+2*b,H:h+2*b,b,w,h,x,y,cw:w+b-x-p.margin,ch:h+b-y-p.margin}
}
function rect(l){
 let {x,y,cw,ch}=dims()
 return [x+cw*l.x/100,y+ch*l.y/100,cw*l.w/100,ch*l.h/100]
}
function grid(c,s,m,w,h,compact){
 let first=(new Date(p.year,m,1).getDay()+7-Number(s.monday))%7
 let days=new Date(p.year,m+1,0).getDate(),rows=Math.ceil((first+days)/7)
 let col=w/7,head=h*.13,row=(h-head)/rows
 function print(str,x,y,size,color,bold=false){
 c.fillStyle=color;c.font=(bold?'bold ':'')+size+'px '+s.font;c.fillText(str,x,y,col*.91)
 }
 for(let i=0;i<7;i++){
 let day=(i+Number(s.monday))%7,a=weekdays[day]
 let label={Full:a,Short:a.slice(0,3),Two:a.slice(0,2),One:a[0],Upper:a.slice(0,3).toUpperCase(),Lower:a.slice(0,3).toLowerCase(),Filipino:'Linggo Lunes Martes Miyerkules Huwebes Biyernes Sabado'.split(' ')[day],Custom:s.labels.split(',')[day]?.trim()||a[0]}[s.format]
 print(label,(i+.5)*col,head/2,Math.min(head*.43,col*.21)*s.weekSize/100,day===0?s.sunHead||s.sun:day===6?s.satHead||s.sat:s.weekdayHead||s.ink,true)
 }
 c.strokeStyle=s.line;c.lineWidth=s.stroke/10
 for(let i=0;i<rows*7;i++){
 let x=i%7*col,y=head+Math.floor(i/7)*row,d=i-first+1,day=(i+Number(s.monday))%7
 let gap=Math.min(row,col)*s.gap/200
 if(s.stroke)c.strokeRect(x+gap,y+gap,col-2*gap,row-2*gap)
 if(d<1||d>days)continue
 let ev=events(m,d),color=ev.length?eventInk(ev[0],s):day===0?s.sun:day===6?s.sat:s.weekdayInk||s.ink
 if(ev.some(festive)){
  c.save();c.translate(x+gap,y+gap)
  const cw=col-2*gap,ch=row-2*gap,r=Math.min(cw,ch)*.037
  for(const [u,v,angle,tone] of [[.08,.42,1,'#20a960'],[.75,.12,.4,'#e3a121'],[.89,.25,-.6,'#198d56'],[.86,.47,.7,'#4890e9'],[.32,.09,-.7,'#39ba82']]){
   c.save();c.translate(cw*u,ch*v);c.rotate(angle);c.fillStyle=tone;c.fillRect(-r/2,-r,r,2*r);c.restore()
  }
  c.restore()
 }
 let planner=s.planner&&!compact
 print(d,x+col*(planner?.22:.5),y+row*(planner?.22:ev.length&&!compact?.32:.5),Math.min(row*.39,col*.29)*s.dateSize/100,color,s.bold)
 if(ev.length&&!compact)ev.slice(0,2).forEach((v,j)=>print(j===1&&ev.length>2?v.name+' +'+(ev.length-2):v.name,x+col*.5,y+row*(.64+j*.19),Math.min(row*.16,col*.12),eventInk(v,s)))
 if(ev.length&&(compact||ev.length>2)){
  const inks=[...new Set(ev.map(v=>eventInk(v,s)))]
  inks.forEach((ink,j)=>{c.fillStyle=ink;c.fillRect(x+col*(.25+j*.5/inks.length),y+row*(compact?.84:.94),col*.5/inks.length,row*.045)})
 }
 }
}
function landscape(c,w,h){
 c.scale(w/100,h/60)
 c.fillStyle='#f9dfb7';c.fillRect(0,0,100,60)
 c.fillStyle='#ef7048';c.beginPath();c.arc(71,21,10,0,7);c.fill()
 for(let [color,points] of [['#dc9677',[0,31,19,14,43,34,58,26,79,36,100,20]],['#788d8e',[0,21,25,38,44,29,70,43,100,24]],['#33576a',[0,32,40,48,62,42,80,32,100,42]],['#132f49',[0,51,20,43,57,56,100,39]]]){
 c.fillStyle=color;c.beginPath();c.moveTo(0,60)
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.lineTo(100,60);c.fill()
 }
}
async function picture(src){
 let img=new Image();img.src=src;await img.decode();return img
}
async function render(canvas,m,dpi,selection=-1){
 const {W,H,b,w,h}=dims(),s=p.pages[m],scale=dpi/25.4
 canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)
 let c=canvas.getContext('2d')
 c.scale(scale,scale);c.fillStyle='white';c.fillRect(0,0,W,H)
 c.fillStyle=s.bg;c.fillRect(b-p.bleed,b-p.bleed,w+2*p.bleed,h+2*p.bleed)
 c.textAlign='center';c.textBaseline='middle'
 for(let [i,l] of s.layers.entries()){
 let [x,y,a,t]=rect(l)
 c.save();c.translate(x+a/2,y+t/2);c.rotate(l.angle*Math.PI/180);c.translate(-a/2,-t/2)
 const output=c
 let surface
 if(l.shadow>0){
  surface=document.createElement('canvas')
  const density=Math.min(scale,4000/Math.max(a,t),Math.sqrt(12000000/(a*t)))
  surface.width=Math.ceil(a*density);surface.height=Math.ceil(t*density)
  c=surface.getContext('2d')
  c.scale(surface.width/a,surface.height/t)
  c.textAlign='center';c.textBaseline='middle'
 }else c.globalAlpha=l.opacity/100
 c.beginPath();c.rect(0,0,a,t);c.clip()
 if(l.kind==='Photo'||l.kind==='Logo'){
 const img=l.src?await picture(l.src):null
 if(l.kind==='Photo'&&l.overlay>0&&['Liquid Glass','Frosted Glass'].includes(l.effect))glass(c,img,l,a,t,scale)
 else{
  drawPhoto(c,img,l,a,t)
  c.fillStyle=l.tint;c.globalAlpha*=l.overlay/100;c.fillRect(0,0,a,t)
 }
 }else if(l.kind==='Calendar'){
 let count=p.count,cols=count===12?(a>t?4:3):count===6?(a>t?3:2):count===3&&a>t?3:1
 let aw=a/cols,ah=t/(count/cols)
 for(let j=0;j<count;j++){
 c.save();c.translate(j%cols*aw,Math.floor(j/cols)*ah)
 if(count>1){
 c.fillStyle=s.monthInk||s.ink;c.font='bold '+Math.min(ah*.1,aw*.105)+'px '+s.titleFont
 c.fillText(months[m+j],aw/2,ah*.08,aw*.9);c.translate(aw*.035,ah*.16)
 }
 grid(c,s,m+j,count>1?aw*.93:aw,count>1?ah*.79:ah,count>1);c.restore()
 }
 }else if(['Block','Circle'].includes(l.kind)){
 c.fillStyle=l.color
 if(l.kind==='Circle'){c.beginPath();c.ellipse(a/2,t/2,a/2,t/2,0,0,7);c.fill()}else c.fillRect(0,0,a,t)
 }else{
 const title=l.kind==='Title',period=p.count===12?'':p.count===6?(m?'Jul–Dec':'Jan–Jun'):p.count===3?'Q'+(m/3+1):months[m]
 const lines=(l.text||'').replaceAll('{month}',period||'').trim().split('\n')
 let fs=Math.min(l.size*.35278,t*.83/lines.length)
 c.fillStyle=l.color||s.ink;c.font=(l.italic?'italic ':'')+(l.bold?'bold ':'')+fs+'px '+(l.font||(title?s.titleFont:s.font))
 c.textAlign=l.align;c.letterSpacing=l.tracking+'px'
 lines.forEach((v,j)=>{
  const parts=v.split(/(\{year\})/g),y=t/2+(j-(lines.length-1)/2)*fs*1.13
  const words=parts.map(part=>part==='{year}'?String(p.year):part)
  const widths=words.map(word=>c.measureText(word).width),width=widths.reduce((n,k)=>n+k,0)
  const ratio=Math.min(1,a/(width||1))
  const left=l.align==='left'?0:l.align==='right'?a-width*ratio:(a-width*ratio)/2
  c.save();c.translate(left,y);c.scale(ratio,1);c.textAlign='left'
  let x=0
  words.forEach((word,i)=>{
   c.fillStyle=(title&&(parts[i]==='{year}'?s.yearInk:s.monthInk))||l.color||s.ink
   c.fillText(word,x,0);x+=widths[i]
  })
  c.restore()
 })
 }
 if(surface){
  c=output;c.globalAlpha=l.opacity/100
  const color=validInk(l.shadowColor)?l.shadowColor:'#102d49'
  c.shadowColor=color+Math.round(Math.min(100,l.shadow)*2.55).toString(16).padStart(2,'0')
  c.shadowBlur=(l.shadowBlur??3)*scale
  c.shadowOffsetX=(l.shadowX??1)*scale;c.shadowOffsetY=(l.shadowY??2)*scale
  c.drawImage(surface,0,0,a,t)
  surface.width=surface.height=1
 }
 c.restore()
 if(i===selection){c.save();c.strokeStyle='#1685f8';c.lineWidth=.6;c.setLineDash([2,1]);c.strokeRect(x,y,a,t);c.fillStyle=c.strokeStyle;c.fillRect(x+a-2,y+t-2,4,4);c.restore()}
 }
 if(p.marks){
 c.strokeStyle='black';c.lineWidth=.16
 for(let x of [b,b+w])for(let y of [b,b+h]){
 let u=x===b?-1:1,v=y===b?-1:1
 c.beginPath();c.moveTo(x+u*(p.bleed+1),y);c.lineTo(x+u*(p.bleed+4),y)
 c.moveTo(x,y+v*(p.bleed+1));c.lineTo(x,y+v*(p.bleed+4));c.stroke()
 }}
 return canvas
}

// Project the frame onto the image axes. Pan only within the surplus on each axis.
const photoSizes=new WeakMap()
function placement(l,w,h,a,t){
 const angle=(l.turn||0)*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle)
 const needX=a*Math.abs(co)+t*Math.abs(si),needY=a*Math.abs(si)+t*Math.abs(co)
 const zoom=Math.max(1,l.zoom/100)
 const z=zoom*Math.max((needX+.18)/w,(needY+.18)/h)
 const bound=(n,room)=>Math.max(-room,Math.min(room,n))
 const x=l.panX*a/100,y=l.panY*t/100
 const u=bound(x*co+y*si,Math.max(0,(w*z-needX-.18)/2))
 const v=bound(y*co-x*si,Math.max(0,(h*z-needY-.18)/2))
 return {x:u*co-v*si,y:u*si+v*co,angle,w:w*z,h:h*z}
}
function limitCrop(l){
 const size=photoSizes.get(l)
 if(!size||size.src!==l.src)return
 const [,,a,t]=rect(l),pos=placement(l,size.w,size.h,a,t)
 l.panX=pos.x*100/a;l.panY=pos.y*100/t
}
function drawPhoto(c,img,l,a,t){
 c.save()
 if(!img)landscape(c,a,t)
 else if(l.kind==='Logo'){
  const z=l.zoom/100*Math.min(a/img.width,t/img.height)
  c.translate(a/2+l.panX*a/100,t/2+l.panY*t/100);c.rotate((l.turn||0)*Math.PI/180)
  c.drawImage(img,-img.width*z/2,-img.height*z/2,img.width*z,img.height*z)
 }else{
  photoSizes.set(l,{src:l.src,w:img.width,h:img.height})
  const pos=placement(l,img.width,img.height,a,t)
  c.translate(a/2+pos.x,t/2+pos.y);c.rotate(pos.angle)
  c.drawImage(img,-pos.w/2,-pos.h/2,pos.w,pos.h)
 }
 c.restore()
}
function glass(c,img,l,a,t,scale){
 const k=l.overlay/100,frost=l.effect==='Frosted Glass'
 const temp=document.createElement('canvas')
 const density=frost?Math.min(scale,1.6/k,1200/Math.max(a,t)):Math.min(scale,2400/Math.max(a,t))
 const w=temp.width=Math.max(2,Math.round(a*density)),h=temp.height=Math.max(2,Math.round(t*density))
 const g=temp.getContext('2d',{willReadFrequently:true})
 g.scale(w/a,h/t)
 drawPhoto(g,img,l,a,t)
 if(frost){
  // Two box passes per axis give a soft blur even on browsers without canvas filters.
  const frame=g.getImageData(0,0,w,h),pixels=frame.data,scratch=new Uint8ClampedArray(pixels.length)
  const r=Math.max(1,Math.round(Math.min(w,h)*.04*k))
  function pass(src,dst,lines,len,step,stride){
   for(let line=0;line<lines;line++)for(let ch=0;ch<4;ch++){
    const start=line*stride+ch
    let sum=src[start]*(r+1)
    for(let j=1;j<=r;j++)sum+=src[start+step*Math.min(len-1,j)]
    for(let j=0;j<len;j++){
     dst[start+j*step]=sum/(2*r+1)
     sum+=src[start+step*Math.min(len-1,j+r+1)]-src[start+step*Math.max(0,j-r)]
    }
   }
  }
  for(let i=0;i<2;i++){pass(pixels,scratch,h,w,4,w*4);pass(scratch,pixels,w,h,w*4,4)}
  g.putImageData(frame,0,0)
 }else{
  // Refract the perimeter toward the centre, leaving the central detail sharp.
  const rim=Math.min(w,h)*.135
  const frame=g.getImageData(0,0,w,h),src=frame.data.slice()
  const offset=d=>d<rim?k*rim*.27*(1-d/rim)**2:0
  for(let y=0;y<h;y++){
   const sy=Math.round(y+offset(y)-offset(h-1-y))
   for(let x=0;x<w;x++){
    if(sy===y&&x>=rim&&x<w-rim)continue
    const sx=Math.round(x+offset(x)-offset(w-1-x))
    const from=4*(sy*w+sx),to=4*(y*w+x)
    for(let ch=0;ch<4;ch++)frame.data[to+ch]=src[from+ch]
   }
  }
  g.putImageData(frame,0,0)
 }
 c.save();c.imageSmoothingQuality='high';c.drawImage(temp,0,0,a,t);temp.width=temp.height=1
 c.globalAlpha*=k
 c.save();c.globalAlpha*=frost?.24:.12;c.fillStyle=l.tint;c.fillRect(0,0,a,t);c.restore()
 const sheen=c.createLinearGradient(0,0,a,t)
 for(const [at,alpha] of (frost?[[0,.58],[1,.29]]:[[0,.75],[.21,.08],[.36,.3],[.39,.04],[.8,.02],[1,.6]]))sheen.addColorStop(at,'rgba(255,255,255,'+alpha+')')
 c.fillStyle=sheen;c.fillRect(0,0,a,t)
 if(!frost){
  c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.min(a,t)*.012;c.strokeRect(0,0,a,t)
 }
 c.restore()
}
