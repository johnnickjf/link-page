<script setup lang="ts">
// Rodapé discreto da página publicada: canal de denúncia, termos e privacidade.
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
  margin-top: 1.25rem;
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
