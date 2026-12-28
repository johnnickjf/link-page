<script setup lang="ts">
// Senha provisória, mostrada só na hora em que é gerada.
defineProps<{ password: string, loading?: boolean }>()
const emit = defineEmits<{ renew: [] }>()
const { copied, copy } = useCopy()
</script>

<template>
  <div class="rounded-xl border border-gray-200 bg-gray-50 p-3.5 dark:border-gray-700 dark:bg-gray-800/60" data-testid="temp-password">
    <p class="text-xs text-gray-600 dark:text-gray-300">Senha provisória</p>
    <p class="mt-0.5 break-all font-mono text-lg font-semibold tracking-wide" data-testid="temp-password-value">{{ password }}</p>
    <div class="mt-2.5 flex flex-wrap gap-2">
      <UButton size="sm" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy(password)">{{ copied ? 'Copiada' : 'Copiar' }}</UButton>
      <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-refresh-cw" :loading="loading" @click="emit('renew')">Gerar outra</UButton>
    </div>
    <p class="mt-2.5 text-xs text-gray-600 dark:text-gray-300">
      Anote agora: por segurança ela não fica guardada. Se perder, gere outra. Ela só funciona depois que você liberar o acesso.
    </p>
  </div>
</template>
