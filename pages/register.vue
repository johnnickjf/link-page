<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { PageInvite, RegisterPayload } from '~/types/api'

definePageMeta({ layout: false, colorMode: 'light' })
useHead({ title: 'Criar conta · LinkLand' })

const auth = useAuthStore()
if (auth.isAuthenticated) {
  await navigateTo('/dashboard')
}

const { register } = useAuth()
const toast = useToast()
const { get: getReferralCode, clear: clearReferralCode } = useReferralCode()
const { get: getPageInvite, clear: clearPageInvite } = usePageInvite()
const loading = ref(false)
const registered = ref(false)
const registeredEmail = ref('')
const showPassword = ref(false)
const state = reactive({ name: '', email: '', password: '', referral_code: '' })
const isGamerSignup = computed(() => useRoute().query.kind === 'gamer')
const fromModel = computed(() => Boolean(useRoute().query.modelo))

// Se veio de um link com ?referral_code=X (capturado em app.vue e salvo no
// localStorage), preenche e já deixa o campo visível — a pessoa não precisa
// clicar em "Tenho um cupom" nem digitar nada.
const capturedReferralCode = getReferralCode()
if (capturedReferralCode) state.referral_code = capturedReferralCode
const showReferral = ref(Boolean(capturedReferralCode))

// Convite de uma página: o cupom dele entra sozinho, mas nunca por cima de um código
// específico que a pessoa já trouxe ou digitou (ex.: o de um influenciador).
function onInviteLoaded(invite: PageInvite): void {
  if (!invite.coupon) return
  const current = state.referral_code.trim()
  if (current && current !== FIRST_MONTH_COUPON) return
  state.referral_code = invite.coupon
  showReferral.value = true
}

// Salva sempre em maiúsculas (bate com os Promotion Codes do Stripe).
const referralCode = computed({
  get: () => state.referral_code,
  set: (v: string) => { state.referral_code = v.toUpperCase() },
})

// Validação client-side básica; a regra final de senha é do backend.
function validate(s: typeof state): FormError[] {
  const errors: FormError[] = []
  if (!s.name) errors.push({ name: 'name', message: 'Informe seu nome' })
  if (!s.email) {
    errors.push({ name: 'email', message: 'Informe seu e-mail' })
  } else if (!isValidEmail(s.email)) {
    errors.push({ name: 'email', message: 'E-mail inválido' })
  }
  if (!s.password) {
    errors.push({ name: 'password', message: 'Crie uma senha' })
  } else {
    const pwError = passwordError(s.password)
    if (pwError) errors.push({ name: 'password', message: pwError })
  }
  return errors
}

async function onSubmit(event: FormSubmitEvent<typeof state>): Promise<void> {
  loading.value = true
  try {
    const payload: RegisterPayload = { ...event.data, terms_version: TERMS_VERSION }
    if (!payload.referral_code?.trim()) delete payload.referral_code
    const invitedBy = getPageInvite()
    if (invitedBy) payload.invited_by = invitedBy
    await register(payload)
    // Cupom já foi usado no cadastro — evita reaplicar num próximo cadastro
    // na mesma aba/computador.
    clearReferralCode()
    clearPageInvite()
    // Não loga direto: o usuário precisa confirmar o e-mail antes.
    registeredEmail.value = event.data.email
    registered.value = true
  } catch (err) {
    toast.add({
      title: 'Não foi possível criar a conta',
      description: getApiErrorMessage(err),
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell
    :title="registered ? 'Quase lá!' : 'Criar conta'"
    :subtitle="registered ? undefined : isGamerSignup ? 'Depois da confirmação, você já monta seu perfil gamer.' : fromModel ? 'Sua página já começa com o modelo que você viu.' : 'Comece a montar sua página de links.'"
  >
    <InviteBanner v-if="!registered" @loaded="onInviteLoaded" />

    <UAlert
      v-if="registered"
      icon="i-lucide-mail-check"
      color="success"
      variant="soft"
      title="Confirme seu e-mail"
      :description="`Enviamos um link de confirmação para ${registeredEmail}. Acesse seu e-mail e clique no link para ativar sua conta.`"
    />

    <UForm action="javascript:void(0)"
      v-else
      :state="state"
      :validate="validate"
      class="space-y-4"
      @submit="onSubmit"
    >
      <UFormField label="Nome" name="name">
        <UInput
          v-model="state.name"
          size="lg"
          autocomplete="name"
          placeholder="Seu nome"
          class="w-full"
        />
      </UFormField>

      <UFormField label="E-mail" name="email">
        <UInput
          v-model="state.email"
          type="email"
          size="lg"
          autocomplete="email"
          placeholder="voce@email.com"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Senha"
        name="password"
      >
        <UInput
          v-model="state.password"
          :type="showPassword ? 'text' : 'password'"
          size="lg"
          autocomplete="new-password"
          placeholder="••••••••"
          class="w-full"
        >
          <template #trailing>
            <button
              type="button"
              class="text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
              @click="showPassword = !showPassword"
            >
              <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
            </button>
          </template>
        </UInput>
        <PasswordStrengthBar :password="state.password" class="mt-2" />
      </UFormField>

      <!-- Código de indicação / cupom (opcional, colapsável) -->
      <div>
        <button
          type="button"
          class="flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
          @click="showReferral = !showReferral"
        >
          <UIcon
            :name="showReferral ? 'i-lucide-chevron-up' : 'i-lucide-tag'"
            class="size-4"
          />
          {{ showReferral ? 'Remover código' : 'Tenho um cupom ou código de indicação' }}
        </button>
        <Transition
          enter-active-class="transition-all duration-200 ease-out"
          enter-from-class="opacity-0 -translate-y-1"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition-all duration-150 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 -translate-y-1"
        >
          <UFormField v-if="showReferral" name="referral_code" class="mt-2">
            <UInput
              v-model="referralCode"
              placeholder="Ex.: AMIGO2024"
              class="w-full uppercase placeholder:normal-case"
              autofocus
            >
              <template #leading>
                <UIcon name="i-lucide-ticket" class="size-4 text-gray-400" />
              </template>
            </UInput>
          </UFormField>
        </Transition>
      </div>

      <UButton
        type="submit"
        block
        size="lg"
        :loading="loading"
              >
        Criar conta
      </UButton>

      <p class="text-center text-xs text-gray-600 dark:text-gray-400">
        Ao criar sua conta, você concorda com os
        <NuxtLink to="/termos" target="_blank" class="underline hover:text-gray-800 dark:hover:text-gray-200">Termos de Uso</NuxtLink>
        e a
        <NuxtLink to="/privacidade" target="_blank" class="underline hover:text-gray-800 dark:hover:text-gray-200">Política de Privacidade</NuxtLink>.
      </p>
    </UForm>

    <template #footer>
      <p
        v-if="registered"
        class="text-sm text-center text-gray-500 dark:text-gray-400"
      >
        <NuxtLink
          to="/resend-verification"
          class="text-primary-600 underline underline-offset-2 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
        >
          Não recebi o e-mail
        </NuxtLink>
      </p>
      <p v-else class="text-sm text-center text-gray-500 dark:text-gray-400">
        Já tem conta?
        <NuxtLink to="/login" class="text-primary-600 underline underline-offset-2 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300">Entrar</NuxtLink>
      </p>
    </template>
  </AuthShell>
</template>
