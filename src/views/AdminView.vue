<script setup lang="ts">
import {ref,onMounted,onUnmounted} from 'vue'
import {accountList,accountCommand,healthStatus,ApiError} from '../api'
import type {Account,Role,SystemHealth,Command} from '../types'
const props=defineProps<{token:string;ready:boolean}>()
const emit=defineEmits<{error:[error:unknown];download:[];sessionChanged:[]}>()
const accounts=ref<Account[]>([]),health=ref<SystemHealth|null>(null),loading=ref(false),message=ref(''),dialog=ref(false),mode=ref('create'),initial=ref(''),form=ref({username:'',member_id:'',role:'member' as Role,enabled:true,version:''})
let disposed=false
onUnmounted(()=>{disposed=true;initial.value=''})
async function refresh(){if(loading.value)return;loading.value=true;message.value='';try{const [a,h]=await Promise.all([accountList(props.token),healthStatus(props.token)]);if(!disposed){accounts.value=a;health.value=h}}catch(e){if(!disposed)emit('error',e)}finally{if(!disposed)loading.value=false}}
function edit(a?:Account,action='create'){mode.value=action;initial.value='';form.value=a?{username:a.username,member_id:a.member_id,role:a.role,enabled:a.enabled,version:a.version}:{username:'',member_id:'',role:'member',enabled:true,version:''};dialog.value=true}
async function submit(){if(loading.value||!props.ready)return;loading.value=true;message.value='';const f=form.value;let c:Command;
 if(mode.value==='create')c={action:'user_create',username:f.username,member_id:f.member_id,role:f.role};
 else if(mode.value==='edit')c={action:'user_update',username:f.username,role:f.role,enabled:f.enabled,expectedVersion:f.version};
 else c={action:mode.value==='reset'?'user_reset_password':'user_revoke_sessions',username:f.username,expectedVersion:f.version};
 try{const r=await accountCommand(props.token,c);if(disposed)return;initial.value=r.initialPassword||'';if(!initial.value)dialog.value=false;message.value='Compte mis à jour. Les anciennes sessions du compte sont révoquées.';accounts.value=accounts.value.filter(a=>a.username!==r.account.username).concat(r.account).sort((a,b)=>a.username.localeCompare(b.username))}
 catch(e){if(!disposed){if(e instanceof ApiError&&e.status===401)emit('error',e);else{message.value=e instanceof Error?e.message:'Erreur administrative';if(!(e instanceof ApiError)||!e.definitive||e.status>=500){dialog.value=false;message.value+=' Vérifiez la liste des comptes avant toute nouvelle action.'}}}}
 finally{if(!disposed)loading.value=false}}
onMounted(()=>void refresh())
const state=(v:string)=>({free:'Libre',busy:'Occupé',stale:'À vérifier',invalid:'Invalide',ok:'Vérifié',degraded:'Anomalies',pending:'En attente',unknown:'Non vérifié','up-to-date':'À jour',unverified:'Non vérifié'} as Record<string,string>)[v]||v
</script>
<template>
 <h1 class="heading">Administration</h1>
 <q-banner v-if="message" class="bg-blue-1 q-mb-md">{{message}}</q-banner>
 <q-btn outline no-caps label="Actualiser l’administration" :loading="loading" @click="refresh"/>
 <h2 class="section-title">Utilisateurs</h2><q-btn color="primary" no-caps label="Créer un compte" :disable="!ready||loading" @click="edit()"/>
 <q-list class="bg-white rounded-borders q-mt-md" bordered separator>
  <q-item v-for="a in accounts" :key="a.username" class="account-row"><q-item-section><q-item-label>{{a.username}}</q-item-label><q-item-label caption>{{a.member_id}} · {{a.role==='admin'?'Administrateur':'Membre'}} · {{a.enabled?'Actif':'Désactivé'}}</q-item-label><div class="toolbar q-mt-sm"><q-btn flat no-caps label="Modifier" :disable="!ready||loading" @click="edit(a,'edit')"/><q-btn flat no-caps label="Réinitialiser le mot de passe" :disable="!ready||loading" @click="edit(a,'reset')"/><q-btn flat no-caps label="Révoquer les sessions" :disable="!ready||loading" @click="edit(a,'revoke')"/></div></q-item-section></q-item>
  <q-item v-if="!accounts.length">Aucun compte chargé.</q-item>
 </q-list>
 <h2 class="section-title">Exports</h2><q-card flat bordered><q-card-section><p>Le téléchargement Excel est indépendant de kDrive.</p><q-btn color="primary" no-caps label="Télécharger Excel" :disable="loading" @click="$emit('download')"/></q-card-section></q-card>
 <h2 class="section-title">Supervision</h2><q-card v-if="health" flat bordered><q-card-section><p class="muted">Contrôle du {{new Date(health.checkedAt).toLocaleString('fr-FR')}}</p><q-list separator><q-item v-for="l in health.locks" :key="l.scope"><q-item-section>Verrou {{l.scope}}</q-item-section><q-item-section side>{{state(l.status)}}</q-item-section></q-item><q-item><q-item-section>Intégrité du journal · {{health.journal.events??'—'}} événements</q-item-section><q-item-section side>{{state(health.journal.status)}}</q-item-section></q-item><q-item><q-item-section>Emprunts à rapprocher</q-item-section><q-item-section side>{{health.journal.unresolved??'—'}}</q-item-section></q-item><q-item><q-item-section>Export kDrive · révision {{health.sync.revision??'—'}}</q-item-section><q-item-section side>{{state(health.sync.status)}}</q-item-section></q-item><q-item><q-item-section>Sauvegarde / capacité</q-item-section><q-item-section side>Non vérifiées</q-item-section></q-item></q-list></q-card-section></q-card><p v-else class="muted">Supervision non chargée.</p>
 <q-dialog v-model="dialog" persistent><q-card class="dialog"><q-card-section><h2 class="heading">{{mode==='create'?'Créer un compte':mode==='edit'?'Modifier le compte':mode==='reset'?'Réinitialiser le mot de passe':'Révoquer les sessions'}}</h2><template v-if="initial"><p>Mot de passe initial à transmettre individuellement. Il ne sera plus affiché après fermeture.</p><q-input :model-value="initial" readonly outlined label="Mot de passe initial" autocomplete="off"/><q-btn color="primary" label="Fermer" no-caps @click="initial='';dialog=false"/></template><q-form v-else @submit="submit"><q-banner v-if="message" class="bg-orange-1 q-mb-md">{{message}}</q-banner><q-input v-model="form.username" outlined label="Identifiant" :readonly="mode!=='create'" :rules="[v=>!!v||'Obligatoire']"/><q-input v-if="mode==='create'" v-model="form.member_id" outlined label="Identifiant historique" :rules="[v=>!!v||'Obligatoire']"/><q-select v-if="['create','edit'].includes(mode)" v-model="form.role" :options="[{label:'Membre',value:'member'},{label:'Administrateur',value:'admin'}]" emit-value map-options outlined label="Rôle"/><q-checkbox v-if="mode==='edit'" v-model="form.enabled" label="Compte actif"/><p v-if="['reset','revoke'].includes(mode)">Cette action invalide les sessions actuelles du compte.</p><div class="toolbar"><q-btn flat label="Annuler" no-caps :disable="loading" @click="dialog=false"/><q-space/><q-btn color="primary" type="submit" label="Confirmer" no-caps :loading="loading" :disable="!ready"/></div></q-form></q-card-section></q-card></q-dialog>
</template>
