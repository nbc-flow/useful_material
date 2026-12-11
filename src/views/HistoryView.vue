<script setup lang="ts">
import {ref,onMounted,onUnmounted} from 'vue'
import type {Snapshot,HistoryPage} from '../types'
import {historyList} from '../api'
const props=defineProps<{token:string;snapshot:Snapshot;initialArticleId?:string}>()
const emit=defineEmits<{error:[error:unknown]}>()
const filters=ref({query:'',articleId:props.initialArticleId||'',operation:'',actor:'',locationId:'',from:'',to:''})
const result=ref<HistoryPage|null>(null),loading=ref(false)
let disposed=false,requestNo=0
onUnmounted(()=>{disposed=true})
const labels:Record<string,string>={in:'Entrée',out:'Sortie',loan_in:'Emprunt',loan_out:'Prêt',return:'Restitution',transfer:'Transfert',adjust:'Correction',article_save:'Référence',location_save:'Emplacement',kit_save:'Kit',cancel_pending:'Demande annulée',reconcile_borrowed:'Rapprochement'}
const article=(id?:string)=>props.snapshot.articles.find(a=>a.id===id)?.name||'Catalogue'
const location=(id?:string)=>props.snapshot.locations.find(l=>l.id===id)?.name||''
async function load(page=1){const n=++requestNo;loading.value=true;try{const r=await historyList(props.token,{action:'history_list',...filters.value,page,pageSize:20});if(!disposed&&n===requestNo)result.value=r}catch(e){if(!disposed&&n===requestNo)emit('error',e)}finally{if(!disposed&&n===requestNo)loading.value=false}}
onMounted(()=>void load())
</script>
<template>
 <h1 class="heading">Historique</h1>
 <q-form class="filter-grid" @submit="load(1)">
  <q-input outlined dense v-model="filters.query" label="Rechercher"/>
  <q-select outlined dense v-model="filters.articleId" emit-value map-options :options="[{label:'Toutes',value:''},...snapshot.articles.map(a=>({label:a.name,value:a.id}))]" label="Référence"/>
  <q-select outlined dense v-model="filters.operation" emit-value map-options :options="[{label:'Toutes',value:''},...Object.entries(labels).map(([value,label])=>({label,value}))]" label="Opération"/>
  <q-input outlined dense v-model="filters.actor" label="Identifiant auteur"/>
  <q-select outlined dense v-model="filters.locationId" emit-value map-options :options="[{label:'Tous',value:''},...snapshot.locations.map(l=>({label:l.name,value:l.id}))]" label="Emplacement"/>
  <q-input outlined dense v-model="filters.from" type="date" stack-label label="Du (UTC)"/>
  <q-input outlined dense v-model="filters.to" type="date" stack-label label="Au (UTC)"/>
  <q-btn type="submit" color="primary" no-caps label="Filtrer" :loading="loading"/>
 </q-form>
 <q-list v-if="result" bordered separator class="bg-white rounded-borders q-mt-md">
  <q-item v-for="h in result.items" :key="h.id"><q-item-section><q-item-label>{{labels[h.action]||h.action}} · {{article(h.articleId)}} {{h.quantity!==undefined?' · '+h.quantity:''}}</q-item-label><q-item-label caption>{{new Date(h.at).toLocaleString('fr-FR')}} · {{h.actor}} · {{location(h.locationId)}} {{h.toLocationId?' → '+location(h.toLocationId):''}}</q-item-label><q-item-label v-if="h.before!==undefined" caption>Stock du lieu : {{h.before}} → {{h.after}}</q-item-label><q-item-label v-if="h.note" caption>{{h.note}}</q-item-label><q-item-label v-if="!h.accepted" class="text-negative">{{h.error}}</q-item-label></q-item-section></q-item>
  <q-item v-if="!result.items.length">Aucun événement correspondant.</q-item>
 </q-list>
 <div v-if="result" class="toolbar q-mt-md"><span>{{result.total}} résultat(s) · Page {{result.page}} / {{result.pages}}</span><q-space/><q-btn outline no-caps label="Précédent" :disable="loading||result.page<=1" @click="load(result.page-1)"/><q-btn outline no-caps label="Suivant" :disable="loading||result.page>=result.pages" @click="load(result.page+1)"/></div>
</template>
