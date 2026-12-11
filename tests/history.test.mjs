import {test} from 'node:test'
import assert from 'node:assert/strict'
import {historyPage} from '../backend/history.mjs'
test('historique paginé au-delà de 200 opérations et filtre accents',()=>{const s={articles:new Map([['a',{name:'Équipement'}]]),history:Array.from({length:250},(_,i)=>({id:String(i),articleId:'a',at:'2026-01-01T00:00:00Z',actor:i%2?'A':'B',action:'in'}))};const r=historyPage(s,{page:13,pageSize:20,query:'equipement'});assert.equal(r.total,250);assert.equal(r.items.length,10);assert.equal(r.items.at(-1).id,'0');assert.equal(historyPage(s,{actor:'A'}).total,125)})
