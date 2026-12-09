import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
const w=JSON.parse(readFileSync(new URL('../n8n/MAT-01-api.json',import.meta.url),'utf8')),sql=name=>w.nodes.find(n=>n.name===name).parameters.query;
const cmd=['-X','-v','ON_ERROR_STOP=1','-qAt'];
function psql(query){const r=spawnSync('psql',[...cmd,'-c',query],{encoding:'utf8'});assert.equal(r.status,0,r.stderr||String(r.error));return r.stdout.trim()}
function query(name,value){return "PREPARE q(text) AS "+sql(name)+"; EXECUTE q('"+value+"');"}
function concurrent(q){return new Promise((resolve,reject)=>{const p=spawn('psql',[...cmd,'-c',q]);let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.on('error',reject);p.on('close',code=>code===0?resolve(out.trim()):reject(Error(err)))})}
test('PostgreSQL réel : mutex exclusif, propriétaire et budget de connexion',async()=>{
 // Only run against the disposable CI database. Never use a production credential.
 if(process.env.UM_TEST_DB!=='1')throw Error('UM_TEST_DB=1 requis : base de test jetable uniquement');
 psql(readFileSync(new URL('../n8n/lock.sql',import.meta.url),'utf8'));
 psql('TRUNCATE useful_material_lock,useful_material_login_budget');
 const results=await Promise.all(['a','b','c','d'].map(x=>concurrent(query('Acquire write lock',x))));
 assert.equal(results.filter(x=>x==='t').length,1);const owner=['a','b','c','d'][results.indexOf('t')];
 assert.equal(psql(query('Release write lock','wrong')),'f');assert.equal(psql(query('Release write lock',owner)),'t');
 assert.equal(psql(query('Acquire write lock','next')),'t');assert.equal(psql(query('Release write lock','next')),'t');
 const login=await Promise.all(Array.from({length:8},()=>concurrent(query('Login budget','a'.repeat(64)))));
 assert.equal(login.filter(x=>x==='t').length,5);
 psql('TRUNCATE useful_material_login_budget');
 const global=await Promise.all(Array.from({length:35},(_,i)=>concurrent(query('Login budget',i.toString(16).padStart(64,'0')))));
 assert.equal(global.filter(x=>x==='t').length,30);
});
