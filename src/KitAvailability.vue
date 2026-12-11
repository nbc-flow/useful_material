<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Article, Kit, Location } from './types'
import { formatQuantity, kitAvailability, kitCountLabel } from './kit-availability'

const props = defineProps<{ kit: Kit; articles: Article[]; locations: Location[]; canEdit: boolean; editable: boolean }>()
defineEmits<{ edit: [] }>()
const selectedLocation = ref('')
const availability = computed(() => kitAvailability(props.kit, props.articles, props.locations))
const selected = computed(() => availability.value.locations.find(l => l.id === selectedLocation.value) ?? availability.value.global)
const completeOnSite = computed(() => availability.value.locations.some(l => l.count > 0))
const missing = computed(() => selected.value.rows.filter(r => r.missing > 0 || r.unavailable))
const limiting = computed(() => selected.value.rows.filter(r => r.limiting))
const options = computed(() => [{ label: 'Tous les emplacements', value: '' }, ...props.locations.map(l => ({ label: l.name, value: l.id }))])
watch(options, values => { if (!values.some(v => v.value === selectedLocation.value)) selectedLocation.value = '' })
</script>

<template>
  <q-card flat bordered class="kit-card">
    <q-card-section class="kit-header">
      <div>
        <h2 class="kit-name">{{ kit.name }}</h2>
        <div class="muted">{{ kit.components.length }} composant{{ kit.components.length === 1 ? '' : 's' }} par kit</div>
      </div>
      <div class="kit-total" :class="availability.global.count ? 'kit-ok' : 'kit-short'">
        <strong>{{ kitCountLabel(availability.global.count) }}</strong>
        <span>Stock global, tous lieux confondus</span>
      </div>
    </q-card-section>
    <q-separator/>
    <q-card-section class="kit-body">
      <section class="kit-locations" aria-label="Disponibilité par emplacement">
        <h3>Par emplacement</h3>
        <p v-if="!locations.length" class="muted">Aucun emplacement défini.</p>
        <div v-for="l in availability.locations" :key="l.id" class="kit-location">
          <span>{{ l.name }}</span>
          <strong :class="l.count ? 'kit-ok' : 'muted'">{{ kitCountLabel(l.count) }}</strong>
        </div>
        <p v-if="availability.global.count > 0 && !completeOnSite && locations.length" class="kit-note">
          Les composants sont répartis entre plusieurs lieux : un regroupement est nécessaire pour constituer un kit complet.
        </p>
      </section>
      <section class="kit-components" aria-label="Détail des composants">
        <h3>Composition et disponibilité</h3>
        <q-select v-model="selectedLocation" :options="options" emit-value map-options dense outlined label="Stock à consulter"/>
        <div class="kit-scope" aria-live="polite">{{ kitCountLabel(selected.count) }} {{ selectedLocation ? 'dans cet emplacement' : 'au total' }}</div>
        <table class="kit-table">
          <thead><tr><th scope="col">Composant</th><th scope="col">Requis / kit</th><th scope="col">Disponible</th></tr></thead>
          <tbody>
            <tr v-for="c in selected.rows" :key="c.articleId">
              <th scope="row">
                {{ c.name }}
                <span v-if="c.unavailable" class="kit-tag kit-short">Indisponible</span>
                <span v-else-if="c.missing > 0" class="kit-tag kit-short">Manque {{ formatQuantity(c.missing) }} {{ c.unit }}</span>
                <span v-else-if="c.limiting" class="kit-tag kit-limiting">Limitant</span>
              </th>
              <td>{{ formatQuantity(c.required) }}<small>{{ c.unit }}</small></td>
              <td :class="c.missing > 0 ? 'kit-short' : ''">{{ formatQuantity(c.stock) }}<small>{{ c.unit }}</small></td>
            </tr>
          </tbody>
        </table>
        <p v-if="missing.length" class="kit-note">Matériel manquant pour constituer un kit dans la sélection actuelle.</p>
        <p v-else-if="limiting.length" class="kit-note">Composant{{ limiting.length === 1 ? '' : 's' }} limitant{{ limiting.length === 1 ? '' : 's' }} : {{ limiting.map(c => c.name).join(', ') }}.</p>
      </section>
    </q-card-section>
    <q-separator/>
    <q-card-section class="kit-footer">
      <div class="muted">Composition virtuelle : aucun kit assemblé ou réservé n’est suivi. Les stocks peuvent être partagés entre plusieurs kits.</div>
      <q-btn v-if="canEdit" flat color="primary" label="Modifier" no-caps :disable="!editable" @click="$emit('edit')"/>
    </q-card-section>
  </q-card>
</template>

<style scoped>
.kit-card { min-width: 0; overflow-wrap: anywhere; }
.kit-header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; }
.kit-name { font-size:1.15rem; line-height:1.35; margin:0 0 4px; font-weight:700; }
.kit-total { display:grid; gap:2px; padding:10px 14px; border:1px solid #ded9df; border-radius:8px; }
.kit-total strong { font-size:1.25rem; line-height:1.35; }
.kit-total span { color:#52616a; font-size:.8rem; }
.kit-ok { color:#226342; }
.kit-short { color:#a62635; }
.kit-limiting { color:#775315; }
.kit-body { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.65fr); gap:24px; }
.kit-body h3 { font-size:1rem; line-height:1.4; margin:0 0 12px; font-weight:650; }
.kit-location { display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 12px; border-bottom:1px solid #ece7e9; padding:10px 0; }
.kit-location strong { font-size:.85rem; }
.kit-note { font-size:.85rem; color:#52616a; margin:10px 0 0; }
.kit-scope { font-size:.9rem; font-weight:600; margin-bottom:8px; }
.kit-table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:.9rem; }
.kit-table th,.kit-table td { text-align:right; padding:9px 5px; border-bottom:1px solid #ece7e9; vertical-align:top; }
.kit-table th:first-child { width:48%; text-align:left; }
.kit-table thead th { font-size:.75rem; color:#52616a; font-weight:600; }
.kit-table tbody th { font-weight:550; }
.kit-table small,.kit-tag { display:block; font-size:.75rem; line-height:1.3; margin-top:3px; }
.kit-table small { color:#52616a; }
.kit-footer { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:.82rem; }
@media (max-width:620px) {
  .kit-body { grid-template-columns:minmax(0,1fr); gap:20px; }
  .kit-total { width:100%; }
  .kit-footer { flex-wrap:wrap; }
}
</style>
