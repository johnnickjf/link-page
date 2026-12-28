<script setup lang="ts">
import type { AdminPage, AdminUser, ModerationPayload } from '~/types/api'

// As páginas da pessoa: abrir, editar, criar e tirar do ar.
const props = defineProps<{ user: AdminUser; pending: boolean }>()

const admin = useAdminApi()
const toast = useToast()
const origin = useRequestURL().origin

const pages = ref<AdminPage[]>([])
const pagesLoading = ref(true)
const error = ref<string | null>(null)
function publicUrl(slug: string): string {
  return `${origin}/${slug}`
}
async function load(): Promise<void> {
  pagesLoading.value = true
  error.value = null
  try {
    pages.value = await admin.listUserPages(props.user.id)
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    pagesLoading.value = false
  }
}
onMounted(load)
defineExpose({ load })

const newPageOpen = ref(false)

// ---- Páginas fora do ar ----
const blockTarget = ref<AdminPage | null>(null)
const blockOpen = ref(false)
const blocking = ref(false)
function askBlock(page: AdminPage): void {
  blockTarget.value = page
  blockOpen.value = true
}
async function setBlocked(page: AdminPage, blocked: boolean, payload: ModerationPayload = {}): Promise<void> {
  blocking.value = true
  try {
    const saved = await admin.blockPage(page.id, blocked, payload)
    pages.value = pages.value.map((p) => (p.id === saved.id ? saved : p))
    blockOpen.value = false
    toast.add({ title: blocked ? 'Página fora do ar' : 'Página liberada', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    blocking.value = false
  }
}
</script>

<template>
  <div>
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-file-text" class="size-4 text-gray-600" />
          <h2 class="font-display font-semibold">Páginas</h2>
          <UButton v-if="!user.is_superadmin" class="ml-auto" size="sm" icon="i-lucide-plus" @click="newPageOpen = true">Criar página</UButton>
        </div>
      </template>
      <div v-if="pagesLoading" class="space-y-2">
        <USkeleton v-for="i in 2" :key="i" class="h-14 w-full rounded-lg" />
      </div>
      <UAlert v-else-if="error" color="error" variant="soft" icon="i-lucide-triangle-alert" title="Não foi possível carregar as páginas" :description="error">
        <template #actions><UButton size="sm" @click="load">Tentar novamente</UButton></template>
      </UAlert>
      <p v-else-if="!pages.length" class="text-sm text-gray-600 dark:text-gray-400">
        {{ user.is_superadmin ? 'Nenhuma página ainda.' : 'Nenhuma página ainda. Use “Criar página” para montar a primeira.' }}
      </p>
      <ul v-else class="space-y-2">
        <li
          v-for="p in pages"
          :key="p.id"
          class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 p-3 dark:border-gray-800"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <p class="truncate text-sm font-medium">{{ p.title }}</p>
              <UBadge v-if="p.blocked_at" color="error" variant="subtle">Fora do ar</UBadge>
              <UBadge v-else :color="p.is_published ? 'success' : 'neutral'" variant="subtle">
                {{ p.is_published ? 'No ar' : 'Rascunho' }}
              </UBadge>
            </div>
            <p class="truncate text-xs text-gray-600 dark:text-gray-400">/{{ p.slug }} · visual {{ templateName(p.template) }}</p>
            <p v-if="p.blocked_reason" class="mt-1 text-xs text-gray-600 dark:text-gray-400">{{ p.blocked_reason }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <UButton v-if="!user.is_superadmin" :to="`/admin/paginas/${user.id}/${p.id}`" icon="i-lucide-pencil" size="sm" variant="subtle">Editar</UButton>
            <UButton
              v-if="p.blocked_at"
              icon="i-lucide-eye"
              size="sm"
              variant="subtle"
              color="success"
              :disabled="blocking"
              @click="setBlocked(p, false)"
            >
              Liberar
            </UButton>
            <template v-else>
              <UButton
                v-if="p.is_published || !pending"
                icon="i-lucide-eye-off"
                size="sm"
                variant="ghost"
                color="error"
                @click="askBlock(p)"
              >
                Tirar do ar
              </UButton>
              <UButton
                v-if="p.is_published"
                :href="publicUrl(p.slug)"
                target="_blank"
                icon="i-lucide-external-link"
                size="sm"
                variant="subtle"
                color="neutral"
              >
                Abrir
              </UButton>
            </template>
          </div>
        </li>
      </ul>
    </UCard>

    <ModerationModal
      v-model:open="blockOpen"
      title="Tirar página do ar"
      confirm-label="Tirar do ar"
      :loading="blocking"
      @confirm="blockTarget && setBlocked(blockTarget, true, $event)"
    >
      <strong>/{{ blockTarget?.slug }}</strong> sai do ar na hora. O dono continua com a conta e as
      outras páginas, e nada é apagado.
    </ModerationModal>

    <CreatePageModal v-model:open="newPageOpen" :user="user" />
  </div>
</template>
