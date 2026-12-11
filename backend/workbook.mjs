function workbook(snapshot){
 const esc=value=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships',ct='http://schemas.openxmlformats.org/package/2006/content-types';
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const byLoc=new Map(snapshot.locations.map(l=>[l.id,l.name])),byArt=new Map(snapshot.articles.map(a=>[a.id,[a.name,a.variant].filter(Boolean).join(' — ')]));
 const loc=id=>byLoc.get(id)||id||'',art=id=>byArt.get(id)||id||'';
 const sheets=[];
 const add=(name,headers,rows,widths)=>sheets.push({name,headers,rows,widths});
 add('Tableau de bord',['Indicateur','Valeur'],[['Actualisation UTC',new Date().toISOString()],['Références actives',snapshot.articles.filter(a=>!a.archived).length],['Stocks faibles',snapshot.articles.filter(a=>!a.archived&&a.stock<=a.threshold).length],['Prêts ouverts',snapshot.loans.filter(l=>l.remaining>0).length],['Emprunts actifs',snapshot.loans.filter(l=>l.direction==='in'&&l.remaining>0).length],['Références à rapprocher',snapshot.articles.filter(a=>a.needsReconciliation).length],['Emplacements',snapshot.locations.length],['Kits',snapshot.kits.length],['Source','n8n Data Tables — consultation, ne pas modifier']],[38,72]);
 add('Inventaire',['Référence','Article','Catégorie','Variante','Type','Unité','Propriétaire','Total disponible','Seuil','Archivé',...snapshot.locations.map(l=>'Lieu : '+l.name),'Stock propre','Stock emprunté attribué','Provenance à vérifier'],snapshot.articles.map(a=>[a.id,a.name,a.category,a.variant,a.kind,a.unit,a.owner,a.stock,a.threshold,a.archived?'Oui':'Non',...snapshot.locations.map(l=>a.stocks[l.id]||0),a.ownStocks?Object.values(a.ownStocks).reduce((x,y)=>x+y,0):'Non renseigné',a.borrowedStocks?Object.values(a.borrowedStocks).reduce((x,y)=>x+y,0):'Non renseigné',a.needsReconciliation?'Oui':'Non']),[38,30,22,25,17,14,25,18,14,14,...snapshot.locations.map(()=>24),20,26,24]);
 add('Mouvements',['Date UTC','ID','Action','Article','Quantité','Départ / lieu','Destination','Auteur','Note','Statut','Stock lieu avant','Stock lieu après'],snapshot.history.map(h=>[h.at,h.id,h.action,art(h.articleId),h.quantity??'',loc(h.locationId),loc(h.toLocationId),h.actor,h.note||'',h.accepted?'Accepté':h.error||'Rejeté',h.before??'',h.after??'']),[28,38,20,30,16,25,25,22,45,30,18,18]);
 add('Prêts',['ID','Article','Type','Personne','Quantité','Restant','Échéance','Emplacement initial','Note','Début UTC','Clôture UTC','État au départ','Emprunt par lieu','Restitutions'],snapshot.loans.map(l=>[l.id,art(l.articleId),l.direction==='out'?'Prêt':'Emprunt',l.person,l.quantity,l.remaining,l.due,loc(l.locationId),l.note,l.startedAt||'',l.closedAt||'',({good:'Bon état',used:'Usagé',damaged:'Endommagé',unknown:'Non renseigné'})[l.conditionStart]||'Non renseigné',l.borrowedStocks?Object.entries(l.borrowedStocks).filter(([,q])=>q>0).map(([id,q])=>loc(id)+': '+q).join('; '):'',(l.returns||[]).map(r=>r.at+' · '+r.quantity+' · '+loc(r.locationId)+' · '+(({good:'Bon état',used:'Usagé',damaged:'Endommagé',unknown:'Non renseigné'})[r.condition]||'Non renseigné')).join('; ')]),[38,30,16,25,14,14,18,27,45,28,28,20,40,55]);
 add('Kits',['Kit','Composant','Quantité requise','Kits réalisables (global)','Modèle archivé'],snapshot.kits.flatMap(k=>k.components.map(c=>[k.name,art(c.articleId),c.quantity,k.available,k.archived?'Oui':'Non'])),[30,30,24,28,20]);
 add('Emplacements',['Identifiant','Nom'],snapshot.locations.map(l=>[l.id,l.name]),[38,40]);
 const col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
 const files={};
 files['[Content_Types].xml']=xml+`<Types xmlns="${ct}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
 files['_rels/.rels']=xml+`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
 files['xl/workbook.xml']=xml+`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${esc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`;
 files['xl/_rels/workbook.xml.rels']=xml+`<Relationships xmlns="${pkg}">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${rel}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`;
 files['xl/styles.xml']=xml+`<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC51E3A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF4F0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 for(let i=0;i<sheets.length;i++){
  const s=sheets[i],data=[s.headers,...s.rows];
  if(s.headers.length>16384||data.length>1048576)throw Error('Classeur hors limites Excel');
  const end=col(s.headers.length-1)+data.length;
  const rows=data.map((row,j)=>`<row r="${j+1}"${j===0?' ht="28" customHeight="1"':''}>${row.map((v,k)=>{
   const p=col(k)+(j+1),style=j===0?1:j%2===1?2:0;
   return typeof v==='number'&&Number.isFinite(v)?`<c r="${p}" s="${style}" t="n"><v>${v}</v></c>`:`<c r="${p}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(String(v??'').slice(0,32767))}</t></is></c>`;
  }).join('')}</row>`).join('');
  files[`xl/worksheets/sheet${i+1}.xml`]=xml+`<worksheet xmlns="${ns}"><dimension ref="A1:${end}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${s.headers.map((_,j)=>`<col min="${j+1}" max="${j+1}" width="${s.widths[j]||20}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`;
 }
 // ZIP stored method (0), CRC32, local and central records, UTF-8 filenames.
 const table=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 const crc=b=>{let c=0xffffffff;for(const x of b)c=(c>>>8)^table[(c^x)&255];return(c^0xffffffff)>>>0};
 const local=[],central=[];let offset=0,centralSize=0;
 for(const [name,value] of Object.entries(files)){
  const n=Buffer.from(name,'utf8'),d=Buffer.from(value,'utf8'),checksum=crc(d);
  const a=Buffer.alloc(30);a.writeUInt32LE(0x04034b50,0);a.writeUInt16LE(20,4);a.writeUInt16LE(0x800,6);a.writeUInt16LE(33,12);a.writeUInt32LE(checksum,14);a.writeUInt32LE(d.length,18);a.writeUInt32LE(d.length,22);a.writeUInt16LE(n.length,26);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(33,14);c.writeUInt32LE(checksum,16);c.writeUInt32LE(d.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
  local.push(a,n,d);central.push(c,n);offset+=a.length+n.length+d.length;centralSize+=c.length+n.length;
 }
 const end=Buffer.alloc(22),count=Object.keys(files).length;end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(count,8);end.writeUInt16LE(count,10);end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,...central,end]);
}
export { workbook };
