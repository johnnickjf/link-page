<script setup lang="ts">
import type { AdminUser, CustomFeatures, Plan, UpdatePlanPayload } from '~/types/api'

// O plano da pessoa e, no Personalizado, recurso por recurso.
const props = defineProps<{ user: AdminUser }>()
const emit = defineEmits<{ updated: [user: AdminUser] }>()

const admin = useAdminApi()
const toast = useToast()

const planChips: { value: Plan; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'gamer', label: 'Gamer' },
  { value: 'premium', label: 'Premium' },
  { value: 'custom', label: 'Personalizado' },
]

const PREMIUM_BLOCK_TYPES = [
  { value: 'text', label: 'Texto' },
  { value: 'image', label: 'Imagem' },
  { value: 'map', label: 'Mapa' },
  { value: 'badges', label: 'Conquistas' },
  { value: 'embed', label: 'Stream' },
]

const PREMIUM_TEMPLATES = [
  { value: 'hud', label: 'HUD' },
  { value: 'esports', label: 'Esports' },
  { value: 'cozy', label: 'Cozy' },
  { value: 'terminal', label: 'Terminal' },
  { value: 'quest', label: 'Quest' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'neon', label: 'Neon' },
  { value: 'pixel', label: 'Pixel' },
  { value: 'aurora', label: 'Aurora' },
  { value: 'noir', label: 'Noir' },
]

const planForm = reactive({ plan: 'free' as Plan, max_pages: null as number | null, max_blocks_per_page: null as number | null })
const customFeatures = reactive<CustomFeatures>({
  max_pages: null,
  max_blocks_per_page: null,
  block_types: [],
  templates: [],
  custom_background: false,
  custom_font: false,
  hide_branding: false,
  qr_code: false,
  multi_tab: false,
  games_unlimited: false,
  gamer_header: false,
  services_unlimited: false,
  service_booking: false,
})
const savingPlan = ref(false)

function syncPlanForm(u: AdminUser): void {
  planForm.plan = u.plan
  planForm.max_pages = u.max_pages ?? null
  planForm.max_blocks_per_page = u.max_blocks_per_page ?? null
  if (u.custom_features) {
    customFeatures.max_pages = u.custom_features.max_pages ?? null
    customFeatures.max_blocks_per_page = u.custom_features.max_blocks_per_page ?? null
    customFeatures.block_types = [...(u.custom_features.block_types ?? [])]
    customFeatures.templates = [...(u.custom_features.templates ?? [])]
    customFeatures.custom_background = u.custom_features.custom_background ?? false
    customFeatures.custom_font = u.custom_features.custom_font ?? false
    customFeatures.hide_branding = u.custom_features.hide_branding ?? false
    customFeatures.qr_code = u.custom_features.qr_code ?? false
    customFeatures.multi_tab = u.custom_features.multi_tab ?? false
    customFeatures.games_unlimited = u.custom_features.games_unlimited ?? false
    customFeatures.gamer_header = u.custom_features.gamer_header ?? false
    customFeatures.services_unlimited = u.custom_features.services_unlimited ?? false
    customFeatures.service_booking = u.custom_features.service_booking ?? false
  } else {
    customFeatures.max_pages = null
    customFeatures.max_blocks_per_page = null
    customFeatures.block_types = []
    customFeatures.templates = []
    customFeatures.custom_background = false
    customFeatures.custom_font = false
    customFeatures.hide_branding = false
    customFeatures.qr_code = false
    customFeatures.multi_tab = false
    customFeatures.games_unlimited = false
    customFeatures.gamer_header = false
    customFeatures.services_unlimited = false
    customFeatures.service_booking = false
  }
}
syncPlanForm(props.user)

function toggleBlockType(type: string): void {
  const idx = customFeatures.block_types.indexOf(type)
  if (idx === -1) customFeatures.block_types.push(type)
  else customFeatures.block_types.splice(idx, 1)
}

function toggleTemplate(id: string): void {
  const idx = customFeatures.templates.indexOf(id)
  if (idx === -1) customFeatures.templates.push(id)
  else customFeatures.templates.splice(idx, 1)
}

async function savePlan(): Promise<void> {
  savingPlan.value = true
  try {
    const payload: UpdatePlanPayload =
      planForm.plan === 'custom'
        ? { plan: 'custom', custom_features: { ...customFeatures } }
        : { plan: planForm.plan, max_pages: planForm.max_pages ?? undefined, max_blocks_per_page: planForm.max_blocks_per_page ?? undefined }
    const saved = await admin.updatePlan(props.user.id, payload)
    syncPlanForm(saved)
    emit('updated', saved)
    toast.add({ title: 'Plano atualizado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao alterar plano', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingPlan.value = false
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-sparkles" class="size-4 text-gray-600 dark:text-gray-400" />
        <h2 class="font-display font-semibold">Plano</h2>
      </div>
    </template>
    <div class="space-y-5">
      <!-- Seletor de plano -->
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="c in planChips"
          :key="c.value"
          size="sm"
          :variant="planForm.plan === c.value ? 'solid' : 'subtle'"
          :color="planForm.plan === c.value ? 'primary' : 'neutral'"
          @click="planForm.plan = c.value"
        >
          {{ c.label }}
        </UButton>
      </div>

      <!-- Free, Gamer e Premium: limites próprios, se precisar -->
      <template v-if="planForm.plan !== 'custom'">
        <p class="text-xs text-gray-600 dark:text-gray-400">
          <template v-if="planForm.plan === 'free'">O plano dá 1 página e 10 blocos por página.</template>
          <template v-else-if="planForm.plan === 'gamer'">O plano dá 1 página e 30 blocos por página.</template>
          <template v-else>O plano dá 10 páginas e 100 blocos por página.</template>
          Para dar mais só a esta pessoa, preencha abaixo. Em branco, vale o do plano.
        </p>
        <div class="grid grid-cols-2 gap-3">
          <UFormField label="Páginas">
            <UInput v-model.number="planForm.max_pages" type="number" min="1" placeholder="O do plano" class="w-full" />
          </UFormField>
          <UFormField label="Blocos por página">
            <UInput v-model.number="planForm.max_blocks_per_page" type="number" min="1" placeholder="O do plano" class="w-full" />
          </UFormField>
        </div>
      </template>

      <!-- Personalizado: recurso por recurso -->
      <template v-else>
        <div class="rounded-lg border border-primary-200 bg-primary-50 p-4 dark:border-primary-800 dark:bg-primary-950/30">
          <p class="mb-4 text-xs font-medium text-primary-700 dark:text-primary-300">
            Escolha o que esta pessoa pode usar. O Personalizado não gera cobrança na Stripe.
          </p>

          <div class="grid gap-6 sm:grid-cols-2">
            <!-- Limites de quantidade -->
            <div>
              <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Limites</p>
              <div class="space-y-3">
                <UFormField label="Páginas">
                  <UInput v-model.number="customFeatures.max_pages" type="number" min="1" placeholder="Sem limite" class="w-full" />
                </UFormField>
                <UFormField label="Blocos por página">
                  <UInput v-model.number="customFeatures.max_blocks_per_page" type="number" min="1" placeholder="Sem limite" class="w-full" />
                </UFormField>
              </div>
            </div>

            <!-- Tipos de bloco premium -->
            <div>
              <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Blocos liberados</p>
              <div class="space-y-2">
                <label
                  v-for="bt in PREMIUM_BLOCK_TYPES"
                  :key="bt.value"
                  class="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <UCheckbox
                    :model-value="customFeatures.block_types.includes(bt.value)"
                    @update:model-value="toggleBlockType(bt.value)"
                  />
                  {{ bt.label }}
                </label>
              </div>

              <p class="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Visuais liberados</p>
              <div class="space-y-2">
                <label
                  v-for="tpl in PREMIUM_TEMPLATES"
                  :key="tpl.value"
                  class="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <UCheckbox
                    :model-value="customFeatures.templates.includes(tpl.value)"
                    @update:model-value="toggleTemplate(tpl.value)"
                  />
                  {{ tpl.label }}
                </label>
              </div>
            </div>

            <!-- Personalização -->
            <div>
              <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Aparência</p>
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Fundo personalizado</span>
                  <USwitch v-model="customFeatures.custom_background" aria-label="Fundo personalizado" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Fonte personalizada</span>
                  <USwitch v-model="customFeatures.custom_font" aria-label="Fonte personalizada" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Tirar a marca LinkLand</span>
                  <USwitch v-model="customFeatures.hide_branding" aria-label="Tirar a marca LinkLand" />
                </div>
              </div>
            </div>

            <!-- Extras -->
            <div>
              <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Extras</p>
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">QR Code</span>
                  <USwitch v-model="customFeatures.qr_code" aria-label="QR Code" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Seções na página</span>
                  <USwitch v-model="customFeatures.multi_tab" aria-label="Seções na página" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Mais jogos no perfil gamer</span>
                  <USwitch v-model="customFeatures.games_unlimited" aria-label="Mais jogos no perfil gamer" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Cabeçalho gamer</span>
                  <USwitch v-model="customFeatures.gamer_header" aria-label="Cabeçalho gamer" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Mais serviços na página</span>
                  <USwitch v-model="customFeatures.services_unlimited" aria-label="Mais serviços na página" />
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm">Pedido de horário</span>
                  <USwitch v-model="customFeatures.service_booking" aria-label="Pedido de horário" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <div class="flex justify-end">
        <UButton :loading="savingPlan" icon="i-lucide-save" size="sm" @click="savePlan">
          Salvar plano
        </UButton>
      </div>
    </div>
  </UCard>
</template>
