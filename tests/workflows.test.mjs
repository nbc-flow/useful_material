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
const names=['MAT-01-api.json','MAT-02-export.json','MAT-03-kdrive-upload.json','MAT-04-session-cleanup.json'];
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
 for(const file of names.slice(0,3)){const w=load(file);const conv=w.nodes.find(n=>n.name==='Convert workbook to file');assert.equal(conv.parameters.operation,'toBinary');assert.equal(conv.parameters.sourceProperty,'base64');for(const n of w.nodes.filter(n=>n.type.endsWith('.dataTable')&&n.parameters.operation==='get'&&n.parameters.dataTableId.value.includes('JOURNAL')))assert.equal(n.parameters.orderByColumn,'id')}
 const api=load(names[0]);assert.match(api.nodes.find(n=>n.name==='Login budget').parameters.query,/ON CONFLICT/);assert(api.connections['Upload uncertain?'].main[0].some(e=>e.node==='Uncertain upload response'));
});
test('classification prudente des uploads',async()=>{
 const api=load(names[0]),src=api.nodes.find(n=>n.name==='Sync result').parameters.jsCode;
 const fn=new AsyncFunction('$input','$',src);
 const run=async r=>(await fn({first:()=>({json:r})},()=>({first:()=>({json:{body:{data:{}}}})})))[0].json.body.data.syncStatus;
 assert.equal(await run({statusCode:200,body:{result:'success'}}),'ok');
 assert.equal(await run({statusCode:403,body:{result:'error'}}),'failed');
 assert.equal(await run({statusCode:500}),'uncertain');
 assert.equal(await run({error:'timeout'}),'uncertain');
});
