import {test} from 'node:test'
import assert from 'node:assert/strict'
import {kitAvailability, kitCountLabel} from '../src/kit-availability.ts'

const locations=[{id:'a',name:'Local A'},{id:'b',name:'Local B'}]
const article=(id,stocks,extra={})=>({id,name:id,variant:'',category:'Test',kind:'equipment',unit:'unité',owner:'Collectif',threshold:0,archived:false,stock:Object.values(stocks).reduce((a,b)=>a+b,0),stocks,...extra})
const kit={id:'k',name:'Kit test',available:1,components:[{articleId:'rouleau',quantity:1},{articleId:'bac',quantity:1}]}
test('stock réparti : kit global disponible, aucun kit complet sur place',()=>{
 const s=kitAvailability(kit,[article('rouleau',{a:2}),article('bac',{b:1})],locations)
 assert.equal(s.global.count,1)
 assert.deepEqual(s.locations.map(l=>l.count),[0,0])
 assert.equal(s.global.rows.find(r=>r.articleId==='bac').limiting,true)
 assert.equal(s.locations[0].rows.find(r=>r.articleId==='bac').missing,1)
})
test('stock au même endroit et plusieurs unités nécessaires',()=>{
 const k={...kit,components:[{articleId:'rouleau',quantity:2},{articleId:'bac',quantity:1}]}
 const s=kitAvailability(k,[article('rouleau',{a:5,b:1}),article('bac',{a:3})],locations)
 assert.equal(s.global.count,3)
 assert.equal(s.locations[0].count,2)
 assert.equal(s.locations[1].count,0)
 assert(s.global.rows.every(r=>r.limiting))
})
test('quantités décimales et références indisponibles',()=>{
 const k={...kit,components:[{articleId:'colle',quantity:0.1},{articleId:'bac',quantity:1}]}
 const a=article('colle',{a:0.3},{unit:'kg',kind:'consumable'})
 assert.equal(kitAvailability(k,[a,article('bac',{a:4})],locations).global.count,3)
 for(const articles of [[a],[a,article('bac',{a:4},{archived:true})]]){
  const s=kitAvailability(k,articles,locations)
  assert.equal(s.global.count,0)
  assert.equal(s.global.rows[1].unavailable,true)
 }
})
test('libellés français et composition vide',()=>{
 assert.equal(kitCountLabel(0),'Aucun kit réalisable')
 assert.equal(kitCountLabel(1),'1 kit réalisable')
 assert.equal(kitCountLabel(2),'2 kits réalisables')
 assert.equal(kitAvailability({...kit,components:[]},[],locations).global.count,0)
})
