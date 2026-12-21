// Worker lifetime is one image. Decoding never sends a photo off-device.
importScripts('heif.js?v=2.6.2')
self.onmessage=async({data:file})=>{
 try{
  const api=typeof libheif==='function'?await libheif():libheif
  const decoder=new api.HeifDecoder()
  const images=decoder.decode(new Uint8Array(await file.arrayBuffer()))
  const image=images.find(v=>v.is_primary?.())||images[0]
  const width=image.get_width(),height=image.get_height()
  if(!width||!height||width*height>50000000)throw Error()
  const pixels=new Uint8ClampedArray(width*height*4)
  image.display({width,height,data:pixels},result=>{
   if(!result)return self.postMessage(null)
   self.postMessage({width,height,pixels:result.data},[result.data.buffer])
  })
 }catch{self.postMessage(null)}
}
