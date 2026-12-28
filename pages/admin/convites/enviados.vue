<script setup lang="ts">
import type { InviteSent } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Convites enviados · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { listSentInvites } = useAdminApi()
const { search, filtered, clear, page, data, loading, error, load, totalPages, goTo } = useAdminList(
  (params) => listSentInvites(params),
  {},
)

const opened = ref<InviteSent | null>(null)
const detailOpen = computed({
  get: () => opened.value !== null,
  set: (v: boolean) => { if (!v) opened.value = null },
})
</script>

<template>
  <div>
    <InviteTabs />

    <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UInput
        v-model="search"
        type="search"
        icon="i-lucide-search"
        placeholder="Buscar por nome, e-mail ou cupom…"
        aria-label="Buscar convite"
        class="w-full sm:max-w-sm"
      />
      <p class="text-xs text-gray-600 dark:text-gray-400">
        Cadastros = contas criadas com o cupom. Assinantes = quantas delas pagam hoje.
      </p>
    </div>

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      :empty-text="filtered ? 'Nenhum convite encontrado para essa busca.' : 'Nenhum convite enviado ainda.'"
      :filtered="filtered"
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @clear="clear"
      @go="goTo"
    >
      <div class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div class="hidden grid-cols-[2fr_1.5fr_1fr_1.2fr_auto] items-center gap-4 border-b border-gray-100 bg-gray-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-900/80 dark:text-gray-400 xl:grid">
          <span>Pessoa</span>
          <span>Modelo</span>
          <span>Cupom</span>
          <span>Resultado do cupom</span>
          <span>Enviado em</span>
        </div>

        <div class="divide-y divide-gray-100 dark:divide-gray-800">
          <button
            v-for="item in data?.items"
            :key="item.id"
            type="button"
            class="flex w-full flex-col gap-2 px-4 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800/60 xl:grid xl:grid-cols-[2fr_1.5fr_1fr_1.2fr_auto] xl:items-center xl:gap-4"
            data-testid="invite-sent-row"
            @click="opened = item"
          >
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold">{{ item.to_name }}</p>
              <p class="truncate text-xs text-gray-600 dark:text-gray-400">{{ item.to_email }}</p>
            </div>
            <p class="truncate text-sm text-gray-700 dark:text-gray-300">{{ item.template_name || 'Sem modelo' }}</p>
            <div>
              <UBadge v-if="item.coupon" color="primary" variant="subtle" size="sm" icon="i-lucide-ticket">
                {{ item.coupon }}
              </UBadge>
              <span v-else class="text-sm text-gray-500 dark:text-gray-400">—</span>
            </div>
            <p class="text-sm tabular-nums">
              <template v-if="item.coupon">
                {{ item.signups }} {{ item.signups === 1 ? 'cadastro' : 'cadastros' }} ·
                <span :class="item.subscribers ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''">
                  {{ item.subscribers }} {{ item.subscribers === 1 ? 'assinante' : 'assinantes' }}
                </span>
              </template>
              <span v-else class="text-gray-500 dark:text-gray-400">—</span>
            </p>
            <p class="text-xs text-gray-600 dark:text-gray-400">{{ formatDate(item.created_at) }}</p>
          </button>
        </div>
      </div>
    </AdminListState>

    <UModal v-model:open="detailOpen" :title="opened?.subject || 'Convite'" :ui="{ content: 'sm:max-w-2xl' }">
      <template #body>
        <div v-if="opened">
          <dl class="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
            <dt class="text-gray-600 dark:text-gray-400">Para</dt>
            <dd class="font-medium">{{ opened.to_name }} &lt;{{ opened.to_email }}&gt;</dd>
            <dt class="text-gray-600 dark:text-gray-400">Enviado em</dt>
            <dd>{{ formatDate(opened.created_at, 'long') }}</dd>
            <dt class="text-gray-600 dark:text-gray-400">Modelo</dt>
            <dd>{{ opened.template_name || 'Sem modelo' }}</dd>
            <dt class="text-gray-600 dark:text-gray-400">Cupom</dt>
            <dd>
              {{ opened.coupon || 'Sem cupom' }}
              <template v-if="opened.coupon">
                · {{ opened.signups }} cadastros · {{ opened.subscribers }} assinantes
              </template>
            </dd>
          </dl>
          <div class="mt-4 whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm leading-relaxed text-gray-800 dark:bg-gray-800/60 dark:text-gray-200">{{ opened.message }}</div>
          <p class="mt-2 text-xs text-gray-600 dark:text-gray-400">Texto como saiu no e-mail (sem o visual em volta).</p>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton
            v-if="opened"
            :to="`/admin/convites?nome=${encodeURIComponent(opened.to_name)}&email=${encodeURIComponent(opened.to_email)}`"
            color="neutral"
            variant="subtle"
            icon="i-lucide-reply"
            class="w-full justify-center sm:w-auto"
          >
            Novo convite para essa pessoa
          </UButton>
          <UButton class="w-full justify-center sm:w-auto" @click="detailOpen = false">Fechar</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
