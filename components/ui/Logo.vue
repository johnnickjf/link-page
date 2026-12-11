<script setup lang="ts">
// Logo oficial "L Conectada" (identidade de 10/12/2026). Os arquivos da marca entram
// como estão (public/brand/), sem redesenho, gradiente, sombra ou contorno.
// - Fundo claro: linkland-logo_cor.svg. Fundo escuro: linkland-logo_negativo.svg.
// - `onDark`: superfície sempre escura (ex.: header da /gamer), só a versão negativa.
//   Sem ele, a versão acompanha o modo do site (.dark troca para a negativa).
// Tamanho: o arquivo já traz respiro próprio; com 32 px (sm: 28 px) de altura, o
// desenho visível tem 119 px (sm: 104 px) de largura, acima do mínimo de 96 px.
withDefaults(defineProps<{ to?: string; sm?: boolean; onDark?: boolean }>(), {
  to: '/',
  sm: false,
  onDark: false,
})

// Páginas sempre claras (definePageMeta colorMode: 'light'), como a home e o login, não
// levam a versão negativa e nem baixam o arquivo.
const colorMode = useColorMode()
const canBeDark = computed(() => !colorMode.forced || colorMode.value === 'dark')
</script>

<template>
  <NuxtLink
    :to="to"
    class="inline-flex shrink-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
  >
    <img
      v-if="onDark"
      src="/brand/linkland-logo_negativo.svg"
      alt="LinkLand"
      width="1819"
      height="468"
      :class="sm ? 'h-7' : 'h-8'"
      class="w-auto"
    >
    <template v-else>
      <img
        src="/brand/linkland-logo_cor.svg"
        alt="LinkLand"
        width="1819"
        height="468"
        :class="sm ? 'h-7' : 'h-8'"
        class="w-auto dark:hidden"
      >
      <img
        v-if="canBeDark"
        src="/brand/linkland-logo_negativo.svg"
        alt="LinkLand"
        width="1819"
        height="468"
        :class="sm ? 'h-7' : 'h-8'"
        class="hidden w-auto dark:block"
      >
    </template>
  </NuxtLink>
</template>
