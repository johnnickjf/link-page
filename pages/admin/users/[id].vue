<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { AccountAccess } from '~/types/assist'
import type { AdminPage, AdminUser, CustomFeatures, ModerationPayload, Plan, UpdatePlanPayload, UserOrigin } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })

const route = useRoute()
const id = computed(() => String(route.params.id))
const admin = useAdminApi()
const toast = useToast()
const origin = useRequestURL().origin

const user = ref<AdminUser | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

const pages = ref<AdminPage[]>([])
const pagesLoading = ref(true)
function publicUrl(slug: string): string {
  return `${origin}/${slug}`
}

useHead(() => ({
  title: `${user.value?.name || 'Usuário'} · Admin · LinkLand`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))

const planChips: { value: Plan; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'gamer', label: 'Gamer' },
  { value: 'premium', label: 'Premium' },
  { value: 'custom', label: 'Personalizado' },
]

// ---- Plano ----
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

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const u = await admin.getUser(id.value)
    user.value = u
    syncPlanForm(u)
    referralCodeInput.value = u.referral_code ?? ''
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

async function loadPages(): Promise<void> {
  pagesLoading.value = true
  try {
    pages.value = await admin.listUserPages(id.value)
  } catch (e) {
    toast.add({ title: 'Erro ao carregar páginas', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    pagesLoading.value = false
  }
}

const userOrigin = ref<UserOrigin | null>(null)
async function loadOrigin(): Promise<void> {
  try {
    userOrigin.value = await admin.getUserOrigin(id.value)
  } catch {
    // Dado de apoio: sem ele, o resto da tela segue.
  }
}

onMounted(() => {
  load()
  loadPages()
  loadOrigin()
})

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
    user.value = await admin.updatePlan(id.value, payload)
    syncPlanForm(user.value)
    toast.add({ title: 'Plano atualizado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao alterar plano', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingPlan.value = false
  }
}

// ---- Status ----
const savingStatus = ref(false)
const suspendOpen = ref(false)
function toggleStatus(value: boolean): void {
  if (value) saveStatus(true)
  else suspendOpen.value = true
}
async function saveStatus(value: boolean, payload: ModerationPayload = {}): Promise<void> {
  savingStatus.value = true
  try {
    user.value = await admin.updateStatus(id.value, value, payload)
    suspendOpen.value = false
    toast.add({ title: value ? 'Conta reativada' : 'Conta suspensa', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingStatus.value = false
  }
}

// ---- Páginas fora do ar ----
const blockTarget = ref<AdminPage | null>(null)
const blockOpen = ref(false)
const blocking = ref(false)
function askBlock(page: AdminPage): void {
  blockTarget.value = page
  blockOpen.value = true
}
async function setBlocked(page: AdminPage, blocked: boolean, payload: ModerationPayload = {}): Promise<void> {
  blocking.value = true
  try {
    const saved = await admin.blockPage(page.id, blocked, payload)
    pages.value = pages.value.map((p) => (p.id === saved.id ? saved : p))
    blockOpen.value = false
    toast.add({ title: blocked ? 'Página fora do ar' : 'Página liberada', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    blocking.value = false
  }
}

// ---- Verificação de e-mail ----
const verifying = ref(false)
async function forceVerify(): Promise<void> {
  verifying.value = true
  try {
    user.value = await admin.verifyEmail(id.value)
    toast.add({ title: 'E-mail verificado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    verifying.value = false
  }
}

// ---- Reset de senha ----
const pwState = reactive({ password: '' })
const savingPw = ref(false)
function validatePw(s: typeof pwState): FormError[] {
  const errors: FormError[] = []
  const err = passwordError(s.password)
  if (err) errors.push({ name: 'password', message: err })
  return errors
}
async function resetPw(_e: FormSubmitEvent<typeof pwState>): Promise<void> {
  savingPw.value = true
  try {
    await admin.resetPassword(id.value, pwState.password)
    pwState.password = ''
    toast.add({ title: 'Senha redefinida com sucesso', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao redefinir', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingPw.value = false
  }
}

// ---- Código de indicação ----
const referralCodeInput = ref('')
const savingReferralCode = ref(false)
async function saveReferralCode(): Promise<void> {
  savingReferralCode.value = true
  try {
    user.value = await admin.setReferralCode(id.value, {
      referral_code: referralCodeInput.value.trim() || null,
    })
    referralCodeInput.value = user.value.referral_code ?? ''
    toast.add({ title: 'Código de indicação atualizado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao atualizar código', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingReferralCode.value = false
  }
}
function removeReferralCode(): void {
  referralCodeInput.value = ''
  saveReferralCode()
}

// ---- Convite Premium ----
const inviting = ref(false)
const emailsCard = useTemplateRef<{ load: () => Promise<void> }>('emailsCard')
async function sendInvite(): Promise<void> {
  inviting.value = true
  try {
    await admin.sendPremiumInvite(id.value)
    toast.add({ title: 'Convite enviado com sucesso', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao enviar convite', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    inviting.value = false
    emailsCard.value?.load()
  }
}

// ---- Pessoa cadastrada pelo admin ----
/** Ainda não entrou: a senha e o e-mail dela se resolvem em "Acesso da pessoa". */
const pending = computed(() => ['not_sent', 'sent'].includes(user.value?.access_status ?? ''))
function onAccessChanged(access: AccountAccess): void {
  if (user.value) user.value.access_status = access.status
  emailsCard.value?.load()
}
const newPageOpen = ref(false)

// ---- Exclusão ----
const deleteOpen = ref(false)
const deleting = ref(false)
async function confirmDelete(): Promise<void> {
  deleting.value = true
  try {
    await admin.deleteUser(id.value)
    toast.add({ title: 'Usuário excluído', color: 'success' })
    await navigateTo('/admin/users')
  } catch (e) {
    deleteOpen.value = false
    toast.add({ title: 'Não foi possível excluir', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    deleting.value = false
  }
}

</script>

<template>
  <div>
    <!-- Breadcrumb / volta -->
    <div class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
      <NuxtLink to="/admin/users" class="hover:text-primary-600 dark:hover:text-primary-400">Usuários</NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-3.5" />
      <span class="text-gray-900 dark:text-gray-100">{{ user?.name || '…' }}</span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="mt-5 space-y-4">
      <USkeleton class="h-28 w-full rounded-xl" />
      <div class="grid gap-4 lg:grid-cols-2">
        <USkeleton v-for="i in 4" :key="i" class="h-40 w-full rounded-xl" />
      </div>
    </div>

    <!-- Erro -->
    <div v-else-if="error || !user" class="mt-5">
      <UAlert
        color="error"
        variant="soft"
        icon="i-lucide-triangle-alert"
        title="Não foi possível carregar o usuário"
        :description="error || 'Usuário não encontrado.'"
      >
        <template #actions>
          <UButton size="sm" @click="load">Tentar novamente</UButton>
          <UButton to="/admin/users" size="sm" variant="ghost" color="neutral">Voltar</UButton>
        </template>
      </UAlert>
    </div>

    <template v-else>
      <!-- Cabeçalho do usuário -->
      <div class="mt-5 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div class="flex items-center gap-4">
          <div class="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xl font-bold text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            {{ user.name.charAt(0).toUpperCase() }}
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="font-display text-xl font-bold">{{ user.name }}</h1>
              <UBadge v-if="user.is_superadmin" color="primary" variant="subtle">admin</UBadge>
              <UBadge :color="planBadgeColor[user.plan]" variant="subtle">
                {{ planLabel[user.plan] }}
              </UBadge>
              <UBadge :color="user.is_active ? 'success' : 'error'" variant="subtle">
                {{ user.is_active ? 'Ativo' : 'Suspenso' }}
              </UBadge>
              <UBadge :color="user.email_verified ? 'success' : 'warning'" variant="subtle">
                {{ user.email_verified ? 'E-mail verificado' : 'E-mail pendente' }}
              </UBadge>
              <template v-if="user.access_status">
                <UBadge color="neutral" variant="subtle">Cadastrada por você</UBadge>
                <UBadge :color="accessStatusColor[user.access_status]" variant="subtle">{{ accessStatusLabel[user.access_status] }}</UBadge>
              </template>
            </div>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">{{ user.email }}</p>
            <div class="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
              <span>Desde {{ formatDate(user.created_at, 'long') }}</span>
              <span v-if="user.referral_code" class="flex items-center gap-1">
                <UIcon name="i-lucide-tag" class="size-3" />
                Indicação: <span class="font-mono font-medium">{{ user.referral_code }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Ações rápidas -->
        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="user.plan === 'free' && !pending"
            size="sm"
            variant="subtle"
            color="primary"
            icon="i-lucide-sparkles"
            :loading="inviting"
            @click="sendInvite"
          >
            Convidar Premium
          </UButton>
          <UButton
            v-if="!user.is_superadmin"
            size="sm"
            variant="subtle"
            :color="user.is_active ? 'error' : 'success'"
            :icon="user.is_active ? 'i-lucide-user-x' : 'i-lucide-user-check'"
            :loading="savingStatus"
            @click="toggleStatus(!user.is_active)"
          >
            {{ user.is_active ? 'Suspender' : 'Reativar' }}
          </UButton>
          <UButton
            v-if="!user.email_verified && !pending"
            size="sm"
            variant="subtle"
            color="neutral"
            icon="i-lucide-mail-check"
            :loading="verifying"
            @click="forceVerify"
          >
            Verificar e-mail
          </UButton>
          <UButton
            v-if="!user.is_superadmin"
            size="sm"
            variant="subtle"
            color="error"
            icon="i-lucide-trash-2"
            @click="deleteOpen = true"
          >
            Excluir
          </UButton>
        </div>
      </div>

      <UAlert
        v-if="!user.is_active"
        class="mt-4"
        color="error"
        variant="soft"
        icon="i-lucide-user-x"
        :title="user.suspended_at ? `Conta suspensa em ${formatDate(user.suspended_at, 'long')}` : 'Conta suspensa'"
        :description="user.suspension_reason || 'Sem motivo registrado.'"
      />

      <!-- Grid de cards -->
      <div class="mt-4 grid gap-4 lg:grid-cols-2">
        <!-- Plano -->
        <UCard :class="planForm.plan === 'custom' ? 'lg:col-span-2' : ''">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-sparkles" class="size-4 text-amber-500" />
              <h3 class="font-display font-semibold">Plano</h3>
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

            <!-- Free / Premium: override de limites opcional -->
            <template v-if="planForm.plan !== 'custom'">
              <p class="text-xs text-gray-600 dark:text-gray-400">
                <template v-if="planForm.plan === 'free'">Padrão: 1 página · 10 blocos por página.</template>
                <template v-else-if="planForm.plan === 'gamer'">Padrão: 1 página · 30 blocos por página.</template>
                <template v-else>Padrão: 10 páginas · 100 blocos por página.</template>
              </p>
              <div class="grid grid-cols-2 gap-3">
                <UFormField label="Máx. páginas (override)">
                  <UInput v-model.number="planForm.max_pages" type="number" min="1" placeholder="Padrão do plano" class="w-full" />
                </UFormField>
                <UFormField label="Máx. blocos/página (override)">
                  <UInput v-model.number="planForm.max_blocks_per_page" type="number" min="1" placeholder="Padrão do plano" class="w-full" />
                </UFormField>
              </div>
            </template>

            <!-- Custom: editor granular de features -->
            <template v-else>
              <div class="rounded-lg border border-primary-200 bg-primary-50 p-4 dark:border-primary-800 dark:bg-primary-950/30">
                <p class="mb-4 text-xs font-medium text-primary-700 dark:text-primary-300">
                  Configure exatamente o que este usuário pode acessar. O plano personalizado não passa pelo Stripe.
                </p>

                <div class="grid gap-6 sm:grid-cols-2">
                  <!-- Limites de quantidade -->
                  <div>
                    <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Limites</p>
                    <div class="space-y-3">
                      <UFormField label="Máx. páginas (null = ilimitado)">
                        <UInput v-model.number="customFeatures.max_pages" type="number" min="1" placeholder="Ilimitado" class="w-full" />
                      </UFormField>
                      <UFormField label="Máx. blocos/página (null = ilimitado)">
                        <UInput v-model.number="customFeatures.max_blocks_per_page" type="number" min="1" placeholder="Ilimitado" class="w-full" />
                      </UFormField>
                    </div>
                  </div>

                  <!-- Tipos de bloco premium -->
                  <div>
                    <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Blocos premium</p>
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

                    <p class="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Templates premium</p>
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
                    <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Personalização</p>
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
                        <span class="text-sm">Ocultar branding</span>
                        <USwitch v-model="customFeatures.hide_branding" aria-label="Ocultar marca" />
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
                        <span class="text-sm">Seções (múltiplas abas)</span>
                        <USwitch v-model="customFeatures.multi_tab" aria-label="Seções" />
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

        <AccessCard v-if="user.access_status" :user="user" @changed="onAccessChanged" />

        <!-- Redefinir senha -->
        <UCard v-if="!pending">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-key-round" class="size-4 text-gray-600" />
              <h3 class="font-display font-semibold">Redefinir senha</h3>
            </div>
          </template>
          <UForm :state="pwState" :validate="validatePw" class="space-y-3" @submit="resetPw">
            <UFormField
              label="Nova senha"
              name="password"
              hint="8+ caracteres, com maiúscula, minúscula e número"
            >
              <UInput
                v-model="pwState.password"
                type="password"
                autocomplete="new-password"
                placeholder="••••••••"
                class="w-full"
              />
            </UFormField>
            <div class="flex justify-end">
              <UButton type="submit" size="sm" :loading="savingPw" color="neutral">
                Redefinir senha
              </UButton>
            </div>
          </UForm>
        </UCard>

        <!-- Código de indicação -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-tag" class="size-4 text-gray-600" />
              <h3 class="font-display font-semibold">Código de indicação</h3>
            </div>
          </template>
          <div class="space-y-3">
            <UFormField label="Código" hint="Salvo em maiúsculas">
              <UInput
                v-model="referralCodeInput"
                placeholder="Ex.: DRUMONT"
                class="w-full uppercase placeholder:normal-case"
              />
            </UFormField>
            <p class="text-xs text-gray-600 dark:text-gray-400">
              Libera manualmente um cupom de indicação pra quem esqueceu de usar no cadastro.
            </p>
            <div class="flex justify-end gap-2">
              <UButton
                v-if="user.referral_code"
                variant="ghost"
                color="neutral"
                size="sm"
                :disabled="savingReferralCode"
                @click="removeReferralCode"
              >
                Remover
              </UButton>
              <UButton :loading="savingReferralCode" icon="i-lucide-save" size="sm" @click="saveReferralCode">
                Salvar
              </UButton>
            </div>
          </div>
        </UCard>

        <!-- Páginas -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-file-text" class="size-4 text-gray-600" />
              <h3 class="font-display font-semibold">Páginas</h3>
              <UButton v-if="!user.is_superadmin" class="ml-auto" size="sm" icon="i-lucide-plus" @click="newPageOpen = true">Criar página</UButton>
            </div>
          </template>
          <div v-if="pagesLoading" class="space-y-2">
            <USkeleton v-for="i in 2" :key="i" class="h-14 w-full rounded-lg" />
          </div>
          <p v-else-if="!pages.length" class="text-sm text-gray-600 dark:text-gray-400">
            Este usuário ainda não criou nenhuma página.
          </p>
          <ul v-else class="space-y-2">
            <li
              v-for="p in pages"
              :key="p.id"
              class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 p-3 dark:border-gray-800"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <p class="truncate text-sm font-medium">{{ p.title }}</p>
                  <UBadge v-if="p.blocked_at" color="error" variant="subtle">Fora do ar</UBadge>
                  <UBadge v-else :color="p.is_published ? 'success' : 'neutral'" variant="subtle">
                    {{ p.is_published ? 'Publicado' : 'Rascunho' }}
                  </UBadge>
                </div>
                <p class="truncate text-xs text-gray-600 dark:text-gray-400">/{{ p.slug }} · {{ p.template }}</p>
                <p v-if="p.blocked_reason" class="mt-1 text-xs text-gray-600 dark:text-gray-400">{{ p.blocked_reason }}</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <UButton v-if="!user.is_superadmin" :to="`/admin/paginas/${user.id}/${p.id}`" icon="i-lucide-pencil" size="sm" variant="subtle">Editar</UButton>
                <UButton
                  v-if="p.blocked_at"
                  icon="i-lucide-eye"
                  size="sm"
                  variant="subtle"
                  color="success"
                  :disabled="blocking"
                  @click="setBlocked(p, false)"
                >
                  Liberar
                </UButton>
                <template v-else>
                  <UButton
                    v-if="p.is_published || !pending"
                    icon="i-lucide-eye-off"
                    size="sm"
                    variant="ghost"
                    color="error"
                    @click="askBlock(p)"
                  >
                    Tirar do ar
                  </UButton>
                  <UButton
                    v-if="p.is_published"
                    :href="publicUrl(p.slug)"
                    target="_blank"
                    icon="i-lucide-external-link"
                    size="sm"
                    variant="subtle"
                    color="neutral"
                  >
                    Ir
                  </UButton>
                </template>
              </div>
            </li>
          </ul>
        </UCard>

        <PageEditsCard v-if="!user.is_superadmin" :user="user" @changed="loadPages" />

        <!-- Origem do cadastro -->
        <UCard v-if="userOrigin" data-testid="user-origin">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-user-plus" class="size-4 text-gray-600" />
              <h3 class="font-display font-semibold">Origem e indicações</h3>
            </div>
          </template>
          <div class="space-y-4 text-sm">
            <p v-if="userOrigin.invited_by">
              Veio pelo convite de
              <strong>{{ userOrigin.invited_by.page_slug ? `/${userOrigin.invited_by.page_slug}` : 'uma página excluída' }}</strong>
              <template v-if="userOrigin.invited_by.inviter_id">
                (<NuxtLink :to="`/admin/users/${userOrigin.invited_by.inviter_id}`" class="text-primary-700 underline dark:text-primary-300">{{ userOrigin.invited_by.inviter_name }}</NuxtLink>)
              </template>
            </p>
            <p v-else class="text-gray-600 dark:text-gray-400">Não veio por convite de página.</p>

            <div>
              <p class="font-medium">Trouxe {{ userOrigin.invited_total }} {{ userOrigin.invited_total === 1 ? 'pessoa' : 'pessoas' }}</p>
              <ul v-if="userOrigin.invited.length" class="mt-2 max-h-56 space-y-1 overflow-y-auto">
                <li v-for="person in userOrigin.invited" :key="person.id" class="flex items-center justify-between gap-2">
                  <NuxtLink :to="`/admin/users/${person.id}`" class="truncate text-primary-700 hover:underline dark:text-primary-300">{{ person.name }}</NuxtLink>
                  <span class="shrink-0 text-xs text-gray-600 dark:text-gray-400">{{ planLabel[person.plan] }} · {{ formatDate(person.created_at) }}</span>
                </li>
              </ul>
            </div>

            <p class="border-t border-gray-100 pt-4 text-gray-600 dark:border-gray-800 dark:text-gray-400">
              <template v-if="userOrigin.terms_version">
                Aceitou os Termos de {{ userOrigin.terms_version.split('-').reverse().join('/') }}
                em {{ formatDate(userOrigin.terms_accepted_at ?? undefined) }}.
              </template>
              <template v-else-if="pending">Ainda não aceitou os Termos: isso acontece no primeiro acesso.</template>
              <template v-else>Cadastro anterior ao registro da versão dos Termos.</template>
            </p>
          </div>
        </UCard>

        <!-- Status e verificação -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-shield-check" class="size-4 text-gray-600" />
              <h3 class="font-display font-semibold">Acesso</h3>
            </div>
          </template>
          <div class="space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-sm font-medium">Conta ativa</p>
                <p class="text-xs text-gray-600 dark:text-gray-400">
                  Suspender bloqueia o login e tira todas as páginas do ar na hora.
                </p>
              </div>
              <USwitch
                aria-label="Conta ativa"
                :model-value="user.is_active"
                :disabled="savingStatus || user.is_superadmin"
                @update:model-value="toggleStatus"
              />
            </div>

            <div class="border-t border-gray-100 pt-4 dark:border-gray-800">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p class="text-sm font-medium">Verificação de e-mail</p>
                  <p class="text-xs text-gray-600 dark:text-gray-400">
                    {{ user.email_verified ? 'E-mail já verificado.' : pending ? 'A pessoa confirma o e-mail dela.' : 'Liberar acesso manualmente.' }}
                  </p>
                </div>
                <UBadge v-if="user.email_verified" color="success" variant="subtle" icon="i-lucide-circle-check">
                  Verificado
                </UBadge>
                <UBadge v-else-if="pending" color="neutral" variant="subtle">No primeiro acesso</UBadge>
                <UButton
                  v-else
                  size="sm"
                  variant="subtle"
                  color="neutral"
                  :loading="verifying"
                  icon="i-lucide-mail-check"
                  @click="forceVerify"
                >
                  Forçar verificação
                </UButton>
              </div>
            </div>

            <div v-if="user.plan === 'free' && !pending" class="border-t border-gray-100 pt-4 dark:border-gray-800">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p class="text-sm font-medium">Convite Premium</p>
                  <p class="text-xs text-gray-600 dark:text-gray-400">
                    Envia um e-mail convidando a assinar.
                  </p>
                </div>
                <UButton
                  size="sm"
                  variant="subtle"
                  color="primary"
                  icon="i-lucide-sparkles"
                  :loading="inviting"
                  @click="sendInvite"
                >
                  Enviar convite
                </UButton>
              </div>
            </div>
          </div>
        </UCard>

        <UserEmailsCard ref="emailsCard" :user="user" :pending="pending" />

        <!-- Zona de perigo -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-triangle-alert" class="size-4 text-error" />
              <h3 class="font-display font-semibold text-error">Zona de perigo</h3>
            </div>
          </template>
          <p class="text-sm text-gray-600 dark:text-gray-300">
            Remove o usuário e, em cascata, todas as suas páginas e blocos. Ação <strong>irreversível</strong>.
          </p>
          <p v-if="user.is_superadmin" class="mt-2 text-xs text-gray-600 dark:text-gray-400">
            Não é possível excluir um superadmin.
          </p>
          <div class="mt-4 flex justify-end">
            <UButton
              color="error"
              variant="subtle"
              icon="i-lucide-trash-2"
              :disabled="user.is_superadmin"
              @click="deleteOpen = true"
            >
              Excluir usuário
            </UButton>
          </div>
        </UCard>
      </div>
    </template>

    <ModerationModal
      v-model:open="suspendOpen"
      title="Suspender conta"
      confirm-label="Suspender"
      :loading="savingStatus"
      @confirm="saveStatus(false, $event)"
    >
      <p>
        <strong>{{ user?.name }}</strong> não consegue mais entrar e todas as páginas saem do ar. Nada é
        apagado, e você pode reativar quando quiser.
      </p>
      <p v-if="user && ['premium', 'gamer'].includes(user.plan)" class="mt-2 font-medium text-amber-800 dark:text-amber-300">
        Esta conta tem plano pago. Suspender não cancela a assinatura: se for definitivo, cancele na Stripe.
      </p>
    </ModerationModal>

    <ModerationModal
      v-model:open="blockOpen"
      title="Tirar página do ar"
      confirm-label="Tirar do ar"
      :loading="blocking"
      @confirm="blockTarget && setBlocked(blockTarget, true, $event)"
    >
      <strong>/{{ blockTarget?.slug }}</strong> sai do ar na hora. O dono continua com a conta e as
      outras páginas, e nada é apagado.
    </ModerationModal>

    <CreatePageModal v-if="user" v-model:open="newPageOpen" :user="user" />

    <!-- Modal excluir -->
    <UModal v-model:open="deleteOpen" title="Excluir usuário">
      <template #body>
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Tem certeza que deseja excluir <strong>{{ user?.name }}</strong>?
          As páginas e blocos dele também serão removidos. Essa ação não pode ser desfeita.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full sm:w-auto" @click="deleteOpen = false">
            Cancelar
          </UButton>
          <UButton color="error" :loading="deleting" class="w-full sm:w-auto" @click="confirmDelete">
            Sim, excluir
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
