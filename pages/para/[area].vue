<script setup lang="ts">
import type { SalesCopy } from '~/utils/salesPages'
import { DEMO_PAGES, professionDemo } from '~/utils/demoPages'

/**
 * Páginas de venda para anúncio: /para/barbearia, /para/confeitaria… e a geral,
 * /para/negocios. Saem todas do catálogo de áreas (utils/professions.ts, utils/salesPages.ts).
 */
definePageMeta({ layout: false, colorMode: 'light' })

const SITE_URL = 'https://linkland.me'
const route = useRoute()
const area = String(route.params.area)
const profession = professionById(area)
const auth = useAuthStore()

// Conferido aqui e não em definePageMeta: o que está lá vai para o JavaScript de todas as
// páginas do site, inclusive as publicadas.
const found = Object.hasOwn(SALES_COPY, area) ? SALES_COPY[area] : undefined
if (!found) throw createError({ statusCode: 404, statusMessage: 'Página não encontrada', fatal: true })
const copy: SalesCopy = found

const url = `${SITE_URL}/para/${area}`
useSeoMeta({
  title: `${copy.title} · LinkLand`,
  description: copy.description,
  ogTitle: copy.title,
  ogDescription: copy.description,
  ogType: 'website',
  ogUrl: url,
  ogImage: `${SITE_URL}/brand/linkland-og-image_1200x630.png`,
  ogLocale: 'pt_BR',
  twitterCard: 'summary_large_image',
})

const signup = computed(() =>
  auth.isAuthenticated ? '/dashboard' : profession ? `/register?modelo=${area}` : '/register',
)
// A versão Premium vem primeiro: é a que mostra tudo o que dá para fazer.
const demos = profession
  ? [professionDemo(profession, 'premium'), professionDemo(profession, 'free')]
  : DEMO_PAGES.filter((p) => !['musica', 'criadora'].includes(p.id))

const POINT_COLORS = [
  { card: 'bg-primary-100', tile: 'bg-primary-600 text-white' },
  { card: 'bg-pink-100', tile: 'bg-pink-500 text-white' },
  { card: 'bg-[#ffe3d8]', tile: 'bg-[#d9481f] text-white' },
]

// ---- Como chega o pedido ----
const sample = profession ?? professionById('barbearia')!
const item = sample.demo.items[0]!
const books = sample.booking
const steps = books
  ? ['O cliente toca em “Marcar” no serviço.', 'Escolhe o dia e o período.', 'O WhatsApp abre com o pedido escrito, e você confirma o horário.']
  : ['O cliente toca em “Pedir” no produto.', 'O WhatsApp abre com o pedido escrito.', 'Você combina a entrega e o pagamento na conversa.']
const message = decodeURIComponent(
  serviceUrl(DEMO_PHONE, item, books ? { day: 'Sábado', period: 'Manhã' } : undefined).split('text=')[1]!,
)

const others = PROFESSIONS.filter((p) => p.id !== area)

const faqs = [
  {
    label: 'Preciso pagar para começar?',
    content: 'Não. No plano grátis você cria uma página com até 10 blocos, coloca até 5 serviços com preço e pedido no WhatsApp e recebe por Pix. Não pede cartão de crédito.',
  },
  {
    label: 'Como o cliente faz o pedido?',
    content: 'Ele toca no serviço e o WhatsApp dele abre com a mensagem pronta para enviar a você. No Premium, dá para perguntar antes o dia e o período. O horário é confirmado por você, na conversa: a página não reserva a agenda sozinha.',
  },
  {
    label: 'O dinheiro do Pix passa pela LinkLand?',
    content: 'Não. A página mostra o código da sua chave, e o pagamento cai direto na sua conta, no banco que você já usa. A LinkLand não cobra taxa por venda.',
  },
  {
    label: 'E se eu não souber montar?',
    content: 'O modelo já vem pronto: você escreve o nome, coloca o WhatsApp e marca o que faz. No plano Premium, se preferir, a gente monta a sua página para você.',
  },
  {
    label: 'Posso cancelar o Premium quando quiser?',
    content: `Sim. O Premium custa R$${brl(PREMIUM_PRICE_MONTHLY)} por mês, sem fidelidade, e você cancela no seu painel. O acesso continua até o fim do período já pago.`,
  },
]

useHead({
  link: [{ rel: 'canonical', href: url }],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.label,
        acceptedAnswer: { '@type': 'Answer', text: f.content },
      })),
    }),
  }],
})
</script>

<template>
  <div class="app-surface min-h-screen bg-white text-gray-950">
    <a
      href="#conteudo-principal"
      class="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-5 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-gray-900 focus:shadow-lg"
    >
      Pular para o conteúdo
    </a>

    <header class="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <Logo to="/" />
        <nav aria-label="Principal" class="flex items-center gap-1">
          <UButton v-if="!auth.isAuthenticated" to="/login" variant="ghost" color="neutral">Entrar</UButton>
          <UButton :to="signup">{{ auth.isAuthenticated ? 'Meu painel' : 'Criar conta' }}</UButton>
        </nav>
      </div>
    </header>

    <main id="conteudo-principal">
      <section aria-labelledby="hero-heading" class="overflow-hidden bg-primary-50">
        <div class="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-8 sm:py-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p class="inline-flex items-center gap-1.5 rounded-full bg-primary-100 px-3 py-1 text-sm font-semibold text-primary-800">
              <UIcon v-if="profession" :name="profession.icon" class="size-4" aria-hidden="true" />
              {{ profession?.name ?? 'Para pequenos negócios' }}
            </p>
            <h1 id="hero-heading" class="mt-4 max-w-xl text-balance font-headline text-[clamp(2rem,8.4vw,3.6rem)] font-extrabold leading-[1.06] tracking-[-0.03em]">
              {{ copy.headline }}
            </h1>
            <p class="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-gray-700">{{ copy.intro }}</p>
            <div class="mt-7 flex flex-col gap-3 sm:flex-row">
              <UButton :to="signup" size="xl" trailing-icon="i-lucide-arrow-right" class="min-h-12 justify-center font-semibold" data-testid="sales-signup">
                Criar minha página grátis
              </UButton>
              <UButton to="#planos" size="xl" variant="outline" color="neutral" class="min-h-12 justify-center bg-white">
                Ver o Premium
              </UButton>
            </div>
            <ul class="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-gray-700">
              <li v-for="text in ['Grátis para começar', 'Sem cartão de crédito', 'Sem taxa por venda']" :key="text" class="flex items-center gap-1.5">
                <UIcon name="i-lucide-circle-check" class="size-4 text-primary-600" aria-hidden="true" />
                {{ text }}
              </li>
            </ul>
          </div>
          <TemplateStage :pages="demos" />
        </div>
      </section>

      <section v-if="!profession" aria-labelledby="areas-heading" class="pt-14 sm:pt-24">
        <div class="mx-auto max-w-6xl px-5">
          <h2 id="areas-heading" class="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Escolha a sua área</h2>
          <ul class="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <li v-for="p in PROFESSIONS" :key="p.id">
              <NuxtLink :to="`/para/${p.id}`" class="flex h-full min-h-24 flex-col justify-between gap-3 rounded-2xl border border-gray-200 p-4 font-semibold transition hover:border-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600">
                <UIcon :name="p.icon" class="size-6 text-primary-600" aria-hidden="true" />
                {{ p.name }}
              </NuxtLink>
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="pontos-heading" class="py-14 sm:py-24">
        <div class="mx-auto max-w-6xl px-5">
          <h2 id="pontos-heading" class="max-w-2xl text-balance font-headline text-3xl font-bold tracking-tight sm:text-4xl">
            O que muda no seu dia
          </h2>
          <ul class="mt-8 grid gap-4 sm:mt-12 lg:grid-cols-3">
            <li v-for="(point, i) in copy.points" :key="point.title" v-reveal="i * 60" class="rounded-3xl p-6 sm:p-7" :class="POINT_COLORS[i]!.card">
              <span class="flex size-12 items-center justify-center rounded-2xl" :class="POINT_COLORS[i]!.tile">
                <UIcon :name="point.icon" class="size-6" aria-hidden="true" />
              </span>
              <h3 class="mt-5 flex flex-wrap items-center gap-2 font-headline text-xl font-bold">
                {{ point.title }}
                <span v-if="point.premium" class="rounded-full bg-white px-2.5 py-0.5 font-sans text-xs font-semibold text-primary-800">Premium</span>
              </h3>
              <p class="mt-2 text-pretty leading-relaxed text-gray-800">{{ point.text }}</p>
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="pedido-heading" class="bg-primary-700 py-14 text-white sm:py-24">
        <div class="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 id="pedido-heading" class="text-balance font-headline text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              O pedido já chega escrito
            </h2>
            <ol class="mt-6 space-y-4">
              <li v-for="(text, i) in steps" :key="text" class="flex gap-4">
                <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-pink-200 font-headline font-bold text-gray-950" aria-hidden="true">{{ i + 1 }}</span>
                <span class="pt-1 text-lg">{{ text }}</span>
              </li>
            </ol>
            <p v-if="books" class="mt-6 text-sm text-white/95">
              A pergunta do dia e do período é do plano Premium. No grátis, o botão “Pedir” abre a conversa com o serviço e o preço.
            </p>
          </div>
          <figure v-reveal class="mx-auto w-full max-w-sm">
            <div class="rounded-3xl bg-[#efe7dd] p-4 text-gray-950 shadow-xl">
              <p class="ml-auto w-fit max-w-[88%] whitespace-pre-line rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-4 py-3 text-[15px] leading-relaxed shadow-sm" data-testid="sample-message">{{ message }}</p>
            </div>
            <figcaption class="mt-3 text-center text-sm text-white/95">Exemplo da mensagem que chega no seu WhatsApp.</figcaption>
          </figure>
        </div>
      </section>

      <section id="planos" aria-labelledby="planos-heading" class="scroll-mt-16 bg-primary-50 py-14 sm:py-24">
        <div class="mx-auto max-w-6xl px-5">
          <h2 id="planos-heading" class="max-w-2xl text-balance font-headline text-3xl font-bold tracking-tight sm:text-4xl">
            Comece grátis. No Premium, a gente monta para você.
          </h2>
          <PlanCards class="mt-8 sm:mt-12" :model="profession?.id" />
        </div>
      </section>

      <section aria-labelledby="faq-heading" class="py-14 sm:py-24">
        <div class="mx-auto grid max-w-6xl gap-8 px-5 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <h2 id="faq-heading" class="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Perguntas frequentes</h2>
          <UAccordion :items="faqs" type="multiple" />
        </div>
      </section>

      <section aria-labelledby="cta-final-heading" class="mx-auto max-w-6xl px-5 pb-14">
        <div class="rounded-3xl bg-primary-600 px-6 py-12 text-white sm:px-12 sm:py-16">
          <h2 id="cta-final-heading" class="max-w-2xl text-balance font-headline text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            Sua página pode estar no ar hoje
          </h2>
          <UButton :to="signup" size="xl" color="neutral" trailing-icon="i-lucide-arrow-right" class="mt-7 min-h-12 w-full justify-center bg-white font-semibold text-primary-800 hover:bg-primary-50 active:bg-primary-100 sm:w-auto">
            Começar agora, é grátis
          </UButton>
        </div>
      </section>

      <nav v-if="profession" aria-label="Outras áreas" class="mx-auto max-w-6xl px-5 pb-14 sm:pb-20">
        <p class="font-headline text-lg font-semibold">Também para</p>
        <ul class="mt-3 flex flex-wrap gap-2">
          <li v-for="p in others" :key="p.id">
            <NuxtLink :to="`/para/${p.id}`" class="inline-flex min-h-10 items-center rounded-full border border-gray-300 px-4 text-sm font-medium transition hover:border-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600">{{ p.name }}</NuxtLink>
          </li>
        </ul>
      </nav>
    </main>

    <SiteFooter />
  </div>
</template>
