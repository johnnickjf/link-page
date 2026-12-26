<script setup lang="ts">
import type { AdminReport, AdminSuspect, Paginated, ReportStatus, ReportedPage } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Denúncias · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const admin = useAdminApi()
const toast = useToast()
const PAGE_SIZE = 20

type Tab = ReportStatus | 'suspects'
const tabs: { value: Tab; label: string; icon: string }[] = [
  { value: 'open', label: 'Abertas', icon: 'i-lucide-circle-dot' },
  { value: 'resolved', label: 'Resolvidas', icon: 'i-lucide-circle-check' },
  { value: 'dismissed', label: 'Descartadas', icon: 'i-lucide-circle-x' },
  { value: 'suspects', label: 'Suspeitas de aposta', icon: 'i-lucide-scan-search' },
]

const tab = ref<Tab>('open')
const page = ref(1)
const reports = ref<Paginated<AdminReport> | null>(null)
const suspects = ref<AdminSuspect[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    if (tab.value === 'suspects') suspects.value = await admin.listSuspects()
    else {
      reports.value = await admin.listReports({ status: tab.value, page: page.value, page_size: PAGE_SIZE })
    }
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

function show(value: Tab): void {
  tab.value = value
  page.value = 1
  load()
}

function goTo(value: number): void {
  page.value = value
  load()
}

const totalPages = computed(() => Math.max(1, Math.ceil((reports.value?.total ?? 0) / PAGE_SIZE)))
const empty = computed(() =>
  tab.value === 'suspects' ? !suspects.value.length : !reports.value?.items.length,
)

const busy = ref(false)
async function run(action: () => Promise<unknown>, success: string): Promise<boolean> {
  busy.value = true
  try {
    await action()
    toast.add({ title: success, color: 'success' })
    await load()
    return true
  } catch (e) {
    toast.add({ title: 'Não foi possível concluir', description: getApiErrorMessage(e), color: 'error' })
    return false
  } finally {
    busy.value = false
  }
}

function setStatus(report: AdminReport, status: ReportStatus): void {
  const label = { open: 'Denúncia reaberta', resolved: 'Denúncia resolvida', dismissed: 'Denúncia descartada' }
  run(() => admin.updateReport(report.id, { status }), label[status])
}

// Tirar do ar: a partir de uma denúncia (que já sai resolvida) ou de uma suspeita.
const blockOpen = ref(false)
const target = ref<{ page: ReportedPage; report?: AdminReport } | null>(null)
const suggestion = ref('')

function askBlock(reported: ReportedPage, report?: AdminReport): void {
  target.value = { page: reported, report }
  suggestion.value = moderationReason(report?.reason ?? 'gambling')
  blockOpen.value = true
}

async function block(payload: { reason: string; notify: boolean }): Promise<void> {
  const current = target.value
  if (!current) return
  const done = await run(async () => {
    await admin.blockPage(current.page.id, true, payload)
    if (current.report?.status === 'open') {
      await admin.updateReport(current.report.id, {
        status: 'resolved',
        resolution: `Página tirada do ar: ${payload.reason}`,
      })
    }
  }, 'Página fora do ar')
  if (done) blockOpen.value = false
}

function unblock(reported: ReportedPage): void {
  run(() => admin.blockPage(reported.id, false), 'Página liberada')
}

function replyUrl(report: AdminReport): string {
  return `mailto:${report.reporter_email}?subject=${encodeURIComponent(`LinkLand: denúncia ${report.protocol}`)}`
}
</script>

<template>
  <div>
    <h1 class="font-display text-2xl font-bold tracking-tight">Denúncias</h1>
    <p class="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
      Avisos de visitantes e páginas que parecem divulgar apostas.
    </p>

    <div class="mt-5 flex flex-wrap gap-2">
      <UButton
        v-for="t in tabs"
        :key="t.value"
        size="sm"
        :icon="t.icon"
        :variant="tab === t.value ? 'solid' : 'subtle'"
        :color="tab === t.value ? 'primary' : 'neutral'"
        :aria-pressed="tab === t.value"
        @click="show(t.value)"
      >
        {{ t.label }}
      </UButton>
    </div>

    <p v-if="tab === 'suspects'" class="mt-4 text-sm text-gray-600 dark:text-gray-400">
      Busca automática por palavras como “cassino” e “aposta”. A palavra sozinha não prova nada: abra a
      página antes de decidir.
    </p>

    <div v-if="loading" class="mt-5 space-y-3">
      <USkeleton v-for="i in 4" :key="i" class="h-28 w-full rounded-xl" />
    </div>

    <UAlert
      v-else-if="error"
      class="mt-5"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Erro ao carregar"
      :description="error"
    >
      <template #actions>
        <UButton size="sm" @click="load">Tentar novamente</UButton>
      </template>
    </UAlert>

    <div
      v-else-if="empty"
      class="mt-5 rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400"
    >
      {{ tab === 'suspects' ? 'Nenhuma página suspeita no ar.' : 'Nenhuma denúncia aqui.' }}
    </div>

    <ul v-else-if="tab === 'suspects'" class="mt-5 space-y-3">
      <li
        v-for="s in suspects"
        :key="s.page.id"
        class="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-900"
      >
        <div class="min-w-0 text-sm">
          <p class="font-semibold">/{{ s.page.slug }}</p>
          <p class="mt-1 break-words text-gray-600 dark:text-gray-400">
            Achamos <strong class="text-gray-900 dark:text-gray-100">“{{ s.match }}”</strong> em {{ s.where }}
          </p>
          <NuxtLink :to="`/admin/users/${s.owner.id}`" class="mt-1 inline-block text-primary-700 hover:underline dark:text-primary-300">
            {{ s.owner.name }}
          </NuxtLink>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton :to="`/${s.page.slug}`" target="_blank" size="sm" variant="subtle" color="neutral" icon="i-lucide-external-link">Abrir</UButton>
          <UButton size="sm" variant="subtle" color="error" icon="i-lucide-eye-off" @click="askBlock(s.page)">Tirar do ar</UButton>
        </div>
      </li>
    </ul>

    <template v-else-if="reports">
      <ul class="mt-5 space-y-3">
        <li
          v-for="r in reports.items"
          :key="r.id"
          class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          data-testid="report"
        >
          <div class="flex flex-wrap items-center gap-2 text-sm">
            <UBadge color="error" variant="subtle">{{ reportReasonLabel(r.reason) }}</UBadge>
            <span class="font-semibold">/{{ r.page_slug }}</span>
            <UBadge v-if="!r.page" color="neutral" variant="subtle">Página excluída</UBadge>
            <UBadge v-else-if="r.page.blocked_at" color="warning" variant="subtle">Fora do ar</UBadge>
            <UBadge v-if="r.owner && !r.owner.is_active" color="warning" variant="subtle">Conta suspensa</UBadge>
            <span class="ml-auto text-xs text-gray-600 dark:text-gray-400">
              <span class="font-mono">{{ r.protocol }}</span> · {{ formatDate(r.created_at) }}
            </span>
          </div>

          <p v-if="r.details" class="mt-3 whitespace-pre-line break-words text-sm">{{ r.details }}</p>
          <p v-if="r.resolution" class="mt-3 text-sm text-gray-600 dark:text-gray-400">{{ r.resolution }}</p>

          <p class="mt-3 text-xs text-gray-600 dark:text-gray-400">
            Denunciado por
            <a v-if="r.reporter_email" :href="replyUrl(r)" class="text-primary-700 underline dark:text-primary-300">{{ r.reporter_name || r.reporter_email }}</a>
            <template v-else>{{ r.reporter_name || 'alguém sem se identificar' }}</template>
            <template v-if="r.owner">
              · Dono:
              <NuxtLink :to="`/admin/users/${r.owner.id}`" class="text-primary-700 underline dark:text-primary-300">{{ r.owner.name }}</NuxtLink>
            </template>
          </p>

          <div class="mt-3 flex flex-wrap gap-2">
            <UButton v-if="r.page && !r.page.blocked_at" :to="`/${r.page.slug}`" target="_blank" size="sm" variant="subtle" color="neutral" icon="i-lucide-external-link">Abrir</UButton>
            <UButton v-if="r.page && !r.page.blocked_at" size="sm" variant="subtle" color="error" icon="i-lucide-eye-off" @click="askBlock(r.page, r)">Tirar do ar</UButton>
            <UButton v-if="r.page?.blocked_at" size="sm" variant="subtle" color="success" icon="i-lucide-eye" :disabled="busy" @click="unblock(r.page)">Liberar página</UButton>
            <template v-if="r.status === 'open'">
              <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-check" :disabled="busy" @click="setStatus(r, 'resolved')">Resolvida</UButton>
              <UButton size="sm" variant="ghost" color="neutral" icon="i-lucide-x" :disabled="busy" @click="setStatus(r, 'dismissed')">Descartar</UButton>
            </template>
            <UButton v-else size="sm" variant="ghost" color="neutral" icon="i-lucide-undo-2" :disabled="busy" @click="setStatus(r, 'open')">Reabrir</UButton>
          </div>
        </li>
      </ul>

      <div v-if="totalPages > 1" class="mt-5 flex items-center justify-center gap-4">
        <UButton icon="i-lucide-chevron-left" variant="subtle" color="neutral" :disabled="page <= 1" @click="goTo(page - 1)">Anterior</UButton>
        <span class="text-sm text-gray-600 dark:text-gray-400">Página {{ page }} de {{ totalPages }}</span>
        <UButton trailing-icon="i-lucide-chevron-right" variant="subtle" color="neutral" :disabled="page >= totalPages" @click="goTo(page + 1)">Próxima</UButton>
      </div>
    </template>

    <ModerationModal
      v-model:open="blockOpen"
      title="Tirar página do ar"
      confirm-label="Tirar do ar"
      :suggestion="suggestion"
      :loading="busy"
      @confirm="block"
    >
      <strong>/{{ target?.page.slug }}</strong> sai do ar na hora. O dono continua com a conta e as
      outras páginas, e nada é apagado.
    </ModerationModal>
  </div>
</template>
