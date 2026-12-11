<script setup lang="ts">
// Pré-visualização do convite. O HTML vem do backend, montado pela mesma
// função do envio: o que aparece aqui é o que a pessoa recebe.
import type { InviteContent } from '~/types/api'

const props = defineProps<{ content: InviteContent; toName?: string }>()

const { previewInvite } = useAdminApi()
const html = ref('')
const subject = ref('')
const loading = ref(false)
const error = ref<string | null>(null)
const device = ref<'desktop' | 'mobile'>('desktop')
const frame = ref<HTMLIFrameElement | null>(null)
const height = ref(640)

const incomplete = computed(
  () => !props.content.subject.trim() || !props.content.message.trim() || !props.content.cta_label.trim(),
)

let seq = 0
async function render(): Promise<void> {
  if (incomplete.value) return
  const id = ++seq
  loading.value = true
  try {
    const res = await previewInvite({ ...props.content, to_name: props.toName?.trim() || 'Fulano' })
    if (id !== seq) return
    html.value = res.html
    subject.value = res.subject
    error.value = null
  } catch (e) {
    if (id === seq) error.value = getApiErrorMessage(e)
  } finally {
    if (id === seq) loading.value = false
  }
}

watchDebounced(() => [props.content, props.toName], render, { debounce: 400, deep: true })
onMounted(render)

// Ajusta a altura do quadro ao e-mail (sem barra de rolagem dupla).
function fit(): void {
  const doc = frame.value?.contentDocument
  if (doc) height.value = Math.max(320, doc.documentElement.scrollHeight)
}
watch(device, () => nextTick(() => setTimeout(fit, 60)))
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
    <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-gray-800">
      <div class="flex items-center gap-2">
        <p class="text-sm font-semibold">Pré-visualização</p>
        <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-4 animate-spin text-gray-400" />
      </div>
      <div class="flex gap-1" role="group" aria-label="Tamanho da tela">
        <UButton
          size="xs"
          icon="i-lucide-monitor"
          :color="device === 'desktop' ? 'primary' : 'neutral'"
          :variant="device === 'desktop' ? 'soft' : 'ghost'"
          :aria-pressed="device === 'desktop'"
          @click="device = 'desktop'"
        >
          PC
        </UButton>
        <UButton
          size="xs"
          icon="i-lucide-smartphone"
          :color="device === 'mobile' ? 'primary' : 'neutral'"
          :variant="device === 'mobile' ? 'soft' : 'ghost'"
          :aria-pressed="device === 'mobile'"
          @click="device = 'mobile'"
        >
          Celular
        </UButton>
      </div>
    </div>

    <div class="border-b border-gray-100 px-4 py-2 text-sm dark:border-gray-800">
      <span class="text-gray-600 dark:text-gray-400">Assunto:</span>
      <span class="ml-1 font-medium" data-testid="invite-preview-subject">{{ subject || '—' }}</span>
    </div>

    <div class="bg-gray-100 p-3 dark:bg-gray-950">
      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        icon="i-lucide-triangle-alert"
        title="Não foi possível montar a pré-visualização"
        :description="error"
      />
      <p
        v-else-if="incomplete && !html"
        class="rounded-lg border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400"
      >
        Escolha um modelo ou preencha assunto, mensagem e botão para ver o e-mail.
      </p>
      <iframe
        v-else-if="html"
        ref="frame"
        :srcdoc="html"
        title="Pré-visualização do e-mail"
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        class="mx-auto block max-w-full rounded-lg bg-white"
        :class="device === 'mobile' ? 'w-[375px]' : 'w-full'"
        :style="{ height: `${height}px` }"
        data-testid="invite-preview-frame"
        @load="fit"
      />
    </div>
  </div>
</template>
