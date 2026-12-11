<script setup lang="ts">
import {computed} from 'vue'
import type {Snapshot} from '../types'
const props=defineProps<{snapshot:Snapshot;ready:boolean}>()
defineEmits<{navigate:[page:string];movement:[action:string];create:[]}>()
const active=computed(()=>props.snapshot.articles.filter(a=>!a.archived))
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date())
const metrics=computed(()=>[{label:'Références actives',value:active.value.length,page:'stock'},{label:'Stocks faibles',value:active.value.filter(a=>a.stock<=a.threshold).length,page:'stock'},{label:'Prêts sortants',value:props.snapshot.loans.filter(l=>l.direction==='out'&&l.remaining>0).length,page:'loans'},{label:'Emprunts actifs',value:props.snapshot.loans.filter(l=>l.direction==='in'&&l.remaining>0).length,page:'loans'},{label:'Échéances dépassées',value:props.snapshot.loans.filter(l=>l.remaining>0&&l.due&&l.due<today()).length,page:'loans'}])
const actions=[{label:'Entrée de stock',value:'in',icon:'add_box'},{label:'Sortie de stock',value:'out',icon:'remove_circle_outline'},{label:'Transférer',value:'transfer',icon:'swap_horiz'},{label:'Prêter',value:'loan_out',icon:'arrow_upward'},{label:'Emprunter',value:'loan_in',icon:'arrow_downward'}]
</script>
<template>
 <h1 class="heading">Tableau de bord</h1>
 <div class="dashboard-grid"><q-card v-for="m in metrics" :key="m.label" flat bordered><q-card-section><div class="muted">{{m.label}}</div><div class="metric">{{m.value}}</div><q-btn flat no-caps color="primary" label="Consulter" @click="$emit('navigate',m.page)"/></q-card-section></q-card></div>
 <h2 class="section-title">Actions rapides</h2><div class="dashboard-grid"><q-btn v-for="a in actions" :key="a.value" outline no-caps color="primary" :icon="a.icon" :label="a.label" :disable="!ready||!active.length||!snapshot.locations.length||(a.value.startsWith('loan')&&!active.some(x=>x.kind==='equipment'))" @click="$emit('movement',a.value)"/><q-btn outline no-caps color="primary" icon="add" label="Nouvelle référence" :disable="!ready" @click="$emit('create')"/><q-btn outline no-caps color="primary" icon="undo" label="Restituer" @click="$emit('navigate','loans')"/></div>
 <h2 class="section-title">À réapprovisionner</h2><q-list bordered separator class="bg-white rounded-borders"><q-item v-for="a in active.filter(x=>x.stock<=x.threshold).slice(0,8)" :key="a.id"><q-item-section>{{a.name}} {{a.variant}}</q-item-section><q-item-section side>{{a.stock}} {{a.unit}}</q-item-section></q-item><q-item v-if="!active.some(a=>a.stock<=a.threshold)">Aucun stock faible.</q-item></q-list>
</template>
