import type { Command, Snapshot } from './types'
const url = (import.meta.env.VITE_API_URL || '').trim()
export const configured = /^https:\/\//.test(url)
export class ApiError extends Error { constructor(public status:number,message:string,public definitive=false){super(message)} }
async function call<T>(key:string,command:Command):Promise<T>{
 if(!configured)throw new ApiError(0,'URL API non configurée.')
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),command.action==='logout'?5000:['login','snapshot'].includes(command.action)?15000:90000)
 try{
 const headers:Record<string,string>={'Content-Type':'application/json'}
 if(key)headers.Authorization='Bearer '+key
 const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(command),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal})
 let data:any;try{data=await r.json()}catch{throw new ApiError(r.status,'Réponse API invalide.')}
 if(!r.ok||data?.ok!==true)throw new ApiError(r.status,typeof data?.error==='string'?data.error:'Opération impossible.',data?.ok===false&&typeof data?.error==='string')
 return data.data as T
 }catch(e){if(e instanceof ApiError)throw e;throw new ApiError(0,'Le serveur n8n est indisponible ou inaccessible. Vérifiez la connexion et la configuration du webhook.')}finally{clearTimeout(timeout)}
}
export const request=(key:string,command:Command)=>call<Snapshot>(key,command)
export const login=(username:string,password:string)=>call<{token:string;expiresAt:string}>('',{action:'login',username,password})
export const revoke=(key:string)=>call<{revoked:boolean}>(key,{action:'logout'})
