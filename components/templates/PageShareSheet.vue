<script setup lang="ts">
import type { PageInvite } from '~/types/api'

/**
 * Folha de compartilhar ou convidar. É um <dialog> nativo: o navegador cuida do foco, do
 * Esc e de ficar por cima de tudo, sem trazer biblioteca para a página pública. O visual é
 * neutro, igual em qualquer template.
 */
const props = defineProps<{
  mode: 'share' | 'invite'
  slug: string
  title: string
  pageUrl: string
  gamer?: boolean
}>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const { fetchInvite } = usePageInvite()
const invite = ref<PageInvite | null>(null)
const loading = ref(props.mode === 'invite')
const copied = ref(false)
const copyFailed = ref(false)
const canNativeShare = ref(false)

const origin = computed(() => new URL(props.pageUrl).origin)
const ownCoupon = computed(() => (invite.value?.own_coupon && invite.value.coupon) || '')
const link = computed(() =>
  props.mode === 'invite'
    ? inviteUrl(origin.value, props.slug, props.gamer, ownCoupon.value)
    : props.pageUrl,
)
const text = computed(() =>
  props.mode === 'invite'
    ? inviteMessage(props.title, invite.value?.coupon ? invite.value.discount : '')
    : `Veja a página de ${props.title}:`,
)
const subject = computed(() =>
  props.mode === 'invite' ? `${props.title} te convidou para o LinkLand` : props.title,
)
const heading = computed(() =>
  props.mode === 'invite' ? 'Convide alguém para o LinkLand' : 'Compartilhar esta página',
)

onMounted(async () => {
  dialog.value?.showModal()
  canNativeShare.value = Boolean(navigator.share)
  if (props.mode !== 'invite') return
  // Pergunta na hora se o cupom está ativo: sem ele, o convite não promete desconto.
  invite.value = await fetchInvite(props.slug)
  loading.value = false
})

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2200)
  } catch {
    // Sem permissão para copiar: o endereço está na tela, selecionável.
    copyFailed.value = true
  }
}

async function nativeShare(): Promise<void> {
  try {
    await navigator.share({ title: subject.value, text: text.value, url: link.value })
  } catch {
    // Cancelou: a folha continua aberta.
  }
}

/** Clique no fundo escuro (o próprio dialog) fecha. */
function onBackdrop(event: MouseEvent): void {
  if (event.target === dialog.value) dialog.value?.close()
}
</script>

<template>
  <dialog ref="dialog" class="sheet" :aria-label="heading" data-testid="share-sheet" @close="emit('close')" @click="onBackdrop">
    <div class="sheet__body">
      <div class="sheet__head">
        <h2 class="sheet__title">{{ heading }}</h2>
        <button type="button" class="sheet__close" aria-label="Fechar" @click="dialog?.close()">
          <UIcon name="i-lucide-x" class="size-5" aria-hidden="true" />
        </button>
      </div>

      <template v-if="mode === 'invite'">
        <p v-if="loading" class="sheet__message sheet__message--loading" aria-live="polite">Preparando o convite…</p>
        <p v-else class="sheet__message" data-testid="invite-message">{{ text }}</p>
      </template>

      <ul class="sheet__targets" :aria-busy="loading">
        <li v-for="target in SHARE_TARGETS" :key="target.id">
          <a
            :href="target.href(text, link, subject)"
            :target="target.id === 'email' ? undefined : '_blank'"
            rel="noopener noreferrer"
            class="sheet__target"
            :data-share="target.id"
          >
            <span class="sheet__icon" :style="{ background: target.color }">
              <UIcon :name="target.icon" class="size-5" aria-hidden="true" />
            </span>
            {{ target.label }}
          </a>
        </li>
      </ul>

      <div class="sheet__copy">
        <span class="sheet__link">{{ link.replace(/^https?:\/\//, '') }}</span>
        <button type="button" class="sheet__copybtn" @click="copy">
          <UIcon :name="copied ? 'i-lucide-check' : 'i-lucide-copy'" class="size-4" aria-hidden="true" />
          {{ copied ? 'Copiado!' : 'Copiar link' }}
        </button>
      </div>
      <p v-if="copyFailed" class="sheet__hint" role="alert">Não deu para copiar sozinho. Selecione o endereço acima e copie.</p>
      <button v-if="canNativeShare" type="button" class="sheet__more" @click="nativeShare">
        <UIcon name="i-lucide-ellipsis" class="size-5" aria-hidden="true" />
        Mais opções
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.sheet {
  /* A faixa do topo, onde ela nasce, ignora toques. */
  pointer-events: auto;
  width: 100%;
  max-width: none;
  max-height: 92dvh;
  margin: auto 0 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 0;
  border-radius: 1.5rem 1.5rem 0 0;
  background: #fff;
  color: #1a1426;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  text-align: left;
  animation: sheet-up 0.28s cubic-bezier(0.22, 0.8, 0.35, 1);
}
.sheet::backdrop {
  background: rgb(15 10 30 / 0.55);
}
@keyframes sheet-up {
  from { opacity: 0; transform: translateY(24px); }
}
.sheet__body {
  padding: 1.25rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom));
}
@media (min-width: 640px) {
  .sheet {
    width: 26rem;
    margin: auto;
    border-radius: 1.5rem;
  }
}
.sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.sheet__title {
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.3;
}
.sheet__close {
  display: flex;
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  margin-right: -0.5rem;
  border-radius: 9999px;
  color: #574f66;
  cursor: pointer;
}
.sheet__close:hover {
  background: #f3f0f8;
}
.sheet__message {
  margin-top: 0.75rem;
  padding: 0.875rem 1rem;
  border-radius: 1rem 1rem 1rem 0.25rem;
  background: #f0eaff;
  color: #2c1a5c;
  font-size: 0.9375rem;
  line-height: 1.5;
}
.sheet__message--loading {
  color: #5c4d86;
}
.sheet__targets {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.25rem;
  margin-top: 1rem;
}
.sheet__targets[aria-busy='true'] {
  opacity: 0.45;
  pointer-events: none;
}
.sheet__target {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 0.65rem 0.25rem;
  border-radius: 1rem;
  font-size: 0.8125rem;
  font-weight: 500;
}
.sheet__target:hover {
  background: #f7f5fb;
}
.sheet__icon {
  display: flex;
  width: 3rem;
  height: 3rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: #fff;
}
.sheet__copy {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
  padding: 0.375rem 0.375rem 0.375rem 1rem;
  border: 1px solid #ddd6ea;
  border-radius: 9999px;
}
.sheet__link {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: #4b4359;
  font-size: 0.875rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  user-select: all;
}
.sheet__copybtn {
  display: inline-flex;
  min-height: 2.5rem;
  flex-shrink: 0;
  align-items: center;
  gap: 0.4rem;
  padding: 0 1rem;
  border-radius: 9999px;
  background: #6f3ce0;
  color: #fff;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.sheet__copybtn:hover {
  background: #5b2dbd;
}
.sheet__hint {
  margin-top: 0.5rem;
  color: #8a1c1c;
  font-size: 0.8125rem;
}
.sheet__more {
  display: flex;
  width: 100%;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
  border-radius: 9999px;
  color: #4a259a;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.sheet__more:hover {
  background: #f7f5fb;
}
.sheet :is(a, button):focus-visible {
  outline: 2px solid #6f3ce0;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .sheet { animation: none; }
}
</style>
