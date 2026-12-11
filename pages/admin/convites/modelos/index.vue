<script setup lang="ts">
import type { InviteArea, InviteTemplate } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Modelos de convite · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { listInviteTemplates } = useAdminApi()
const templates = ref<InviteTemplate[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    templates.value = await listInviteTemplates()
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

const groups = computed(() =>
  (Object.keys(inviteAreaLabel) as InviteArea[])
    .map((area) => ({ area, label: inviteAreaLabel[area], items: templates.value.filter((t) => t.area === area) }))
    .filter((g) => g.items.length > 0),
)
</script>

<template>
  <div>
    <InviteTabs>
      <template #actions>
        <UButton to="/admin/convites/modelos/novo" icon="i-lucide-plus" data-testid="invite-new-template">
          Novo modelo
        </UButton>
      </template>
    </InviteTabs>

    <div v-if="loading" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <USkeleton v-for="i in 6" :key="i" class="h-40 w-full rounded-xl" />
    </div>

    <UAlert
      v-else-if="error"
      class="mt-6"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Erro ao carregar os modelos"
      :description="error"
    >
      <template #actions>
        <UButton size="sm" @click="load">Tentar novamente</UButton>
      </template>
    </UAlert>

    <div
      v-else-if="templates.length === 0"
      class="mt-6 rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400"
    >
      Nenhum modelo ainda. Crie o primeiro em "Novo modelo".
    </div>

    <div v-else class="mt-6 space-y-8">
      <section v-for="g in groups" :key="g.area" :aria-labelledby="`area-${g.area}`">
        <h2 :id="`area-${g.area}`" class="font-display text-lg font-semibold">{{ g.label }}</h2>
        <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="t in g.items"
            :key="t.id"
            class="flex flex-col rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
            data-testid="invite-template-card"
          >
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-semibold leading-snug">{{ t.name }}</h3>
              <UBadge :color="inviteGoalBadgeColor[t.goal]" variant="subtle" size="sm" class="shrink-0">
                {{ inviteGoalLabel[t.goal] }}
              </UBadge>
            </div>
            <p class="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{{ t.subject }}</p>
            <p class="mt-2 text-xs text-gray-600 dark:text-gray-400">
              Botão "{{ t.cta_label }}" → {{ inviteTargetLabel[t.cta_target] }}
              <template v-if="t.coupon"> · cupom {{ t.coupon }}</template>
            </p>
            <div class="mt-auto flex gap-2 pt-4">
              <UButton :to="`/admin/convites?modelo=${t.id}`" size="sm" icon="i-lucide-send" class="flex-1 justify-center">
                Usar
              </UButton>
              <UButton
                :to="`/admin/convites/modelos/${t.id}`"
                size="sm"
                color="neutral"
                variant="subtle"
                icon="i-lucide-pencil"
                class="flex-1 justify-center"
              >
                Editar
              </UButton>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>
