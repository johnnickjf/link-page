/**
 * Planos em ordem de preço: Free → Gamer → Premium. Cada plano tem a própria
 * lista de recursos (sem herança): o Gamer leva só o pacote gamer, e o Premium
 * é o plano completo, com tudo do Gamer. As regras valem no backend, em
 * `link-land/src/utils/plan_catalog.py`; aqui fica só o que aparece na tela.
 *
 * Os preços PRECISAM bater com os Prices criados no Stripe. Enquanto os Prices
 * do Gamer não existirem, o checkout responde que o plano ainda não está
 * disponível.
 */
export const GAMER_PRICE_MONTHLY = 9.9
export const GAMER_PRICE_YEARLY = 99.9

export const PREMIUM_PRICE_MONTHLY = 19.9
export const PREMIUM_PRICE_YEARLY = 199.9

/**
 * Primeiro mês com o cupom de 90% (código DESCONTO, que vai junto no cadastro
 * pelos botões de assinar da home e da /gamer).
 */
export const FIRST_MONTH_COUPON = 'DESCONTO'
export const GAMER_PRICE_FIRST_MONTH = 0.99
export const PREMIUM_PRICE_FIRST_MONTH = 1.99

/** Primeiro mês com um cupom de `percent`% (o mesmo arredondamento da Stripe). */
export function firstMonthPrice(monthly: number, percent: number): number {
  return Math.round(monthly * (100 - percent)) / 100
}

export function brl(value: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Destaques do cartão do Free. */
export const FREE_HIGHLIGHTS = [
  '1 página com até 10 blocos',
  'Templates Minimal, Classic, Dark e Arcade',
  '11 fundos prontos e combinações de cores em um toque',
  'Pix com copiar e até 5 serviços com pedido no WhatsApp',
  'Blocos de Link, Social, WhatsApp e E-mail',
  'IDs de jogo e até 3 jogos na página',
  'Nível, XP e contagem de visitas e cliques',
]

/** O que o Gamer soma ao Free. */
export const GAMER_HIGHLIGHTS = [
  '1 página com até 30 blocos',
  'Temas gamer HUD, Esports, Cozy, Terminal e Quest',
  'Fundos animados: chuva de código, grade neon e mais',
  'Cabeçalho com gamertag, conquistas e até 24 jogos',
  'Player da Twitch, do YouTube e widget do Discord',
  'Serviços com preço: até 30 em cada bloco',
  'Sem o "Criado por LinkLand" e com resumo mensal por e-mail',
]

/** O que o Premium soma ao Gamer. */
export const PREMIUM_HIGHLIGHTS = [
  'A gente monta a sua página para você',
  'Serviços com pedido de horário no WhatsApp',
  'Até 10 páginas, com 100 blocos em cada',
  'Templates Gradient, Neon, Pixel, Aurora e Noir',
  'Blocos de Texto, Imagem e Mapa, e seções',
  'Todos os fundos animados, fontes e fundo próprios',
  'QR Code da página e suporte prioritário',
]

/** Cartões da home e das páginas por profissão, com a mesma informação resumida. */
export const HOME_FREE_FEATURES = [
  '1 página de links publicada, com até 10 blocos',
  'Pix com botão de copiar',
  'Até 5 serviços com preço e pedido no WhatsApp',
  'Templates Minimal, Classic, Dark e Arcade',
  '11 fundos prontos e combinações de cores em um toque',
  'Blocos de Link, Social, WhatsApp e E-mail',
  'Contagem anônima de visitas e cliques',
]
export const HOME_PREMIUM_FEATURES = [
  'A gente monta a sua página para você',
  'Serviços com pedido de horário no WhatsApp',
  'Todos os templates e fundos, inclusive os animados',
  'Blocos de Texto, Imagem e Mapa, e fontes à sua escolha',
  'Até 10 páginas e 100 blocos por página',
  'QR Code da sua página para divulgar offline',
  'Resumo mensal por e-mail e página sem "Criado por LinkLand"',
]

/** Valor de um plano na comparação: incluso, não incluso ou um limite. */
export type PlanCell = boolean | string

export interface PlanComparisonRow {
  label: string
  free: PlanCell
  gamer: PlanCell
  premium: PlanCell
}

/**
 * Comparação completa da tela de planos. Limites, blocos e templates precisam
 * bater com `link-land/src/utils/plan_catalog.py`, que é quem aplica as regras.
 */
export const PLAN_COMPARISON: { title: string, rows: PlanComparisonRow[] }[] = [
  {
    title: 'Estrutura',
    rows: [
      { label: 'Páginas', free: '1', gamer: '1', premium: '10' },
      { label: 'Blocos por página', free: '10', gamer: '30', premium: '100' },
      { label: 'Seções (abas) na página', free: false, gamer: false, premium: true },
    ],
  },
  {
    title: 'Templates',
    rows: [
      { label: 'Minimal, Classic, Dark e Arcade', free: true, gamer: true, premium: true },
      { label: 'HUD, Esports, Cozy, Terminal e Quest', free: false, gamer: true, premium: true },
      { label: 'Gradient, Neon, Pixel, Aurora e Noir', free: false, gamer: false, premium: true },
    ],
  },
  {
    title: 'Blocos',
    rows: [
      { label: 'Link, Social, WhatsApp e E-mail', free: true, gamer: true, premium: true },
      { label: 'Pix, com botão de copiar', free: true, gamer: true, premium: true },
      { label: 'Serviços com preço e pedido no WhatsApp', free: '5 na página', gamer: '30 por bloco', premium: '30 por bloco' },
      { label: 'Pedido de horário, com dia e período', free: false, gamer: false, premium: true },
      { label: 'Texto, Imagem e Mapa', free: false, gamer: false, premium: true },
    ],
  },
  {
    title: 'Perfil gamer',
    rows: [
      { label: 'IDs de jogo, com botão de copiar', free: true, gamer: true, premium: true },
      { label: 'Lista de jogos', free: '3 na página', gamer: '24 por bloco', premium: '24 por bloco' },
      { label: 'Cabeçalho com gamertag, jogo principal e status', free: false, gamer: true, premium: true },
      { label: 'Conquistas no perfil', free: false, gamer: true, premium: true },
      { label: 'Player da Twitch, do YouTube e widget do Discord', free: false, gamer: true, premium: true },
    ],
  },
  {
    title: 'Personalização',
    rows: [
      { label: 'Modelos prontos por área', free: true, gamer: true, premium: true },
      { label: 'Combinações de cores prontas e formato da foto', free: true, gamer: true, premium: true },
      { label: 'Fundos prontos', free: '11', gamer: '15', premium: '19' },
      { label: 'Fundos animados', free: false, gamer: '4', premium: '8' },
      { label: 'Ocultar "Criado por LinkLand"', free: false, gamer: true, premium: true },
      { label: 'Fontes personalizadas', free: false, gamer: false, premium: true },
      { label: 'Fundo próprio, com cor, gradiente ou imagem', free: false, gamer: false, premium: true },
      { label: 'QR Code da página', free: false, gamer: false, premium: true },
    ],
  },
  {
    title: 'Alcance e suporte',
    rows: [
      { label: 'Nível, XP e contagem de visitas e cliques', free: true, gamer: true, premium: true },
      { label: 'Resumo mensal de visitas e cliques por e-mail', free: false, gamer: true, premium: true },
      { label: 'SEO com título, descrição e prévia ao compartilhar', free: true, gamer: true, premium: true },
      { label: 'Novos recursos em primeira mão', free: false, gamer: false, premium: true },
      { label: 'A gente monta a sua página para você', free: false, gamer: false, premium: true },
      { label: 'Suporte prioritário', free: false, gamer: false, premium: true },
    ],
  },
]

/** O que todo mundo já tem, inclusive no Free. */
export const GAMER_FREE_FEATURES = [
  'IDs de jogo, com botão de copiar',
  'Até 3 jogos na página',
  'Tema gamer Arcade e 11 fundos prontos',
  'Nível e barra de XP',
  'Contagem anônima de visitas e cliques',
]
