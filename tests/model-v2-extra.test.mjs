import {test} from 'node:test'
import assert from 'node:assert/strict'
import {model} from '../backend/model.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),a=id(1),l=id(2)
const row=(n,command,v=2)=>({id:n,payload:JSON.stringify({id:id(n+100),actor:'test',role:'admin',at:'2026-01-01T00:00:00Z',command,...(v?{v}:{})})})
const art={id:a,name:'Table',category:'Logistique',unit:'unité',kind:'equipment',threshold:0,archived:false}
const base=[row(1,{action:'location_save',location:{id:l,name:'A'}},0)]
test('stock initial atomique et rejet emplacement invalide',()=>{const bad=model().replay([...base,row(2,{action:'article_save',article:art,initialStock:3,initialLocationId:id(9)})]);assert.equal(bad.articles.size,0);const good=model().replay([...base,row(2,{action:'article_save',article:art,initialStock:3,initialLocationId:l})]);assert.equal(good.articles.get(a).stock,3)})
test('référentiel contrôlé, ajout admin et blocage de l’ancien writer',()=>{const opt=row(2,{action:'catalog_option',option:{kind:'category',name:'Outils',active:true,integer:false}});const article=row(3,{action:'article_save',article:{...art,category:'Outils'}});assert.equal(model().replay([...base,opt,article]).articles.get(a).category,'Outils');assert.throws(()=>model().replay([...base,opt,row(3,{action:'article_save',article:art},0)]),/V1 après migration/)})
