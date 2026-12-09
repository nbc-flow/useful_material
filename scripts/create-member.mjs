import {randomBytes,randomUUID,scryptSync} from 'node:crypto';
const [username,member_id,role]=process.argv.slice(2);
if(!/^[a-z0-9._-]{3,48}$/.test(username||'')||!member_id||!['admin','member'].includes(role)){console.error('Usage: node scripts/create-member.mjs <username> <member_id> <admin|member>');process.exit(1)}
const password=randomBytes(18).toString('base64url'),salt=randomBytes(16),password_hash=scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:128*1024*1024}).toString('hex');
console.log(JSON.stringify({username,member_id,role,salt:salt.toString('hex'),password_hash,auth_version:randomUUID(),enabled:true},null,2));
console.error('Mot de passe initial (transmettre individuellement, ne pas conserver dans GitHub): '+password);
