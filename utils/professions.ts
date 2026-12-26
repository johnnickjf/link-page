import type { PublicBlock, ServiceItem, Theme } from '~/types/api'
import { applyKit, KITS } from './kits'
import type { Look } from './paidLook'

/**
 * Modelos por área. Cada um tem uma versão grátis e uma Premium, que são só visual (tema,
 * cores, fundo e fonte), e uma lista de serviços para a pessoa escolher os dela. Serve ao
 * editor, ao cadastro e às páginas de venda em /para/<id>. Área nova = um item aqui.
 *
 * Nome, bio e preço de `demo` são de demonstração: aparecem na página de venda e nunca
 * entram na página da pessoa.
 */
export interface ProfessionLook {
  template: string
  kit?: string
  /** Só na versão Premium. */
  font?: string
}

export interface Profession {
  id: string
  name: string
  icon: string
  free: ProfessionLook
  premium: ProfessionLook
  /** Até 5: cabem no plano Free. */
  services: string[]
  /** Pedido de horário faz sentido nesta área (recurso Premium). */
  booking: boolean
  demo: {
    title: string
    bio: string
    avatar: string
    networks: string[]
    links: string[]
    items: ServiceItem[]
  }
}

/** Telefone de mentira: nenhum botão da demonstração abre conversa. */
export const DEMO_PHONE = '5500000000000'

export const PROFESSIONS: Profession[] = [
  {
    id: 'barbearia',
    name: 'Barbearia',
    icon: 'i-lucide-scissors',
    free: { template: 'dark', kit: 'corporativo' },
    premium: { template: 'noir', font: 'Oswald' },
    services: ['Corte', 'Barba', 'Corte e barba', 'Sobrancelha', 'Corte infantil'],
    booking: true,
    demo: {
      title: 'Barbearia Navalha',
      bio: 'Corte, barba e boa conversa. De terça a sábado.',
      avatar: '/demo/barbearia.svg',
      networks: ['instagram', 'facebook'],
      links: ['Como chegar'],
      items: [
        { name: 'Corte', price: 4500, details: '40 minutos' },
        { name: 'Barba', price: 3500, details: 'Toalha quente' },
        { name: 'Corte e barba', price: 7000 },
      ],
    },
  },
  {
    id: 'salao-de-beleza',
    name: 'Salão de beleza',
    icon: 'i-lucide-sparkles',
    free: { template: 'minimal', kit: 'lilas' },
    premium: { template: 'aurora', kit: 'chiclete', font: 'Josefin Sans' },
    services: ['Corte feminino', 'Escova', 'Coloração', 'Manicure e pedicure', 'Design de sobrancelha'],
    booking: true,
    demo: {
      title: 'Studio Camélia',
      bio: 'Cabelo, unhas e maquiagem com hora marcada.',
      avatar: '/demo/salao.svg',
      networks: ['instagram', 'tiktok'],
      links: ['Fotos dos trabalhos'],
      items: [
        { name: 'Corte feminino', price: 9000 },
        { name: 'Escova', price: 6000, details: 'A partir de' },
        { name: 'Manicure e pedicure', price: 5500 },
      ],
    },
  },
  {
    id: 'academia-e-personal',
    name: 'Academia e personal',
    icon: 'i-lucide-dumbbell',
    free: { template: 'dark', kit: 'fim-de-tarde' },
    premium: { template: 'neon', kit: 'boreal', font: 'Oswald' },
    services: ['Aula experimental', 'Plano mensal', 'Treino personalizado', 'Consultoria on-line', 'Avaliação física'],
    booking: true,
    demo: {
      title: 'Vila Fit',
      bio: 'Musculação, funcional e personal no seu ritmo.',
      avatar: '/demo/academia.svg',
      networks: ['instagram', 'youtube'],
      links: ['Grade de aulas'],
      items: [
        { name: 'Aula experimental', details: 'Com hora marcada' },
        { name: 'Plano mensal', price: 9900 },
        { name: 'Treino personalizado', price: 18000, details: '8 aulas por mês' },
      ],
    },
  },
  {
    id: 'confeitaria',
    name: 'Confeitaria',
    icon: 'i-lucide-cake-slice',
    free: { template: 'classic', kit: 'doce' },
    premium: { template: 'aurora', kit: 'coral', font: 'Playfair Display' },
    services: ['Bolo de aniversário', 'Bolo de pote', 'Docinhos (cento)', 'Torta', 'Kit festa'],
    booking: false,
    demo: {
      title: 'Doce Canela',
      bio: 'Bolos e doces por encomenda, feitos no dia.',
      avatar: '/demo/confeitaria.svg',
      networks: ['instagram', 'facebook'],
      links: ['Fotos dos bolos'],
      items: [
        { name: 'Bolo de aniversário', price: 12000, details: 'Serve 15 pessoas' },
        { name: 'Bolo de pote', price: 1290 },
        { name: 'Docinhos (cento)', price: 13000 },
      ],
    },
  },
  {
    id: 'restaurante',
    name: 'Restaurante e delivery',
    icon: 'i-lucide-utensils',
    free: { template: 'classic', kit: 'pessego' },
    premium: { template: 'noir', kit: 'fim-de-tarde', font: 'Lora' },
    services: ['Prato do dia', 'Marmita', 'Porção', 'Sobremesa', 'Encomenda para eventos'],
    booking: false,
    demo: {
      title: 'Cantina da Serra',
      bio: 'Almoço de segunda a sábado, das 11h às 15h.',
      avatar: '/demo/restaurante.svg',
      networks: ['instagram', 'facebook'],
      links: ['Cardápio completo', 'Como chegar'],
      items: [
        { name: 'Prato do dia', price: 2990, details: 'Com salada e suco' },
        { name: 'Marmita', price: 2400 },
      ],
    },
  },
  {
    id: 'consultorio',
    name: 'Consultório',
    icon: 'i-lucide-stethoscope',
    free: { template: 'minimal', kit: 'mata' },
    premium: { template: 'aurora', kit: 'brisa', font: 'Raleway' },
    services: ['Primeira consulta', 'Retorno', 'Consulta on-line'],
    booking: true,
    demo: {
      title: 'Clínica Horizonte',
      bio: 'Psicologia e nutrição. Presencial e on-line.',
      avatar: '/demo/consultorio.svg',
      networks: ['instagram', 'linkedin'],
      links: ['Conheça a equipe', 'Como chegar'],
      items: [
        { name: 'Primeira consulta', details: '50 minutos' },
        { name: 'Consulta on-line', details: 'Por vídeo' },
      ],
    },
  },
  {
    id: 'fotografia',
    name: 'Fotografia',
    icon: 'i-lucide-camera',
    free: { template: 'dark', kit: 'luar' },
    premium: { template: 'noir', kit: 'violeta', font: 'Josefin Sans' },
    services: ['Ensaio externo', 'Ensaio em estúdio', 'Aniversário', 'Casamento', 'Fotos para empresas'],
    booking: true,
    demo: {
      title: 'Estúdio Lume',
      bio: 'Retratos, festas e marcas.',
      avatar: '/demo/fotografia.svg',
      networks: ['instagram', 'facebook'],
      links: ['Meu portfólio', 'Como funciona o ensaio'],
      items: [
        { name: 'Ensaio externo', price: 45000, details: '20 fotos tratadas' },
        { name: 'Aniversário', price: 90000, details: '3 horas' },
      ],
    },
  },
  {
    id: 'consertos-e-reformas',
    name: 'Consertos e reformas',
    icon: 'i-lucide-hammer',
    free: { template: 'dark', kit: 'grafite' },
    premium: { template: 'gradient', kit: 'rede', font: 'Space Grotesk' },
    services: ['Instalação elétrica', 'Encanamento', 'Pintura', 'Montagem de móveis', 'Visita para orçamento'],
    booking: true,
    demo: {
      title: 'Resolve Reparos',
      bio: 'Elétrica, hidráulica e pintura em Joinville.',
      avatar: '/demo/reformas.svg',
      networks: ['instagram', 'facebook'],
      links: ['Fotos dos serviços'],
      items: [
        { name: 'Visita para orçamento', details: 'Com hora marcada' },
        { name: 'Troca de chuveiro', price: 9000, details: 'Mão de obra' },
        { name: 'Pintura', details: 'Valor por cômodo' },
      ],
    },
  },
]

export function professionById(id: unknown): Profession | undefined {
  return PROFESSIONS.find((p) => p.id === id)
}

/**
 * O visual do modelo por cima do tema atual. Troca só tema, cores, fundo e fonte: foto,
 * nível, assinatura e todo o conteúdo ficam como estão.
 */
export function applyProfession(theme: Theme, look: ProfessionLook): Look {
  const { font: _font, ...rest } = theme
  const next = applyKit(rest, KITS.find((k) => k.id === look.kit) ?? null)
  return { template: look.template, theme: look.font ? { ...next, font: look.font } : next }
}

/** Página fictícia da área, para a vitrine. A versão Premium mostra o pedido de horário. */
export function professionDemoBlocks(p: Profession, premium: boolean): PublicBlock[] {
  const { networks, items, links } = p.demo
  const blocks: PublicBlock[] = networks.map((network, position) => ({ type: 'social', position, config: { network, url: '#' } }))
  blocks.push({
    type: 'services',
    position: blocks.length,
    config: { title: p.id === 'confeitaria' || p.id === 'restaurante' ? 'Cardápio' : 'Serviços', phone: DEMO_PHONE, items, booking: premium && p.booking },
  })
  for (const label of links) blocks.push({ type: 'link', position: blocks.length, config: { label, url: '#' } })
  return blocks
}
