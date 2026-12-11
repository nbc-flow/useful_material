import type { Command, Snapshot, HistoryPage, Account, SystemHealth } from './types'
const url = (import.meta.env.VITE_API_URL || '').trim()
export const configured = /^https:\/\//.test(url)
export class ApiError extends Error { constructor(public status:number,message:string,public definitive=false,public code='',public retryable=false){super(message)} }
async function call<T>(key:string,command:Command):Promise<T>{
 if(!configured)throw new ApiError(0,'URL API non configurée.')
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),command.action==='logout'?5000:['login','snapshot'].includes(command.action)?15000:90000)
 try{
 const headers:Record<string,string>={'Content-Type':'application/json'}
 if(key)headers.Authorization='Bearer '+key
 const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(command),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal})
 let data:any;try{data=await r.json()}catch{throw new ApiError(r.status,'Réponse API invalide.')}
 if(!r.ok||data?.ok!==true)throw new ApiError(r.status,typeof data?.error==='string'?data.error:'Opération impossible.',data?.ok===false&&typeof data?.error==='string',typeof data?.code==='string'?data.code:'',data?.retryable===true)
 return data.data as T
 }catch(e){if(e instanceof ApiError)throw e;throw new ApiError(0,'Le serveur n8n est indisponible ou inaccessible. Vérifiez la connexion et la configuration du webhook.')}finally{clearTimeout(timeout)}
}
export const request=async(key:string,command:Command)=>{
 for(let attempt=0;;attempt++){
  try{const s=await call<Snapshot>(key,command);if(!s||!['articles','loans','locations','kits','history'].every(k=>Array.isArray(s[k as keyof Snapshot]))||!s.member||typeof s.member.id!=='string'||!['admin','member'].includes(s.member.role)||typeof s.writeEnabled!=='boolean'||s.articles.some(a=>!a||typeof a.id!=='string'||typeof a.name!=='string'||!Number.isFinite(a.stock)||!a.stocks||typeof a.stocks!=='object'||Array.isArray(a.stocks)||Object.values(a.stocks).some(v=>typeof v!=='number'||!Number.isFinite(v))))throw new ApiError(0,'Réponse API incomplète.');return s}
  catch(e){if(!(command.requestId&&attempt<2&&e instanceof ApiError&&e.definitive&&e.status===423&&e.code==='LOCK_BUSY'&&e.retryable))throw e;await new Promise(r=>setTimeout(r,300+attempt*400))}
 }
}
export const login=async(username:string,password:string)=>{const s=await call<{token:string;expiresAt:string}>('',{action:'login',username,password});if(!s||! /^[a-f0-9]{64}$/.test(s.token)||!Number.isFinite(Date.parse(s.expiresAt))||Date.parse(s.expiresAt)<=Date.now())throw new ApiError(0,'Session API invalide.');return s}
export const revoke=(key:string)=>call<{revoked:boolean}>(key,{action:'logout'})

export const historyList=async(key:string,filters:Command)=>{const h=await call<HistoryPage>(key,{...filters,action:'history_list'});if(!h||!Array.isArray(h.items)||!Number.isSafeInteger(h.pages)||!Number.isSafeInteger(h.page))throw new ApiError(0,'Historique invalide.');return h}
export const exportWorkbook=async(key:string)=>{const r=await call<{fileName:string;base64:string}>(key,{action:'export_download'});if(!r||r.fileName!=='inventaire-materiel.xlsx'||typeof r.base64!=='string'||r.base64.length>12000000)throw new ApiError(0,'Export invalide.');const data=Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0));if(data[0]!==80||data[1]!==75)throw new ApiError(0,'Fichier Excel invalide.');return new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}

export const accountList=async(key:string)=>{const r=await call<{accounts:Account[]}>(key,{action:'user_list'});if(!Array.isArray(r?.accounts))throw new ApiError(0,'Liste de comptes invalide.');return r.accounts}
export const accountCommand=(key:string,c:Command)=>call<{account:Account;initialPassword?:string}>(key,{...c,requestId:crypto.randomUUID()})
export const healthStatus=async(key:string)=>{const h=await call<SystemHealth>(key,{action:'health_status'});if(!h||!Array.isArray(h.locks)||!h.journal||!h.sync)throw new ApiError(0,'Supervision indisponible.');return h}
