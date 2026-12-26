<script setup lang="ts">
// Confirmação de medida de moderação (tirar página do ar, suspender conta): sempre com
// motivo, que é o que o dono lê no aviso e no login.
const props = defineProps<{
  title: string
  confirmLabel: string
  /** Motivo sugerido, como o da denúncia. */
  suggestion?: string
  loading?: boolean
}>()
const emit = defineEmits<{ confirm: [payload: { reason: string; notify: boolean }] }>()
const open = defineModel<boolean>('open', { default: false })

const reason = ref('')
const notify = ref(true)

watch(open, (value) => {
  if (!value) return
  reason.value = props.suggestion ?? ''
  notify.value = true
})
</script>

<template>
  <UModal v-model:open="open" :title="title">
    <template #body>
      <div class="space-y-4">
        <div class="text-sm text-gray-600 dark:text-gray-300"><slot /></div>
        <UFormField label="Motivo" hint="O dono vê este texto" required>
          <UTextarea
            v-model="reason"
            :rows="3"
            :maxlength="1000"
            placeholder="Ex.: divulgação de casa de apostas (seção 4.2 dos Termos)"
            class="w-full"
          />
        </UFormField>
        <UCheckbox
          v-model="notify"
          label="Avisar por e-mail"
          description="Manda o motivo e como contestar."
        />
      </div>
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="open = false">Cancelar</UButton>
        <UButton
          color="error"
          :loading="loading"
          :disabled="!reason.trim()"
          class="w-full justify-center sm:w-auto"
          @click="emit('confirm', { reason: reason.trim(), notify })"
        >
          {{ confirmLabel }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
