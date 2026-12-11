function historyPage(s,c){
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const page=Number.isSafeInteger(c.page)&&c.page>0?c.page:1,size=[20,50,100].includes(c.pageSize)?c.pageSize:20;
 const date=v=>v===undefined||v===''||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
 if(!date(c.from)||!date(c.to)||c.from&&c.to&&c.from>c.to)throw Error('Période invalide');
 const q=norm(c.query).slice(0,200);
 const rows=s.history.filter(h=>{
  if(c.articleId&&h.articleId!==c.articleId||c.operation&&h.action!==c.operation||c.actor&&h.actor!==c.actor||c.locationId&&h.locationId!==c.locationId&&h.toLocationId!==c.locationId)return false;
  const day=h.at.slice(0,10);if(c.from&&day<c.from||c.to&&day>c.to)return false;
  const a=s.articles.get(h.articleId);return !q||norm([h.action,h.actor,h.note,a?.name,a?.variant].join(' ')).includes(q)
 }).slice().reverse();
 const pages=Math.max(1,Math.ceil(rows.length/size)),current=Math.min(page,pages);
 return {items:rows.slice((current-1)*size,current*size),page:current,pageSize:size,total:rows.length,pages}
}
export { historyPage };
