<script setup lang="ts">
import type { AdminUser, UserOrigin } from '~/types/api'

// De onde veio o cadastro, quem a pessoa trouxe e o aceite dos Termos.
const props = defineProps<{ user: AdminUser; pending: boolean }>()

const admin = useAdminApi()
const userOrigin = ref<UserOrigin | null>(null)
onMounted(async () => {
  try {
    userOrigin.value = await admin.getUserOrigin(props.user.id)
  } catch {
    // Dado de apoio: sem ele, o resto da tela segue.
  }
})
</script>

<template>
  <UCard v-if="userOrigin" data-testid="user-origin">
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-user-plus" class="size-4 text-gray-600" />
        <h2 class="font-display font-semibold">De onde veio</h2>
      </div>
    </template>
    <div class="space-y-4 text-sm">
      <p v-if="userOrigin.invited_by">
        Veio pelo convite de
        <strong>{{ userOrigin.invited_by.page_slug ? `/${userOrigin.invited_by.page_slug}` : 'uma página excluída' }}</strong>
        <template v-if="userOrigin.invited_by.inviter_id">
          (<NuxtLink :to="`/admin/users/${userOrigin.invited_by.inviter_id}`" class="text-primary-700 underline dark:text-primary-300">{{ userOrigin.invited_by.inviter_name }}</NuxtLink>)
        </template>
      </p>
      <p v-else class="text-gray-600 dark:text-gray-400">Não veio por convite de página.</p>

      <div>
        <p class="font-medium">Trouxe {{ userOrigin.invited_total }} {{ userOrigin.invited_total === 1 ? 'pessoa' : 'pessoas' }}</p>
        <ul v-if="userOrigin.invited.length" class="mt-2 max-h-56 space-y-1 overflow-y-auto">
          <li v-for="person in userOrigin.invited" :key="person.id" class="flex items-center justify-between gap-2">
            <NuxtLink :to="`/admin/users/${person.id}`" class="truncate text-primary-700 hover:underline dark:text-primary-300">{{ person.name }}</NuxtLink>
            <span class="shrink-0 text-xs text-gray-600 dark:text-gray-400">{{ planLabel[person.plan] }} · {{ formatDate(person.created_at) }}</span>
          </li>
        </ul>
      </div>

      <p class="border-t border-gray-100 pt-4 text-gray-600 dark:border-gray-800 dark:text-gray-400">
        <template v-if="userOrigin.terms_version">
          Aceitou os Termos de {{ userOrigin.terms_version.split('-').reverse().join('/') }}
          em {{ formatDate(userOrigin.terms_accepted_at ?? undefined) }}.
        </template>
        <template v-else-if="pending">Ainda não aceitou os Termos: isso acontece no primeiro acesso.</template>
        <template v-else>Cadastro anterior ao registro da versão dos Termos.</template>
      </p>
    </div>
  </UCard>
</template>
