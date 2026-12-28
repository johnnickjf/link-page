<script setup lang="ts">
import type { AdminUser } from '~/types/api'
import type { AccountAccess } from '~/types/assist'

// Entregar a conta a quem foi cadastrado pelo admin: por e-mail, por link ou com a senha
// provisória. Até lá, ninguém entra e nenhum e-mail sai.
const props = defineProps<{ user: AdminUser }>()
const emit = defineEmits<{ changed: [access: AccountAccess] }>()

const api = useAssistApi()
const toast = useToast()
const { copied, copy } = useCopy()

const access = ref<AccountAccess | null>(null)
const error = ref<string | null>(null)
const password = ref('')
const link = ref('')
const busy = ref<string | null>(null)

function update(value: AccountAccess): void {
  access.value = value
  emit('changed', value)
}
async function load(): Promise<void> {
  error.value = null
  try {
    access.value = await api.getAccess(props.user.id)
  } catch (e) {
    error.value = getApiErrorMessage(e)
  }
}
onMounted(load)

async function run(name: string, action: () => Promise<void>): Promise<void> {
  if (busy.value) return
  busy.value = name
  try {
    await action()
  } catch (e) {
    toast.add({ title: 'Não deu certo', description: getApiErrorMessage(e), color: 'error', duration: 8000 })
  } finally {
    busy.value = null
  }
}

const newPassword = () => run('password', async () => {
  const r = await api.newPassword(props.user.id)
  password.value = r.password
  link.value = ''
  update(r.access)
})
const release = () => run('release', async () => {
  update(await api.releasePassword(props.user.id))
  toast.add({ title: 'Senha provisória liberada', description: 'Agora mande a senha para a pessoa.', color: 'success' })
})
const makeLink = () => run('link', async () => {
  const r = await api.accessLink(props.user.id)
  link.value = r.url
  update(r.access)
})
const emailOpen = ref(false)
const sendEmail = () => run('email', async () => {
  update(await api.sendAccessEmail(props.user.id, props.user.email))
  emailOpen.value = false
  link.value = ''
  toast.add({ title: 'Acesso enviado', description: props.user.email, color: 'success' })
})
const revokeOpen = ref(false)
const revoke = () => run('revoke', async () => {
  update(await api.revokeAccess(props.user.id))
  revokeOpen.value = false
  password.value = ''
  link.value = ''
  toast.add({ title: 'Acesso cancelado', description: 'Links e senha provisória não funcionam mais.', color: 'success' })
})

const VIA = { email: 'por e-mail', link: 'por link', password: 'com senha provisória' }
const summary = computed(() => {
  const a = access.value
  if (!a) return ''
  if (a.status === 'entered') return `A pessoa entrou e criou a senha dela em ${formatDateTime(a.completed_at)}.`
  if (a.status === 'sent') {
    return `Entregue ${a.sent_via ? VIA[a.sent_via] : ''} em ${formatDateTime(a.sent_at)}${a.sent_by ? `, por ${a.sent_by}` : ''}.`
  }
  return 'A pessoa ainda não consegue entrar, e nenhum e-mail foi enviado a ela.'
})
const firstName = computed(() => props.user.name.split(' ')[0])
</script>

<template>
  <UCard data-testid="access-card">
    <template #header>
      <div class="flex flex-wrap items-center gap-2">
        <UIcon name="i-lucide-key-round" class="size-4 text-gray-600 dark:text-gray-400" />
        <h2 class="font-display font-semibold">Entregar o acesso</h2>
        <UBadge v-if="access" class="ml-auto" :color="accessStatusColor[access.status]" variant="subtle" data-testid="access-status">{{ accessStatusLabel[access.status] }}</UBadge>
      </div>
    </template>

    <UAlert v-if="error" color="error" variant="soft" :description="error">
      <template #actions><UButton size="sm" @click="load">Tentar novamente</UButton></template>
    </UAlert>
    <USkeleton v-else-if="!access" class="h-32 w-full rounded-lg" />

    <div v-else class="space-y-5">
      <div class="text-sm">
        <p>{{ summary }}</p>
        <p class="mt-1 text-xs text-gray-600 dark:text-gray-400">
          Cadastrada{{ access.created_by ? ` por ${access.created_by}` : '' }} em {{ formatDateTime(access.created_at) }}.
          <template v-if="access.status === 'sent' && access.expires_at">Vale até {{ formatDateTime(access.expires_at) }}.</template>
        </p>
      </div>

      <template v-if="access.status !== 'entered'">
        <UAlert
          v-if="access.password_locked"
          color="warning"
          variant="soft"
          icon="i-lucide-lock"
          title="A senha provisória foi bloqueada"
          description="Houve erros demais ao digitar. Gere outra e libere de novo."
        />

        <div class="space-y-2">
          <UButton icon="i-lucide-send" block class="sm:w-auto" :disabled="!!busy" @click="emailOpen = true">
            {{ access.sent_via === 'email' ? 'Enviar de novo por e-mail' : 'Enviar por e-mail' }}
          </UButton>
          <p class="text-xs text-gray-600 dark:text-gray-400">O mais simples: a pessoa abre o link, cria a senha dela e já entra.</p>
        </div>

        <div class="space-y-2 border-t border-gray-100 pt-4 dark:border-gray-800">
          <p class="text-sm font-medium">Mandar pelo WhatsApp</p>
          <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-link" :loading="busy === 'link'" :disabled="!!busy" @click="makeLink">
            {{ link ? 'Gerar outro link' : 'Gerar link de acesso' }}
          </UButton>
          <div v-if="link" class="space-y-2" data-testid="access-link">
            <UInput :model-value="link" readonly class="w-full" aria-label="Link de acesso" @focus="($event.target as HTMLInputElement).select()" />
            <UButton size="sm" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy(link)">{{ copied ? 'Copiado' : 'Copiar link' }}</UButton>
            <p class="text-xs text-gray-600 dark:text-gray-400">
              Funciona uma vez. Mande só para {{ firstName }}: quem abrir cria a senha da conta. Depois ela confirma o e-mail para entrar.
            </p>
          </div>
        </div>

        <div class="space-y-2 border-t border-gray-100 pt-4 dark:border-gray-800">
          <p class="text-sm font-medium">Senha provisória</p>
          <TempPassword v-if="password" :password="password" :loading="busy === 'password'" @renew="newPassword" />
          <div v-if="!password || !access.password_expires_at" class="flex flex-wrap gap-2">
            <UButton v-if="!password" size="sm" variant="subtle" color="neutral" icon="i-lucide-refresh-cw" :loading="busy === 'password'" :disabled="!!busy" @click="newPassword">
              Gerar outra senha provisória
            </UButton>
            <UButton v-if="!access.password_expires_at" size="sm" icon="i-lucide-lock-open" :loading="busy === 'release'" :disabled="!!busy" @click="release">Liberar a senha provisória</UButton>
          </div>
          <p v-if="access.password_expires_at" class="text-xs text-gray-600 dark:text-gray-400">
            Liberada até {{ formatDateTime(access.password_expires_at) }}. No primeiro acesso a pessoa é obrigada a trocar.
          </p>
          <p v-else class="text-xs text-gray-600 dark:text-gray-400">Não envia nada: libera a senha para você mandar por fora.</p>
        </div>

        <div v-if="access.status === 'sent'" class="border-t border-gray-100 pt-4 dark:border-gray-800">
          <UButton size="sm" variant="ghost" color="error" icon="i-lucide-ban" @click="revokeOpen = true">Cancelar o acesso</UButton>
        </div>
      </template>
    </div>

    <UModal v-model:open="emailOpen" title="Enviar o acesso por e-mail">
      <template #body>
        <div class="space-y-4 text-sm">
          <p>Confira o endereço letra por letra. Quem receber vai criar a senha da conta de <strong>{{ user.name }}</strong>.</p>
          <p class="break-all rounded-xl bg-gray-50 p-3.5 text-base font-semibold dark:bg-gray-800/60" data-testid="access-email">{{ user.email }}</p>
          <p v-if="access?.sent_via === 'email'" class="text-amber-800 dark:text-amber-300">Já foi enviado em {{ formatDateTime(access.sent_at) }}. O link anterior para de funcionar.</p>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="emailOpen = false">Cancelar</UButton>
          <UButton icon="i-lucide-send" :loading="busy === 'email'" class="w-full justify-center sm:w-auto" @click="sendEmail">Está certo, enviar</UButton>
        </div>
      </template>
    </UModal>
    <UModal v-model:open="revokeOpen" title="Cancelar o acesso?">
      <template #body>
        <p class="text-sm">O link e a senha provisória param de funcionar na hora. A conta e as páginas continuam, e você pode entregar o acesso de novo quando quiser.</p>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="revokeOpen = false">Voltar</UButton>
          <UButton color="error" :loading="busy === 'revoke'" class="w-full justify-center sm:w-auto" @click="revoke">Cancelar o acesso</UButton>
        </div>
      </template>
    </UModal>
  </UCard>
</template>
