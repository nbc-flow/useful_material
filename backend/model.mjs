function model(){
 const fail=(m)=>{throw new Error(m)};
 const str=(v,max=120,required=false)=>{if(typeof v!=='string')fail('Texte invalide');const t=v.trim();if(t.length>max||(required&&!t))fail('Champ texte invalide');return t};
 const num=(v,zero=false)=>{if(typeof v!=='number'||!Number.isFinite(v)||v>(1e7)||v<(zero?0:0.000001))fail('Quantité invalide');return Math.round(v*1e6)/1e6};
 const uuid=(v)=>{if(typeof v!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v))fail('Identifiant invalide');return v.toLowerCase()};
 const round=v=>Math.round(v*1e6)/1e6;
 const integerUnit=a=>a.kind==='equipment'||/^(unit[eé]s?|exemplaires?|pi[eè]ces?)$/i.test(a.unit.trim());
 const checkQuantity=(a,q)=>{if(integerUnit(a)&&!Number.isInteger(q))fail('Quantité entière requise pour cette unité');};
 const key=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 function apply(s,e){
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
   if(a.archived&&((old?.stock||0)>0||[...s.loans.values()].some(l=>l.articleId===id&&l.remaining>0)||[...s.kits.values()].some(k=>k.components.some(x=>x.articleId===id))))fail('Référence encore utilisée');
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
 function replay(rows){
  const s={articles:new Map(),loans:new Map(),kits:new Map(),locations:new Map(),history:[],seen:new Map()};
  const ordered=rows.filter(r=>r.payload!==undefined&&r.payload!==null).sort((a,b)=>Number(a.id)-Number(b.id));
  const rowIds=new Map();
  for(const row of ordered){
   const rowId=Number(row.id);if(!Number.isSafeInteger(rowId)||rowId<1)fail('Journal corrompu : identifiant de ligne invalide');if(rowIds.has(rowId)){if(rowIds.get(rowId)!==row.payload)fail('Journal corrompu : ligne contradictoire');continue}rowIds.set(rowId,row.payload);
   let e;try{e=JSON.parse(row.payload)}catch{fail('Journal corrompu : JSON invalide')}
   if(!e||!e.command||typeof e.command.action!=='string'||typeof e.actor!=='string'||!e.actor||!['admin','member'].includes(e.role)||!Number.isFinite(Date.parse(e.at)))fail('Journal corrompu : événement incomplet');
   e.id=uuid(e.id);const prior=s.seen.get(e.id);if(prior){if(prior.event.actor!==e.actor||JSON.stringify(prior.event.command)!==JSON.stringify(e.command))fail('Journal corrompu : demande contradictoire');continue;}
   const h={id:e.id,action:e.command.action,actor:e.actor,at:e.at,accepted:false};
   if(e.command.action==='cancel_pending'){h.error='Demande annulée après réponse incertaine';h.cancelled=true}else{try{Object.assign(h,apply(s,e));h.accepted=true}catch(err){h.error=err.message}}
   s.history.push(h);s.seen.set(e.id,{event:e,result:h})
  }return s;
 }
 function snapshot(s,member,writeEnabled){
  return {locations:[...s.locations.values()],articles:[...s.articles.values()],loans:[...s.loans.values()],kits:[...s.kits.values()].map(k=>({...k,available:Math.min(...k.components.map(c=>{const a=s.articles.get(c.articleId);return a&&!a.archived?Math.floor((a.stock+1e-9)/c.quantity):0}))})),history:s.history.slice(-200).reverse(),member,writeEnabled};
 }
 return {apply,replay,snapshot,uuid};
}
export { model };
