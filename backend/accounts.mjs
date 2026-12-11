function accountService(crypto){
 const fields=['username','member_id','role','salt','password_hash','auth_version','enabled'];
 const policy={N:32768,r:8,p:3,maxmem:128*1024*1024};
 const fail=(status,error)=>({status,body:{ok:false,error},mutate:false});
 const ok=(record,initialPassword,op,id,expectedVersion)=>({status:200,body:{ok:true,data:{account:publicRow(record),...(initialPassword?{initialPassword}:{})}},record,mutate:true,op,id,expectedVersion});
 const publicRow=r=>({username:r.username,member_id:r.member_id,role:r.role,enabled:r.enabled,version:r.auth_version,updatedAt:r.updatedAt||null});
 const valid=r=>r&&typeof r.username==='string'&&/^[a-z0-9._-]{3,48}$/.test(r.username)&&typeof r.member_id==='string'&&r.member_id.length>0&&r.member_id.length<=80&&['admin','member'].includes(r.role)&&typeof r.enabled==='boolean'&&typeof r.auth_version==='string'&&r.auth_version.length>0&&/^[a-f0-9]{32}$/.test(r.salt||'')&&/^[a-f0-9]{64}$/.test(r.password_hash||'')&&Number.isSafeInteger(Number(r.id))&&Number(r.id)>0;
 const clean=r=>Object.fromEntries(fields.map(k=>[k,r[k]]));
 const validPassword=p=>typeof p==='string'&&p.length>=12&&Buffer.byteLength(p,'utf8')<=256;
 function hash(record,password){const salt=crypto.randomBytes(16);return {...record,salt:salt.toString('hex'),password_hash:crypto.scryptSync(password,salt,32,policy).toString('hex'),auth_version:crypto.randomUUID()}}
 function evaluate(rows,session,c,writeEnabled){
  if(rows.some(r=>!valid(r))||new Set(rows.map(r=>r.username)).size!==rows.length||new Set(rows.map(r=>r.member_id)).size!==rows.length)return fail(503,'Référentiel des comptes incohérent');
  const actor=rows.find(r=>r.username===session.username);
  if(!actor||!actor.enabled||actor.auth_version!==session.auth_version)return fail(401,'Session expirée ou accès révoqué');
  if(!writeEnabled)return fail(503,'Écritures désactivées');
  if(c.action==='change_password'){
   if(!validPassword(c.currentPassword)||!validPassword(c.newPassword)||c.currentPassword===c.newPassword)return fail(422,'Mot de passe invalide : 12 caractères minimum, différent du précédent');
   const actual=crypto.scryptSync(c.currentPassword,Buffer.from(actor.salt,'hex'),32,policy);
   if(!crypto.timingSafeEqual(actual,Buffer.from(actor.password_hash,'hex')))return fail(401,'Mot de passe actuel incorrect');
   return ok(hash(clean(actor),c.newPassword),null,'update',Number(actor.id),actor.auth_version);
  }
  if(actor.role!=='admin')return fail(403,'Accès réservé aux administrateurs');
  const username=typeof c.username==='string'?c.username.trim().toLowerCase():'';
  if(!/^[a-z0-9._-]{3,48}$/.test(username))return fail(422,'Identifiant invalide');
  const target=rows.find(r=>r.username===username);
  if(c.action==='user_create'){
   const member_id=typeof c.member_id==='string'?c.member_id.trim():'';
   if(!member_id||member_id.length>80||!['admin','member'].includes(c.role))return fail(422,'Compte invalide');
   if(target||rows.some(r=>r.member_id===member_id))return fail(409,'Identifiant déjà utilisé');
   const password=crypto.randomBytes(18).toString('base64url');
   return ok(hash({username,member_id,role:c.role,enabled:true},password),password,'insert',null,null);
  }
  if(!target)return fail(404,'Compte inconnu');
  if(typeof c.expectedVersion!=='string'||c.expectedVersion!==target.auth_version)return fail(409,'Compte modifié : actualisez la liste');
  let next={...clean(target),auth_version:crypto.randomUUID()},password=null;
  if(c.action==='user_update'){
   if(!['admin','member'].includes(c.role)||typeof c.enabled!=='boolean')return fail(422,'Rôle ou statut invalide');
   if(target.role==='admin'&&target.enabled&&(!c.enabled||c.role!=='admin')&&rows.filter(r=>r.role==='admin'&&r.enabled).length===1)return fail(409,'Le dernier administrateur doit rester actif');
   next={...next,role:c.role,enabled:c.enabled};
  }else if(c.action==='user_reset_password'){
   password=crypto.randomBytes(18).toString('base64url');next=hash(next,password);
  }else if(c.action!=='user_revoke_sessions')return fail(400,'Action inconnue');
  return ok(next,password,'update',Number(target.id),target.auth_version);
 }
 function verify(rows,result){
  if(rows.length!==1||!fields.every(k=>rows[0][k]===result.record[k]))throw Error('Écriture de compte non confirmée');
  return {status:result.status,body:result.body};
 }
 function manual(rows,c){
  if(rows.some(r=>!valid(r))||new Set(rows.map(r=>r.username)).size!==rows.length||new Set(rows.map(r=>r.member_id)).size!==rows.length)return fail(503,'Référentiel des comptes incohérent');
  const username=typeof c.username==='string'?c.username.trim().toLowerCase():'';
  if(!/^[a-z0-9._-]{3,48}$/.test(username))return fail(422,'Identifiant invalide');
  const target=rows.find(r=>r.username===username),password=crypto.randomBytes(18).toString('base64url');
  if(c.mode==='create'){
   const member_id=typeof c.member_id==='string'?c.member_id.trim():'';
   if(!member_id||member_id.length>80||!['admin','member'].includes(c.role))return fail(422,'Compte invalide');
   if(target||rows.some(r=>r.member_id===member_id))return fail(409,'Identifiant déjà utilisé');
   return ok(hash({username,member_id,role:c.role,enabled:true},password),password,'insert',null,null);
  }
  if(!target)return fail(404,'Compte inconnu');
  if(c.mode==='recover_admin'){
   if(target.role!=='admin'||rows.some(r=>r.role==='admin'&&r.enabled))return fail(409,'Récupération uniquement si aucun administrateur actif');
   return ok(hash({...clean(target),enabled:true},password),password,'update',Number(target.id),target.auth_version);
  }
  if(c.mode==='reset')return ok(hash(clean(target),password),password,'update',Number(target.id),target.auth_version);
  return fail(400,'Mode de secours inconnu');
 }
 return {evaluate,verify,publicRow,valid,manual}
}
export { accountService };
