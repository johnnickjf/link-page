<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { AdminUser } from '~/types/api'
import type { CreateAccountPayload } from '~/types/assist'

// Cadastrar uma pessoa pelo admin. Nada é enviado: o acesso é entregue depois.
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ created: [] }>()

const api = useAssistApi()
const PLANS: { value: CreateAccountPayload['plan'], label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'gamer', label: 'Gamer' },
  { value: 'premium', label: 'Premium' },
]

const form = reactive<CreateAccountPayload>({ name: '', email: '', plan: 'free' })
const loading = ref(false)
const error = ref<string | null>(null)
const done = ref<{ created: boolean, user: AdminUser, password: string | null } | null>(null)

watch(open, (value) => {
  if (value) {
    Object.assign(form, { name: '', email: '', plan: 'free' })
    error.value = null
  }
  // A senha não fica na memória da tela depois de fechar.
  done.value = null
})

function validate(s: typeof form): FormError[] {
  const errors: FormError[] = []
  if (!s.name.trim()) errors.push({ name: 'name', message: 'Informe o nome' })
  if (!isValidEmail(s.email.trim())) errors.push({ name: 'email', message: 'Informe um e-mail válido' })
  return errors
}

async function submit(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    done.value = await api.createAccount({ ...form, name: form.name.trim(), email: form.email.trim() })
    if (done.value.created) emit('created')
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
async function renew(): Promise<void> {
  if (!done.value) return
  loading.value = true
  error.value = null
  try {
    done.value.password = (await api.newPassword(done.value.user.id)).password
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="done ? (done.created ? 'Pessoa cadastrada' : 'Este e-mail já tem conta') : 'Cadastrar pessoa'">
    <template #body>
      <UAlert v-if="error" class="mb-4" color="error" variant="soft" icon="i-lucide-triangle-alert" :description="error" />

      <div v-if="done" class="space-y-4" data-testid="account-created">
        <div class="text-sm">
          <p class="font-semibold">{{ done.user.name }}</p>
          <p class="break-all text-gray-600 dark:text-gray-300">{{ done.user.email }} · {{ planLabel[done.user.plan] }}</p>
        </div>
        <template v-if="done.created && done.password">
          <TempPassword :password="done.password" :loading="loading" @renew="renew" />
          <p class="text-sm text-gray-700 dark:text-gray-200">
            <strong>Nada foi enviado.</strong> Na tela da pessoa você monta a página e, quando estiver pronta, entrega o acesso.
          </p>
        </template>
        <p v-else class="text-sm text-gray-700 dark:text-gray-200">Nada foi criado nem alterado. Você pode abrir a conta que já existe.</p>
      </div>

      <UForm v-else id="create-account" :state="form" :validate="validate" class="space-y-4" @submit="submit">
        <UFormField label="Nome" name="name">
          <UInput v-model="form.name" maxlength="255" autocomplete="off" placeholder="Clara Souza" class="w-full" />
        </UFormField>
        <UFormField label="E-mail da pessoa" name="email" help="É com ele que a pessoa vai entrar. Confira letra por letra.">
          <UInput v-model="form.email" type="email" autocomplete="off" placeholder="clara@email.com" class="w-full" />
        </UFormField>
        <fieldset>
          <legend class="mb-1.5 text-sm font-medium">Plano</legend>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="p in PLANS"
              :key="p.value"
              size="sm"
              :variant="form.plan === p.value ? 'solid' : 'subtle'"
              :color="form.plan === p.value ? 'primary' : 'neutral'"
              :aria-pressed="form.plan === p.value"
              @click="form.plan = p.value"
            >
              {{ p.label }}
            </UButton>
          </div>
          <p class="mt-1.5 text-xs text-gray-600 dark:text-gray-400">Sem cobrança. Para o Personalizado, cadastre e ajuste na tela da pessoa.</p>
        </fieldset>
      </UForm>
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="open = false">{{ done ? 'Fechar' : 'Cancelar' }}</UButton>
        <UButton v-if="done" :to="`/admin/users/${done.user.id}`" icon="i-lucide-arrow-right" class="w-full justify-center sm:w-auto">Abrir a tela da pessoa</UButton>
        <UButton v-else type="submit" form="create-account" :loading="loading" class="w-full justify-center sm:w-auto">Cadastrar</UButton>
      </div>
    </template>
  </UModal>
</template>
