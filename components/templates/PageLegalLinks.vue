<script setup lang="ts">
// Rodapé discreto da página publicada: canal de denúncia, termos e privacidade.
// Página curta: fica no fim da tela. Página longa: vem depois do conteúdo.
defineProps<{ slug: string }>()
</script>

<template>
  <nav class="lp-legal" aria-label="Denúncia e termos">
    <a :href="`/denunciar?pagina=${encodeURIComponent(slug)}`" rel="nofollow">Denunciar</a>
    <a href="/termos">Termos</a>
    <a href="/privacidade">Privacidade</a>
  </nav>
</template>

<style scoped>
.lp-legal {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-self: center;
  margin-top: auto;
  border-radius: 9999px;
  /* Apaga o desenho do fundo (grade, confete, código) atrás do texto, em qualquer cor. */
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  color: var(--lp-muted, #6b7280);
  font-size: 0.6875rem;
}
.lp-legal a {
  padding: 0.4rem 0.55rem;
}
.lp-legal a:hover {
  text-decoration: underline;
}
.lp-legal a:focus-visible {
  border-radius: 0.25rem;
  outline: 2px solid currentColor;
}
</style>
