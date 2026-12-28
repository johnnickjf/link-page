<script setup lang="ts">
import type { AdminEmail, AdminReportInfo, AdminUser } from '~/types/api'

// Resumo mensal (liga, desliga, envia) e tudo o que já foi enviado para a pessoa.
// `pending`: cadastrada pelo admin e ainda não entrou; até lá nenhum e-mail sai.
const props = defineProps<{ user: AdminUser, pending?: boolean }>()

const admin = useAdminApi()
const toast = useToast()

const report = ref<AdminReportInfo | null>(null)
const items = ref<AdminEmail[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

async function load(): Promise<void> {
  error.value = null
  try {
    const data = await admin.getUserEmails(props.user.id)
    report.value = data.report
    items.value = data.items
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
// O plano muda o automático, e o convite Premium entra no histórico.
watch(() => props.user.plan, load)
defineExpose({ load })

const options: { value: boolean | null; label: string }[] = [
  { value: null, label: 'Pelo plano' },
  { value: true, label: 'Ligado' },
  { value: false, label: 'Desligado' },
]

const explanation = computed(() => {
  const r = report.value
  if (!r) return ''
  if (props.pending) return 'Nada é enviado antes de a pessoa entrar pela primeira vez.'
  if (r.opted_out) return 'A pessoa pediu para parar de receber. Nada é enviado, mesmo ligado.'
  if (r.setting === true) return 'Recebe todo mês, em qualquer plano.'
  if (r.setting === false) return 'Não recebe, em nenhum plano.'
  return r.plan_includes
    ? 'Recebe todo mês, porque o plano inclui.'
    : 'Não recebe, porque o plano não inclui.'
})

const receives = computed(() => !!report.value?.active && !report.value.opted_out && !props.pending)

const saving = ref(false)
async function choose(setting: boolean | null): Promise<void> {
  if (saving.value || report.value?.setting === setting) return
  saving.value = true
  try {
    report.value = await admin.setMonthlyReport(props.user.id, setting)
    toast.add({ title: 'Resumo mensal atualizado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Não foi possível salvar', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    saving.value = false
  }
}

const sendOpen = ref(false)
const sending = ref(false)
async function send(): Promise<void> {
  sending.value = true
  try {
    const done = await admin.sendMonthlyReport(props.user.id, Boolean(report.value?.already_sent_at))
    toast.add({ title: done.message, color: 'success' })
    sendOpen.value = false
  } catch (e) {
    toast.add({ title: 'Não foi enviado', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    sending.value = false
    load()
  }
}

// Quantas vezes cada tipo já foi: responde "quantos convites eu já mandei?" de relance.
const counts = computed(() => {
  const total: Record<string, number> = {}
  for (const i of items.value) if (i.status === 'sent') total[i.kind] = (total[i.kind] ?? 0) + 1
  return Object.entries(total).sort((a, b) => b[1] - a[1])
})

const FIRST = 6
const showAll = ref(false)
const visible = computed(() => (showAll.value ? items.value : items.value.slice(0, FIRST)))
</script>

<template>
  <UCard data-testid="user-emails">
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-mail" class="size-4 text-gray-600 dark:text-gray-400" />
        <h3 class="font-display font-semibold">E-mails</h3>
      </div>
    </template>

    <USkeleton v-if="loading" class="h-40 w-full rounded-lg" />
    <UAlert v-else-if="error" color="error" variant="soft" icon="i-lucide-triangle-alert" title="Erro ao carregar" :description="error">
      <template #actions><UButton size="sm" @click="load">Tentar novamente</UButton></template>
    </UAlert>

    <template v-else-if="report">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0">
          <p id="monthly-report" class="text-sm font-medium">
            Resumo mensal
            <UBadge class="ml-1" :color="receives ? 'success' : 'neutral'" variant="subtle" data-testid="report-state">
              {{ receives ? 'Recebe' : pending ? 'Ainda não recebe' : 'Não recebe' }}
            </UBadge>
          </p>
          <p class="mt-1 text-xs text-gray-600 dark:text-gray-400">{{ explanation }}</p>
        </div>
        <UButton v-if="!pending" size="sm" variant="subtle" color="neutral" icon="i-lucide-send" class="shrink-0" @click="sendOpen = true">
          Enviar agora
        </UButton>
      </div>
      <div class="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="monthly-report">
        <UButton
          v-for="o in options"
          :key="String(o.value)"
          size="sm"
          :variant="report.setting === o.value ? 'solid' : 'subtle'"
          :color="report.setting === o.value ? 'primary' : 'neutral'"
          :aria-pressed="report.setting === o.value"
          :disabled="saving"
          @click="choose(o.value)"
        >
          {{ o.label }}
        </UButton>
      </div>

      <div class="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
        <p class="text-sm font-medium">Já enviados</p>
        <p v-if="!items.length" class="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Nada registrado ainda. O histórico começa nesta versão; convites antigos aparecem aqui.
        </p>
        <template v-else>
          <p v-if="counts.length" class="mt-1 text-xs text-gray-600 dark:text-gray-400">
            <template v-for="([kind, n], i) in counts" :key="kind">{{ i ? ' · ' : '' }}{{ emailKindLabel[kind] ?? kind }}: {{ n }}</template>
          </p>
          <ul class="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
            <li v-for="i in visible" :key="i.id" class="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div class="min-w-0">
                <p class="break-words">{{ i.subject }}</p>
                <p class="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                  {{ emailKindLabel[i.kind] ?? i.kind }} · {{ formatDateTime(i.created_at) }}<template v-if="i.manual"> · pelo admin</template>
                </p>
              </div>
              <UBadge class="shrink-0" :color="emailStatusColor[i.status]" variant="subtle">{{ emailStatusLabel[i.status] }}</UBadge>
            </li>
          </ul>
          <UButton v-if="items.length > FIRST" class="mt-2" size="sm" variant="ghost" color="neutral" @click="showAll = !showAll">
            {{ showAll ? 'Mostrar menos' : `Ver todos (${items.length})` }}
          </UButton>
        </template>
      </div>

      <SendEmailModal
        v-model:open="sendOpen"
        :title="`Resumo de ${report.month}`"
        :to="user.email"
        :sent-at="report.already_sent_at"
        :loading="sending"
        @confirm="send"
      />
    </template>
  </UCard>
</template>
