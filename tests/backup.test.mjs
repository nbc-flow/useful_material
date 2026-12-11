import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {verifyBackup} from '../scripts/verify-backup.mjs'
test('contrôle d’une sauvegarde fictive et détection du verrou occupé',()=>{
 const dir=mkdtempSync(join(tmpdir(),'um-backup-'))
 const data={mat_members:[{id:1,username:'admin',member_id:'a',role:'admin',enabled:true,salt:'a'.repeat(32),password_hash:'a'.repeat(64),auth_version:'version'}],mat_sessions:[],mat_journal:[],mat_control:[{scope:'write',owner:'FREE',acquired_at:''},{scope:'sync',owner:'FREE',acquired_at:''}],mat_login_attempts:[],mat_sync:[{scope:'inventory',revision:-1,synced_at:''}],mat_settings:[{scope:'app',write_enabled:false,sync_enabled:false,drive_id:'',directory_id:'',max_write_age_ms:60000,max_sync_age_ms:180000,max_lag_ms:900000}]}
 try{for(const [name,rows] of Object.entries(data))writeFileSync(join(dir,name+'.json'),JSON.stringify(rows));const report=verifyBackup(dir);assert.equal(report.ok,true);assert.equal(Object.keys(report.tables).length,7);assert(!JSON.stringify(report).includes('password_hash'));data.mat_control[0].owner='execution:42';writeFileSync(join(dir,'mat_control.json'),JSON.stringify(data.mat_control));assert.equal(verifyBackup(dir).issues.includes('lock-write-not-quiescent'),true)}
 finally{rmSync(dir,{recursive:true,force:true})}
})
