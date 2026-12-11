function readSettings(rows){
 const matches=rows.filter(r=>r.scope==='app');if(matches.length!==1)throw Error('mat_settings : exactement une ligne scope=app');
 const r=matches[0];
 if(typeof r.write_enabled!=='boolean'||typeof r.sync_enabled!=='boolean')throw Error('Paramètres booléens invalides');
 for(const k of ['max_write_age_ms','max_sync_age_ms','max_lag_ms'])if(!Number.isSafeInteger(r[k])||r[k]<1000||r[k]>86400000)throw Error('Seuil invalide : '+k);
 const driveId=String(r.drive_id??''),directoryId=String(r.directory_id??'');
 if(r.sync_enabled&&(!/^\d+$/.test(driveId)||!/^\d+$/.test(directoryId)))throw Error('Destination kDrive invalide');
 return {writeEnabled:r.write_enabled,syncEnabled:r.sync_enabled,driveId,directoryId,maxWriteAgeMs:r.max_write_age_ms,maxSyncAgeMs:r.max_sync_age_ms,maxLagMs:r.max_lag_ms}
}
export { readSettings };
