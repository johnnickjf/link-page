<script setup lang="ts">
import type { GamerProfile, PageProgress, PublicBlock, Theme } from '~/types/api'

// Estrutura comum a todos os templates: redes, blocos, assinatura e WhatsApp,
// nessa ordem. Cada template entra só com a identidade dele: as classes, o
// cabeçalho e o CSS com as variáveis --lp-* (contrato em ./README.md).
//
// As classes em `rootClass` chegam ao elemento raiz daqui, que herda o escopo
// CSS do template. Elementos internos do shell não herdam: um template que
// estilize `contentClass` precisa usar :deep().
const props = withDefaults(
  defineProps<{
    title: string
    bio?: string | null
    avatarUrl?: string | null
    theme?: Theme | null
    blocks: PublicBlock[]
    preview?: boolean
    // Chega por herança de atributos: os templates não precisam conhecer.
    profileMeta?: GamerProfile | null
    progress?: PageProgress | null
    templateId?: string
    pageSlug?: string
    gamerPage?: boolean
    rootClass: string
    contentClass: string
    blocksClass?: string
    defaultAccent?: string
  }>(),
  { blocksClass: 'mt-8 space-y-3', defaultAccent: '#4f46e5' },
)

const {
  background, ownButton, inlineBlocks, socialBlocks, whatsapp, accent, iconMode, initials, showBranding, rootStyle,
} = useTemplateLayout(props, props.defaultAccent)

const avatarShape = computed(() => props.theme?.avatar_shape)
// Sobre foto não dá para confiar na cor do texto: os botões do topo ganham fundo.
const overPhoto = computed(
  () => avatarShape.value === 'cover' || (props.theme?.background_type === 'image' && !!props.theme.background_value),
)
</script>

<template>
  <div
:class="['lp-root', rootClass, background ? 'lp-has-bg' : '', preview ? 'relative min-h-full' : 'lp-page', whatsapp && !preview ? 'pb-28' : '']"
    :style="rootStyle"
    :data-icon-mode="iconMode"
    :data-avatar="avatarShape"
    :data-tone="background?.tone"
    :data-own-button="ownButton || undefined"
  >
    <LazyPageBackground
      v-if="background"
      :preset="background.id"
      :animated="background.animated"
      :preview="preview"
    />

    <!-- Só no computador (main.css): marca a coluna da página como um cartão. -->
    <div v-if="!preview" class="lp-stage" aria-hidden="true" />

    <PageTopActions v-if="pageSlug" :slug="pageSlug" :title="title" :gamer="gamerPage" :solid="overPhoto" />

    <div v-if="avatarShape === 'cover'" class="lp-cover" data-testid="page-cover">
      <img v-if="avatarUrl" :src="avatarUrl" :alt="title" class="lp-cover__img" fetchpriority="high">
      <div v-else class="lp-cover__img lp-cover__img--empty" aria-hidden="true">{{ initials }}</div>
    </div>

    <div class="lp-animate" :class="contentClass">
      <slot name="header" :accent="accent" :initials="initials" />

      <GamerHeaderInfo v-if="profileMeta" :meta="profileMeta" />

      <LevelBar v-if="progress && theme?.show_level" :progress="progress" />

      <slot name="tabs" />

      <div
        v-if="socialBlocks.length"
        class="mt-6 flex flex-wrap justify-center gap-5"
      >
        <SocialBlock
          v-for="(b, i) in socialBlocks"
          :key="`s-${i}`"
          :config="b.config"
          :data-block-id="b.id"
        />
      </div>

      <div :class="blocksClass">
        <BlockRenderer v-for="(b, i) in inlineBlocks" :key="`b-${i}`" :block="b" />
      </div>

      <BrandingBadge v-if="showBranding" />

      <!-- Sem o botão do WhatsApp embaixo, a linha desce mais um pouco. -->
      <PageLegalLinks v-if="pageSlug" :slug="pageSlug" :class="{ '-mb-6': !whatsapp }" />
    </div>

    <WhatsappButton v-if="whatsapp" :config="whatsapp.config" :fixed="!preview" :data-block-id="whatsapp.id" />
  </div>
</template>
