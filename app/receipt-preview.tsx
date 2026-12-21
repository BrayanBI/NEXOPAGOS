"use client";
import {useEffect,useRef,useState} from "react";
import {FileText,Maximize2,X,ExternalLink} from "lucide-react";
import {formatSize} from "@/lib/prepare-receipt";
export function ReceiptPreview({file,note,onRemove}:{file:File;note:string;onRemove:()=>void}){
 const [url,setUrl]=useState("");const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return ()=>URL.revokeObjectURL(u)},[file]);
 const image=file.type.startsWith("image/");
 return <><div className="receiptPreview">{image&&url?<button type="button" className="thumb" onClick={()=>dialog.current?.showModal()} aria-label="Ampliar comprobante"><img src={url} alt="Vista previa del comprobante"/><Maximize2 size={12}/></button>:<span className="fileTile"><FileText size={23}/></span>}
 <div className="receiptInfo"><strong>{file.name}</strong><small>{note||formatSize(file.size)}</small>{url&&<button type="button" className="previewLink" onClick={()=>dialog.current?.showModal()}>Vista previa</button>}</div><button type="button" className="removeFile" onClick={onRemove} aria-label="Quitar comprobante"><X size={17}/></button></div>
 <dialog className="previewDialog" ref={dialog} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}><div className="previewInner"><button type="button" className="close" onClick={()=>dialog.current?.close()} aria-label="Cerrar vista previa"><X size={18}/></button><h3>Tu comprobante</h3><p className="muted">{file.name}</p>
 {image&&url?<img src={url} alt="Comprobante seleccionado"/>:file.type==="application/pdf"&&url?<iframe src={url} title="Vista previa del PDF"/>:<p>Este formato se enviará como archivo adjunto.</p>}
 {url&&<a className="adminbtn previewOpen" href={url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Abrir archivo</a>}</div></dialog></>
}
