import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {model} from '../backend/model.mjs'
import {readSettings} from '../backend/settings.mjs'
import {accountService} from '../backend/accounts.mjs'
import * as crypto from 'node:crypto'
const schema=JSON.parse(readFileSync(new URL('../n8n/data-tables.json',import.meta.url),'utf8'))
// Accept CSV exported with column headers, quoting and system IDs, or JSON arrays of rows.
function csv(raw){
 raw=raw.replace(/^\uFEFF/,'');let rows=[],row=[],field='',quoted=false,closed=false;
 function endField(){row.push(field);field='';closed=false}
 function endRow(){endField();if(row.some(x=>x!==''))rows.push(row);row=[]}
 for(let i=0;i<raw.length;i++){const c=raw[i];if(quoted){if(c==='"'&&raw[i+1]==='"'){field+='"';i++}else if(c==='"'){quoted=false;closed=true}else field+=c;continue}
 if(c==='"'&&!field&&!closed){quoted=true;continue}
 if(c===','){endField();continue}
 if(c==='\n'||c==='\r'){if(c==='\r'&&raw[i+1]==='\n')i++;endRow();continue}
 if(closed||c==='"')throw Error('CSV mal formé');field+=c
 }
 if(quoted)throw Error('CSV non terminé');if(field||row.length)endRow();
 const headers=rows.shift()||[];if(!headers.length||new Set(headers).size!==headers.length)throw Error('En-têtes CSV invalides');
 return rows.map(r=>{if(r.length!==headers.length)throw Error('Nombre de colonnes invalide');return Object.fromEntries(headers.map((h,i)=>[h,r[i]]))})
}
function convert(table,raw,isCsv){if(!Array.isArray(raw))throw Error('Table non tabulaire');return raw.map(r=>{const out={...r};if(isCsv&&r.id!==undefined)out.id=Number(r.id);for(const col of table.columns){let v=r[col.name];if(isCsv){if(col.type==='boolean'){if(!['true','false'].includes(v))throw Error('Booléen invalide');v=v==='true'}else if(col.type==='number'){if(typeof v!=='string'||!v.trim())throw Error('Nombre vide');v=Number(v)}}if(typeof v!==col.type||col.type==='number'&&!Number.isFinite(v))throw Error('Type de colonne invalide : '+table.name+'.'+col.name);out[col.name]=v}return out})}
export function verifyBackup(dir){
 const report={checkedAt:new Date().toISOString(),tables:{},issues:[]},data={};
 for(const table of schema){let file=join(dir,table.name+'.json'),bytes,isCsv=false;try{bytes=readFileSync(file)}catch(e){if(e.code!=='ENOENT')throw e;file=join(dir,table.name+'.csv');bytes=readFileSync(file);isCsv=true}
 const raw=bytes.toString('utf8');const rows=convert(table,isCsv?csv(raw):JSON.parse(raw),isCsv);data[table.name]=rows;report.tables[table.name]={rows:rows.length,sha256:createHash('sha256').update(bytes).digest('hex')}}
 const s=model().replay(data.mat_journal),members=data.mat_members,svc=accountService(crypto),revision=data.mat_journal.reduce((n,r)=>Math.max(n,Number(r.id)),0);
 if(members.some(r=>!svc.valid(r))||new Set(members.map(r=>r.username)).size!==members.length||new Set(members.map(r=>r.member_id)).size!==members.length)report.issues.push('accounts-invalid');
 if(!members.some(r=>r.enabled&&r.role==='admin'))report.issues.push('no-active-admin');
 if(s.history.some(h=>!h.accepted&&!h.cancelled))report.issues.push('journal-rejected-events');
 const snap=model().snapshot(s,{id:'backup',role:'admin'},false);if(snap.articles.some(a=>a.needsReconciliation))report.issues.push('borrowed-reconciliation-required');
 for(const scope of ['write','sync']){const rows=data.mat_control.filter(r=>r.scope===scope);if(rows.length!==1||rows[0].owner!=='FREE')report.issues.push('lock-'+scope+'-not-quiescent')}
 if(data.mat_control.length!==2)report.issues.push('lock-count');
 const sync=data.mat_sync;if(sync.length!==1||sync[0].scope!=='inventory'||!Number.isSafeInteger(sync[0].revision)||sync[0].revision< -1||sync[0].revision>revision)report.issues.push('sync-marker-invalid');
 readSettings(data.mat_settings);
 report.journal={revision,events:s.history.length,articles:s.articles.size,loans:s.loans.size};report.ok=report.issues.length===0;return report
}
if(process.argv[1]?.endsWith('verify-backup.mjs')){try{const r=verifyBackup(process.argv[2]||'.');console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=2}catch(e){console.error('Sauvegarde non validée. Vérifier la présence des sept exports, les types, les IDs et le journal.');process.exitCode=1}}
