<script setup lang="ts">
/**
 * Convidar e compartilhar, no topo de toda página publicada. Ficam na faixa vazia acima
 * da foto (os templates começam 56px abaixo), então não cobrem nada. A folha com as
 * opções só é baixada no primeiro toque.
 */
const props = defineProps<{ slug: string; title: string; gamer?: boolean; solid?: boolean }>()

const url = useRequestURL()
const pageUrl = computed(() => `${url.origin}/${props.slug}`)
const mode = ref<'share' | 'invite' | null>(null)

// O HTML chega antes do JavaScript, e um toque nesse intervalo se perderia (celular lento).
// Este script mínimo anota o toque, e a folha abre assim que a página estiver pronta.
type EarlyTap = { lpEarlyTap?: string }
useHead({
  script: [{
    key: 'lp-early-tap',
    innerHTML: "addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.lp-top__btn');if(b)window.lpEarlyTap=b.dataset.action},true)",
  }],
})
onMounted(() => {
  const tap = (window as EarlyTap).lpEarlyTap
  if (tap === 'invite') openInvite()
  else if (tap === 'share') share()
})

function openInvite(): void {
  delete (window as EarlyTap).lpEarlyTap
  mode.value = 'invite'
}

async function share(): Promise<void> {
  delete (window as EarlyTap).lpEarlyTap
  // No celular, a folha do próprio sistema já traz os aplicativos da pessoa.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: props.title, url: pageUrl.value })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  mode.value = 'share'
}
</script>

<template>
  <div class="lp-top" :class="{ 'lp-top--solid': solid }">
    <button type="button" class="lp-top__btn" data-action="invite" aria-label="Convidar para o LinkLand" title="Convidar para o LinkLand" @click="openInvite">
      <UIcon name="i-lucide-user-plus" class="size-[1.15rem]" aria-hidden="true" />
    </button>
    <button type="button" class="lp-top__btn" data-action="share" aria-label="Compartilhar esta página" title="Compartilhar esta página" @click="share">
      <UIcon name="i-lucide-share-2" class="size-[1.15rem]" aria-hidden="true" />
    </button>

    <LazyPageShareSheet
      v-if="mode"
      :mode="mode"
      :slug="slug"
      :title="title"
      :page-url="pageUrl"
      :gamer="gamer"
      @close="mode = null"
    />
  </div>
</template>

<style scoped>
.lp-top {
  position: absolute;
  top: 0.5rem;
  right: max(0.625rem, (100% - 46rem) / 2);
  left: max(0.625rem, (100% - 46rem) / 2);
  z-index: 20;
  display: flex;
  justify-content: space-between;
  /* A faixa entre os botões não pode roubar toques da página. */
  pointer-events: none;
}
.lp-top__btn {
  display: flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  border: 1px solid color-mix(in srgb, var(--lp-text, #111827) 16%, transparent);
  border-radius: 9999px;
  background: color-mix(in srgb, var(--lp-text, #111827) 8%, transparent);
  color: var(--lp-text, #111827);
  cursor: pointer;
  pointer-events: auto;
  transition: background 0.2s ease, transform 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}
.lp-top--solid .lp-top__btn {
  border-color: rgb(255 255 255 / 0.3);
  background: rgb(15 12 25 / 0.62);
  color: #fff;
}
@media (hover: hover) {
  .lp-top__btn:hover {
    background: color-mix(in srgb, var(--lp-text, #111827) 16%, transparent);
  }
  .lp-top--solid .lp-top__btn:hover {
    background: rgb(15 12 25 / 0.8);
  }
}
.lp-top__btn:active {
  transform: scale(0.94);
}
.lp-top__btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .lp-top__btn { transition: none; }
}
</style>
