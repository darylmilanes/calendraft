const months='January February March April May June July August September October November December'.split(' ')
const weekdays='Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')
const sizes={A4:[210,297],Letter:[215.9,279.4],Folio:[215.9,330.2]}
const fixed={101:'New Year',409:'Araw ng Kagitingan',501:'Labor Day',612:'Independence Day',821:'Ninoy Aquino Day',1101:'All Saints',1130:'Bonifacio Day',1208:'Immaculate Conception',1225:'Christmas',1230:'Rizal Day',1231:'Year end'}
const extra={2027:{206:'Chinese New Year',225:'EDSA (working)',325:'Maundy Thursday',326:'Good Friday',327:'Black Saturday',1102:'All Souls',1224:'Christmas Eve'}}
const eventColors={Birthday:'#148346',Anniversary:'#148346',PTO:'#1265cc',Holiday:'#cf2828',Celebration:'#987000',Reminder:'#de6200'}
const category=e=>Object.hasOwn(eventColors,e.type)?e.type:'Celebration'
const eventInk=e=>eventColors[category(e)]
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
 print(label,(i+.5)*col,head/2,Math.min(head*.43,col*.21)*s.weekSize/100,day===0?s.sun:s.ink,true)
 }
 c.strokeStyle=s.line;c.lineWidth=s.stroke/10
 for(let i=0;i<rows*7;i++){
 let x=i%7*col,y=head+Math.floor(i/7)*row,d=i-first+1,day=(i+Number(s.monday))%7
 let gap=Math.min(row,col)*s.gap/200
 if(s.stroke)c.strokeRect(x+gap,y+gap,col-2*gap,row-2*gap)
 if(d<1||d>days)continue
 let ev=events(m,d),color=ev.length?eventInk(ev[0]):day===0?s.sun:day===6?s.sat:s.ink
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
 if(ev.length&&!compact)ev.slice(0,2).forEach((v,j)=>print(j===1&&ev.length>2?v.name+' +'+(ev.length-2):v.name,x+col*.5,y+row*(.64+j*.19),Math.min(row*.16,col*.12),eventInk(v)))
 if(ev.length&&(compact||ev.length>2)){
  const inks=[...new Set(ev.map(eventInk))]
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
 const c=canvas.getContext('2d')
 c.scale(scale,scale);c.fillStyle='white';c.fillRect(0,0,W,H)
 c.fillStyle=s.bg;c.fillRect(b-p.bleed,b-p.bleed,w+2*p.bleed,h+2*p.bleed)
 c.textAlign='center';c.textBaseline='middle'
 for(let [i,l] of s.layers.entries()){
 let [x,y,a,t]=rect(l)
 c.save();c.translate(x+a/2,y+t/2);c.rotate(l.angle*Math.PI/180);c.translate(-a/2,-t/2)
 c.globalAlpha=l.opacity/100
 c.beginPath();c.rect(0,0,a,t);c.clip()
 if(l.kind==='Photo'||l.kind==='Logo'){
 if(l.src){
 let img=await picture(l.src),rad=(l.turn||0)*Math.PI/180
 let cos=Math.abs(Math.cos(rad)),sin=Math.abs(Math.sin(rad))
 let z=l.zoom/100*(l.kind==='Logo'?Math.min(a/img.width,t/img.height):Math.max((a*cos+t*sin)/img.width,(a*sin+t*cos)/img.height))
 let iw=img.width*z,ih=img.height*z
 c.save();c.translate(a/2+l.panX*a/100,t/2+l.panY*t/100);c.rotate(rad)
 c.drawImage(img,-iw/2,-ih/2,iw,ih);c.restore()
 }else landscape(c,a,t)
 c.fillStyle=l.tint;c.globalAlpha*=l.overlay/100;c.fillRect(0,0,a,t)
 }else if(l.kind==='Calendar'){
 let count=p.count,cols=count===12?(a>t?4:3):count===3&&a>t?3:1
 let aw=a/cols,ah=t/(count/cols)
 for(let j=0;j<count;j++){
 c.save();c.translate(j%cols*aw,Math.floor(j/cols)*ah)
 if(count>1){
 c.fillStyle=s.ink;c.font='bold '+Math.min(ah*.1,aw*.105)+'px '+s.titleFont
 c.fillText(months[m+j],aw/2,ah*.08,aw*.9);c.translate(aw*.035,ah*.16)
 }
 grid(c,s,m+j,count>1?aw*.93:aw,count>1?ah*.79:ah,count>1);c.restore()
 }
 }else if(['Block','Circle'].includes(l.kind)){
 c.fillStyle=l.color
 if(l.kind==='Circle'){c.beginPath();c.ellipse(a/2,t/2,a/2,t/2,0,0,7);c.fill()}else c.fillRect(0,0,a,t)
 }else{
 let title=l.kind==='Title',lines=(l.text||'').replaceAll('{month}',p.count===12?'':p.count===3?'Q'+(m/3+1):months[m]).replaceAll('{year}',p.year).trim().split('\n')
 let fs=Math.min(l.size*.35278,t*.83/lines.length)
 c.fillStyle=l.color||s.ink;c.font=(l.italic?'italic ':'')+(l.bold?'bold ':'')+fs+'px '+(l.font||(title?s.titleFont:s.font))
 c.textAlign=l.align;c.letterSpacing=l.tracking+'px'
 lines.forEach((v,j)=>c.fillText(v,l.align==='left'?0:l.align==='right'?a:a/2,t/2+(j-(lines.length-1)/2)*fs*1.13,a))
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
