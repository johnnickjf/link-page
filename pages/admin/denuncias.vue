<script setup lang="ts">
import type { AdminReport, AdminSuspect, Paginated, ReportStatus, ReportedPage } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Denúncias · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const admin = useAdminApi()
const toast = useToast()
const { refresh: refreshPending } = useAdminPending()

type Tab = ReportStatus | 'suspects'
const tabs: { value: Tab; label: string }[] = [
  { value: 'open', label: 'Abertas' },
  { value: 'resolved', label: 'Resolvidas' },
  { value: 'dismissed', label: 'Descartadas' },
  { value: 'suspects', label: 'Suspeitas de aposta' },
]

type Result = Paginated<AdminReport> & { suspects?: AdminSuspect[] }
/** As suspeitas vêm todas de uma vez: a busca é feita aqui, e não há troca de página. */
async function listSuspects(q: string): Promise<Result> {
  const has = (text: string) => text.toLowerCase().includes(q.toLowerCase())
  const suspects = (await admin.listSuspects()).filter((s) => has(s.page.slug) || has(s.owner.name))
  return { items: [], suspects, total: suspects.length, page: 1, page_size: ADMIN_PAGE_SIZE }
}

const { search, filter, page, data, loading, error, load, totalPages, goTo } = useAdminList<Result, { status: Tab }>(
  ({ status, ...params }) => status === 'suspects' ? listSuspects(String(params.q ?? '')) : admin.listReports({ ...params, status: status as ReportStatus }),
  { status: tabs.map((t) => t.value) },
  (f) => ({ status: f.status }),
)
const tab = filter('status')
const rows = computed(() => (data.value?.suspects ?? data.value?.items ?? []).length)

const busy = ref(false)
async function run(action: () => Promise<unknown>, success: string): Promise<boolean> {
  busy.value = true
  try {
    await action()
    toast.add({ title: success, color: 'success' })
    await Promise.all([load(), refreshPending()])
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
    <AdminHeader title="Denúncias" description="Avisos de visitantes sobre páginas com problema. Decida se a página sai do ar ou se está tudo certo." />

    <UInput v-model="search" type="search" icon="i-lucide-search" placeholder="Buscar por página, nome, e-mail ou protocolo…" aria-label="Buscar denúncia" class="mt-5 w-full sm:max-w-md" />
    <AdminChips v-model="tab" class="mt-3" :options="tabs" label="Filtrar por situação" />

    <p v-if="tab === 'suspects'" class="mt-4 text-sm text-gray-600 dark:text-gray-400">
      Busca automática por palavras como “cassino” e “aposta”. A palavra sozinha não prova nada: abra a
      página antes de decidir.
    </p>

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!rows"
      :empty-text="tab === 'suspects' ? 'Nenhuma página suspeita no ar.' : tab === 'open' && !search ? 'Nenhuma denúncia esperando você.' : 'Nenhuma denúncia aqui.'"
      :filtered="!!search"
      :page="page"
      :total-pages="data?.suspects ? 1 : totalPages"
      @retry="load"
      @clear="search = ''"
      @go="goTo"
    >
      <ul v-if="data?.suspects" class="space-y-3">
        <li
          v-for="s in data.suspects"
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
      <ul v-else class="space-y-3">
        <li
          v-for="r in data?.items"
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
    </AdminListState>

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
