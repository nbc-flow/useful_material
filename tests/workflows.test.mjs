import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {scryptSync,randomBytes} from 'node:crypto';
import {workbook} from '../backend/workbook.mjs';
const require=createRequire(import.meta.url);
const dir=new URL('../n8n/',import.meta.url),load=p=>JSON.parse(readFileSync(new URL(p,dir),'utf8'));
const modelSource=readFileSync(new URL('../backend/model.mjs',import.meta.url),'utf8').replace(/\nexport \{ model \};\s*$/,'');
const wbSource=readFileSync(new URL('../backend/workbook.mjs',import.meta.url),'utf8').replace(/\nexport \{ workbook \};\s*$/,'');
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const names=['MAT-01-api.json','MAT-02-export.json','MAT-03-kdrive-upload.json','MAT-04-session-cleanup.json','MAT-05-create-member.json','MAT-06-health.json'];
test('workflows : syntaxe, graphes, modules embarqués identiques',()=>{
 for(const file of names){const w=load(file);assert.equal(w.active,false);const ns=new Set(w.nodes.map(n=>n.name));for(const [name,c] of Object.entries(w.connections)){assert(ns.has(name));for(const e of c.main.flat())assert(ns.has(e.node))}
 for(const n of w.nodes.filter(n=>n.type.endsWith('.code'))){const c=n.parameters.jsCode;new AsyncFunction('$input','$','$json','$binary','require','Buffer',c);if(c.includes('function model()'))assert(c.includes(modelSource));if(n.name==='Build workbook')assert(c.includes(wbSource))}
 for(const n of w.nodes.filter(n=>n.type.endsWith('.dataTable')))assert.notEqual(n.parameters.operation,'delete');
 }
});
test('authentification scrypt, session 7 jours, refus mauvais mot de passe',async()=>{
 const code=load(names[0]).nodes.find(n=>n.name==='Verify password').parameters.jsCode;
 const password='Exemple-uniquement-123',salt=randomBytes(16),row={username:'test',member_id:'test',role:'member',enabled:true,auth_version:'version-test',salt:salt.toString('hex'),password_hash:scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:128*1024*1024}).toString('hex')};
 const fn=new AsyncFunction('$input','$','require','Buffer',code);
 const run=p=>fn({all:()=>[{json:row}]},()=>({first:()=>({json:{username:'test',password:p}})}),require,Buffer);
 const yes=(await run(password))[0].json;assert.equal(yes.authorized,true);assert.match(yes.token,/^[a-f0-9]{64}$/);assert.notEqual(yes.token,yes.token_hash);assert(Math.abs(Date.parse(yes.expires_at)-Date.now()-7*86400000)<2000);assert.equal((await run('Incorrect-1234567'))[0].json.status,401);
});
test('classeur XLSX : 6 feuilles, types texte et numériques, intégrité ZIP et XML',()=>{
 const fixture={locations:[{id:'a',name:'Local & test'}],articles:[{id:'r',name:'=1+1',category:'Test',variant:'<A>',kind:'equipment',unit:'u',owner:'Collectif',stock:4,threshold:1,archived:false,stocks:{a:4}}],history:[],loans:[],kits:[]};
 const tmp=mkdtempSync(join(tmpdir(),'um-xlsx-'));try{const file=join(tmp,'test.xlsx');writeFileSync(file,workbook(fixture));
 const py=spawnSync('python3',['-c',`import sys, zipfile, xml.etree.ElementTree as ET
with zipfile.ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 for name in z.namelist(): ET.fromstring(z.read(name))
 ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
 w=ET.fromstring(z.read('xl/workbook.xml'))
 assert len(w.findall('.//m:sheet',ns))==6
 s=ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
 assert s.find(".//m:c[@r='B2']/m:is/m:t",ns).text=='=1+1'
 assert s.find(".//m:c[@r='H2']/m:v",ns).text=='4'
 assert s.find(".//m:c[@r='K2']/m:v",ns).text=='4'
 assert s.find('.//m:f',ns) is None
`,file],{encoding:'utf8'});assert.equal(py.status,0,py.stderr||String(py.error||''));
 }finally{rmSync(tmp,{recursive:true,force:true})}
});

test('binaire via Convert to File, tri explicite du journal et limitation login',()=>{
 for(const file of names.slice(1,3)){const w=load(file);const conv=w.nodes.find(n=>n.name==='Convert workbook to file');assert.equal(conv.parameters.operation,'toBinary');assert.equal(conv.parameters.sourceProperty,'base64');for(const n of w.nodes.filter(n=>n.type.endsWith('.dataTable')&&n.parameters.operation==='get'&&n.parameters.dataTableId.value.includes('JOURNAL')))assert.equal(n.parameters.orderByColumn,'id')}
 const api=load(names[0]);assert.match(api.nodes.find(n=>n.name==='Login budget').parameters.jsCode,/length<=5/);assert(!api.nodes.some(n=>n.name==='Upload to kDrive'));
});
test('classification prudente des uploads',async()=>{
 const api=load(names[2]),src=api.nodes.find(n=>n.name==='Sync result').parameters.jsCode;
 const fn=new AsyncFunction('$input','$',src);
 const run=async r=>(await fn({first:()=>({json:r})},()=>({first:()=>({json:{body:{data:{}}}})})))[0].json.result;
 assert.equal(await run({statusCode:200,body:{result:'success'}}),'ok');
 assert.equal(await run({statusCode:403,body:{result:'error'}}),'failed');
 assert.equal(await run({statusCode:500}),'uncertain');
 assert.equal(await run({error:'timeout'}),'uncertain');
});

test('requête canonique : seules les données métier sont conservées',async()=>{
 const src=load(names[0]).nodes.find(n=>n.name==='Request guard').parameters.jsCode;
 const fn=new AsyncFunction('$json','require','Buffer',src);
 const requestId='00000000-0000-4000-8000-000000000001',articleId='00000000-0000-4000-8000-000000000002',locationId='00000000-0000-4000-8000-000000000003';
 const r=(await fn({headers:{authorization:'Bearer '+'a'.repeat(64)},body:{action:'in',requestId,articleId,locationId,quantity:4,password:'not-for-journal',unexpected:'test'}},require,Buffer))[0].json;
 assert.equal(r.valid,true);assert.deepEqual(r.command,{action:'in',requestId,articleId,locationId,quantity:4});assert.notEqual(r.token_hash,'a'.repeat(64));
 const bad=(await fn({headers:{authorization:'Bearer '+'a'.repeat(64)},body:{action:'in',requestId:'bad'}},require,Buffer))[0].json;assert.equal(bad.status,400);
});
test('résolution d’une écriture incertaine : annulation et refus de commit tardif',async()=>{
 const w=load(names[0]),get=name=>w.nodes.find(n=>n.name===name).parameters.jsCode;
 const evaluate=new AsyncFunction('$input','$',get('Evaluate command'));
 const confirm=new AsyncFunction('$input','$',get('Confirm persisted'));
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),requestId=id(20),member={id:'test',role:'member'};
 const row=(n,command)=>({id:n,payload:JSON.stringify({id:id(n+100),actor:'test',role:'admin',at:'2026-01-01T00:00:00Z',command})});
 const rows=[row(1,{action:'location_save',location:{id:id(2),name:'A'}}),row(2,{action:'article_save',article:{id:id(1),name:'Test',category:'Test',kind:'equipment',unit:'unité',threshold:0,archived:false}})];
 const command={action:'in',requestId,articleId:id(1),locationId:id(2),quantity:4};
 const run=async(fn,cmd,rs,who=member)=>(await fn({all:()=>rs.map(json=>({json}))},name=>({first:()=>({json:name==='Authorize'?{member:who}:name==='Validate app settings'?{writeEnabled:true,syncEnabled:false}:{command:cmd}})})))[0].json;
 const cancel={action:'resolve_pending',requestId};const p=await run(evaluate,cancel,rows);assert.equal(p.insert,true);
 const cancelled=[...rows,{id:3,payload:p.payload}];const c=await run(confirm,cancel,cancelled);assert.equal(c.body.data.resolution,'cancelled');assert.equal(c.body.data.articles[0].stock,0);
 assert.equal((await run(evaluate,command,cancelled)).status,409);
 const a=await run(evaluate,command,rows);assert.equal(a.insert,true);
 const accepted=[...rows,{id:3,payload:a.payload}];assert.equal((await run(confirm,command,accepted)).body.data.articles[0].stock,4);
 assert.equal((await run(evaluate,cancel,accepted)).body.data.resolution,'accepted');assert.equal((await run(evaluate,command,accepted)).insert,false);
 assert.equal((await run(evaluate,cancel,accepted,{id:'other',role:'member'})).status,409);
});
test('session expirée ou révoquée : refus serveur',async()=>{
 const w=load(names[0]),session=new AsyncFunction('$input','$',w.nodes.find(n=>n.name==='Check session').parameters.jsCode),authorize=new AsyncFunction('$input','$',w.nodes.find(n=>n.name==='Authorize').parameters.jsCode);
 const row={token_hash:'hash',username:'test',auth_version:'version1',expires_at:new Date(Date.now()+10000).toISOString()};
 const runSession=async r=>(await session({all:()=>[{json:r}]},()=>({first:()=>({json:{token_hash:'hash'}})})))[0].json;
 assert.equal((await runSession(row)).authorized,true);assert.equal((await runSession({...row,expires_at:'2000-01-01T00:00:00Z'})).status,401);
 const runMember=async r=>(await authorize({all:()=>[{json:r}]},()=>({first:()=>({json:{username:'test',auth_version:'version1'}})})))[0].json;
 const m={username:'test',member_id:'test',auth_version:'version1',role:'member',enabled:true};
 assert.equal((await runMember(m)).authorized,true);assert.equal((await runMember({...m,enabled:false})).status,401);assert.equal((await runMember({...m,auth_version:'version2'})).status,401);
});

test('verrou Data Table conditionnel : seul le propriétaire confirmé peut écrire',async()=>{
 for(const file of [names[0],names[2]]){
  const w=load(file),get=n=>w.nodes.find(x=>x.name===n);
  assert(!w.nodes.some(n=>n.type.endsWith('.postgres')));
  const ac=get('Acquire write lock'),re=get('Release write lock');
  assert.equal(ac.parameters.operation,'update');assert.equal(re.parameters.operation,'update');
  assert.deepEqual(ac.parameters.filters.conditions.map(c=>c.keyName),['id','scope','owner']);
  assert.equal(ac.parameters.filters.conditions[2].keyValue,'FREE');
  assert.equal(re.parameters.filters.conditions[2].keyValue,"={{ 'execution:' + String($execution.id) }}");
  const val=new AsyncFunction('$input',get('Validate lock row').parameters.jsCode);
  const own={id:1,scope:file===names[0]?'write':'sync',owner:'FREE'};
  assert.equal((await val({all:()=>[{json:own}]}))[0].json.lockId,1);
  await assert.rejects(()=>val({all:()=>[{json:own},{json:{...own,id:2}}]}),/exactement une ligne/);
  const run=async(name,rows)=>(await new AsyncFunction('$input','$','$execution',get(name).parameters.jsCode)({all:()=>rows.map(json=>({json}))},()=>({first:()=>({json:{lockId:1}})}),{id:'42'}))[0].json;
  assert.equal((await run('Verify acquired lock',[{...own,owner:'execution:42'}])).acquired,true);
  assert.equal((await run('Verify acquired lock',[{...own,owner:'execution:99'}])).acquired,false);
  assert.equal((await run('Verify acquired lock',[])).acquired,false);
  assert.equal((await run('Verify released lock',[own])).released,true);
  assert.equal((await run('Verify released lock',[{...own,owner:'execution:99'}])).released,false);
 }
});
test('budget login Data Tables : limites et confirmation de la tentative',async()=>{
 const w=load(names[0]),get=n=>w.nodes.find(x=>x.name===n);
 const fn=new AsyncFunction('$input','$',get('Login budget').parameters.jsCode),now=6000010;
 const attempt={id:1,at_ms:now,login_bucket:'a'};
 const run=async rows=>(await fn({all:()=>rows.map(json=>({json}))},name=>({first:()=>({json:name==='Record login attempt'?attempt:{login_bucket:'a'}})})))[0].json.allowed;
 assert.equal(await run([attempt]),true);
 assert.equal(await run(Array.from({length:6},(_,i)=>({...attempt,id:i+1}))),false);
 assert.equal(await run(Array.from({length:31},(_,i)=>({...attempt,id:i+1,login_bucket:i===0?'a':'other'}))),false);
 await assert.rejects(()=>run([]),/non confirmée/);
});


test('sync isolée et marqueur unique, erreurs certaines libèrent le verrou',async()=>{
 const api=load(names[0]),s=load(names[2]),get=n=>s.nodes.find(x=>x.name===n);
 assert(!api.nodes.some(n=>n.type.endsWith('.httpRequest')||n.name==='Build workbook'));
 assert.equal(api.connections['Confirm persisted'].main[0][0].node,'Release write lock');
 assert.equal(get('Acquire write lock').parameters.filters.conditions.find(c=>c.keyName==='scope').keyValue,'sync');
 assert.equal(get('Record synced revision').parameters.operation,'update');
 assert.deepEqual(get('Record synced revision').parameters.filters.conditions.map(c=>c.keyName),['id','scope']);
 assert.equal(s.connections['Safe sync failure'].main[0][0].node,'Release write lock');
 assert.equal(s.connections['Upload uncertain?'].main[0][0].node,'Hold lock for review');
 const fn=new AsyncFunction('$input','$',get('Needs sync').parameters.jsCode);
 const run=async rows=>(await fn({all:()=>rows.map(json=>({json}))},name=>name==='Read journal'?{all:()=>[{json:{id:5,payload:'x'}}]}:{isExecuted:false}))[0].json;
 const row={id:1,scope:'inventory',revision:4};
 assert.equal((await run([row])).needed,true);assert.equal((await run([{...row,revision:5}])).needed,false);
 assert.equal((await run([])).needed,false);assert.equal((await run([row,{...row,id:2}])).stateError,'État sync absent ou dupliqué');
});
test('health check non destructif',()=>{const w=load('MAT-06-health.json');assert(w.nodes.filter(n=>n.type.endsWith('.dataTable')).every(n=>n.parameters.operation==='get'));});

test('lecture unique du marqueur malgré plusieurs événements',()=>{const w=load(names[2]);assert.equal(w.nodes.find(n=>n.name==='Read sync state').executeOnce,true);const h=load('MAT-06-health.json');assert.equal(h.nodes.find(n=>n.name==='Read sync').executeOnce,true);assert.equal(h.nodes.find(n=>n.name==='Read journal').executeOnce,true)});

test('workflow de secours sans webhook public, verrou métier et écriture vérifiée',()=>{const w=load('MAT-05-create-member.json');assert(!w.nodes.some(n=>n.type.endsWith('.webhook')));assert.equal(w.connections['Confirm account write'].main[0][0].node,'Release write lock');assert.equal(w.nodes.find(n=>n.name==='Acquire write lock').parameters.filters.conditions.find(c=>c.keyName==='scope').keyValue,'write')});
