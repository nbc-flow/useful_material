import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readSettings} from '../backend/settings.mjs'
const row={scope:'app',write_enabled:false,sync_enabled:false,drive_id:'',directory_id:'',max_write_age_ms:60000,max_sync_age_ms:180000,max_lag_ms:900000}
test('paramètres uniques et échec fermé',()=>{assert.equal(readSettings([row]).writeEnabled,false);assert.throws(()=>readSettings([]));assert.throws(()=>readSettings([row,row]));assert.throws(()=>readSettings([{...row,sync_enabled:true}]));assert.equal(readSettings([{...row,sync_enabled:true,drive_id:'1',directory_id:'2'}]).syncEnabled,true)})
