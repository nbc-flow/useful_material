import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8')
const model=read('backend/model.mjs').replace(/\nexport \{ model \};\s*$/,'')
const workbook=read('backend/workbook.mjs').replace(/\nexport \{ workbook \};\s*$/,'')
const history=read('backend/history.mjs').replace(/\nexport \{ historyPage \};\s*$/,'')
const accounts=read('backend/accounts.mjs').replace(/\nexport \{ accountService \};\s*$/,'')
const settings=read('backend/settings.mjs').replace(/\nexport \{ readSettings \};\s*$/,'')
for(const name of readdirSync(new URL('backend/workflow-templates/',root)).filter(n=>n.endsWith('.json')).sort()){
 const w=JSON.parse(read('backend/workflow-templates/'+name))
 for(const n of w.nodes.filter(n=>n.type.endsWith('.code')))n.parameters.jsCode=n.parameters.jsCode.replace('/* @MODEL@ */',()=>model).replace('/* @WORKBOOK@ */',()=>workbook).replace('/* @HISTORY@ */',()=>history).replace('/* @ACCOUNTS@ */',()=>accounts).replace('/* @SETTINGS@ */',()=>settings)
 const output=JSON.stringify(w,null,2)+'\n',path=new URL('n8n/'+name,root)
 if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==output)throw Error('Workflow non régénéré : '+name)}
 else writeFileSync(path,output)
}
