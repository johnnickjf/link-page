<script setup lang="ts">
import type { PixForm } from '~/types/api'

const form = defineModel<PixForm>({ required: true })
const kind = computed(() => PIX_KINDS.find((k) => k.value === form.value.kind)!)
</script>

<template>
  <div class="space-y-4">
    <UFormField label="Tipo de chave">
      <USelect v-model="form.kind" :items="PIX_KINDS" class="w-full" data-testid="pix-kind" />
    </UFormField>
    <UFormField :label="kind.field">
      <UTextarea v-if="form.kind === 'code'" v-model="form.value" :rows="3" :placeholder="kind.placeholder" class="w-full" />
      <UInput
        v-else
        v-model="form.value"
        :placeholder="kind.placeholder"
        :inputmode="form.kind === 'phone' ? 'tel' : form.kind === 'email' ? 'email' : undefined"
        autocapitalize="off"
        class="w-full"
      />
    </UFormField>

    <UAlert
      :color="form.kind === 'random' ? 'neutral' : 'warning'"
      variant="soft"
      icon="i-lucide-eye"
      :title="form.kind === 'document' ? 'Seu CPF ou CNPJ vai ficar público' : 'A chave fica pública na página'"
      :description="form.kind === 'random'
        ? 'A aleatória é a melhor escolha: ela não mostra o seu CPF, celular nem e-mail.'
        : 'Qualquer visitante pode ver. Prefira uma chave aleatória: você cria uma no app do seu banco.'"
    />

    <template v-if="form.kind !== 'code'">
      <UFormField label="Nome de quem recebe" hint="Como está no banco">
        <UInput v-model="form.name" maxlength="60" autocomplete="name" class="w-full" />
      </UFormField>
      <UFormField label="Valor (opcional)" hint="Vazio: quem paga escolhe">
        <UInput v-model="form.amount" inputmode="decimal" placeholder="50,00" class="w-full">
          <template #leading><span class="text-sm text-gray-600 dark:text-gray-400">R$</span></template>
        </UInput>
      </UFormField>
    </template>
    <UFormField label="Título (opcional)">
      <UInput v-model="form.label" maxlength="60" placeholder="Pague com Pix" class="w-full" />
    </UFormField>
    <p class="text-xs text-gray-600 dark:text-gray-400">
      O dinheiro cai direto na sua conta. O LinkLand não cobra taxa e não avisa quando alguém paga: confira no banco.
    </p>
  </div>
</template>
