import {test} from 'node:test'
import assert from 'node:assert/strict'
import {model} from '../backend/model.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),a=id(1),l=id(2),b=id(3)
const row=(n,command,v=2)=>({id:n,payload:JSON.stringify({id:id(n+100),actor:'test',role:'admin',at:'2026-01-01T00:00:00Z',command,...(v?{v}:{})})})
const art={id:a,name:'Table',category:'Logistique',unit:'unité',kind:'equipment',threshold:0,archived:false}
const initial=[row(1,{action:'location_save',location:{id:l,name:'A'}},0),row(2,{action:'location_save',location:{id:b,name:'B'}},0),row(3,{action:'article_save',article:art},0)]
const mv=(n,action,quantity,extra={},v=2)=>row(n,{action,articleId:a,locationId:l,quantity,...extra},v)
const borrow=mv(4,'loan_in',2,{person:'A',condition:'good'})
test('protection des emprunts et transfert explicite par prêt',()=>{
 const s=model().replay([...initial,borrow,mv(5,'out',1),mv(6,'loan_out',1,{person:'B',condition:'good'}),mv(7,'transfer',1,{toLocationId:b,loanId:id(104)}),mv(8,'return',1,{loanId:id(104),locationId:b,condition:'good'})])
 assert.deepEqual(s.history.slice(3).map(h=>h.accepted),[true,false,false,true,true])
 assert.equal(s.articles.get(a).stock,1);assert.equal(s.loans.get(id(104)).remaining,1)
})
test('ancien emprunt non attribué : rapprochement explicite, sans réécriture',()=>{
 const old=mv(4,'loan_in',2,{person:'A'},0),s=model().replay([...initial,old,mv(5,'out',1)])
 assert.equal(s.articles.get(a).stock,2);assert.equal(s.history.at(-1).accepted,false)
 const snap=model().snapshot(s,{id:'x',role:'admin'},true);assert.equal(snap.articles[0].needsReconciliation,true)
 const next=model().replay([...initial,old,row(5,{action:'reconcile_borrowed',articleId:a,loanId:id(104),allocations:{[l]:2},expectedRevision:id(104)}),mv(6,'return',1,{loanId:id(104),condition:'good'})])
 assert.equal(next.articles.get(a).stock,1);assert.equal(next.loans.get(id(104)).remaining,1)
})
test('correction concurrente et changement unité de kit refusés',()=>{
 const s=model().replay([...initial,mv(4,'in',10),mv(5,'in',5),mv(6,'adjust',10,{note:'comptage',expectedRevision:id(104)})])
 assert.equal(s.articles.get(a).stock,15);assert.equal(s.history.at(-1).error,'REVISION_CONFLICT')
 const k=model().replay([...initial,row(4,{action:'kit_save',kit:{id:id(9),name:'Kit',components:[{articleId:a,quantity:1}]}}),row(5,{action:'article_save',article:{...art,unit:'kg'},expectedRevision:id(103)})])
 assert.equal(k.articles.get(a).unit,'unité');assert.equal(k.history.at(-1).accepted,false)
})
test('journal nul refusé mais table vide autorisée',()=>{assert.throws(()=>model().replay([{id:1,payload:null}]),/contenu absent/);assert.equal(model().replay([{}]).history.length,0)})
test('historique V1 conserve une sortie empruntée historiquement acceptée',()=>{const s=model().replay([...initial,mv(4,'loan_in',2,{person:'A'},0),mv(5,'out',2,{},0)]);assert.equal(s.articles.get(a).stock,0);assert.equal(s.history.at(-1).accepted,true)})

test('correction physique admin permet de rapprocher un emprunt historique manquant sans l’effacer',()=>{const old=mv(4,'loan_in',2,{person:'A'},0),out=mv(5,'out',2,{},0);const s=model().replay([...initial,old,out,mv(6,'adjust',2,{note:'Comptage physique vérifié',expectedRevision:id(105)}),row(7,{action:'reconcile_borrowed',articleId:a,loanId:id(104),allocations:{[l]:2},expectedRevision:id(106)})]);assert.equal(s.articles.get(a).stock,2);assert.equal(s.loans.get(id(104)).remaining,2);assert.equal(model().snapshot(s,{id:'x',role:'admin'},true).articles[0].needsReconciliation,false)});
