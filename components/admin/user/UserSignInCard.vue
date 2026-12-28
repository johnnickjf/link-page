<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { AdminUser } from '~/types/api'

// O que resolve quando a pessoa não consegue entrar: e-mail não confirmado e senha.
const props = defineProps<{ user: AdminUser; pending: boolean }>()
const emit = defineEmits<{ updated: [user: AdminUser] }>()

const admin = useAdminApi()
const toast = useToast()

const verifying = ref(false)
async function forceVerify(): Promise<void> {
  verifying.value = true
  try {
    emit('updated', await admin.verifyEmail(props.user.id))
    toast.add({ title: 'E-mail confirmado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    verifying.value = false
  }
}

const pwState = reactive({ password: '' })
const savingPw = ref(false)
function validatePw(s: typeof pwState): FormError[] {
  const errors: FormError[] = []
  const err = passwordError(s.password)
  if (err) errors.push({ name: 'password', message: err })
  return errors
}
async function resetPw(_e: FormSubmitEvent<typeof pwState>): Promise<void> {
  savingPw.value = true
  try {
    await admin.resetPassword(props.user.id, pwState.password)
    pwState.password = ''
    toast.add({ title: 'Senha redefinida com sucesso', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao redefinir', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingPw.value = false
  }
}
</script>

<template>
  <div class="contents">
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-mail-check" class="size-4 text-gray-600 dark:text-gray-400" />
          <h2 class="font-display font-semibold">Confirmação do e-mail</h2>
        </div>
      </template>
      <div class="flex flex-col items-start gap-3 text-sm">
        <UBadge v-if="user.email_verified" color="success" variant="subtle" icon="i-lucide-circle-check">Confirmado</UBadge>
        <UBadge v-else-if="pending" color="neutral" variant="subtle">No primeiro acesso</UBadge>
        <UBadge v-else color="warning" variant="subtle">Não confirmado</UBadge>
        <p class="text-gray-600 dark:text-gray-400">
          {{ user.email_verified
            ? 'A pessoa pode entrar normalmente.'
            : pending
              ? 'A própria pessoa confirma quando entrar pela primeira vez.'
              : 'Sem confirmar, a pessoa não entra. Se ela não recebeu o e-mail e você sabe que o endereço é dela, confirme por aqui.' }}
        </p>
        <UButton v-if="!user.email_verified && !pending" size="sm" variant="subtle" color="neutral" :loading="verifying" icon="i-lucide-mail-check" @click="forceVerify">
          Confirmar o e-mail pela pessoa
        </UButton>
      </div>
    </UCard>

    <UCard v-if="!pending">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-key-round" class="size-4 text-gray-600 dark:text-gray-400" />
          <h2 class="font-display font-semibold">Redefinir senha</h2>
        </div>
      </template>
      <UForm :state="pwState" :validate="validatePw" class="space-y-3" @submit="resetPw">
        <UFormField
          label="Nova senha"
          name="password"
          hint="8+ caracteres, com maiúscula, minúscula e número"
        >
          <UInput
            v-model="pwState.password"
            type="password"
            autocomplete="new-password"
            placeholder="••••••••"
            class="w-full"
          />
        </UFormField>
        <div class="flex justify-end">
          <UButton type="submit" size="sm" :loading="savingPw" color="neutral">
            Redefinir senha
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
