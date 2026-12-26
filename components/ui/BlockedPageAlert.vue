<script setup lang="ts">
// Aviso para o dono: a moderação tirou a página do ar.
defineProps<{ reason?: string | null }>()
</script>

<template>
  <UAlert color="error" variant="soft" icon="i-lucide-eye-off" title="Esta página está fora do ar" data-testid="page-blocked">
    <template #description>
      <p>{{ reason || 'Ela descumpriu os Termos de Uso.' }}</p>
      <p class="mt-1">
        Corrija a página e peça uma nova análise em
        <a :href="`mailto:${CONTACT_EMAIL}`" class="underline">{{ CONTACT_EMAIL }}</a>.
        <NuxtLink to="/termos#uso-aceitavel" target="_blank" class="underline">Ver as regras</NuxtLink>
      </p>
    </template>
  </UAlert>
</template>
