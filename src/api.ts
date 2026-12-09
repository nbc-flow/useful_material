import type { Command, Snapshot } from './types'
const url = (import.meta.env.VITE_API_URL || '').trim()
export const configured = /^https:\/\//.test(url)
export class ApiError extends Error { constructor(public status:number,message:string){super(message)} }
export async function request(key:string,command:Command):Promise<Snapshot>{
 if(!configured) throw new ApiError(0,'URL API non configurée.')
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000)
 try {
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal})
 let data:any
 try {data=await r.json()}catch{throw new ApiError(r.status,'Réponse API invalide.')}
 if(!r.ok||data.ok!==true)throw new ApiError(r.status,data.error||'Opération impossible.')
 return data.data as Snapshot
 } finally {clearTimeout(timeout)}
}
