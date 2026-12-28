<script setup lang="ts">
import type { InviteArea, InviteContent, InviteGoal, InviteTemplate } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })

const route = useRoute()
const toast = useToast()
const { listInviteTemplates, createInviteTemplate, updateInviteTemplate, deleteInviteTemplate } = useAdminApi()

const id = computed(() => String(route.params.id))
const isNew = computed(() => id.value === 'novo')

useHead(() => ({
  title: `${isNew.value ? 'Novo modelo' : 'Editar modelo'} · Convites · Admin · LinkLand`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))

const name = ref('')
const area = ref<InviteArea>('general')
const goal = ref<InviteGoal>('use')
const content = ref<InviteContent>({
  subject: '{nome}, ',
  message: 'Oi {nome}, tudo bem?\n\n\n\nAbraço,\nJohn',
  cta_label: 'Criar minha página',
  cta_target: 'register',
  coupon: null,
})

const loading = ref(true)
const error = ref<string | null>(null)

function fill(t: InviteTemplate, copy = false): void {
  name.value = copy ? `${t.name} (cópia)`.slice(0, 80) : t.name
  area.value = t.area
  goal.value = t.goal
  content.value = {
    subject: t.subject,
    message: t.message,
    cta_label: t.cta_label,
    cta_target: t.cta_target,
    coupon: t.coupon,
  }
}

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    // ?de=<id> no "novo" = duplicar um modelo
    const sourceId = isNew.value ? String(route.query.de ?? '') : id.value
    if (sourceId) {
      const found = (await listInviteTemplates()).find((t) => t.id === sourceId)
      if (found) fill(found, isNew.value)
      else if (!isNew.value) error.value = 'Modelo não encontrado.'
    }
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

const areaItems = (Object.keys(inviteAreaLabel) as InviteArea[]).map((value) => ({ label: inviteAreaLabel[value], value }))
const goalItems = (Object.keys(inviteGoalLabel) as InviteGoal[]).map((value) => ({ label: inviteGoalLabel[value], value }))

const canSave = computed(
  () => !!(name.value.trim() && content.value.subject.trim() && content.value.message.trim() && content.value.cta_label.trim()),
)

const saving = ref(false)
async function save(): Promise<void> {
  saving.value = true
  const payload = { name: name.value, area: area.value, goal: goal.value, ...content.value }
  try {
    if (isNew.value) {
      const created = await createInviteTemplate(payload)
      toast.add({ title: 'Modelo criado', color: 'success' })
      await navigateTo(`/admin/convites/modelos/${created.id}`, { replace: true })
    } else {
      await updateInviteTemplate(id.value, payload)
      toast.add({ title: 'Modelo salvo', color: 'success' })
    }
  } catch (e) {
    toast.add({ title: 'Erro ao salvar o modelo', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    saving.value = false
  }
}

const deleteOpen = ref(false)
const deleting = ref(false)
async function confirmDelete(): Promise<void> {
  deleting.value = true
  try {
    await deleteInviteTemplate(id.value)
    toast.add({ title: 'Modelo excluído', color: 'success' })
    await navigateTo('/admin/convites/modelos')
  } catch (e) {
    toast.add({ title: 'Não foi possível excluir', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <InviteTabs />

    <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
      <UButton to="/admin/convites/modelos" icon="i-lucide-arrow-left" color="neutral" variant="ghost" size="sm">
        Todos os modelos
      </UButton>
      <div v-if="!isNew && !loading && !error" class="flex flex-wrap gap-2">
        <UButton :to="`/admin/convites?modelo=${id}`" size="sm" color="neutral" variant="subtle" icon="i-lucide-send">
          Usar este modelo
        </UButton>
        <UButton :to="`/admin/convites/modelos/novo?de=${id}`" size="sm" color="neutral" variant="subtle" icon="i-lucide-copy">
          Duplicar
        </UButton>
        <UButton size="sm" color="error" variant="subtle" icon="i-lucide-trash-2" @click="deleteOpen = true">
          Excluir
        </UButton>
      </div>
    </div>

    <div v-if="loading" class="mt-4 grid gap-6 min-[1160px]:grid-cols-2">
      <USkeleton class="h-[520px] w-full rounded-xl" />
      <USkeleton class="h-[520px] w-full rounded-xl" />
    </div>

    <UAlert
      v-else-if="error"
      class="mt-4"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Erro ao carregar o modelo"
      :description="error"
    />

    <div v-else class="mt-4 grid items-start gap-6 min-[1160px]:grid-cols-2">
      <div class="space-y-5">
        <UCard>
          <template #header>
            <h2 class="font-display font-semibold">{{ isNew ? 'Novo modelo' : 'Modelo' }}</h2>
          </template>
          <div class="space-y-4">
            <UFormField label="Nome do modelo" required>
              <UInput v-model="name" maxlength="80" placeholder="Ex.: Jogos · Divulgar" class="w-full" data-testid="invite-template-name" />
            </UFormField>
            <div class="grid gap-4 sm:grid-cols-2">
              <UFormField label="Área">
                <ClientOnly>
                  <USelect v-model="area" :items="areaItems" class="w-full" />
                  <template #fallback>
                    <USkeleton class="h-8 w-full" />
                  </template>
                </ClientOnly>
              </UFormField>
              <UFormField label="Objetivo">
                <ClientOnly>
                  <USelect v-model="goal" :items="goalItems" class="w-full" />
                  <template #fallback>
                    <USkeleton class="h-8 w-full" />
                  </template>
                </ClientOnly>
              </UFormField>
            </div>
          </div>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-display font-semibold">E-mail</h2>
          </template>
          <InviteContentFields v-model="content" />
        </UCard>

        <div class="flex justify-end">
          <UButton
            icon="i-lucide-save"
            :loading="saving"
            :disabled="!canSave"
            class="w-full justify-center sm:w-auto"
            data-testid="invite-template-save"
            @click="save"
          >
            {{ isNew ? 'Criar modelo' : 'Salvar modelo' }}
          </UButton>
        </div>
      </div>

      <div class="min-[1160px]:sticky min-[1160px]:top-8">
        <InvitePreview :content="content" />
        <p class="mt-2 text-xs text-gray-600 dark:text-gray-400">
          Na pré-visualização, {nome} aparece como "Fulano".
        </p>
      </div>
    </div>

    <UModal v-model:open="deleteOpen" title="Excluir modelo">
      <template #body>
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Excluir o modelo <strong>{{ name }}</strong>? Os convites já enviados com ele continuam no histórico.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="deleteOpen = false">
            Cancelar
          </UButton>
          <UButton color="error" :loading="deleting" class="w-full justify-center sm:w-auto" @click="confirmDelete">
            Excluir
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
