<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { AdminUser, PageKind } from '~/types/api'

// Página nova na conta de outra pessoa: nasce como rascunho e abre no editor.
const props = defineProps<{ user: AdminUser }>()
const open = defineModel<boolean>('open', { default: false })

const api = useAssistApi()
const host = useRequestURL().host
const form = reactive({ title: '', slug: '', kind: 'standard' as PageKind })
const loading = ref(false)
const error = ref<string | null>(null)

let lastAuto = ''
watch(() => form.title, (title) => {
  // O endereço acompanha o título até ser editado à mão.
  if (form.slug === lastAuto) form.slug = lastAuto = slugify(title)
})
watch(open, (value) => {
  if (!value) return
  lastAuto = slugify(props.user.name)
  Object.assign(form, { title: props.user.name, slug: lastAuto, kind: 'standard' })
  error.value = null
})

function validate(s: typeof form): FormError[] {
  const errors: FormError[] = []
  if (!s.title.trim()) errors.push({ name: 'title', message: 'Informe um título' })
  if (!isValidSlugFormat(s.slug)) errors.push({ name: 'slug', message: 'Use de 3 a 40 letras minúsculas, números e hífen' })
  return errors
}
async function submit(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const page = await api.createPage(props.user.id, {
      slug: form.slug,
      title: form.title.trim(),
      kind: form.kind,
      ...(form.kind === 'gamer' ? { template: 'arcade' } : {}),
    })
    open.value = false
    await navigateTo(`/admin/paginas/${props.user.id}/${page.id}`)
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="`Nova página para ${user.name}`">
    <template #body>
      <UForm id="create-assisted-page" :state="form" :validate="validate" class="space-y-4" @submit="submit">
        <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-triangle-alert" :description="error" />
        <PageKindPicker v-model="form.kind" />
        <UFormField label="Título" name="title">
          <UInput v-model="form.title" class="w-full" />
        </UFormField>
        <UFormField label="Endereço público" name="slug" :help="`${host}/${form.slug || 'endereco'}`">
          <UInput v-model="form.slug" class="w-full" />
        </UFormField>
        <p class="text-sm text-gray-600 dark:text-gray-300">Nasce como rascunho. Ninguém vê até você publicar.</p>
      </UForm>
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" @click="open = false">Cancelar</UButton>
        <UButton type="submit" form="create-assisted-page" :loading="loading" class="w-full justify-center sm:w-auto">Criar e editar</UButton>
      </div>
    </template>
  </UModal>
</template>
