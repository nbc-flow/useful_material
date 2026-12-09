import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
export default defineConfig(({command,mode})=>{
 const env=loadEnv(mode,'.','VITE_')
 const raw=(process.env.VITE_API_URL||env.VITE_API_URL||'').trim()
 let origin=''
 if(raw){const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('VITE_API_URL doit être une URL HTTPS sans identifiants, paramètres ni fragment');origin=u.origin}
 return {base:'./',plugins:[vue({template:{transformAssetUrls}}),quasar(),{name:'api-origin-csp',transformIndexHtml(html){if(command==='serve')return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/,'');return html.replace('__USEFUL_MATERIAL_API_ORIGIN__',origin)}}]}
})
