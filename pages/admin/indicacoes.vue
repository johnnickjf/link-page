<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Indicações de clientes · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { listSignupInvites } = useAdminApi()
const { page, data, loading, error, load, totalPages, goTo } = useAdminList((params) => listSignupInvites(params), {})
</script>

<template>
  <div>
    <AdminHeader title="Indicações de clientes" description="Quem mais trouxe gente nova pelo botão “Convidar” da própria página." />

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      empty-text="Ninguém se cadastrou pelo convite de uma página ainda."
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @go="goTo"
    >
      <template v-if="data">
        <p class="text-sm">
          <strong>{{ data.total_signups.toLocaleString('pt-BR') }}</strong> {{ data.total_signups === 1 ? 'cadastro' : 'cadastros' }} por convite ·
          <strong>{{ data.total_subscribers.toLocaleString('pt-BR') }}</strong> {{ data.total_subscribers === 1 ? 'é assinante' : 'são assinantes' }} hoje
        </p>

        <ol class="mt-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
          <li
            v-for="(item, i) in data.items"
            :key="`${item.page_id}-${item.page_slug}-${i}`"
            class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm"
            data-testid="invite-rank"
          >
            <span class="w-7 shrink-0 text-right font-semibold tabular-nums text-gray-600 dark:text-gray-400">{{ (page - 1) * ADMIN_PAGE_SIZE + i + 1 }}</span>
            <div class="min-w-0 flex-1 basis-40">
              <p class="truncate font-semibold">{{ item.page_slug ? `/${item.page_slug}` : 'Página excluída' }}</p>
              <NuxtLink
                v-if="item.inviter_id"
                :to="`/admin/users/${item.inviter_id}`"
                class="block truncate text-primary-700 hover:underline dark:text-primary-300"
              >
                {{ item.inviter_name }} · {{ item.inviter_email }}
              </NuxtLink>
              <span v-else class="text-gray-600 dark:text-gray-400">Conta excluída</span>
            </div>
            <div class="ml-11 sm:ml-0 sm:text-right">
              <p class="tabular-nums"><strong>{{ item.signups }}</strong> {{ item.signups === 1 ? 'cadastro' : 'cadastros' }} · <strong>{{ item.subscribers }}</strong> {{ item.subscribers === 1 ? 'assinante' : 'assinantes' }}</p>
              <p class="text-xs text-gray-600 dark:text-gray-400">Último em {{ formatDate(item.last_at) }}</p>
            </div>
          </li>
        </ol>
      </template>
    </AdminListState>
  </div>
</template>
