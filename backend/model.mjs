function model(){
 const fail=(m)=>{throw new Error(m)};
 const str=(v,max=120,required=false)=>{if(typeof v!=='string')fail('Texte invalide');const t=v.trim();if(t.length>max||(required&&!t))fail('Champ texte invalide');return t};
 const num=(v,zero=false)=>{if(typeof v!=='number'||!Number.isFinite(v)||v>(1e7)||v<(zero?0:0.000001))fail('Quantité invalide');return Math.round(v*1e6)/1e6};
 const uuid=(v)=>{if(typeof v!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v))fail('Identifiant invalide');return v.toLowerCase()};
 const round=v=>Math.round(v*1e6)/1e6;
 const integerUnit=a=>a.kind==='equipment'||/^(unit[eé]s?|exemplaires?|pi[eè]ces?)$/i.test(a.unit.trim());
 const checkQuantity=(a,q)=>{if(integerUnit(a)&&!Number.isInteger(q))fail('Quantité entière requise pour cette unité');};
 const key=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 function legacyApply(s,e){
  const c=e.command; const action=c.action;
  if(action==='location_save'){
   if(e.role!=='admin')fail('Emplacement réservé aux administrateurs');
   const l=c.location||{},id=uuid(l.id),name=str(l.name,100,true);
   if([...s.locations.values()].some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()))fail('Nom d’emplacement déjà utilisé');
   s.locations.set(id,{id,name});return {locationId:id,note:name};
  }
  if(action==='article_save'){
   const a=c.article||{},id=uuid(a.id),old=s.articles.get(id);
   if(e.role!=='admin'&&(old||a.archived))fail('Modification réservée aux administrateurs');
   if(a.kind!=='consumable'&&a.kind!=='equipment')fail('Type invalide');
   if(typeof a.archived!=='boolean')fail('Statut invalide');
   if(old&&(old.kind!==a.kind||old.unit!==a.unit)&&(old.stock>0||[...s.loans.values()].some(l=>l.articleId===id&&l.remaining>0)))fail('Changement de type ou unité impossible avec un stock ou prêt actif');
   if(a.archived&&((old?.stock||0)>0||[...s.loans.values()].some(l=>l.articleId===id&&l.remaining>0)||[...s.kits.values()].some(k=>!k.archived&&k.components.some(x=>x.articleId===id))))fail('Référence encore utilisée');
   const next={id,name:str(a.name,120,true),category:str(a.category,80,true),variant:str(a.variant||'',120),unit:str(a.unit,30,true),kind:a.kind,owner:str(a.owner||'',80),threshold:num(a.threshold,true),stock:old?.stock||0,stocks:old?.stocks||{},archived:a.archived};
   checkQuantity(next,next.threshold);
   const fields=['name','category','variant','unit','owner','kind'];
   if(!next.archived&&[...s.articles.values()].some(x=>x.id!==id&&!x.archived&&fields.every(k=>key(x[k])===key(next[k]))))fail('Une référence identique existe déjà');
   s.articles.set(id,next);return {articleId:id,note:next.archived?'Référence archivée':old?'Référence modifiée':'Référence créée'};
  }
  if(action==='kit_save'){
   if(e.role!=='admin')fail('Accès réservé aux administrateurs');const k=c.kit||{},id=uuid(k.id);
   if(!Array.isArray(k.components)||k.components.length<1||k.components.length>50)fail('Composition invalide');
   const seen=new Set(),components=k.components.map(x=>{const articleId=uuid(x.articleId);if(!s.articles.has(articleId)||s.articles.get(articleId).archived||seen.has(articleId))fail('Composant absent ou en double');seen.add(articleId);const quantity=num(x.quantity);checkQuantity(s.articles.get(articleId),quantity);return {articleId,quantity}});
   const name=str(k.name,120,true);s.kits.set(id,{id,name,components});return {note:name};
  }
  if(!['in','out','loan_in','loan_out','return','adjust','transfer'].includes(action))fail('Action inconnue');
  const id=uuid(c.articleId),a=s.articles.get(id);if(!a||a.archived)fail('Référence inexistante ou archivée');
  const q=num(c.quantity,action==='adjust'), note=str(c.note||'',300);
  checkQuantity(a,q);
  const locationId=uuid(c.locationId);if(!s.locations.has(locationId))fail('Emplacement inconnu');
  const current=a.stocks[locationId]||0;
  if(action==='transfer'){
   const to=uuid(c.toLocationId);if(to===locationId||!s.locations.has(to))fail('Destination invalide');
   if(q>current)fail('Stock insuffisant à cet emplacement');
   a.stocks[locationId]=round(current-q);a.stocks[to]=round((a.stocks[to]||0)+q);
   return {articleId:id,quantity:q,note,locationId,toLocationId:to,delta:0};
  }
  let delta=0,loan=null,close=null;
  if(action==='in')delta=q;
  if(action==='out')delta=-q;
  if(action==='adjust'){if(e.role!=='admin')fail('Correction réservée aux administrateurs');if(!note)fail('Motif de correction obligatoire');delta=q-current}
  if(action==='loan_in'||action==='loan_out'){
   if(a.kind!=='equipment')fail('Prêt réservé aux équipements');
   const due=str(c.due||'',10);if(due&&(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))fail('Date invalide');
   loan={id:e.id,articleId:id,direction:action==='loan_out'?'out':'in',person:str(c.person,80,true),due,remaining:q,quantity:q,note,locationId};delta=action==='loan_out'?-q:q;
  }
  if(action==='return'){const l=s.loans.get(uuid(c.loanId));if(!l||l.articleId!==id||q>l.remaining)fail('Restitution supérieure au prêt restant ou prêt inconnu');close={...l,remaining:round(l.remaining-q)};delta=l.direction==='out'?q:-q}
  if(round(current+delta)<0||round(a.stock+delta)>1e7)fail('Stock insuffisant à cet emplacement ou hors limites');
  a.stocks[locationId]=round(current+delta);a.stock=round(a.stock+delta);if(loan)s.loans.set(loan.id,loan);if(close)s.loans.set(close.id,close);
  return {articleId:id,quantity:q,note,locationId,delta};
 }

 // Preserve V1 replay. Never guess the provenance of outstanding historical loans.

 const initialOptions=()=>new Map([
 ...['Tracts','Affiches','Autocollants','Collage','Logistique','Sonorisation','Signalétique','Électricité','Autres'].map(name=>['category:'+name,{kind:'category',name,active:true,integer:false,revision:'default'}]),
 ...['unité','exemplaire','pièce','paquet','boîte','rouleau','litre','kilogramme','mètre'].map(name=>['unit:'+name,{kind:'unit',name,active:true,integer:!['litre','kilogramme','mètre'].includes(name),revision:'default'}])
 ]);
 const option=(s,kind,name)=>s.options.get(kind+':'+name);
 const v2Quantity=(s,a,q)=>{checkQuantity(a,q);if(option(s,'unit',a.unit)?.integer&&!Number.isInteger(q))fail('Quantité entière requise pour cette unité')};
 function trackLegacyOptions(s,e){
  if(e.command.action!=='article_save')return;
  const a=s.articles.get(uuid(e.command.article.id));if(!a)return;
  for(const kind of ['category','unit']){const name=a[kind];if(!option(s,kind,name))s.options.set(kind+':'+name,{kind,name,active:true,integer:kind==='unit'&&integerUnit({...a,kind:'consumable'}),revision:e.id})}
 }

 const copy=v=>JSON.parse(JSON.stringify(v));
 const cloneMap=m=>new Map([...m].map(([k,v])=>[k,copy(v)]));
 const incoming=(s,id)=>[...s.loans.values()].filter(l=>l.articleId===id&&l.direction==='in'&&l.remaining>0);
 const unresolved=(s,id)=>incoming(s,id).some(l=>!l.borrowedStocks);
 const borrowedAt=(s,id,loc)=>round(incoming(s,id).reduce((n,l)=>n+(l.borrowedStocks?.[loc]||0),0));
 const ownAt=(s,a,loc)=>round((a.stocks[loc]||0)-borrowedAt(s,a.id,loc));
 const checkRevision=(expected,current)=>{if(typeof expected!=='string'||expected!==current)fail('REVISION_CONFLICT')};
 function annotate(s,e,h){
  if(h.articleId){const a=s.articles.get(h.articleId);if(a)a.revision=e.id}
  if(e.command.action==='location_save'){const l=s.locations.get(uuid(e.command.location.id));if(l)l.revision=e.id}
  if(e.command.action==='kit_save'){const k=s.kits.get(uuid(e.command.kit.id));if(k)k.revision=e.id}
  if(['loan_in','loan_out'].includes(e.command.action)){const l=s.loans.get(e.id);if(l){l.startedAt=e.at;l.conditionStart=e.command.condition||null;l.revision=e.id;l.returns=[]}}
  if(e.command.action==='return'){const l=s.loans.get(uuid(e.command.loanId));if(l){l.returns=[...(l.returns||[]),{at:e.at,quantity:e.command.quantity,locationId:e.command.locationId,condition:e.command.condition||null,note:e.command.note||''}];l.revision=e.id;if(!l.remaining)l.closedAt=e.at}}
 }
 function apply(s,e){
  if(e.v===undefined||e.v===1){const h=legacyApply(s,e);annotate(s,e,h);trackLegacyOptions(s,e);return h}
  if(e.v!==2)fail('Version événement inconnue');
  const c=e.command,action=c.action;
  // Validate on disposable copies: rejected V2 events cannot partially mutate state.
  const t={...s,articles:cloneMap(s.articles),loans:cloneMap(s.loans),kits:cloneMap(s.kits),locations:cloneMap(s.locations),options:cloneMap(s.options)};
  let h;
  if(action==='sync_request'){
   if(e.role!=='admin')fail('Accès réservé aux administrateurs');h={note:'Synchronisation demandée',delta:0};
  }else if(action==='catalog_option'){
   if(e.role!=='admin')fail('Accès réservé aux administrateurs');const o=c.option||{},kind=o.kind;
   if(!['category','unit'].includes(kind)||typeof o.active!=='boolean'||typeof o.integer!=='boolean')fail('Référentiel invalide');
   const name=str(o.name,kind==='unit'?30:80,true),keyName=kind+':'+name,old=t.options.get(keyName);
   if(old)checkRevision(c.expectedRevision,old.revision);
   if(!old&&[...t.options.values()].some(x=>x.kind===kind&&key(x.name)===key(name)))fail('Valeur identique déjà existante');
   const used=[...t.articles.values()].some(a=>!a.archived&&a[kind]===name);
   if(used&&(!o.active||kind==='unit'&&old&&old.integer!==o.integer))fail('Valeur encore utilisée par une référence active');
   t.options.set(keyName,{kind,name,active:o.active,integer:kind==='unit'&&o.integer,revision:e.id});h={note:name};
  }else if(action==='kit_archive'){
   if(e.role!=='admin')fail('Accès réservé aux administrateurs');const k=t.kits.get(uuid(c.kitId));if(!k||typeof c.archived!=='boolean')fail('Kit inconnu');
   checkRevision(c.expectedRevision,k.revision);if(!c.archived&&k.components.some(x=>!t.articles.has(x.articleId)||t.articles.get(x.articleId).archived))fail('Composant archivé');
   k.archived=c.archived;k.revision=e.id;h={note:k.name};
  }else if(action==='reconcile_borrowed'){
   if(e.role!=='admin')fail('Accès réservé aux administrateurs');
   const a=t.articles.get(uuid(c.articleId));if(!a)fail('Référence inconnue');
   checkRevision(c.expectedRevision,a.revision);
   const loan=t.loans.get(uuid(c.loanId));if(!loan||loan.articleId!==a.id||loan.direction!=='in'||loan.remaining<=0||loan.borrowedStocks)fail('Emprunt non rapprochable');
   if(!c.allocations||typeof c.allocations!=='object'||Array.isArray(c.allocations))fail('Répartition invalide');
   const allocations={};let sum=0;
   for(const [loc,value] of Object.entries(c.allocations)){if(uuid(loc)!==loc||!t.locations.has(loc))fail('Emplacement inconnu');const q=num(value,true);checkQuantity(a,q);if(q>ownAt(t,a,loc))fail('Quantité à rapprocher supérieure au stock physique');allocations[loc]=q;sum=round(sum+q)}
   if(sum!==loan.remaining)fail('Répartition différente de la quantité à restituer');
   loan.borrowedStocks=allocations;loan.revision=e.id;h={articleId:a.id,note:'Rapprochement de provenance',quantity:sum,delta:0};
  }else if(action==='article_save'){
   const a=t.articles.get(uuid(c.article?.id));if(a){checkRevision(c.expectedRevision,a.revision);if((a.kind!==c.article.kind||a.unit!==c.article.unit)&&[...t.kits.values()].some(k=>!k.archived&&k.components.some(x=>x.articleId===a.id)))fail('Référence utilisée dans un kit')}
   const category=option(t,'category',str(c.article.category,80,true)),unit=option(t,'unit',str(c.article.unit,30,true));
   if(!category?.active||!unit?.active)fail('Catégorie ou unité inactive : sélectionner une valeur du référentiel');
   h=legacyApply(t,e);const next=t.articles.get(uuid(c.article.id));v2Quantity(t,next,next.threshold);
   if(c.initialStock!==undefined){const q=num(c.initialStock,true);if(a&&q>0)fail('Stock initial réservé aux nouvelles références');v2Quantity(t,next,q);if(q>0){const loc=uuid(c.initialLocationId);if(!t.locations.has(loc))fail('Emplacement initial inconnu');const result=legacyApply(t,{...e,command:{action:'in',articleId:next.id,locationId:loc,quantity:q,note:'Stock initial'}});Object.assign(h,result,{note:'Référence créée avec stock initial',before:0,after:q})}}
  }else if(action==='location_save'||action==='kit_save'){
   const obj=action==='location_save'?t.locations.get(uuid(c.location?.id)):t.kits.get(uuid(c.kit?.id));if(obj)checkRevision(c.expectedRevision,obj.revision);
   h=legacyApply(t,e);if(action==='kit_save'){const k=t.kits.get(uuid(c.kit.id));k.archived=obj?.archived||false;for(const x of k.components)v2Quantity(t,t.articles.get(x.articleId),x.quantity)}
  }else{
   const a=t.articles.get(uuid(c.articleId));if(!a)fail('Référence inconnue');
   if(unresolved(t,a.id)&&!(action==='adjust'&&e.role==='admin'))fail('Emprunt historique à rapprocher avant tout mouvement');
   const q=num(c.quantity,action==='adjust'),loc=uuid(c.locationId),current=a.stocks[loc]||0,own=ownAt(t,a,loc),borrowed=borrowedAt(t,a.id,loc);
   v2Quantity(t,a,q);if(own<0)fail('Stock emprunté incohérent');
   if(action==='adjust'){checkRevision(c.expectedRevision,a.revision);if(q<borrowed)fail('Correction inférieure au matériel à restituer')}
   if(['out','loan_out'].includes(action)&&q>own)fail('Stock propre insuffisant : matériel emprunté protégé');
   let movedLoan=null;
   if(action==='transfer'){
    if(c.loanId){movedLoan=t.loans.get(uuid(c.loanId));if(!movedLoan||movedLoan.direction!=='in'||movedLoan.articleId!==a.id||q>(movedLoan.borrowedStocks?.[loc]||0))fail('Quantité empruntée insuffisante à cet emplacement')}
    else if(q>own)fail('Stock propre insuffisant : sélectionner un emprunt pour le transfert');
   }
   if(['loan_in','loan_out','return'].includes(action)&&!['good','used','damaged','unknown'].includes(c.condition))fail('État du matériel requis');
   const returned=action==='return'?t.loans.get(uuid(c.loanId)):null;
   if(returned?.direction==='in'&&q>(returned.borrowedStocks?.[loc]||0))fail('Emprunt indisponible à cet emplacement');
   h=legacyApply(t,e);
   if(action==='loan_in')t.loans.get(e.id).borrowedStocks={[loc]:q};
   if(movedLoan){const to=uuid(c.toLocationId);movedLoan.borrowedStocks[loc]=round(movedLoan.borrowedStocks[loc]-q);movedLoan.borrowedStocks[to]=round((movedLoan.borrowedStocks[to]||0)+q);movedLoan.revision=e.id}
   if(returned?.direction==='in'){const l=t.loans.get(returned.id);l.borrowedStocks[loc]=round(l.borrowedStocks[loc]-q)}
   h.before=current;h.after=t.articles.get(a.id).stocks[loc]||0;
  }
  annotate(t,e,h);
  for(const name of ['articles','loans','kits','locations','options'])s[name]=t[name];
  return h;
 }

 function replay(rows){
  const s={articles:new Map(),loans:new Map(),kits:new Map(),locations:new Map(),history:[],seen:new Map(),options:initialOptions()};
  if(rows.some(r=>r&&r.id!==undefined&&typeof r.payload!=='string'))fail('Journal corrompu : contenu absent');
  const ordered=rows.filter(r=>r.payload!==undefined&&r.payload!==null).sort((a,b)=>Number(a.id)-Number(b.id));
  const rowIds=new Map();let seenV2=false;
  for(const row of ordered){
   const rowId=Number(row.id);if(!Number.isSafeInteger(rowId)||rowId<1)fail('Journal corrompu : identifiant de ligne invalide');if(rowIds.has(rowId)){if(rowIds.get(rowId)!==row.payload)fail('Journal corrompu : ligne contradictoire');continue}rowIds.set(rowId,row.payload);
   let e;try{e=JSON.parse(row.payload)}catch{fail('Journal corrompu : JSON invalide')}
   if(!e||!e.command||typeof e.command.action!=='string'||typeof e.actor!=='string'||!e.actor||!['admin','member'].includes(e.role)||!Number.isFinite(Date.parse(e.at)))fail('Journal corrompu : événement incomplet');
   if(e.v!==undefined&&e.v!==1&&e.v!==2)fail('Version événement inconnue');if(seenV2&&e.v!==2)fail('Événement V1 après migration V2 : ancien workflow encore actif');if(e.v===2)seenV2=true;e.id=uuid(e.id);const prior=s.seen.get(e.id);if(prior){if(prior.event.actor!==e.actor||prior.event.v!==e.v||JSON.stringify(prior.event.command)!==JSON.stringify(e.command))fail('Journal corrompu : demande contradictoire');continue;}
   const h={id:e.id,revision:rowId,action:e.command.action,actor:e.actor,at:e.at,accepted:false};
   if(e.command.action==='cancel_pending'){h.error='Demande annulée après réponse incertaine';h.cancelled=true}else{try{Object.assign(h,apply(s,e));h.accepted=true}catch(err){h.error=err.message}}
   s.history.push(h);s.seen.set(e.id,{event:e,result:h})
  }return s;
 }
 function snapshot(s,member,writeEnabled){
  return {locations:[...s.locations.values()],articles:[...s.articles.values()].map(a=>{const needsReconciliation=unresolved(s,a.id);const borrowedStocks=Object.fromEntries([...s.locations.keys()].map(loc=>[loc,borrowedAt(s,a.id,loc)]));const ownStocks=needsReconciliation?null:Object.fromEntries([...s.locations.keys()].map(loc=>[loc,ownAt(s,a,loc)]));return {...a,needsReconciliation,borrowedStocks,ownStocks}}),loans:[...s.loans.values()],kits:[...s.kits.values()].map(k=>({...k,available:Math.min(...k.components.map(c=>{const a=s.articles.get(c.articleId);return a&&!a.archived&&!unresolved(s,a.id)?Math.floor((a.stock+1e-9)/c.quantity):0}))})),history:s.history.slice(-200).reverse(),catalog:[...s.options.values()],apiVersion:2,member,writeEnabled};
 }
 return {apply,replay,snapshot,uuid};
}
export { model };
