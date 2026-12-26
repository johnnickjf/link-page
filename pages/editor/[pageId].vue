<script setup lang="ts">
import type { LookFilter } from '~/utils/looks'
import type { Look } from '~/utils/paidLook'
import type { Profession } from '~/utils/professions'
import type { Block, GamerProfile, ID, PageKind, PageProgress, PageTab, PublicBlock } from '~/types/api'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const store = usePagesStore()
const toast = useToast()
const auth = useAuthStore()
const { copy } = useClipboard()
const { request } = useApi()
const { fetchMe } = useAuth()
const { open: openPremiumUpsell } = usePremiumUpsell()
const origin = useRequestURL().origin
const pageId = computed(() => String(route.params.pageId))
const canQr = computed(() => auth.canUseFeature('qr_code'))
const canTabs = computed(() => auth.canUseFeature('multi_tab'))

// ---- Abas do editor ----
const EDITOR_TABS = [
  { value: 'content', label: 'Conteúdo', icon: 'i-lucide-blocks' },
  { value: 'look', label: 'Visual', icon: 'i-lucide-palette' },
  { value: 'share', label: 'Compartilhar', icon: 'i-lucide-share-2' },
] as const
const editorTab = ref<(typeof EDITOR_TABS)[number]['value']>('content')

// Categoria dos estilos na aba Visual: abre na do plano da pessoa.
const lookFilter = ref<LookFilter>(lookForPlan(auth.user?.plan, auth.isSuperadmin))
// Modelos por área: cartão à parte das categorias, fechado até a pessoa querer ver.
const modelsOpen = ref(false)
const modelArea = ref<Profession>()

// Estado editável — alimenta o preview ao vivo.
const title = ref('')
const bio = ref('')
const avatarUrl = ref('')
const kind = ref<PageKind>('standard')
const profileMeta = ref<GamerProfile>({})
const savingProfile = ref(false)
// Nível real da página, para a prévia da barra de XP. Sem isso, mostra o nível 1.
const progress = ref<PageProgress>({ level: 1, xp: 0, level_xp: 0, next_level_xp: 50 })
const { pageStats } = useStats()
onMounted(async () => {
  try {
    progress.value = (await pageStats(pageId.value, 7)).progress
  } catch {
    // A prévia segue com o nível 1.
  }
})
// O cabeçalho só aparece em perfil gamer e com algo preenchido.
const previewMeta = computed(() =>
  kind.value === 'gamer' && Object.values(profileMeta.value).some(Boolean)
    ? profileMeta.value
    : null,
)
// Visual (tema + aparência): rascunho até salvar, com Desfazer e cópia neste aparelho.
const lookDraft = useLookDraft(pageId)
const { template, theme } = lookDraft
const slug = ref('')
const published = ref(false)
const blocked = ref<{ reason?: string | null } | null>(null)

// `blocks` = pool mestre (todos os blocos da página). `activeBlocks` = conjunto
// de trabalho da SEÇÃO ativa (mesmos objetos, filtrados) — é o que a BlockList
// edita. Sem seções, activeTabId=null e activeBlocks = todos os blocos (que têm
// tab_id null): idêntico ao comportamento atual.
const blocks = ref<Block[]>([])
const tabs = ref<PageTab[]>([])
const activeTabId = ref<ID | null>(null)
const activeBlocks = ref<Block[]>([])

function refreshActiveBlocks(): void {
  activeBlocks.value = blocks.value
    .filter((b) => b.tab_id === activeTabId.value)
    .sort((a, b) => a.position - b.position)
}

function switchTab(id: ID): void {
  activeTabId.value = id
  refreshActiveBlocks()
}

// Chamado após criar/renomear/excluir seção: recarrega seções + blocos (criar a
// 1ª seção reatribui os blocos soltos; excluir remove os blocos da seção).
async function onSectionsChanged(): Promise<void> {
  const [tbs, blks] = await Promise.all([
    store.fetchTabs(pageId.value),
    store.fetchBlocks(pageId.value),
  ])
  tabs.value = [...tbs]
  blocks.value = [...blks]
  if (!tabs.value.some((t) => t.id === activeTabId.value)) {
    activeTabId.value = tabs.value[0]?.id ?? null
  }
  refreshActiveBlocks()
}

// Snapshot do último estado salvo — usado para detectar dirty e reverter.
const savedTitle = ref('')
const savedBio = ref('')
const savedAvatarUrl = ref('')

function syncSnapshot(): void {
  savedTitle.value = title.value
  savedBio.value = bio.value
  savedAvatarUrl.value = avatarUrl.value
}

const headerDirty = computed(
  () =>
    title.value !== savedTitle.value ||
    bio.value !== savedBio.value ||
    avatarUrl.value !== savedAvatarUrl.value,
)
const isDirty = computed(() => headerDirty.value || lookDraft.dirty.value)

function revert(): void {
  title.value = savedTitle.value
  bio.value = savedBio.value
  avatarUrl.value = savedAvatarUrl.value
  lookDraft.revert()
}

const loading = ref(true)
const error = ref<string | null>(null)
const savingHeader = ref(false)
const savingPublish = ref(false)
const savingAppearance = ref(false)
const savingAll = ref(false)

useHead(() => ({
  title: `${title.value || 'Editor'} · LinkLand`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const [page, blks, tbs] = await Promise.all([
      store.getPage(pageId.value),
      store.fetchBlocks(pageId.value),
      store.fetchTabs(pageId.value),
    ])
    title.value = page.title
    bio.value = page.bio ?? ''
    avatarUrl.value = page.avatar_url ?? ''
    slug.value = page.slug
    published.value = page.is_published
    blocked.value = page.blocked_at ? { reason: page.blocked_reason } : null
    kind.value = page.kind ?? 'standard'
    profileMeta.value = { ...(page.profile_meta ?? {}) }
    blocks.value = [...blks]
    tabs.value = [...tbs]
    activeTabId.value = tabs.value[0]?.id ?? null
    refreshActiveBlocks()
    syncSnapshot()
    draftState.value = lookDraft.load({ template: page.template || 'minimal', theme: page.theme ?? {} })
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
const draftState = ref<ReturnType<typeof lookDraft.load>>('none')
onMounted(async () => {
  const payment = route.query.payment as string | undefined
  await load()
  if (error.value) return
  if (payment) {
    editorTab.value = 'look'
    await navigateTo({ path: route.path }, { replace: true })
    await afterPayment(payment)
  } else if (professionById(route.query.modelo)) {
    await tryModel(professionById(route.query.modelo)!)
  } else if (draftState.value !== 'none') {
    toast.add({
      title: 'Recuperamos o visual que você estava montando',
      description: 'Ele ainda não foi salvo. Toque em Salvar para publicar ou em Reverter para descartar.',
      color: 'info',
      duration: 8000,
    })
  }
})

/** Veio do cadastro para ver a versão Premium do modelo da área. É só rascunho. */
async function tryModel(profession: Profession): Promise<void> {
  editorTab.value = 'look'
  modelArea.value = profession
  modelsOpen.value = true
  await navigateTo({ path: route.path }, { replace: true })
  lookDraft.step()
  lookDraft.set(applyProfession(theme.value, profession.premium))
  toast.add({
    title: `Versão Premium para ${profession.name}`,
    description: 'É uma prévia: nada muda na sua página até você salvar. Para voltar, toque em Desfazer.',
    color: 'info',
    duration: 8000,
  })
}

/** Volta do pagamento: espera o plano ser ativado e salva o visual que ficou guardado. */
async function afterPayment(payment: string): Promise<void> {
  if (payment !== 'success') {
    toast.add({
      title: 'Nada foi cobrado',
      description: lookDraft.dirty.value ? 'O visual que você montou continua aqui, sem salvar.' : 'Volte quando quiser assinar.',
      color: 'neutral',
      duration: 8000,
    })
    return
  }
  // O aviso da Stripe costuma chegar em segundos, mas pode vir depois da pessoa.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await fetchMe().catch(() => {})
    if (auth.isPremium && !paid.value.length) break
    await new Promise((r) => setTimeout(r, 1500))
  }
  if (!auth.isPremium || paid.value.length) {
    toast.add({
      title: 'Pagamento recebido',
      description: 'Seu plano está sendo ativado. O visual está guardado aqui: tente salvar de novo em um minuto.',
      color: 'info',
      duration: 12000,
    })
    return
  }
  const plan = auth.user?.plan === 'gamer' ? 'Gamer' : 'Premium'
  lookFilter.value = lookForPlan(auth.user?.plan, auth.isSuperadmin)
  if (draftState.value === 'save' && lookDraft.dirty.value) {
    try {
      await _persistLook()
      toast.add({ title: `Seu plano ${plan} está ativo e o visual foi salvo!`, color: 'success', duration: 8000 })
      return
    } catch {
      // Continua como rascunho: a barra de salvar segue na tela.
    }
  }
  toast.add({ title: `Seu plano ${plan} está ativo!`, color: 'success', duration: 8000 })
}

// Preview mostra a SEÇÃO ativa (opção A: tudo troca por seção).
const previewBlocks = computed<PublicBlock[]>(() =>
  activeBlocks.value.filter((b) => b.is_active),
)
const publicUrl = computed(() => `${origin}/${slug.value}`)

// ---- Cabeçalho ----
async function _persistHeader(): Promise<void> {
  await store.updatePage(pageId.value, {
    title: title.value.trim(),
    bio: bio.value,
    avatar_url: avatarUrl.value,
  })
  savedTitle.value = title.value
  savedBio.value = bio.value
  savedAvatarUrl.value = avatarUrl.value
}

async function saveHeader(): Promise<void> {
  savingHeader.value = true
  try {
    await _persistHeader()
    toast.add({ title: 'Cabeçalho salvo', color: 'success' })
  } catch (e) {
    toast.add({
      title: 'Erro ao salvar',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  } finally {
    savingHeader.value = false
  }
}

// ---- Perfil gamer ----
async function saveKind(): Promise<void> {
  try {
    await store.updatePage(pageId.value, { kind: kind.value })
  } catch (e) {
    kind.value = kind.value === 'gamer' ? 'standard' : 'gamer'
    toast.add({ title: 'Não foi possível salvar', description: getApiErrorMessage(e), color: 'error' })
  }
}

async function saveProfile(): Promise<void> {
  savingProfile.value = true
  try {
    await store.updatePage(pageId.value, { profile_meta: profileMeta.value })
    toast.add({ title: 'Perfil salvo', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Não foi possível salvar', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingProfile.value = false
  }
}

// ---- Visual: tema + aparência ----
/** O que foi escolhido e o plano não inclui. O aviso só aparece ao salvar. */
const paid = computed(() => paidItems(lookDraft.look.value, lookDraft.saved.value, auth.hasFeature, store.templates))
const planModal = ref(false)

async function _persistLook(): Promise<void> {
  await store.updatePage(pageId.value, {
    ...(lookDraft.templateDirty.value && { template: template.value }),
    ...(lookDraft.themeDirty.value && { theme: theme.value }),
  })
  lookDraft.markSaved()
}

/** Salva o visual ou, se houver item de outro plano, abre o aviso. */
async function saveLook(): Promise<boolean> {
  if (!lookDraft.dirty.value) return true
  if (paid.value.length) {
    planModal.value = true
    return false
  }
  await _persistLook()
  return true
}

async function saveAppearance(): Promise<void> {
  savingAppearance.value = true
  try {
    if (await saveLook()) toast.add({ title: 'Visual salvo', color: 'success' })
  } catch (e) {
    toast.add({
      title: 'Erro ao salvar o visual',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  } finally {
    savingAppearance.value = false
  }
}

/** "Salvar sem os itens pagos": o resto do que a pessoa fez não se perde. */
async function saveWithoutPaid(): Promise<void> {
  lookDraft.step()
  lookDraft.set(withoutPaid(lookDraft.look.value, lookDraft.saved.value, paid.value, auth.hasFeature))
  await saveAppearance()
  planModal.value = false
}

// ---- Salvar tudo (barra flutuante) ----
async function saveAll(): Promise<void> {
  if (!isDirty.value || savingAll.value) return
  savingAll.value = true
  try {
    if (headerDirty.value) await _persistHeader()
    if (await saveLook()) toast.add({ title: 'Tudo salvo', color: 'success' })
  } catch (e) {
    toast.add({
      title: 'Erro ao salvar',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  } finally {
    savingAll.value = false
  }
}

// ---- Publicar ----
async function togglePublish(value: boolean): Promise<void> {
  const previous = published.value
  published.value = value
  savingPublish.value = true
  try {
    await store.publishPage(pageId.value, value)
    toast.add({
      title: value ? 'Página publicada' : 'Página despublicada',
      color: 'success',
    })
  } catch (e) {
    published.value = previous
    toast.add({
      title: 'Erro ao publicar',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  } finally {
    savingPublish.value = false
  }
}

// ---- Blocos ----
const blockModalOpen = ref(false)
const editingBlock = ref<Block | null>(null)
const serviceNames = ref<string[]>([])

function addBlock(): void {
  editingBlock.value = null
  serviceNames.value = []
  blockModalOpen.value = true
}
// ---- Modelos por área ----
const look = computed({
  get: () => lookDraft.look.value,
  set: (next: Look) => {
    lookDraft.step()
    lookDraft.set(next)
  },
})
const hasServices = computed(() => blocks.value.some((b) => b.type === 'services'))
const pagePhone = computed(() => {
  const found = blocks.value.find((b) => b.type === 'whatsapp')
  return found?.type === 'whatsapp' ? found.config.phone : ''
})
/** Abre o bloco já preenchido: nada entra na página antes de a pessoa conferir. */
function startServices(profession: Profession): void {
  addBlock()
  serviceNames.value = profession.services
}
function editBlock(block: Block): void {
  editingBlock.value = block
  blockModalOpen.value = true
}
function onBlockSaved(block: Block): void {
  const i = blocks.value.findIndex((b) => b.id === block.id)
  if (i >= 0) blocks.value[i] = block
  else blocks.value.push(block)
  refreshActiveBlocks()
}

async function persistOrder(): Promise<void> {
  try {
    // Reordena só dentro da seção ativa (activeTabId null = página sem seções).
    await store.reorderBlocks(
      pageId.value,
      activeBlocks.value.map((b) => b.id),
      activeTabId.value,
    )
    // activeBlocks compartilha os objetos com o pool mestre — atualizar a
    // posição aqui reflete no mestre; refreshActiveBlocks ordena por position.
    activeBlocks.value.forEach((b, i) => (b.position = i))
  } catch (e) {
    toast.add({
      title: 'Erro ao reordenar',
      description: getApiErrorMessage(e),
      color: 'error',
    })
    try {
      const blks = await store.fetchBlocks(pageId.value)
      blocks.value = [...blks]
      refreshActiveBlocks()
    } catch {
      // Mantém a ordem local se o resync também falhar.
    }
  }
}

async function toggleBlock(block: Block): Promise<void> {
  const next = !block.is_active
  block.is_active = next
  try {
    await store.updateBlock(block.id, { is_active: next })
  } catch (e) {
    block.is_active = !next
    toast.add({
      title: 'Erro ao atualizar',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  }
}

const duplicatingBlock = ref(false)
async function duplicateBlock(block: Block): Promise<void> {
  if (duplicatingBlock.value) return
  duplicatingBlock.value = true
  try {
    const created = await store.createBlock(pageId.value, {
      type: block.type,
      config: { ...block.config } as never,
      position: activeBlocks.value.length,
      tab_id: activeTabId.value,
    })
    blocks.value.push(created)
    refreshActiveBlocks()
    toast.add({ title: 'Bloco duplicado', color: 'success' })
  } catch (e) {
    toast.add({
      title: 'Erro ao duplicar',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  } finally {
    duplicatingBlock.value = false
  }
}

const blockToDelete = ref<Block | null>(null)
const deletingBlock = ref(false)
async function confirmDeleteBlock(): Promise<void> {
  const target = blockToDelete.value
  if (!target) return
  deletingBlock.value = true
  try {
    await store.deleteBlock(target.id)
    blocks.value = blocks.value.filter((b) => b.id !== target.id)
    refreshActiveBlocks()
    blockToDelete.value = null
    toast.add({ title: 'Bloco excluído', color: 'success' })
  } catch (e) {
    toast.add({
      title: 'Erro ao excluir',
      description: getApiErrorMessage(e),
      color: 'error',
    })
  } finally {
    deletingBlock.value = false
  }
}

const mobileTab = ref<'edit' | 'preview'>('edit')
// Tela deitada ou muito baixa não tem espaço para a prévia fixa.
const roomForMini = useMediaQuery('(max-width: 1023px) and (min-height: 600px)')
const miniPreview = computed(
  () => roomForMini.value && editorTab.value === 'look' && mobileTab.value === 'edit',
)

// ---- QR Code (premium) ----
const qrLoading = ref(false)
const qrDataUrl = ref('')

async function generateQr(): Promise<void> {
  if (!canQr.value || !published.value) return
  qrLoading.value = true
  try {
    await request(`/page/${pageId.value}/qr`)
    const { toDataURL } = await import('qrcode')
    qrDataUrl.value = await toDataURL(publicUrl.value, {
      width: 220,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    })
  } catch {
    qrDataUrl.value = ''
    toast.add({ title: 'Erro ao gerar QR Code', color: 'error' })
  } finally {
    qrLoading.value = false
  }
}

async function copyPublicUrl(): Promise<void> {
  await copy(publicUrl.value)
  toast.add({ title: 'Link copiado!', color: 'success' })
}
</script>

<template>
  <div>
    <!-- Loading -->
    <div v-if="loading" class="space-y-4">
      <USkeleton class="h-9 w-40" />
      <div class="grid gap-6 lg:grid-cols-2">
        <USkeleton class="h-96 w-full rounded-xl" />
        <USkeleton class="mx-auto h-[500px] w-full max-w-[380px] rounded-[2rem] sm:h-[640px]" />
      </div>
    </div>

    <!-- Erro -->
    <div v-else-if="error" class="mx-auto max-w-md py-16 text-center">
      <UAlert
        color="error"
        variant="soft"
        icon="i-lucide-triangle-alert"
        title="Não foi possível abrir a página"
        :description="error"
      />
      <div class="mt-4 flex justify-center gap-2">
        <UButton variant="subtle" color="neutral" icon="i-lucide-refresh-cw" @click="load">
          Tentar novamente
        </UButton>
        <UButton to="/dashboard" variant="ghost" color="neutral">
          Voltar ao dashboard
        </UButton>
      </div>
    </div>

    <!-- Editor -->
    <template v-else>
      <BlockedPageAlert v-if="blocked" :reason="blocked.reason" class="mb-4" />

      <!-- Barra superior -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <UButton
          to="/dashboard"
          icon="i-lucide-arrow-left"
          variant="ghost"
          color="neutral"
          size="sm"
        >
          Voltar
        </UButton>

        <div class="flex items-center gap-2">
          <div class="flex items-center gap-2">
            <USwitch
              aria-label="Página publicada"
              :model-value="published"
              :disabled="savingPublish"
              @update:model-value="togglePublish"
            />
            <span class="text-sm text-gray-600 dark:text-gray-300">
              {{ published ? 'Publicado' : 'Rascunho' }}
            </span>
          </div>
          <UButton
            v-if="published"
            aria-label="Copiar link da página"
            icon="i-lucide-copy"
            size="sm"
            variant="subtle"
            color="neutral"
            @click="copyPublicUrl"
          >
            <span class="hidden sm:inline">Copiar link</span>
          </UButton>
          <UButton
            v-if="published"
            :href="publicUrl"
            target="_blank"
            aria-label="Ver página publicada"
            icon="i-lucide-external-link"
            size="sm"
            variant="subtle"
            color="neutral"
          >
            <span class="hidden sm:inline">Ver página</span>
          </UButton>
          <UButton
            v-if="!published"
            :to="`/preview/${pageId}`"
            target="_blank"
            aria-label="Pré-visualizar página"
            icon="i-lucide-eye"
            size="sm"
            variant="subtle"
            color="neutral"
          >
            <span class="hidden sm:inline">Pré-visualizar</span>
          </UButton>
        </div>
      </div>

      <!-- Abas (mobile) -->
      <div class="mt-4 flex gap-2 lg:hidden">
        <UButton
          class="flex-1 justify-center"
          :variant="mobileTab === 'edit' ? 'solid' : 'subtle'"
          color="neutral"
          @click="mobileTab = 'edit'"
        >
          Editar
        </UButton>
        <UButton
          class="flex-1 justify-center"
          :variant="mobileTab === 'preview' ? 'solid' : 'subtle'"
          color="neutral"
          @click="mobileTab = 'preview'"
        >
          Visualizar
        </UButton>
      </div>

      <div class="mt-4 grid gap-6 lg:grid-cols-2">
        <!-- Edição -->
        <div
          class="min-w-0 space-y-6"
          :class="[mobileTab !== 'edit' ? 'hidden lg:block' : '', isDirty ? 'pb-24 sm:pb-6' : '']"
        >
          <div class="flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-white/5" role="tablist" aria-label="Partes do editor">
            <button
              v-for="tab in EDITOR_TABS"
              :key="tab.value"
              type="button"
              role="tab"
              :aria-selected="editorTab === tab.value"
              class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-1.5 py-2 text-[13px] font-medium transition sm:px-2 sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              :class="editorTab === tab.value
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-gray-100'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'"
              @click="editorTab = tab.value"
            >
              <!-- Em celular pequeno o ícone sai para o rótulo caber. -->
              <UIcon :name="tab.icon" class="hidden size-4 shrink-0 min-[400px]:block" aria-hidden="true" />
              {{ tab.label }}
            </button>
          </div>

          <!-- v-show: alternar não perde o que ainda não foi salvo. -->
          <div v-show="editorTab === 'content'" class="space-y-6">
          <PageHeaderForm
            v-model:title="title"
            v-model:bio="bio"
            v-model:avatar-url="avatarUrl"
            :page-id="pageId"
            :saving="savingHeader"
            @save="saveHeader"
          />

          <GamerProfileForm
            v-model:kind="kind"
            v-model:meta="profileMeta"
            :saving="savingProfile"
            @save-kind="saveKind"
            @save-meta="saveProfile"
          />

          <UCard>
            <template #header>
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <UIcon name="i-lucide-blocks" class="size-4 text-gray-500" />
                  <h2 class="font-display font-semibold">Blocos</h2>
                  <UBadge v-if="activeBlocks.length" color="neutral" variant="subtle" size="sm" class="tabular-nums">
                    {{ activeBlocks.length }}
                  </UBadge>
                </div>
                <UButton icon="i-lucide-plus" size="sm" @click="addBlock">
                  Adicionar
                </UButton>
              </div>
            </template>

            <!-- Seções (premium): troca qual conjunto de blocos está sendo
                 editado. Não-premium: teaser travado -> upsell. -->
            <SectionsBar
              :page-id="pageId"
              :tabs="tabs"
              :active-tab-id="activeTabId"
              :can-use="canTabs"
              @switch="switchTab"
              @changed="onSectionsChanged"
              @upsell="openPremiumUpsell"
            />

            <BlockList
              v-model="activeBlocks"
              @reorder="persistOrder"
              @edit="editBlock"
              @remove="(b) => (blockToDelete = b)"
              @toggle="toggleBlock"
              @duplicate="duplicateBlock"
              @add="addBlock"
            />
          </UCard>

          </div>

          <div v-show="editorTab === 'look'" class="space-y-6">
          <!-- No celular a prévia completa fica em outra aba: esta acompanha a tela para a
               pessoa ver o resultado de cada toque na hora. -->
          <div
            v-if="miniPreview"
            class="sticky top-16 z-30 -mx-1 flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-3 shadow-lg shadow-gray-900/10 dark:border-gray-700 dark:bg-gray-900"
            data-testid="mini-preview"
          >
            <div class="h-[190px] w-[172px] shrink-0 overflow-hidden rounded-xl ring-1 ring-gray-900/10" aria-hidden="true" inert>
              <div class="h-[432px] w-[391px] origin-top-left scale-[0.44] overflow-hidden">
                <TemplateRenderer
                  :template="template"
                  :title="title || 'Sua página'"
                  :bio="bio"
                  :avatar-url="avatarUrl"
                  :theme="theme"
                  :blocks="previewBlocks"
                  :profile-meta="previewMeta"
                  :progress="progress"
                  preview
                />
              </div>
            </div>
            <div class="min-w-0 flex-1 space-y-2">
              <p class="text-sm font-medium">Como está ficando</p>
              <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-smartphone" block @click="mobileTab = 'preview'">
                Ver tudo
              </UButton>
              <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-undo-2" block class="max-[359px]:px-1 max-[359px]:text-xs" :disabled="!lookDraft.history.value.length" @click="lookDraft.undo()">
                Desfazer
              </UButton>
            </div>
          </div>

          <!-- Fora das categorias: é um ponto de partida, com versão grátis e Premium. -->
          <section class="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" data-testid="area-models">
            <h2>
              <button
                type="button"
                class="flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                :aria-expanded="modelsOpen"
                aria-controls="area-models-panel"
                data-testid="area-models-toggle"
                @click="modelsOpen = !modelsOpen"
              >
                <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                  <UIcon name="i-lucide-briefcase-business" class="size-5" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block font-display font-semibold">Profissões</span>
                  <span class="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">Modelos prontos, com versão grátis e Premium</span>
                </span>
                <UIcon name="i-lucide-chevron-down" class="size-5 shrink-0 text-gray-500 transition-transform motion-reduce:transition-none" :class="{ 'rotate-180': modelsOpen }" aria-hidden="true" />
              </button>
            </h2>
            <div v-if="modelsOpen" id="area-models-panel" class="px-4 pb-4">
              <p class="mb-3 text-sm text-gray-600 dark:text-gray-300">
                Toque na sua área. Depois você muda o que quiser, e seus textos e links continuam iguais.
              </p>
              <ProfessionPicker v-model="look" v-model:profession="modelArea" :has-services="hasServices" @services="startServices" />
            </div>
          </section>

          <LookFilterBar v-model="lookFilter" />

          <TemplatePicker v-model="template" v-model:filter="lookFilter" :page-kind="kind" @step="lookDraft.step()" />

          <AppearanceForm
            v-model="theme"
            v-model:filter="lookFilter"
            :template="template"
            :avatar-url="avatarUrl"
            :saving="savingAppearance"
            :can-undo="lookDraft.history.value.length > 0"
            @save="saveAppearance"
            @step="lookDraft.step()"
            @undo="lookDraft.undo()"
          />

          </div>

          <div v-show="editorTab === 'share'" class="space-y-6">
          <!-- QR Code -->
          <UCard v-if="canQr">
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-qr-code" class="size-4 text-gray-500" />
                <h2 class="font-display font-semibold">QR Code</h2>
              </div>
            </template>
            <div class="space-y-3">
              <template v-if="published">
                <div v-if="qrLoading" class="flex justify-center py-6">
                  <USkeleton class="size-[220px] rounded-lg" />
                </div>
                <div v-else-if="qrDataUrl" class="flex flex-col items-center gap-3">
                  <img :src="qrDataUrl" alt="QR Code" class="size-[220px] rounded-lg border border-gray-200 dark:border-gray-700" />
                  <div class="flex gap-2">
                    <a :href="qrDataUrl" :download="`qr-${slug}.png`">
                      <UButton icon="i-lucide-download" size="sm" variant="subtle" color="neutral">
                        Baixar
                      </UButton>
                    </a>
                    <UButton icon="i-lucide-refresh-cw" size="sm" variant="ghost" color="neutral" @click="generateQr">
                      Atualizar
                    </UButton>
                  </div>
                </div>
                <div v-else class="flex flex-col items-center gap-3 py-4 text-center">
                  <p class="text-sm text-gray-500 dark:text-gray-400">
                    Gere o QR Code desta página para compartilhar offline.
                  </p>
                  <UButton icon="i-lucide-qr-code" :loading="qrLoading" @click="generateQr">
                    Gerar QR Code
                  </UButton>
                </div>
              </template>
              <p v-else class="py-2 text-center text-sm text-gray-500 dark:text-gray-400">
                Publique a página para gerar o QR Code.
              </p>
            </div>
          </UCard>
          <UCard v-else class="cursor-pointer" @click="openPremiumUpsell">
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-qr-code" class="size-4 text-gray-500" />
                <h2 class="font-display font-semibold">QR Code</h2>
                <UBadge color="primary" variant="subtle" size="sm">Premium</UBadge>
              </div>
            </template>
            <p class="text-sm text-gray-500 dark:text-gray-400">
              Gere e baixe o QR Code da sua página no plano Premium.
            </p>
          </UCard>
          </div>
        </div>

        <!-- Preview -->
        <div class="min-w-0" :class="mobileTab !== 'preview' ? 'hidden lg:block' : ''">
          <div class="lg:sticky lg:top-6">
            <p class="mb-2 text-center text-xs font-medium text-gray-500">Pré-visualização</p>
            <div
              class="mx-auto h-[500px] w-full max-w-[380px] overflow-y-auto rounded-[2.25rem] border-[6px] border-gray-900 bg-white shadow-2xl shadow-gray-900/20 ring-1 ring-gray-900/10 dark:border-gray-700 dark:ring-white/10 sm:h-[640px]"
            >
              <TemplateRenderer
                :template="template"
                :title="title || 'Sua página'"
                :bio="bio"
                :avatar-url="avatarUrl"
                :theme="theme"
                :blocks="previewBlocks"
                :profile-meta="previewMeta"
                :progress="progress"
                preview
              />
            </div>
            <p class="mx-auto mt-2.5 max-w-[380px] truncate text-center text-xs text-gray-500 dark:text-gray-400">
              {{ publicUrl }}
            </p>
          </div>
        </div>
      </div>
    </template>

    <!-- Barra flutuante de save -->
    <Transition name="save-bar">
      <div
        v-if="isDirty"
        class="fixed bottom-4 left-3 right-3 z-50 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-xl max-[359px]:gap-2 max-[359px]:px-2.5 dark:border-gray-700 dark:bg-gray-900 sm:left-1/2 sm:right-auto sm:bottom-6 sm:w-auto sm:-translate-x-1/2"
      >
        <UIcon name="i-lucide-circle-dot" class="size-3.5 shrink-0 text-amber-500" />
        <span class="flex-1 text-sm text-gray-600 dark:text-gray-300 sm:flex-none">Alterações não salvas</span>
        <div class="flex shrink-0 items-center gap-2">
          <UButton
            size="sm"
            variant="ghost"
            color="neutral"
            icon="i-lucide-rotate-ccw"
            :disabled="savingAll"
            @click="revert"
          >
            Reverter
          </UButton>
          <UButton
            size="sm"
            icon="i-lucide-save"
            :loading="savingAll"
            @click="saveAll"
          >
            Salvar
          </UButton>
        </div>
      </div>
    </Transition>

    <PlanSaveModal
      v-model:open="planModal"
      :items="paid"
      :page-id="pageId"
      :saving="savingAppearance"
      @checkout="lookDraft.keepForCheckout()"
      @save-without="saveWithoutPaid"
    />

    <!-- Modal criar/editar bloco -->
    <BlockEditorModal
      v-model:open="blockModalOpen"
      :page-id="pageId"
      :block="editingBlock"
      :next-position="activeBlocks.length"
      :tab-id="activeTabId"
      :page-kind="kind"
      :service-names="serviceNames"
      :phone="pagePhone"
      @saved="onBlockSaved"
    />

    <!-- Modal excluir bloco -->
    <UModal
      :open="!!blockToDelete"
      title="Excluir bloco"
      @update:open="(v: boolean) => { if (!v) blockToDelete = null }"
    >
      <template #body>
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Tem certeza que deseja excluir este bloco? Essa ação não pode ser
          desfeita.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full sm:w-auto" @click="blockToDelete = null">
            Cancelar
          </UButton>
          <UButton color="error" :loading="deletingBlock" class="w-full sm:w-auto" @click="confirmDeleteBlock">
            Excluir
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.save-bar-enter-active,
.save-bar-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.save-bar-enter-from,
.save-bar-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(12px);
}
</style>
