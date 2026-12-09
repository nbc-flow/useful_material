import { createApp } from 'vue'
import { Quasar, Notify } from 'quasar'
import fr from 'quasar/lang/fr'
import '@quasar/extras/material-icons/material-icons.css'
import 'quasar/src/css/index.sass'
import './style.css'
import App from './App.vue'
createApp(App).use(Quasar,{plugins:{Notify},lang:fr,config:{brand:{primary:'#263747',secondary:'#12746d',negative:'#a62635'}}}).mount('#app')
