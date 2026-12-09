import {randomBytes,createHash} from 'node:crypto';
const key=randomBytes(32).toString('hex');
console.log('Clé à transmettre individuellement et hors du dépôt : '+key);
console.log('SHA-256 à renseigner dans mat_members.key_hash : '+createHash('sha256').update(key).digest('hex'));
