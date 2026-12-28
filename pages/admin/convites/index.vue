<script setup lang="ts">
import type { InviteArea, InviteContent, InviteSent, InviteTemplate } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Convites · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const route = useRoute()
const toast = useToast()
const auth = useAuthStore()
const { listInviteTemplates, updateInviteTemplate, sendInvite, listSentInvites } = useAdminApi()

// ---- Para quem (aceita ?nome=&email= para abrir já preenchido) ----
const toName = ref(String(route.query.nome ?? ''))
const toEmail = ref(String(route.query.email ?? ''))
const emailOk = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail.value.trim()))

// ---- Modelo + conteúdo ----
const templates = ref<InviteTemplate[]>([])
const templatesLoading = ref(true)
const templatesError = ref<string | null>(null)
const templateId = ref<string | undefined>(undefined)
const content = ref<InviteContent>({
  subject: '',
  message: '',
  cta_label: 'Criar minha página',
  cta_target: 'register',
  coupon: null,
})

const selectedTemplate = computed(() => templates.value.find((t) => t.id === templateId.value))

// Agrupado por área (o item 'label' é só o título do grupo).
type TemplateOption = { type?: 'label'; label: string; value?: string }
const templateItems = computed<TemplateOption[][]>(() =>
  (Object.keys(inviteAreaLabel) as InviteArea[])
    .map((area) => templates.value.filter((t) => t.area === area))
    .filter((list) => list.length > 0)
    .map((list) => [
      { type: 'label', label: inviteAreaLabel[list[0]!.area] },
      ...list.map((t) => ({ label: t.name, value: t.id })),
    ]),
)

function applyTemplate(t: InviteTemplate): void {
  content.value = {
    subject: t.subject,
    message: t.message,
    cta_label: t.cta_label,
    cta_target: t.cta_target,
    // O cupom costuma ser da pessoa: só troca se o modelo sugerir um.
    coupon: t.coupon ?? content.value.coupon,
  }
}
watch(templateId, () => {
  if (selectedTemplate.value) applyTemplate(selectedTemplate.value)
})

async function loadTemplates(): Promise<void> {
  templatesLoading.value = true
  templatesError.value = null
  try {
    templates.value = await listInviteTemplates()
    const fromQuery = String(route.query.modelo ?? '')
    if (fromQuery && templates.value.some((t) => t.id === fromQuery)) templateId.value = fromQuery
  } catch (e) {
    templatesError.value = getApiErrorMessage(e)
  } finally {
    templatesLoading.value = false
  }
}
onMounted(loadTemplates)

// Mudou o texto em relação ao modelo? (o cupom não conta: ele é da pessoa)
const textOf = (c: InviteContent) => JSON.stringify([c.subject, c.message, c.cta_label, c.cta_target])
const changedFromTemplate = computed(
  () => !!selectedTemplate.value && textOf(content.value) !== textOf(selectedTemplate.value),
)

const savingTemplate = ref(false)
async function saveToTemplate(): Promise<void> {
  const t = selectedTemplate.value
  if (!t) return
  savingTemplate.value = true
  try {
    const updated = await updateInviteTemplate(t.id, {
      name: t.name,
      area: t.area,
      goal: t.goal,
      subject: content.value.subject,
      message: content.value.message,
      cta_label: content.value.cta_label,
      cta_target: content.value.cta_target,
      coupon: t.coupon,
    })
    templates.value = templates.value.map((x) => (x.id === t.id ? updated : x))
    toast.add({ title: `Modelo "${t.name}" atualizado`, color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao salvar o modelo', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingTemplate.value = false
  }
}

// ---- Já mandei para esse e-mail? ----
const previous = ref<InviteSent[]>([])
watchDebounced(
  toEmail,
  async () => {
    previous.value = []
    if (!emailOk.value) return
    try {
      previous.value = (await listSentInvites({ email: toEmail.value.trim(), page_size: 5 })).items
    } catch {
      // só um aviso; sem ele o envio continua possível
    }
  },
  { debounce: 500, immediate: true },
)

// ---- Envio ----
const contentOk = computed(
  () => !!(content.value.subject.trim() && content.value.message.trim() && content.value.cta_label.trim()),
)
const canSend = computed(() => !!toName.value.trim() && emailOk.value && contentOk.value)

const testing = ref(false)
async function sendTest(): Promise<void> {
  testing.value = true
  try {
    const res = await sendInvite({
      ...content.value,
      to_name: toName.value.trim() || 'Fulano',
      to_email: emailOk.value ? toEmail.value.trim() : (auth.user?.email ?? ''),
      template_id: templateId.value ?? null,
      test: true,
    })
    toast.add({ title: res.message, description: 'Confira na sua caixa de entrada.', color: 'success', icon: 'i-lucide-mail-check' })
  } catch (e) {
    toast.add({ title: 'Teste não enviado', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    testing.value = false
  }
}

const confirmOpen = ref(false)
const sending = ref(false)
async function confirmSend(): Promise<void> {
  sending.value = true
  try {
    const res = await sendInvite({
      ...content.value,
      to_name: toName.value.trim(),
      to_email: toEmail.value.trim(),
      template_id: templateId.value ?? null,
    })
    toast.add({
      title: res.message,
      color: 'success',
      icon: 'i-lucide-send',
      actions: [{ label: 'Ver enviados', to: '/admin/convites/enviados', color: 'neutral', variant: 'outline' }],
    })
    confirmOpen.value = false
    // Pronto para a próxima pessoa (o cupom era desta).
    toName.value = ''
    toEmail.value = ''
    previous.value = []
    content.value.coupon = selectedTemplate.value?.coupon ?? null
  } catch (e) {
    toast.add({ title: 'Convite não enviado', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div>
    <InviteTabs />

    <UAlert
      v-if="templatesError"
      class="mt-6"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Erro ao carregar os modelos"
      :description="templatesError"
    >
      <template #actions>
        <UButton size="sm" @click="loadTemplates">Tentar novamente</UButton>
      </template>
    </UAlert>

    <div class="mt-6 grid items-start gap-6 min-[1160px]:grid-cols-2">
      <!-- Formulário -->
      <div class="space-y-5">
        <UCard>
          <template #header>
            <h2 class="font-display font-semibold">Para quem</h2>
          </template>
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Nome" required help="Entra no lugar de {nome}.">
              <UInput v-model="toName" maxlength="100" placeholder="Ex.: Fulano" class="w-full" data-testid="invite-to-name" />
            </UFormField>
            <UFormField label="E-mail" required>
              <UInput
                v-model="toEmail"
                type="email"
                placeholder="fulano@gmail.com"
                class="w-full"
                data-testid="invite-to-email"
              />
            </UFormField>
          </div>
          <UAlert
            v-if="previous.length"
            class="mt-4"
            color="warning"
            variant="soft"
            icon="i-lucide-history"
            :title="`Você já enviou ${previous.length === 1 ? 'um convite' : `${previous.length} convites`} para este e-mail`"
            data-testid="invite-already-sent"
          >
            <template #description>
              <ul class="mt-1 space-y-0.5">
                <li v-for="p in previous" :key="p.id">
                  {{ formatDate(p.created_at) }} · {{ p.template_name || 'Sem modelo' }}{{ p.coupon ? ` · cupom ${p.coupon}` : '' }}
                </li>
              </ul>
            </template>
          </UAlert>
        </UCard>

        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-3">
              <h2 class="font-display font-semibold">E-mail</h2>
              <UButton
                v-if="changedFromTemplate"
                size="xs"
                color="neutral"
                variant="subtle"
                icon="i-lucide-save"
                :loading="savingTemplate"
                data-testid="invite-save-template"
                @click="saveToTemplate"
              >
                Salvar no modelo
              </UButton>
            </div>
          </template>

          <div class="space-y-4">
            <UFormField
              label="Modelo"
              :help="changedFromTemplate
                ? 'Você alterou o texto. A mudança vale só para este envio, a menos que você salve no modelo.'
                : 'Escolha um ponto de partida. Dá para editar tudo antes de enviar.'"
            >
              <ClientOnly>
                <USelectMenu
                  v-model="templateId"
                  :items="templateItems"
                  value-key="value"
                  :loading="templatesLoading"
                  placeholder="Escolha um modelo"
                  :search-input="{ placeholder: 'Buscar modelo…' }"
                  class="w-full"
                  aria-label="Modelo"
                  data-testid="invite-template"
                />
                <template #fallback>
                  <USkeleton class="h-8 w-full" />
                </template>
              </ClientOnly>
            </UFormField>

            <InviteContentFields v-model="content" />
          </div>
        </UCard>

        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton
            color="neutral"
            variant="subtle"
            icon="i-lucide-flask-conical"
            :loading="testing"
            :disabled="!contentOk"
            class="justify-center"
            data-testid="invite-send-test"
            @click="sendTest"
          >
            Enviar teste para mim
          </UButton>
          <UButton
            trailing-icon="i-lucide-arrow-right"
            :disabled="!canSend"
            class="justify-center"
            data-testid="invite-review"
            @click="confirmOpen = true"
          >
            Revisar e enviar
          </UButton>
        </div>
      </div>

      <!-- Pré-visualização -->
      <div class="min-[1160px]:sticky min-[1160px]:top-8">
        <InvitePreview :content="content" :to-name="toName" />
      </div>
    </div>

    <!-- Confirmação -->
    <UModal
      v-model:open="confirmOpen"
      title="Revisar e enviar"
      description="Confira o e-mail final. O envio não pode ser desfeito."
      :ui="{ content: 'sm:max-w-3xl' }"
    >
      <template #body>
        <dl class="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
          <dt class="text-gray-600 dark:text-gray-400">Para</dt>
          <dd class="font-medium" data-testid="invite-confirm-to">{{ toName.trim() }} &lt;{{ toEmail.trim() }}&gt;</dd>
          <dt class="text-gray-600 dark:text-gray-400">Modelo</dt>
          <dd>{{ selectedTemplate?.name || 'Sem modelo' }}{{ changedFromTemplate ? ' (editado)' : '' }}</dd>
          <dt class="text-gray-600 dark:text-gray-400">Cupom</dt>
          <dd>{{ content.coupon || 'Sem cupom' }}</dd>
        </dl>
        <UAlert
          v-if="previous.length"
          class="mt-3"
          color="warning"
          variant="soft"
          icon="i-lucide-history"
          :title="`Você já mandou convite para este e-mail em ${formatDate(previous[0]!.created_at)}.`"
        />
        <div class="mt-4">
          <InvitePreview :content="content" :to-name="toName" />
        </div>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="confirmOpen = false">
            Voltar e editar
          </UButton>
          <UButton
            icon="i-lucide-send"
            :loading="sending"
            class="w-full justify-center sm:w-auto"
            data-testid="invite-confirm-send"
            @click="confirmSend"
          >
            Enviar para {{ toEmail.trim() }}
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
