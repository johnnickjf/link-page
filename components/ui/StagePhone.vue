<script setup lang="ts">
import type { DemoPage } from '~/utils/demoPages'

// Um celular da vitrine. Só o da frente anima o fundo: os vizinhos ficam num quadro
// parado, para três fundos animados não pesarem ao mesmo tempo.
const props = defineProps<{ page: DemoPage, still: boolean }>()
provide('lp-still', computed(() => props.still))
</script>

<template>
  <LazyTemplateRenderer
    :template="page.template"
    :title="page.title"
    :bio="page.bio"
    :avatar-url="page.avatarUrl"
    :blocks="page.blocks"
    :theme="page.theme"
    :profile-meta="page.profileMeta"
    :progress="page.progress"
    preview
  />
</template>
