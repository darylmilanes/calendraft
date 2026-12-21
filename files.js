// Binary writers keep page data as blobs so multi-page exports need only one canvas.
const bytes=s=>new TextEncoder().encode(s)
async function pdf(pages,w,h){
 const parts=[],offset=[0];let pos=0
 function put(v){if(typeof v==='string')v=bytes(v);parts.push(v);pos+=v.size??v.length}
 function object(id,...data){offset[id]=pos;put(id+' 0 obj\n');data.forEach(put);put('\nendobj\n')}
 put('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 pages.forEach(({blob,width,height},i)=>{
  let id=3+i*3,cmd='q '+w+' 0 0 '+h+' 0 0 cm /Pic Do Q'
  object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Pic '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>')
  object(id+1,'<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+blob.size+' >>\nstream\n',blob,'\nendstream')
  object(id+2,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream')
 })
 let start=pos
 put('xref\n0 '+offset.length+'\n0000000000 65535 f \n')
 offset.slice(1).forEach(x=>put(String(x).padStart(10,'0')+' 00000 n \n'))
 put('trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF')
 return new Blob(parts,{type:'application/pdf'})
}
const table=Array.from({length:256},(_,x)=>{for(let j=0;j<8;j++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x})
function crc(a){let c=-1;for(let x of a)c=table[(c^x)&255]^(c>>>8);return ~c}
async function zip(pages){
 const u=n=>[n&255,n>>>8&255],d=n=>[...u(n),...u(n>>>16)],local=[],central=[]
 let pos=0
 for(let {name,blob} of pages){
  const n=bytes(name),common=[...u(20),0,0,0,0,0,0,33,0,...d(crc(new Uint8Array(await blob.arrayBuffer()))),...d(blob.size),...d(blob.size),...u(n.length),0,0]
  let header=new Uint8Array([...d(0x04034b50),...common,...n])
  local.push(header,blob)
  central.push(new Uint8Array([...d(0x02014b50),20,0,...common,...Array(10).fill(0),...d(pos),...n]))
  pos+=header.length+blob.size
 }
 let dir=new Blob(central)
 return new Blob([...local,dir,new Uint8Array([...d(0x06054b50),0,0,0,0,...u(pages.length),...u(pages.length),...d(dir.size),...d(pos),0,0])],{type:'application/zip'})
}
// Replace the browser's default 96 dpi density without recompressing pixels.
async function density(blob,dpi){
 const a=new Uint8Array(await blob.slice(0,65536).arrayBuffer()),view=new DataView(a.buffer)
 const chunk=new Uint8Array(21),out=new DataView(chunk.buffer)
 out.setUint32(0,9);chunk.set(bytes('pHYs'),4)
 out.setUint32(8,Math.round(dpi/0.0254));out.setUint32(12,Math.round(dpi/0.0254));chunk[16]=1
 out.setUint32(17,crc(chunk.subarray(4,17)))
 for(let i=33;i+12<=a.length;i+=view.getUint32(i)+12){
 let tag=view.getUint32(i+4)
 if(tag===0x70485973||tag===0x49444154)return new Blob([blob.slice(0,i),chunk,blob.slice(i+(tag===0x70485973?21:0))],{type:'image/png'})
 }
 return blob
}
