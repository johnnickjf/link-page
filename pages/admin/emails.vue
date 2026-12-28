<script setup lang="ts">
import type { EmailStatus } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'E-mails enviados · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const admin = useAdminApi()

// Os convites do admin têm a própria tela (/admin/convites/enviados).
const kinds = [
  { value: 'all', label: 'Todos os tipos' },
  ...Object.entries(emailKindLabel).filter(([value]) => value !== 'invite').map(([value, label]) => ({ value, label })),
]
const statuses = [{ value: 'all', label: 'Qualquer situação' }, ...Object.entries(emailStatusLabel).map(([value, label]) => ({ value, label }))]

const { search, filter, filtered, clear, page, data, loading, error, load, totalPages, goTo } = useAdminList(admin.listEmails, {
  kind: kinds.map((k) => k.value),
  status: ['all', ...(Object.keys(emailStatusLabel) as EmailStatus[])],
})
const kind = filter('kind')
const status = filter('status')
</script>

<template>
  <div>
    <AdminHeader title="E-mails enviados" description="" :count="data?.total">
      <template #description>
        Tudo o que o LinkLand já mandou para quem tem conta: avisos, resumos e respostas. Os que você escreveu para
        parceiros ficam em <NuxtLink to="/admin/convites/enviados" class="text-primary-700 underline dark:text-primary-300">Convites a parceiros</NuxtLink>.
      </template>
    </AdminHeader>

    <div class="mt-5 flex flex-col gap-3 sm:flex-row">
      <UInput v-model="search" type="search" icon="i-lucide-search" placeholder="Buscar por nome ou e-mail…" aria-label="Buscar pessoa" class="w-full sm:max-w-sm" />
      <ClientOnly>
        <USelect v-model="kind" :items="kinds" aria-label="Tipo de e-mail" class="w-full sm:w-52" />
        <template #fallback><USkeleton class="h-8 w-full sm:w-52" /></template>
      </ClientOnly>
      <ClientOnly>
        <USelect v-model="status" :items="statuses" aria-label="Situação" class="w-full sm:w-48" />
        <template #fallback><USkeleton class="h-8 w-full sm:w-48" /></template>
      </ClientOnly>
    </div>

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      empty-text="Nenhum e-mail encontrado."
      :filtered="filtered"
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @clear="clear"
      @go="goTo"
    >
      <ul class="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
        <li v-for="i in data?.items" :key="i.id" class="flex items-start justify-between gap-3 p-4 text-sm" data-testid="email-row">
          <div class="min-w-0">
            <p class="break-words font-medium">{{ i.subject }}</p>
            <NuxtLink :to="`/admin/users/${i.user_id}`" class="break-words text-primary-700 hover:underline dark:text-primary-300">
              {{ i.user_name }} · {{ i.to_email }}
            </NuxtLink>
            <p class="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
              {{ emailKindLabel[i.kind] ?? i.kind }} · {{ formatDateTime(i.created_at) }}<template v-if="i.manual"> · enviado por você</template><template v-if="i.attempts > 1"> · {{ i.attempts }} tentativas</template>
            </p>
          </div>
          <UBadge class="shrink-0" :color="emailStatusColor[i.status]" variant="subtle">{{ emailStatusLabel[i.status] }}</UBadge>
        </li>
      </ul>
    </AdminListState>
  </div>
</template>
