const LIMIT=2*1024*1024;
const ORIGINAL_LIMIT=40*1024*1024;
export type PreparedFile={file:File;originalSize:number;method:"original"|"image"|"zip"};
function blobFromCanvas(canvas:HTMLCanvasElement,quality:number){
 return new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
}
async function compressImage(file:File){
 const bitmap=await createImageBitmap(file);
 try{
  let scale=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  for(let round=0;round<5;round++){
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   for(const quality of [0.9,0.82,0.74,0.66]){
    const blob=await blobFromCanvas(canvas,quality);
    if(blob&&blob.size<=LIMIT)return new File([blob],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg"});
   }
   if(Math.max(canvas.width,canvas.height)<=900)break;
   scale*=0.8;
  }
  return null;
 }finally{bitmap.close()}
}
export async function prepareReceipt(file:File):Promise<PreparedFile>{
 if(!file.size)throw Error("El archivo está vacío.");
 if(file.size>ORIGINAL_LIMIT)throw Error("El archivo supera 40 MB. Comparte una versión más pequeña.");
 if(file.size<=LIMIT)return {file,originalSize:file.size,method:"original"};
 if(file.type.startsWith("image/")){
  try{const image=await compressImage(file);if(image)return {file:image,originalSize:file.size,method:"image"}}catch{}
 }
 try{
  const {zip}=await import("fflate");
  const data=new Uint8Array(await file.arrayBuffer());
  const safeName=file.name.replace(/[\\/]/g,"_")||"comprobante";
  const zipped=await new Promise<Uint8Array>((resolve,reject)=>zip({[safeName]:data},{level:9},(err,out)=>err?reject(err):resolve(out)));
  if(zipped.byteLength<=LIMIT){
   const bytes=new Uint8Array(zipped);
   return {file:new File([bytes.buffer],file.name+".zip",{type:"application/zip"}),originalSize:file.size,method:"zip"};
  }
 }catch{}
 throw Error("Este archivo no se pudo reducir a 2 MB. Prueba una captura más pequeña o exporta el comprobante con menor tamaño.");
}
export function formatSize(bytes:number){return bytes>=1024*1024?(bytes/(1024*1024)).toFixed(1)+" MB":Math.max(1,Math.round(bytes/1024))+" KB"}
