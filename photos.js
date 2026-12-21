// Keep the native picker attached until iOS hands over its File objects.
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function timed(job,ms,stop=()=>{}){
 let timer
 return Promise.race([job,new Promise((_,fail)=>{
  timer=setTimeout(()=>{fail(new Error('timeout'));stop()},ms)
 })]).finally(()=>clearTimeout(timer))
}
function readPhoto(blob,asURL=false){
 const r=new FileReader()
 return timed(new Promise((resolve,reject)=>{
  r.onload=()=>resolve(r.result)
  r.onerror=r.onabort=()=>reject(r.error||new Error('read'))
  if(asURL)r.readAsDataURL(blob);else r.readAsArrayBuffer(blob)
 }),30000,()=>r.abort())
}
async function heifFrame(file){
 const worker=new Worker('heif-worker.js?v=2.6.1')
 try{
  const data=await timed(new Promise((resolve,reject)=>{
   worker.onmessage=e=>e.data?resolve(e.data):reject(Error('format'))
   worker.onerror=()=>reject(Error('format'))
   worker.postMessage(file)
  }),60000)
  const frame=new ImageData(data.pixels,data.width,data.height)
  if(typeof createImageBitmap==='function')return await createImageBitmap(frame)
  const canvas=document.createElement('canvas')
  canvas.width=data.width;canvas.height=data.height
  canvas.getContext('2d').putImageData(frame,0,0)
  return canvas
 }finally{worker.terminate()}
}
async function normalizePhoto(file){
 if(!file.size)throw Error('empty')
 const header=new Uint8Array(await readPhoto(file.slice(0,64)))
 if(!header.length)throw Error('read')
 const heif=/heic|heif/i.test(file.type)||/\.hei[cf]$/i.test(file.name)||/ftyp(hei.|mif1|msf1)/.test(String.fromCharCode(...header))
 const url=URL.createObjectURL(file)
 let source,canvas
 try{
  try{source=await timed(picture(url),30000)}
  catch{
   if(heif)source=await heifFrame(file)
   else if(typeof createImageBitmap==='function')source=await timed(createImageBitmap(file),30000)
   else throw Error('format')
  }
  const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height
  if(!w||!h)throw Error('format')
  const scale=Math.min(1,3900/Math.max(w,h),Math.sqrt(12000000/(w*h)))
  if(scale===1&&!heif&&file.size<6000000&&/^image\/(png|jpeg|webp)$/.test(file.type))return await readPhoto(file,true)
  canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('memory')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,0,0,canvas.width,canvas.height)
  const format=/png|webp/i.test(file.type)?'image/png':'image/jpeg'
  const blob=await timed(new Promise(ok=>canvas.toBlob(ok,format,.95)),30000)
  if(!blob?.size)throw Error('memory')
  return await readPhoto(blob,true)
 }finally{
  URL.revokeObjectURL(url)
  source?.close?.()
  if(source instanceof HTMLImageElement)source.removeAttribute('src')
  if(source instanceof HTMLCanvasElement)source.width=source.height=1
  if(canvas)canvas.width=canvas.height=1
 }
}
async function preparePhoto(file){
 for(let attempt=0;attempt<3;attempt++){
  try{
   const src=await normalizePhoto(file)
   if(!/^data:image\/(jpeg|png|webp);base64,/.test(src))throw Error('format')
   const check=await timed(picture(src),20000)
   if(!check.naturalWidth)throw Error('format')
   check.removeAttribute('src')
   return src
  }catch(err){
   if(attempt===2||['memory','format','timeout'].includes(err.message))throw err
   await pause(750*(attempt+1))
  }
 }
}
function placePhoto(mode,id,src){
 const layers=p.pages[id].layers
 if(mode==='Logo'){sel=layers.push({...layer('Logo',75,5,20,15),src})-1;return}
 if(mode==='replace'){copied.delete(item());item().src=src;return}
 let a=id===m&&item()?.kind==='Photo'?item():layers.find(l=>l.kind==='Photo')
 if(!a){a=layer('Photo',5,5,50,32);layers.push(a)}
 copied.delete(a);Object.assign(a,{src,zoom:100,panX:0,panY:0,turn:0})
 if(id===m)sel=layers.indexOf(a)
}
function upload(mode,browse=false,ids=starts().filter(i=>i>=m)){
 if(busy)return
 const input=document.createElement('input')
 input.type='file';input.multiple=mode==='multi'
 if(!browse)input.accept='image/*'
 input.hidden=true
 modal(head('Choose a photo')+'<p>If your photo is in iCloud, keep this screen open while it loads. You can also choose a saved copy from Files.</p><div class="row"><button id="again">Photos</button><button id="fromFiles">Browse Files</button></div>')
 const holder=$('#body')
 holder.append(input)
 dialog.addEventListener('close',()=>{if(!dialog.open&&holder.querySelector('#again,#retryPhotos,.photoProgress'))holder.replaceChildren()},{once:true})
 $('#again').onclick=()=>upload(mode,false,ids)
 $('#fromFiles').onclick=()=>upload(mode,true,ids)
 input.oncancel=()=>{if(input.isConnected)dialog.close()}
 input.onchange=async()=>{
  if(!dialog.open||!input.isConnected||busy)return
  const files=Array.from(input.files)
  if(!files.length){$('#body p').textContent='No photo was received. Open it in Photos first, then try again or choose a copy from Files.';return}
  if(files.length>ids.length&&!await ask('Use the first '+ids.length+' photos for the remaining pages?','confirm'))return
  const jobs=files.slice(0,ids.length).map((file,i)=>({file,id:ids[i]}))
  await importPhotos(mode,jobs)
 }
 input.click()
}
async function importPhotos(mode,jobs){
 if(busy)return
 busy=true;$('#close').disabled=true
 const failed=[]
 let updated=false,slow
 try{
  modal('<div class="photoProgress" role="status"><img src="icon-192.png" alt=""><strong id="photoStep"></strong><p id="photoHint"></p></div>')
  for(const [i,job] of jobs.entries()){
   $('#photoStep').textContent=jobs.length===1?'Preparing your photo…':'Preparing photo '+(i+1)+' of '+jobs.length+' · '+title(job.id)
   $('#photoHint').textContent=''
   slow=setTimeout(()=>{$('#photoHint').textContent='This may take longer for photos stored in iCloud. Keep CalenDraft open.'},3000)
   try{
    await pause(30)
    const src=await preparePhoto(job.file)
    if(!updated){remember();updated=true}
    placePhoto(mode,job.id,src)
   }catch(err){failed.push({...job,reason:err.message})}
   finally{clearTimeout(slow)}
  }
  if(updated){ui();await save()}
  if(!failed.length){dialog.close();return}
  const lines=failed.map(j=>'<li>'+esc(title(j.id)+' · '+j.file.name)+'</li>').join('')
  modal(head(failed.length===1?'Couldn’t open this photo':'Some photos need another try')+
   (updated?'<p>Other photos were added to their assigned pages.</p>':'')+'<ul class="failedPhotos">'+lines+'</ul>'+
   '<p>Open the original in Photos and wait for it to load. Then try again, or select a JPEG or PNG copy from Files.</p>'+
   '<div class="row"><button id="retryPhotos">Try again</button><button id="otherPhotos">Choose another</button><button id="filePhotos">Browse Files</button></div>')
  const ids=failed.map(j=>j.id)
  $('#retryPhotos').onclick=()=>importPhotos(mode,failed)
  $('#otherPhotos').onclick=()=>upload(mode,false,ids)
  $('#filePhotos').onclick=()=>upload(mode,true,ids)
 }finally{clearTimeout(slow);busy=false;$('#close').disabled=false}
}
