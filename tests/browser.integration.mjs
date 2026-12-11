import {test} from 'node:test';import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('Chromium mobile : connexion, stock, réponse perdue, récupération après rechargement',async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4173')).ok)break}catch{}await delay(200)}
  browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true});
  const requests=[],id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),a=id(1),l=id(2);
  let stock=4,committed='',first=true;
  const snapshot=()=>({locations:[{id:l,name:'Local test'},{id:id(4),name:'Stock secondaire'}],articles:[{id:a,name:'Table test',category:'Logistique',variant:'Pliante',unit:'unité',kind:'equipment',stocks:{[l]:stock},owner:'Collectif',threshold:0,stock,archived:false},{id:id(3),name:'Archive test',category:'Logistique',variant:'',unit:'unité',kind:'equipment',stocks:{},owner:'Collectif',threshold:0,stock:0,archived:true}],loans:[],kits:[{id:id(5),name:'Kit de test',available:Math.floor(stock/2),components:[{articleId:a,quantity:2}]}],history:[],member:{id:'test',role:'admin'},apiVersion:2,writeEnabled:true});
  const headers={'access-control-allow-origin':'http://127.0.0.1:4173','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type, authorization','content-type':'application/json','cache-control':'no-store'};
  await page.route('https://example.invalid/**',async route=>{
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   const c=route.request().postDataJSON();requests.push(c);
   const send=(data,status=200)=>route.fulfill({status,headers,body:JSON.stringify(data)});
   if(c.action==='login')return send({ok:true,data:{token:'a'.repeat(64),expiresAt:new Date(Date.now()+7*86400000).toISOString()}});
   if(c.action==='snapshot')return send({ok:true,data:snapshot()});
   if(c.action==='in'){if(first){first=false;stock+=c.quantity;committed=c.requestId;return route.abort('failed')}return send({ok:false,error:'Verrou occupé'},423)}
   if(c.action==='resolve_pending'){assert.equal(c.requestId,committed);return send({ok:true,data:{...snapshot(),resolution:'accepted'}})}
   if(c.action==='logout')return send({ok:true,data:{revoked:true}});
   return send({ok:false,error:'Action inattendue'},400);
  });
  const login=async()=>{await page.locator('input[autocomplete="username"]').fill('test');await page.locator('input[autocomplete="current-password"]').fill('MotDePasseFictif123');await page.getByRole('button',{name:'Se connecter'}).click();await page.getByRole('heading',{name:'Tableau de bord'}).waitFor();await page.getByRole('tab',{name:'Stock',exact:true}).click();await page.getByRole('heading',{name:'Inventaire'}).waitFor()};
  await page.goto('http://127.0.0.1:4173');await login();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.equal(await page.getByText('Table test',{exact:true}).count(),1);
  assert.equal(await page.getByText('Archive test',{exact:true}).count(),0);
  await page.getByText('Inclure les références archivées',{exact:true}).click();
  await page.getByText('Archive test',{exact:true}).waitFor();
  await page.getByText('Inclure les références archivées',{exact:true}).click();
  await page.getByRole('tab',{name:'Kits',exact:true}).click();
  await page.getByRole('heading',{name:'Kit de test'}).waitFor();
  await page.getByText('2 kits réalisables',{exact:true}).first().waitFor();
  await page.getByText('Limitant',{exact:true}).waitFor();
  await page.getByText('Composition virtuelle :', {exact:false}).waitFor();
  await page.getByLabel('Stock à consulter').click();
  await page.getByRole('option',{name:'Stock secondaire',exact:true}).click();
  await page.getByText('Manque 2 unité',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert(requests.every(c=>['login','snapshot'].includes(c.action)));
  await page.getByRole('tab',{name:'Stock',exact:true}).click();
  await page.getByRole('button',{name:'Mouvement',exact:true}).click();
  await page.getByRole('button',{name:'Valider',exact:true}).click();
  await page.getByRole('button',{name:'Réessayer',exact:true}).waitFor();
  await page.getByRole('button',{name:'Réessayer',exact:true}).click();
  await page.getByText('Verrou occupé',{exact:true}).waitFor();
  assert.equal(requests.filter(c=>c.action==='in').length,2);
  assert(requests.filter(c=>c.action==='in').every(c=>c.requestId===committed));
  assert.equal(await page.evaluate(()=>localStorage.getItem('um.session.v1')),null);
  await page.reload();await login();
  await page.getByRole('button',{name:'Vérifier / annuler'}).click();
  await page.getByText('L’opération avait bien été enregistrée.',{exact:true}).waitFor();
  assert.equal(stock,5);assert.equal(await page.evaluate(()=>sessionStorage.getItem('useful-material.pending-id.v2:test')),null);
  await page.getByRole('button',{name:'Déconnexion'}).click();
  await page.getByRole('heading',{name:'Espace matériel'}).waitFor();
  assert.equal(await page.getByText('Table test',{exact:true}).count(),0);
 }finally{if(browser)await browser.close();server.kill()}
});
