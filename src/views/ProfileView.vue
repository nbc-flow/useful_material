<script setup lang="ts">
import {ref,onUnmounted} from 'vue'
import {accountCommand,ApiError} from '../api'
const props=defineProps<{token:string;ready:boolean}>(),emit=defineEmits<{changed:[]}>()
const current=ref(''),next=ref(''),confirm=ref(''),busy=ref(false),error=ref('')
let disposed=false
onUnmounted(()=>{disposed=true;current.value=next.value=confirm.value=''})
async function submit(){if(busy.value||!props.ready)return;if(next.value.length<12||next.value!==confirm.value){error.value='Nouveau mot de passe : 12 caractères minimum et confirmation identique.';return}busy.value=true;error.value='';try{await accountCommand(props.token,{action:'change_password',currentPassword:current.value,newPassword:next.value});if(!disposed)emit('changed')}catch(e){if(!disposed)error.value=e instanceof ApiError?e.message:'Modification non confirmée. Reconnectez-vous pour vérifier.'}finally{current.value=next.value=confirm.value='';if(!disposed)busy.value=false}}
</script>
<template><h1 class="heading">Mon compte</h1><q-card flat bordered><q-card-section><h2 class="section-title">Changer mon mot de passe</h2><p>Après modification, toutes vos sessions sont révoquées.</p><q-banner v-if="error" class="bg-red-1 q-mb-md" role="alert">{{error}}</q-banner><q-form @submit="submit"><q-input v-model="current" type="password" outlined label="Mot de passe actuel" autocomplete="current-password" :rules="[v=>!!v||'Obligatoire']"/><q-input v-model="next" type="password" outlined label="Nouveau mot de passe" autocomplete="new-password" :rules="[v=>v.length>=12||'12 caractères minimum']"/><q-input v-model="confirm" type="password" outlined label="Confirmation" autocomplete="new-password" :rules="[v=>v===next||'Confirmation différente']"/><q-btn color="primary" label="Modifier mon mot de passe" no-caps type="submit" :disable="!ready" :loading="busy"/></q-form></q-card-section></q-card></template>
