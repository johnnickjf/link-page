<script setup lang="ts" generic="T extends string">
// Filtro de uma escolha só, igual em todas as listas.
defineProps<{ options: readonly { value: T; label: string }[]; label: string }>()
const selected = defineModel<T>({ required: true })
</script>

<template>
  <div class="flex flex-wrap gap-2" role="group" :aria-label="label">
    <UButton
      v-for="o in options"
      :key="o.value"
      size="sm"
      :variant="selected === o.value ? 'solid' : 'subtle'"
      :color="selected === o.value ? 'primary' : 'neutral'"
      :aria-pressed="selected === o.value"
      @click="selected = o.value"
    >
      {{ o.label }}
    </UButton>
  </div>
</template>
