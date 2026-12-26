<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { CreateBlockPayload, PageKind, PublicBlock, Theme } from '~/types/api'
import type { Profession } from '~/utils/professions'
import type { Look } from '~/utils/paidLook'

/**
 * Primeira página em três telas: nome, visual e contatos. A página já nasce publicada. Cada tela já faz de
 * verdade, em vez de explicar o editor; dá para sair a qualquer momento sem perder nada.
 */
const emit = defineEmits<{ done: [] }>()

const pagesStore = usePagesStore()
const auth = useAuthStore()
const toast = useToast()
const origin = useRequestURL().origin

const steps = ['Crie sua página', 'Escolha o visual', 'Coloque seus contatos', 'Sua página está no ar!']
const step = ref(1)
const current = computed(() => steps[step.value - 1]!)
const busy = ref(false)
const error = ref<string | null>(null)

const pageId = ref<string | null>(null)
const pageSlug = ref('')
const firstName = computed(() => auth.user?.name?.split(' ')[0] ?? '')

/** Roda a ação da tela e só avança se ela der certo. */
async function advance(action: () => Promise<void>): Promise<void> {
  busy.value = true
  error.value = null
  try {
    await action()
    step.value += 1
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    busy.value = false
  }
}

// ---- 1. Página ----
const { get: getSignupKind, clear: clearSignupKind } = useSignupKind()
const form = reactive({ title: '', slug: '', kind: getSignupKind() as PageKind })
let lastAuto = ''
watch(
  () => form.title,
  (title) => {
    if (form.slug !== lastAuto) return
    lastAuto = slugify(title)
    form.slug = lastAuto
  },
)
const isGamer = computed(() => form.kind === 'gamer')

function validateCreate(s: Partial<typeof form>): FormError[] {
  const errors: FormError[] = []
  if (!s.title?.trim()) errors.push({ name: 'title', message: 'Informe um nome' })
  if (!s.slug) errors.push({ name: 'slug', message: 'Informe um endereço' })
  else if (!isValidSlugFormat(s.slug)) {
    errors.push({ name: 'slug', message: 'Use 3–40 caracteres: minúsculas, números e hífen' })
  }
  return errors
}

function onCreate(e: FormSubmitEvent<typeof form>): Promise<void> {
  return advance(async () => {
    const page = await pagesStore.createPage({
      slug: e.data.slug,
      title: e.data.title.trim(),
      kind: form.kind,
      template: isGamer.value ? 'arcade' : 'minimal',
    })
    look.value = { template: page.template || 'minimal', theme: {} }
    // Quem veio de uma página de profissão já começa pelo modelo dela.
    if (profession.value) look.value = applyProfession({}, profession.value.free)
    clearSignupKind()
    clearSignupModel()
    pageId.value = page.id
    pageSlug.value = page.slug
  })
}

// ---- 2. Visual ----
const { get: getSignupModel, clear: clearSignupModel } = useSignupModel()
const chosenProfession = ref<Profession | undefined>(professionById(getSignupModel()))
const profession = computed(() => (isGamer.value ? undefined : chosenProfession.value))
const look = ref<Look>({ template: 'minimal', theme: {} })
const theme = computed({
  get: () => look.value.theme,
  set: (next: Theme) => { look.value = { ...look.value, theme: next } },
})
function saveLook(): Promise<void> {
  return advance(async () => {
    await pagesStore.updatePage(pageId.value!, { ...look.value })
  })
}

// ---- 3. Contatos ----
const contacts = reactive({ social: '', whatsapp: '', site: '' })
/** Serviços da área que a pessoa marcou. Começa vazio: só entra o que ela faz. */
const services = ref<string[]>([])
watch(profession, () => { services.value = [] })
function toggleService(name: string): void {
  services.value = services.value.includes(name)
    ? services.value.filter((s) => s !== name)
    : [...services.value, name]
}
const socialField = computed(() =>
  isGamer.value
    ? { network: 'twitch', label: 'Twitch', icon: 'i-simple-icons-twitch', base: 'https://twitch.tv/' }
    : { network: 'instagram', label: 'Instagram', icon: 'i-simple-icons-instagram', base: 'https://instagram.com/' },
)

/** Aceita "@nome", "nome" ou o link inteiro. */
function socialUrl(value: string): string {
  const text = value.trim()
  if (/[/.]\w+\/|^https?:/i.test(text)) return /^https?:/i.test(text) ? text : `https://${text}`
  return socialField.value.base + encodeURIComponent(text.replace(/^@/, ''))
}

function validateContacts(s: Partial<typeof contacts>): FormError[] {
  const errors: FormError[] = []
  const digits = (s.whatsapp ?? '').replace(/\D/g, '')
  if (s.whatsapp?.trim() && (digits.length < 10 || digits.length > 15)) {
    errors.push({ name: 'whatsapp', message: 'Informe o número com DDD' })
  }
  if (services.value.length && !s.whatsapp?.trim()) {
    errors.push({ name: 'whatsapp', message: 'Coloque o WhatsApp que recebe os pedidos' })
  }
  if (/\s/.test(s.social?.trim() ?? '')) {
    errors.push({ name: 'social', message: 'Informe só o nome de usuário' })
  }
  const site = s.site?.trim()
  if (site && (/\s/.test(site) || !site.includes('.') || !safeUrl(site))) {
    errors.push({ name: 'site', message: 'Informe um endereço como meusite.com.br' })
  }
  return errors
}

// Lista do que falta criar: se uma chamada falhar, tentar de novo não repete as outras.
const added: string[] = []
function saveContacts(): Promise<void> {
  return advance(async () => {
    const blocks: [string, CreateBlockPayload | null][] = [
      ['social', contacts.social.trim()
        ? { type: 'social', config: { network: socialField.value.network, url: socialUrl(contacts.social) } }
        : null],
      ['whatsapp', contacts.whatsapp.trim()
        ? { type: 'whatsapp', config: { phone: whatsappNumber(contacts.whatsapp), label: 'Chamar no WhatsApp' } }
        : null],
      ['services', services.value.length && profession.value
        ? {
            type: 'services',
            config: {
              title: 'Serviços',
              phone: whatsappNumber(contacts.whatsapp),
              // Na ordem do modelo, sem preço: quem coloca é a pessoa, no editor.
              items: profession.value.services.filter((s) => services.value.includes(s)).map((name) => ({ name })),
            },
          }
        : null],
      ['site', contacts.site.trim()
        ? { type: 'link', config: { label: 'Meu site', url: safeUrl(contacts.site)! } }
        : null],
    ]
    for (const [key, payload] of blocks) {
      if (!payload || added.includes(key)) continue
      await pagesStore.createBlock(pageId.value!, payload)
      added.push(key)
    }
  })
}

// A prévia mostra os contatos digitados e completa com exemplos.
const previewBlocks = computed<PublicBlock[]>(() => [
  { type: 'social', position: 0, config: { network: socialField.value.network, url: '#' } },
  ...(profession.value
    ? [{
        type: 'services' as const,
        position: 1,
        config: { phone: DEMO_PHONE, items: profession.value.services.slice(0, 2).map((name) => ({ name })) },
      }]
    : ['Meu site', 'Fale comigo', isGamer.value ? 'Minha live' : 'Novidades'].map((label, i) => ({
        type: 'link' as const,
        position: i + 1,
        config: { label, url: '#' },
      }))),
])

// ---- 4. Pronto ----
const publicUrl = computed(() => `${origin}/${pageSlug.value}`)
const { copy } = useClipboard()
async function copyLink(): Promise<void> {
  await copy(publicUrl.value)
  toast.add({ title: 'Link copiado!', color: 'success' })
}

async function goToEditor(model?: string): Promise<void> {
  const id = pageId.value
  emit('done') // marca como visto antes de sair, para o tutorial não voltar
  if (id) await navigateTo({ path: `/editor/${id}`, query: model ? { modelo: model } : {} })
}
</script>

<template>
  <UModal :open="true" :dismissible="false" :close="false" :title="current" :description="`Passo ${step} de ${steps.length}`" :ui="{ content: 'sm:max-w-lg' }">
    <template #body>
      <div class="-mt-2 mb-5 flex items-center gap-4">
        <div class="flex flex-1 gap-1" aria-hidden="true">
          <div
            v-for="(_, i) in steps"
            :key="i"
            class="h-1 flex-1 rounded-full transition-colors duration-300"
            :class="i < step ? 'bg-primary-500' : 'bg-gray-200 dark:bg-gray-700'"
          />
        </div>
        <button
          v-if="step < steps.length"
          type="button"
          class="rounded text-xs text-gray-600 underline underline-offset-2 hover:text-gray-900 focus-visible:outline-2 dark:text-gray-400 dark:hover:text-gray-100"
          @click="pageId ? goToEditor() : emit('done')"
        >
          {{ pageId ? 'Ir direto ao editor' : 'Pular tutorial' }}
        </button>
      </div>

      <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-triangle-alert" :description="error" class="mb-4" role="alert" />

      <!-- 1. Página -->
      <UForm v-if="step === 1" :state="form" :validate="validateCreate" class="space-y-4" @submit="onCreate">
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Olá{{ firstName ? `, ${firstName}` : '' }}! Em um minuto sua página fica pronta.
        </p>
        <PageKindPicker v-model="form.kind" />
        <UFormField label="Nome da página" name="title">
          <UInput v-model="form.title" size="lg" placeholder="Seu nome ou da sua empresa" class="w-full" autofocus />
        </UFormField>
        <UFormField label="Endereço público" name="slug" :hint="`${origin.replace(/^https?:\/\//, '')}/${form.slug || 'meu-endereco'}`">
          <UInput v-model="form.slug" size="lg" placeholder="meu-endereco" autocapitalize="off" spellcheck="false" class="w-full" />
        </UFormField>
        <UButton type="submit" size="lg" block :loading="busy">Continuar</UButton>
      </UForm>

      <!-- 2. Visual -->
      <div v-else-if="step === 2" class="space-y-5">
        <div class="sticky top-0 z-10 mx-auto h-56 w-full max-w-[300px] overflow-hidden rounded-2xl ring-1 ring-gray-900/10" aria-hidden="true" inert>
          <div class="h-[362px] w-[484px] origin-top-left scale-[0.62] overflow-hidden">
            <LazyTemplateRenderer :template="look.template" :title="form.title" :theme="theme" :blocks="previewBlocks" preview />
          </div>
        </div>
        <div v-if="!isGamer">
          <h3 class="text-sm font-medium">Qual é a sua área?</h3>
          <p class="mb-3 text-xs text-gray-600 dark:text-gray-300">Toque para usar um modelo pronto. Se não achar a sua, escolha só as cores abaixo.</p>
          <ProfessionPicker v-model="look" v-model:profession="chosenProfession" compact />
        </div>
        <KitPicker v-model="theme" :template="look.template" />
      </div>

      <!-- 3. Contatos -->
      <UForm v-else-if="step === 3" id="onboarding-contacts" :state="contacts" :validate="validateContacts" class="space-y-4" @submit="saveContacts">
        <p class="text-sm text-gray-600 dark:text-gray-300">Preencha o que tiver. O resto você coloca depois.</p>
        <UFormField :label="socialField.label" name="social">
          <UInput v-model="contacts.social" size="lg" :icon="socialField.icon" placeholder="@seu.usuario" autocapitalize="off" spellcheck="false" class="w-full" />
        </UFormField>
        <UFormField label="WhatsApp" name="whatsapp">
          <UInput v-model="contacts.whatsapp" size="lg" icon="i-simple-icons-whatsapp" type="tel" inputmode="tel" placeholder="(11) 99999-9999" class="w-full" />
        </UFormField>
        <div v-if="profession" role="group" aria-labelledby="onboarding-services">
          <p id="onboarding-services" class="text-sm font-medium">O que você faz?</p>
          <p class="mb-2 text-xs text-gray-600 dark:text-gray-300">Marque e a página já mostra, com botão de pedir no WhatsApp. O preço você coloca depois.</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="name in profession.services"
              :key="name"
              type="button"
              :aria-pressed="services.includes(name)"
              class="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              :class="services.includes(name)
                ? 'border-primary-600 bg-primary-600 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-gray-950'
                : 'border-gray-300 hover:border-gray-400 dark:border-gray-600'"
              @click="toggleService(name)"
            >
              <UIcon :name="services.includes(name) ? 'i-lucide-check' : 'i-lucide-plus'" class="size-4" aria-hidden="true" />
              {{ name }}
            </button>
          </div>
        </div>
        <UFormField label="Site ou outro link" name="site">
          <UInput v-model="contacts.site" size="lg" icon="i-lucide-link" inputmode="url" placeholder="meusite.com.br" autocapitalize="off" spellcheck="false" class="w-full" />
        </UFormField>
      </UForm>

      <!-- 4. Pronto -->
      <div v-else class="space-y-4 text-center">
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Copie o link e coloque na bio do Instagram, do TikTok ou onde quiser. Dá para mudar tudo quando quiser.
        </p>
        <button
          type="button"
          class="flex w-full items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-sm transition hover:border-primary-400 focus-visible:outline-2 dark:border-gray-700 dark:bg-gray-800"
          :aria-label="`Copiar o link ${publicUrl}`"
          @click="copyLink"
        >
          <UIcon name="i-lucide-link" class="size-4 shrink-0 text-gray-500" />
          <span class="min-w-0 flex-1 truncate text-left">{{ publicUrl.replace(/^https?:\/\//, '') }}</span>
          <UIcon name="i-lucide-copy" class="size-4 shrink-0 text-gray-500" />
        </button>
        <div v-if="profession" class="rounded-xl bg-primary-50 p-4 text-left dark:bg-primary-950/50">
          <p class="text-sm font-medium text-gray-950 dark:text-white">Veja sua página na versão Premium</p>
          <p class="mt-0.5 text-sm text-gray-700 dark:text-gray-200">Experimente o modelo completo da sua área. Nada muda até você salvar.</p>
          <UButton size="sm" variant="subtle" class="mt-3 min-h-10" data-testid="try-premium-model" @click="goToEditor(profession.id)">Experimentar</UButton>
        </div>
      </div>
    </template>

    <template v-if="step > 1" #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton v-if="step === 2" size="lg" block :loading="busy" @click="saveLook">Continuar</UButton>
        <UButton v-else-if="step === 3" size="lg" block type="submit" form="onboarding-contacts" :loading="busy">Continuar</UButton>
        <template v-else>
          <UButton size="lg" variant="ghost" color="neutral" class="justify-center" icon="i-lucide-pencil" @click="goToEditor()">Continuar editando</UButton>
          <UButton size="lg" class="justify-center" icon="i-lucide-external-link" :href="publicUrl" target="_blank">Ver minha página</UButton>
        </template>
      </div>
    </template>
  </UModal>
</template>
