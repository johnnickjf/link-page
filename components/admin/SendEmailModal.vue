<script setup lang="ts">
// Antes de enviar pela mão do admin: para quem vai e se já foi enviado.
defineProps<{
  title: string
  to: string
  /** Quando este mesmo e-mail já saiu (null = nunca). */
  sentAt: string | null
  loading?: boolean
}>()
const emit = defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <UModal v-model:open="open" :title="title">
    <template #body>
      <p class="text-sm text-gray-600 dark:text-gray-300">
        Vai agora para <strong class="break-all text-gray-900 dark:text-gray-100">{{ to }}</strong>.
      </p>
      <UAlert
        class="mt-4"
        :color="sentAt ? 'warning' : 'success'"
        variant="soft"
        :icon="sentAt ? 'i-lucide-triangle-alert' : 'i-lucide-circle-check'"
        :title="sentAt ? `Já foi enviado em ${formatDateTime(sentAt)}` : 'Ainda não foi enviado'"
        :description="sentAt ? 'Se continuar, a pessoa recebe de novo.' : undefined"
      />
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="open = false">Cancelar</UButton>
        <UButton icon="i-lucide-send" :loading="loading" class="w-full justify-center sm:w-auto" @click="emit('confirm')">
          {{ sentAt ? 'Enviar de novo' : 'Enviar agora' }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
