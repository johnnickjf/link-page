<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: false })
useSeoMeta({
  title: 'Denunciar uma página · LinkLand',
  description: 'Viu uma página do LinkLand com golpe, apostas ou conteúdo ilegal? Avise a gente. Não precisa ter conta.',
})

const DETAILS_MAX = 2000

const route = useRoute()
const config = useRuntimeConfig()

/** Aceita só o nome da página ou o endereço inteiro colado. */
function slugFrom(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^[^/]*\.[^/]*(\/|$)/, '')
    .replace(/^[@/]+/, '')
    .split(/[/?#]/)[0]!
}

const state = reactive({
  page: slugFrom(route.query.pagina),
  reason: '' as ReportReason | '',
  details: '',
  name: '',
  email: '',
})
const sending = ref(false)
const error = ref('')
const protocol = ref('')

function validate(s: Partial<typeof state>): FormError[] {
  const errors: FormError[] = []
  if (!isValidSlugFormat(slugFrom(s.page))) {
    errors.push({ name: 'page', message: 'Informe o endereço da página, como linkland.me/nome' })
  }
  if (!s.reason) errors.push({ name: 'reason', message: 'Escolha um motivo' })
  if (s.reason === 'other' && !s.details?.trim()) {
    errors.push({ name: 'details', message: 'Conte o que aconteceu' })
  }
  if (s.email && !isValidEmail(s.email)) errors.push({ name: 'email', message: 'E-mail inválido' })
  return errors
}

async function onSubmit(_event: FormSubmitEvent<typeof state>): Promise<void> {
  sending.value = true
  error.value = ''
  try {
    const created = await $fetch<{ protocol: string }>(
      `/public/${encodeURIComponent(slugFrom(state.page))}/report`,
      {
        baseURL: config.public.apiBase,
        method: 'POST',
        body: {
          reason: state.reason,
          details: state.details || null,
          name: state.name || null,
          email: state.email || null,
        },
      },
    )
    protocol.value = created.protocol
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    error.value =
      status === 404
        ? 'Não encontramos essa página no ar. Confira o endereço.'
        : status === 429
          ? 'Muitas denúncias seguidas. Espere um minuto e tente de novo.'
          : getApiErrorMessage(e)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <LegalShell>
    <div v-if="protocol" class="mx-auto max-w-xl py-6 text-center" role="status" data-testid="report-done">
      <UIcon name="i-lucide-circle-check" class="mx-auto size-12 text-primary-600" />
      <h1 class="mt-4 font-display text-2xl font-bold tracking-tight">Denúncia recebida</h1>
      <p class="mt-2 text-gray-600 dark:text-gray-300">
        Obrigado por avisar. Vamos analisar a página e tomar as medidas necessárias.
      </p>
      <p class="mt-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        Protocolo
        <strong class="mt-1 block font-mono text-2xl tracking-wider">{{ protocol }}</strong>
      </p>
      <p class="mt-3 text-sm text-gray-600 dark:text-gray-400">
        Guarde este número para falar com a gente em
        <a :href="`mailto:${CONTACT_EMAIL}?subject=Den%C3%BAncia%20${protocol}`" class="underline">{{ CONTACT_EMAIL }}</a>.
      </p>
    </div>

    <div v-else class="mx-auto max-w-xl">
      <h1 class="font-display text-3xl font-bold tracking-tight">Denunciar uma página</h1>
      <p class="mt-2 text-gray-600 dark:text-gray-300">
        Viu golpe, apostas ou algo ilegal numa página do LinkLand? Conte pra gente. Não precisa ter conta.
      </p>

      <UForm :state="state" :validate="validate" class="mt-8 space-y-6" @submit="onSubmit">
        <UFormField label="Endereço da página" name="page">
          <UInput v-model="state.page" size="lg" placeholder="linkland.me/nome" autocapitalize="off" autocomplete="off" spellcheck="false" class="w-full" />
        </UFormField>

        <UFormField name="reason">
          <fieldset>
            <legend class="mb-2 text-sm font-medium">O que há de errado?</legend>
            <div class="grid gap-2 sm:grid-cols-2">
              <label
                v-for="r in REPORT_REASONS"
                :key="r.value"
                class="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-white px-3.5 py-3 text-sm transition hover:border-primary-400 has-checked:border-primary-600 has-checked:bg-primary-50 has-focus-visible:outline-2 has-focus-visible:outline-primary-600 dark:border-gray-800 dark:bg-gray-900 dark:has-checked:bg-primary-950/40"
              >
                <input v-model="state.reason" type="radio" name="reason" :value="r.value" class="size-4 shrink-0 accent-primary-600" />
                {{ r.label }}
              </label>
            </div>
          </fieldset>
        </UFormField>

        <UFormField
          :label="state.reason === 'other' ? 'Conte o que aconteceu' : 'Quer contar mais? (opcional)'"
          name="details"
        >
          <UTextarea
            v-model="state.details"
            :rows="4"
            :maxlength="DETAILS_MAX"
            placeholder="Qual link ou texto é o problema? Se a página usa sua marca ou imagem, explique aqui."
            class="w-full"
          />
        </UFormField>

        <fieldset class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <legend class="px-1 text-sm font-medium">Seu contato (opcional)</legend>
          <p class="text-sm text-gray-600 dark:text-gray-400">
            Só para responder você sobre a decisão. O dono da página não vê seus dados. Em casos de
            direito autoral ou de alguém se passando por você, a identificação ajuda a análise.
          </p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <UFormField label="Nome" name="name">
              <UInput v-model="state.name" maxlength="255" autocomplete="name" class="w-full" />
            </UFormField>
            <UFormField label="E-mail" name="email">
              <UInput v-model="state.email" type="email" autocomplete="email" class="w-full" />
            </UFormField>
          </div>
        </fieldset>

        <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-triangle-alert" :description="error" role="alert" />

        <UButton type="submit" size="lg" block :loading="sending" icon="i-lucide-flag">Enviar denúncia</UButton>
        <p class="text-center text-sm text-gray-600 dark:text-gray-400">
          Veja o que é proibido nos
          <NuxtLink to="/termos#uso-aceitavel" class="underline">Termos de Uso</NuxtLink>
          e como cuidamos dos seus dados na
          <NuxtLink to="/privacidade" class="underline">Privacidade</NuxtLink>.
        </p>
      </UForm>
    </div>
  </LegalShell>
</template>
