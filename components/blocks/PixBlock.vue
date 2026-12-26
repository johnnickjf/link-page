<script setup lang="ts">
import type { PixConfig } from '~/types/api'

const props = defineProps<{ config: PixConfig }>()

const { copied, copy } = useCopy()

// O QR Code é desenhado aqui no aparelho, a partir do código que o servidor conferiu.
const qr = ref('')
async function draw(): Promise<void> {
  try {
    const { toDataURL } = await import('qrcode')
    qr.value = await toDataURL(props.config.code, { margin: 1, width: 352 })
  } catch {
    // Sem o QR Code, o botão de copiar continua resolvendo.
  }
}
onMounted(draw)
watch(() => props.config.code, draw)
</script>

<template>
  <section class="lp-card lp-pix" data-testid="pix-block">
    <h2 class="lp-pix__title">
      <UIcon name="i-simple-icons-pix" class="size-5 shrink-0" />
      {{ config.label || 'Pague com Pix' }}
    </h2>
    <p v-if="config.amount" class="lp-pix__amount">{{ priceLabel(config.amount) }}</p>
    <div class="lp-pix__qr">
      <img v-if="qr" :src="qr" width="176" height="176" alt="QR Code do Pix. No celular, use o botão de copiar." >
    </div>
    <p class="lp-pix__name">Para {{ config.name }}</p>
    <button type="button" class="lp-mini lp-mini--wide" @click="copy(config.code)">
      <UIcon :name="copied ? 'i-lucide-check' : 'i-lucide-copy'" class="size-4 shrink-0" />
      {{ copied ? 'Código copiado' : 'Copiar código Pix' }}
    </button>
    <p class="lp-pix__help">Cole em “Pix copia e cola” no app do seu banco.</p>
    <span class="sr-only" role="status">{{ copied ? 'Código Pix copiado' : '' }}</span>
  </section>
</template>
