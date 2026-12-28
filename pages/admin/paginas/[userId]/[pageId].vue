<script setup lang="ts">
import type { FetchError } from 'ofetch'
import type { LookFilter } from '~/utils/looks'
import type { Look } from '~/utils/paidLook'
import type { Profession } from '~/utils/professions'
import type { Block, ID, PageProgress, PublicBlock } from '~/types/api'
import type { PageDocument, PageReview } from '~/types/assist'

/**
 * O admin edita a página de outra pessoa. Tudo é rascunho até "Revisar e salvar", que
 * mostra de quem é a página e o que muda antes de gravar, de uma vez. As regras são as do
 * plano da pessoa. Ver composables/useAssistedEditor.ts.
 */
definePageMeta({
  layout: 'admin',
  middleware: 'superadmin',
  // Outra página = outra tela, do zero: nunca reaproveita o rascunho de alguém.
  key: (route) => route.path,
})

const route = useRoute()
const userId = String(route.params.userId)
const pageId = String(route.params.pageId)
const api = useAssistApi()
const toast = useToast()
const origin = useRequestURL().origin

const draft = useAssistedEditor(userId, pageId)
const { source, dirty, title, bio, avatarUrl, kind, profileMeta, lookDraft, tabs, blocks, activeTabId, activeBlocks } = draft
const { template, theme } = lookDraft

const loading = ref(true)
const error = ref<string | null>(null)
const lookFilter = ref<LookFilter>('standard')
async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    await draft.open()
    lookFilter.value = lookForPlan(source.value?.owner.plan)
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

const owner = computed(() => source.value?.owner)
const page = computed(() => source.value?.page)
const address = computed(() => `${origin}/${page.value?.slug ?? ''}`)
const back = `/admin/users/${userId}`
useHead(() => ({
  title: `${owner.value ? `Página de ${owner.value.name}` : 'Editar página'} · Admin · LinkLand`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))

const status = computed(() => {
  if (source.value?.on_air) return { label: 'No ar', color: 'success' as const }
  if (page.value?.is_published) return { label: 'Publicada, mas fora do ar', color: 'error' as const }
  return { label: 'Rascunho', color: 'neutral' as const }
})

// ---- Partes do editor ----
const EDITOR_TABS = [
  { value: 'content', label: 'Conteúdo', icon: 'i-lucide-blocks' },
  { value: 'look', label: 'Visual', icon: 'i-lucide-palette' },
] as const
const editorTab = ref<(typeof EDITOR_TABS)[number]['value']>('content')
const mobileTab = ref<'edit' | 'preview'>('edit')
const roomForMini = useMediaQuery('(max-width: 1159px) and (min-height: 700px)')
const miniPreview = computed(() => roomForMini.value && editorTab.value === 'look' && mobileTab.value === 'edit')

const progress: PageProgress = { level: 1, xp: 0, level_xp: 0, next_level_xp: 50 }
const preview = computed(() => ({
  template: template.value,
  title: title.value || 'Sem título',
  bio: bio.value,
  avatarUrl: avatarUrl.value,
  theme: theme.value,
  blocks: activeBlocks.value.filter((b) => b.is_active) as PublicBlock[],
  profileMeta: kind.value === 'gamer' && Object.values(profileMeta.value).some(Boolean) ? profileMeta.value : null,
  progress,
}))

const modelsOpen = ref(false)
const modelArea = ref<Profession>()
const look = computed({
  get: () => lookDraft.look.value,
  set: (next: Look) => {
    lookDraft.step()
    lookDraft.set(next)
  },
})

// ---- Blocos (só no rascunho) ----
const blockModalOpen = ref(false)
const editingBlock = ref<Block | null>(null)
const serviceNames = ref<string[]>([])
const hasServices = computed(() => blocks.value.some((b) => b.type === 'services'))
const pagePhone = computed(() => {
  const found = blocks.value.find((b) => b.type === 'whatsapp')
  return found?.type === 'whatsapp' ? found.config.phone : ''
})
function addBlock(): void {
  editingBlock.value = null
  serviceNames.value = []
  blockModalOpen.value = true
}
function startServices(profession: Profession): void {
  addBlock()
  serviceNames.value = profession.services
}
function editBlock(block: Block): void {
  editingBlock.value = block
  blockModalOpen.value = true
}
function onBlockSaved(block: Block): void {
  if (!blocks.value.some((b) => b.id === block.id)) blocks.value.push(block)
  draft.refreshActiveBlocks()
}
function keepOrder(): void {
  activeBlocks.value.forEach((b, i) => (b.position = i))
}
function toggleBlock(block: Block): void {
  block.is_active = !block.is_active
}
const duplicating = ref(false)
async function duplicateBlock(block: Block): Promise<void> {
  if (duplicating.value) return
  duplicating.value = true
  try {
    onBlockSaved(await draft.createBlock(pageId, {
      type: block.type,
      config: { ...block.config } as never,
      position: activeBlocks.value.length,
      tab_id: activeTabId.value,
    }))
  } catch (e) {
    toast.add({ title: 'Não foi possível duplicar', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    duplicating.value = false
  }
}
function removeBlock(block: Block): void {
  draft.removeBlock(block.id)
  toast.add({ title: 'Bloco tirado do rascunho', description: 'A página só muda quando você salvar.', color: 'neutral' })
}
function switchTab(id: ID): void {
  activeTabId.value = id
  draft.refreshActiveBlocks()
}

// ---- Revisar e salvar ----
/** A pessoa (ou outro admin) mudou a página depois que ela foi aberta aqui. */
const stale = ref(false)
const reviewOpen = ref(false)
const reviewing = ref(false)
const review = ref<PageReview | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)
// O que foi conferido na tela é exatamente o que vai ser salvo.
let reviewed: PageDocument | null = null

function failed(e: unknown, heading: string): string {
  const message = getApiErrorMessage(e)
  if ((e as FetchError).statusCode === 409) {
    stale.value = true
    reviewOpen.value = false
    publishOpen.value = false
  } else {
    toast.add({ title: heading, description: message, color: 'error', duration: 8000 })
  }
  return message
}

async function startReview(): Promise<void> {
  if (!source.value || reviewing.value) return
  reviewing.value = true
  saveError.value = null
  try {
    reviewed = JSON.parse(JSON.stringify(draft.document.value)) as PageDocument
    review.value = await api.review(userId, pageId, source.value.revision, reviewed)
    reviewOpen.value = true
  } catch (e) {
    failed(e, 'Ainda não dá para salvar')
  } finally {
    reviewing.value = false
  }
}
async function save(): Promise<void> {
  if (!source.value || !reviewed || saving.value) return
  saving.value = true
  saveError.value = null
  try {
    draft.load(await api.save(userId, pageId, source.value.revision, reviewed))
    reviewOpen.value = false
    toast.add({ title: `Página de ${owner.value?.name} salva`, color: 'success' })
  } catch (e) {
    saveError.value = failed(e, 'Nada foi salvo')
  } finally {
    saving.value = false
  }
}

const discardOpen = ref(false)
async function discard(): Promise<void> {
  discardOpen.value = false
  stale.value = false
  await load()
}

// ---- Publicar: decisão à parte, com confirmação ----
const publishOpen = ref(false)
const publishing = ref(false)
const authorized = ref(false)
watch(publishOpen, () => (authorized.value = false))
async function setPublished(): Promise<void> {
  if (!source.value || publishing.value) return
  const next = !page.value?.is_published
  publishing.value = true
  try {
    draft.load(await api.publish(userId, pageId, source.value.revision, next))
    publishOpen.value = false
    toast.add({ title: next ? 'Página publicada' : 'Página despublicada', color: 'success' })
  } catch (e) {
    failed(e, 'Não foi possível mudar a publicação')
  } finally {
    publishing.value = false
  }
}

const previewOpen = ref(false)

// ---- Sair com mudanças ----
const leaveOpen = ref(false)
let answer: ((leave: boolean) => void) | null = null
function resolveLeave(leave: boolean): void {
  leaveOpen.value = false
  answer?.(leave)
  answer = null
}
const canLeave = (): true | Promise<boolean> => {
  if (!dirty.value) return true
  answer?.(false)
  leaveOpen.value = true
  return new Promise((resolve) => (answer = resolve))
}
onBeforeRouteLeave(canLeave)
onBeforeRouteUpdate(canLeave)
useEventListener('beforeunload', (e: BeforeUnloadEvent) => {
  if (dirty.value) e.preventDefault()
})
</script>

<template>
  <div>
    <div v-if="loading" class="space-y-4">
      <USkeleton class="h-14 w-full" />
      <div class="grid gap-6 min-[1160px]:grid-cols-2">
        <USkeleton class="h-96 w-full rounded-xl" />
        <USkeleton class="mx-auto h-[500px] w-full max-w-[380px] rounded-[2rem]" />
      </div>
    </div>

    <div v-else-if="error || !source || !owner || !page" class="mx-auto max-w-md py-16 text-center">
      <UAlert color="error" variant="soft" icon="i-lucide-triangle-alert" title="Não foi possível abrir a página" :description="error ?? undefined" />
      <div class="mt-4 flex justify-center gap-2">
        <UButton variant="subtle" color="neutral" icon="i-lucide-refresh-cw" @click="load">Tentar novamente</UButton>
        <UButton :to="back" variant="ghost" color="neutral">Voltar</UButton>
      </div>
    </div>

    <template v-else>
      <AssistBanner :owner="owner" />

      <UAlert
        v-if="stale"
        class="mt-4"
        color="error"
        variant="soft"
        icon="i-lucide-git-compare-arrows"
        title="A página mudou enquanto você editava"
        description="A pessoa, ou outro admin, salvou algo depois que você abriu. Nada seu foi gravado, para não apagar o que ela fez. Copie o que precisar e abra a versão atual."
        data-testid="assist-stale"
      >
        <template #actions>
          <UButton size="sm" color="error" icon="i-lucide-refresh-cw" @click="dirty ? (discardOpen = true) : discard()">Abrir a versão atual</UButton>
        </template>
      </UAlert>
      <UAlert
        v-if="page.blocked_at || !owner.is_active"
        class="mt-4"
        color="warning"
        variant="soft"
        icon="i-lucide-eye-off"
        :title="page.blocked_at ? 'Esta página foi tirada do ar' : 'A conta desta pessoa está suspensa'"
        :description="page.blocked_reason || 'Você pode editar, mas os visitantes não veem.'"
      />

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-2">
          <UButton :to="back" icon="i-lucide-arrow-left" variant="ghost" color="neutral" size="sm">Voltar</UButton>
          <UBadge :color="status.color" variant="subtle" data-testid="assist-status">{{ status.label }}</UBadge>
          <span class="truncate text-sm text-gray-600 dark:text-gray-300">/{{ page.slug }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <UButton v-if="source.on_air" :href="address" target="_blank" icon="i-lucide-external-link" size="sm" variant="subtle" color="neutral">Ver página</UButton>
          <UButton icon="i-lucide-link" size="sm" variant="subtle" color="neutral" @click="previewOpen = true">Link de prévia</UButton>
          <UButton
            size="sm"
            :variant="page.is_published ? 'subtle' : 'solid'"
            :color="page.is_published ? 'neutral' : 'primary'"
            :icon="page.is_published ? 'i-lucide-eye-off' : 'i-lucide-globe'"
            :disabled="dirty || stale"
            :title="dirty ? 'Salve ou descarte as mudanças antes' : undefined"
            @click="publishOpen = true"
          >
            {{ page.is_published ? 'Despublicar' : 'Publicar' }}
          </UButton>
        </div>
      </div>

      <div class="mt-4 flex gap-2 min-[1160px]:hidden">
        <UButton class="flex-1 justify-center" :variant="mobileTab === 'edit' ? 'solid' : 'subtle'" color="neutral" @click="mobileTab = 'edit'">Editar</UButton>
        <UButton class="flex-1 justify-center" :variant="mobileTab === 'preview' ? 'solid' : 'subtle'" color="neutral" @click="mobileTab = 'preview'">Visualizar</UButton>
      </div>

      <div class="mt-4 grid gap-6 min-[1160px]:grid-cols-2">
        <div class="min-w-0 space-y-6 pb-24" :class="mobileTab !== 'edit' ? 'hidden min-[1160px]:block' : ''">
          <div class="flex gap-1 rounded-xl bg-gray-200/70 p-1 dark:bg-white/5" role="tablist" aria-label="Partes do editor">
            <button
              v-for="tab in EDITOR_TABS"
              :key="tab.value"
              type="button"
              role="tab"
              :aria-selected="editorTab === tab.value"
              class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              :class="editorTab === tab.value
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-gray-100'
                : 'text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100'"
              @click="editorTab = tab.value"
            >
              <UIcon :name="tab.icon" class="size-4 shrink-0" aria-hidden="true" />
              {{ tab.label }}
            </button>
          </div>

          <div v-show="editorTab === 'content'" class="space-y-6">
            <PageHeaderForm v-model:title="title" v-model:bio="bio" v-model:avatar-url="avatarUrl" :page-id="pageId" />
            <GamerProfileForm v-model:kind="kind" v-model:meta="profileMeta" />
            <UCard>
              <template #header>
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <UIcon name="i-lucide-blocks" class="size-4 text-gray-500" />
                    <h2 class="font-display font-semibold">Blocos</h2>
                    <UBadge color="neutral" variant="subtle" size="sm" class="tabular-nums" title="Blocos na página toda">
                      {{ blocks.length }}<template v-if="owner.limits.max_blocks_per_page"> de {{ owner.limits.max_blocks_per_page }}</template>
                    </UBadge>
                  </div>
                  <UButton icon="i-lucide-plus" size="sm" @click="addBlock">Adicionar</UButton>
                </div>
              </template>
              <SectionsBar
                :page-id="pageId"
                :tabs="tabs"
                :active-tab-id="activeTabId"
                :can-use="draft.hasFeature('multi_tab')"
                @switch="switchTab"
                @changed="draft.refreshActiveBlocks()"
                @upsell="draft.warnPlan()"
              />
              <BlockList
                v-model="activeBlocks"
                @reorder="keepOrder"
                @edit="editBlock"
                @remove="removeBlock"
                @toggle="toggleBlock"
                @duplicate="duplicateBlock"
                @add="addBlock"
              />
            </UCard>
          </div>

          <div v-show="editorTab === 'look'" class="space-y-6 [--editor-top:7.5rem] lg:[--editor-top:4.25rem]">
            <MiniPreview v-if="miniPreview" :page="preview" :can-undo="lookDraft.history.value.length > 0" @full="mobileTab = 'preview'" @undo="lookDraft.undo()" />
            <AreaModels v-model="look" v-model:profession="modelArea" v-model:open="modelsOpen" :has-services="hasServices" @services="startServices" />
            <LookFilterBar v-model="lookFilter" />
            <TemplatePicker v-model="template" v-model:filter="lookFilter" :page-kind="kind" @step="lookDraft.step()" />
            <AppearanceForm
              v-model="theme"
              v-model:filter="lookFilter"
              :template="template"
              :avatar-url="avatarUrl"
              :can-undo="lookDraft.history.value.length > 0"
              @step="lookDraft.step()"
              @undo="lookDraft.undo()"
            />
          </div>
        </div>

        <div class="min-w-0" :class="mobileTab !== 'preview' ? 'hidden min-[1160px]:block' : 'pb-24'">
          <div class="min-[1160px]:sticky min-[1160px]:top-16">
            <p class="mb-2 text-center text-xs font-medium text-gray-600 dark:text-gray-400">Pré-visualização do rascunho</p>
            <div class="mx-auto h-[500px] w-full max-w-[380px] overflow-y-auto rounded-[2.25rem] border-[6px] border-gray-900 bg-white shadow-2xl shadow-gray-900/20 ring-1 ring-gray-900/10 sm:h-[600px] dark:border-gray-700 dark:ring-white/10">
              <TemplateRenderer v-bind="preview" preview />
            </div>
          </div>
        </div>
      </div>

      <!-- Sempre visível: diz se há algo por salvar e nunca grava direto. -->
      <div
        class="fixed inset-x-3 bottom-4 z-40 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-xl sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 lg:left-[calc(50%+7.5rem)] dark:border-gray-700 dark:bg-gray-900"
        data-testid="assist-bar"
      >
        <span class="min-w-0 flex-1 text-sm text-gray-700 sm:whitespace-nowrap dark:text-gray-200" role="status">
          {{ dirty ? 'Rascunho, nada foi salvo' : 'Nenhuma mudança' }}
        </span>
        <UButton v-if="dirty" size="sm" variant="ghost" color="neutral" @click="discardOpen = true">Descartar</UButton>
        <UButton size="sm" icon="i-lucide-list-checks" :disabled="!dirty || stale" :loading="reviewing" @click="startReview">Revisar e salvar</UButton>
      </div>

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
      <AssistReviewModal v-model:open="reviewOpen" mode="save" :owner="owner" :address="address" :review="review" :loading="saving" :error="saveError" @confirm="save" />
      <PreviewLinkModal v-model:open="previewOpen" :user-id="userId" :page-id="pageId" :unsaved="dirty" />

      <UModal v-model:open="publishOpen" :title="page.is_published ? 'Despublicar esta página?' : 'Publicar esta página?'">
        <template #body>
          <div class="space-y-4 text-sm">
            <p>
              <strong>{{ address }}</strong> é de <strong>{{ owner.name }}</strong> (<span class="break-all">{{ owner.email }}</span>).
            </p>
            <template v-if="page.is_published">
              <p>Quem abrir o link deixa de ver a página na hora. Nada é apagado.</p>
            </template>
            <template v-else>
              <p>Qualquer pessoa vai poder abrir, com o nome e a imagem de quem é dono.</p>
              <UCheckbox v-model="authorized" :label="`${owner.name.split(' ')[0]} autorizou publicar`" />
            </template>
          </div>
        </template>
        <template #footer>
          <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="publishOpen = false">Cancelar</UButton>
            <UButton :loading="publishing" :disabled="!page.is_published && !authorized" class="w-full justify-center sm:w-auto" data-testid="assist-publish" @click="setPublished">
              {{ page.is_published ? 'Despublicar' : 'Publicar agora' }}
            </UButton>
          </div>
        </template>
      </UModal>

      <UModal v-model:open="discardOpen" title="Descartar o rascunho?">
        <template #body>
          <p class="text-sm text-gray-600 dark:text-gray-300">O que você mudou aqui se perde. A página de {{ owner.name }} continua como está.</p>
        </template>
        <template #footer>
          <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="discardOpen = false">Continuar editando</UButton>
            <UButton color="error" class="w-full justify-center sm:w-auto" @click="discard">Descartar</UButton>
          </div>
        </template>
      </UModal>

      <UModal :open="leaveOpen" title="Sair sem salvar?" @update:open="(v: boolean) => { if (!v) resolveLeave(false) }">
        <template #body>
          <p class="text-sm text-gray-600 dark:text-gray-300">Há mudanças que ainda não foram salvas. Se sair, elas se perdem, e a página de {{ owner.name }} continua como está.</p>
        </template>
        <template #footer>
          <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="resolveLeave(true)">Sair sem salvar</UButton>
            <UButton class="w-full justify-center sm:w-auto" @click="resolveLeave(false)">Continuar editando</UButton>
          </div>
        </template>
      </UModal>
    </template>
  </div>
</template>
