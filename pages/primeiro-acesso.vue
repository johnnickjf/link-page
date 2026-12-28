<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

// Quem foi cadastrado pela equipe cria a senha, aceita os Termos e assume a conta.
definePageMeta({ layout: false, colorMode: 'light' })
useHead({
  title: 'Primeiro acesso · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})
useNoTagManager()

const auth = useAuthStore()
const { fetchMe } = useAuth()
const { token, check, complete } = useFirstAccess()

const status = ref<'loading' | 'invalid' | 'form' | 'confirm'>('loading')
const person = ref({ name: '', email: '' })
const problem = ref('')

onMounted(async () => {
  const code = window.location.hash.slice(1)
  if (code) {
    token.value = code
    // O código sai do endereço: não fica no histórico nem num print da tela.
    history.replaceState(history.state, '', window.location.pathname)
  }
  if (!token.value) {
    status.value = 'invalid'
    return
  }
  try {
    person.value = await check()
    status.value = 'form'
  } catch (e) {
    problem.value = getApiErrorMessage(e, '')
    status.value = 'invalid'
  }
})

const state = reactive({ password: '', confirm: '', terms: false })
const show = ref(false)
const loading = ref(false)
const error = ref('')
// O aviso só aparece depois da primeira tentativa de enviar.
const attempted = ref(false)
function validate(s: typeof state): FormError[] {
  const errors: FormError[] = []
  const wrong = s.password ? passwordError(s.password) : 'Crie uma senha'
  if (wrong) errors.push({ name: 'password', message: wrong })
  if (s.confirm !== s.password) errors.push({ name: 'confirm', message: 'As senhas não conferem' })
  if (!s.terms) errors.push({ name: 'terms', message: 'aceite' })
  return errors
}

async function submit(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const done = await complete(state.password)
    token.value = ''
    if (done.access_token) {
      // Sai de qualquer conta aberta neste aparelho antes de entrar nesta.
      auth.clear()
      auth.setToken({ access_token: done.access_token, token_type: done.token_type })
      await fetchMe()
      await navigateTo('/dashboard')
      return
    }
    auth.clear()
    person.value.email = done.email
    status.value = 'confirm'
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

const TITLES = {
  loading: 'Abrindo seu acesso…',
  invalid: 'Este acesso não vale mais',
  form: 'Boas-vindas ao LinkLand',
  confirm: 'Falta só confirmar seu e-mail',
}
</script>

<template>
  <AuthShell :title="TITLES[status]" :subtitle="status === 'form' ? 'Crie a sua senha para assumir a conta.' : undefined">
    <div v-if="status === 'loading'" class="flex justify-center py-6">
      <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-primary-500" />
    </div>

    <div v-else-if="status === 'invalid'" class="space-y-4">
      <UAlert color="warning" variant="soft" icon="i-lucide-triangle-alert" :description="problem || 'Abra de novo o link que você recebeu. Se já criou a sua senha, é só entrar.'" />
      <p class="text-sm text-gray-600">Precisa de um link novo? Fale com quem preparou a sua página ou escreva para {{ CONTACT_EMAIL }}.</p>
      <UButton block to="/login">Ir para o login</UButton>
    </div>

    <div v-else-if="status === 'confirm'" class="space-y-4" data-testid="first-access-confirm">
      <UAlert color="success" variant="soft" icon="i-lucide-mail-check" title="Senha criada!" />
      <p class="text-sm text-gray-700">
        Mandamos um link para <strong class="break-all">{{ person.email }}</strong>. Toque nele para confirmar que o e-mail é seu e depois entre com a senha nova.
      </p>
      <UButton block variant="subtle" color="neutral" to="/resend-verification">Não chegou? Enviar de novo</UButton>
    </div>

    <UForm v-else action="javascript:void(0)" :state="state" :validate="validate" class="space-y-4" @error="attempted = true" @submit="submit">
      <UAlert
        v-if="auth.user && auth.user.email !== person.email"
        color="warning"
        variant="soft"
        icon="i-lucide-users"
        :description="`Você está em outra conta (${auth.user.email}). Ao continuar, sai dela neste aparelho.`"
      />
      <div class="rounded-xl bg-gray-50 p-3.5 text-sm" data-testid="first-access-person">
        <p class="font-semibold">{{ person.name }}</p>
        <p class="break-all text-gray-600">{{ person.email }}</p>
      </div>
      <UFormField label="Nova senha" name="password">
        <UInput v-model="state.password" :type="show ? 'text' : 'password'" size="lg" autocomplete="new-password" class="w-full">
          <template #trailing>
            <button type="button" class="text-gray-500 hover:text-gray-700" :aria-label="show ? 'Ocultar senha' : 'Mostrar senha'" @click="show = !show">
              <UIcon :name="show ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
            </button>
          </template>
        </UInput>
        <PasswordStrengthBar :password="state.password" class="mt-2" />
      </UFormField>
      <UFormField label="Repita a senha" name="confirm">
        <UInput v-model="state.confirm" :type="show ? 'text' : 'password'" size="lg" autocomplete="new-password" class="w-full" />
      </UFormField>
      <div>
        <UCheckbox v-model="state.terms" label="Li e aceito os Termos de Uso e a Política de Privacidade" />
        <p class="mt-1.5 pl-6 text-sm text-gray-600">
          Ler os <NuxtLink to="/termos" target="_blank" class="text-primary-700 underline underline-offset-2">Termos</NuxtLink>
          e a <NuxtLink to="/privacidade" target="_blank" class="text-primary-700 underline underline-offset-2">Política</NuxtLink>
        </p>
        <p v-if="attempted && !state.terms" class="mt-1.5 pl-6 text-sm text-red-700" role="alert">Para continuar, leia e aceite os Termos</p>
      </div>
      <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-circle-x" :description="error" />
      <UButton type="submit" block size="lg" :loading="loading">Criar senha e assumir a conta</UButton>
    </UForm>
  </AuthShell>
</template>
