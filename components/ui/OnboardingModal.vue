<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { CreateBlockPayload, PageKind, PublicBlock, Theme } from '~/types/api'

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
const template = computed(() => (isGamer.value ? 'arcade' : 'minimal'))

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
      template: template.value,
    })
    clearSignupKind()
    pageId.value = page.id
    pageSlug.value = page.slug
  })
}

// ---- 2. Visual ----
const theme = ref<Theme>({})
function saveLook(): Promise<void> {
  return advance(async () => {
    await pagesStore.updatePage(pageId.value!, { theme: theme.value })
  })
}

// ---- 3. Contatos ----
const contacts = reactive({ social: '', whatsapp: '', site: '' })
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
  ...['Meu site', 'Fale comigo', isGamer.value ? 'Minha live' : 'Novidades'].map((label, i) => ({
    type: 'link' as const,
    position: i + 1,
    config: { label, url: '#' },
  })),
])

// ---- 4. Pronto ----
const publicUrl = computed(() => `${origin}/${pageSlug.value}`)
const { copy } = useClipboard()
async function copyLink(): Promise<void> {
  await copy(publicUrl.value)
  toast.add({ title: 'Link copiado!', color: 'success' })
}

async function goToEditor(): Promise<void> {
  const id = pageId.value
  emit('done') // marca como visto antes de sair, para o tutorial não voltar
  if (id) await navigateTo(`/editor/${id}`)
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
        <div class="mx-auto h-56 w-full max-w-[300px] overflow-hidden rounded-2xl ring-1 ring-gray-900/10" aria-hidden="true" inert>
          <div class="h-[362px] w-[484px] origin-top-left scale-[0.62] overflow-hidden">
            <LazyTemplateRenderer :template="template" :title="form.title" :theme="theme" :blocks="previewBlocks" preview />
          </div>
        </div>
        <KitPicker v-model="theme" :template="template" />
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
      </div>
    </template>

    <template v-if="step > 1" #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton v-if="step === 2" size="lg" block :loading="busy" @click="saveLook">Continuar</UButton>
        <UButton v-else-if="step === 3" size="lg" block type="submit" form="onboarding-contacts" :loading="busy">Continuar</UButton>
        <template v-else>
          <UButton size="lg" variant="ghost" color="neutral" class="justify-center" icon="i-lucide-pencil" @click="goToEditor">Continuar editando</UButton>
          <UButton size="lg" class="justify-center" icon="i-lucide-external-link" :href="publicUrl" target="_blank">Ver minha página</UButton>
        </template>
      </div>
    </template>
  </UModal>
</template>
