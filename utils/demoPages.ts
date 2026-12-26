import type { GameItem, GamePlatform, GamerProfile, PageProgress, PublicBlock, Theme } from '~/types/api'
import { applyKit, KITS } from './kits'
import type { PlanId } from './looks'
import { applyProfession, DEMO_PHONE, professionById, professionDemoBlocks, type Profession } from './professions'

/**
 * Páginas fictícias da vitrine: mostram os templates reais funcionando. Nomes, jogos e
 * preços são inventados, e as fotos são desenhos nossos (public/demo).
 */
export interface DemoPage {
  id: string
  template: string
  /** Texto do botão que escolhe o exemplo. */
  name: string
  /** O plano mais barato que faz esta página (conferido em e2e/professions.spec.ts). */
  plan: PlanId
  title: string
  bio: string
  avatarUrl?: string
  blocks: PublicBlock[]
  theme?: Theme
  profileMeta?: GamerProfile
  progress?: PageProgress
}

function kit(id: string, extra: Theme = {}): Theme {
  return applyKit(extra, KITS.find((k) => k.id === id)!)
}

/** Código que não existe em banco nenhum: a vitrine nunca recebe pagamento. */
const DEMO_PIX = { kind: 'random' as const, value: 'exemplo', name: 'Exemplo', code: 'EXEMPLO-SEM-VALOR' }

function demoBlocks(networks: string[], blocks: Omit<PublicBlock, 'position'>[]): PublicBlock[] {
  return [
    ...networks.map((network) => ({ type: 'social', config: { network, url: '#' } })),
    ...blocks,
  ].map((block, position) => ({ ...block, position }) as PublicBlock)
}
const link = (label: string, icon?: string) => ({ type: 'link' as const, config: { label, url: '#', icon } })

/** A página de demonstração de uma área, na versão grátis ou na Premium. */
export function professionDemo(p: Profession, version: 'free' | 'premium', theme: Theme = {}): DemoPage {
  return {
    id: `${p.id}-${version}`,
    name: version === 'free' ? 'Versão grátis' : 'Versão Premium',
    plan: version,
    title: p.demo.title,
    bio: p.demo.bio,
    avatarUrl: p.demo.avatar,
    blocks: professionDemoBlocks(p, version === 'premium'),
    ...applyProfession(version === 'premium' ? { ...theme, hide_branding: true } : theme, p[version]),
  }
}
function area(id: string, version: 'free' | 'premium', name: string, theme?: Theme): DemoPage {
  return { ...professionDemo(professionById(id)!, version, theme), name }
}

/** A vitrine abre no segundo item (ver `start`), com os vizinhos ao lado. */
export const DEMO_PAGES: DemoPage[] = [
  area('barbearia', 'premium', 'Barbearia'),
  area('salao-de-beleza', 'premium', 'Salão'),
  {
    id: 'cafe',
    template: 'classic',
    name: 'Café',
    plan: 'free',
    title: 'Café Aurora',
    bio: 'Torra própria e pão de fermentação natural.',
    avatarUrl: '/demo/cafe.svg',
    theme: kit('pessego', { avatar_shape: 'cover' }),
    blocks: demoBlocks(['instagram', 'facebook'], [
      { type: 'services', config: { title: 'Hoje na vitrine', phone: DEMO_PHONE, items: [{ name: 'Café coado', price: 900 }, { name: 'Pão na chapa', price: 1200 }] } },
      link('Como chegar', 'i-lucide-map-pin'),
    ]),
  },
  area('academia-e-personal', 'premium', 'Academia'),
  {
    id: 'confeitaria-pix',
    template: 'classic',
    name: 'Doceria',
    plan: 'free',
    title: 'Doce Canela',
    bio: 'Bolos e doces por encomenda, feitos no dia.',
    avatarUrl: '/demo/confeitaria.svg',
    theme: kit('doce', { avatar_shape: 'circle' }),
    blocks: demoBlocks(['instagram', 'whatsapp'], [
      { type: 'services', config: { title: 'Cardápio', phone: DEMO_PHONE, items: [{ name: 'Bolo de pote', price: 1290 }, { name: 'Torta de limão', price: 8500 }] } },
      { type: 'pix', config: { ...DEMO_PIX, label: 'Sinal da encomenda' } },
    ]),
  },
  {
    id: 'musica',
    template: 'neon',
    name: 'Música',
    plan: 'premium',
    title: 'Kai Beats',
    bio: 'Produtor musical. Lançamento novo toda sexta.',
    avatarUrl: '/demo/musica.svg',
    theme: kit('violeta', { avatar_shape: 'square' }),
    blocks: demoBlocks(['spotify', 'instagram', 'youtube'], [link('Ouvir o novo single', 'i-simple-icons-spotify'), link('Beats à venda', 'i-lucide-shopping-bag'), link('Agenda de shows', 'i-lucide-calendar')]),
  },
  {
    id: 'criadora',
    template: 'gradient',
    name: 'Criadora',
    plan: 'premium',
    title: 'Joana Cria',
    bio: 'Designer e criadora de conteúdo.',
    avatarUrl: '/demo/criadora.svg',
    blocks: demoBlocks(['instagram', 'tiktok', 'linkedin'], [link('Meu portfólio', 'i-lucide-briefcase'), link('Curso de design', 'i-lucide-graduation-cap'), link('Newsletter semanal', 'i-lucide-mail')]),
  },
  area('consultorio', 'free', 'Consultório'),
]

function gamerBlocks(
  ids: [GamePlatform, string][],
  games: GameItem[],
  networks: string[],
): PublicBlock[] {
  let position = 0
  const next = () => position++
  return [
    ...networks.map((network) => ({
      type: 'social' as const,
      position: next(),
      config: { network, url: '#' },
    })),
    ...ids.map(([platform, handle]) => ({
      type: 'gameid' as const,
      position: next(),
      config: { platform, handle },
    })),
    {
      type: 'games' as const,
      position: next(),
      config: { title: 'Mais jogados', items: games },
    },
  ]
}

/** Vitrine da home gamer: nomes e jogos fictícios, para não sugerir parceria. */
export const GAMER_DEMO_PAGES: DemoPage[] = [
  {
    id: 'arcade',
    template: 'arcade',
    plan: 'free',
    avatarUrl: '/demo/luna.svg',
    name: 'Arcade',
    title: 'Luna Ferraz',
    bio: 'Jogo de luta toda quarta, torneio todo sábado.',
    theme: { show_level: true, background_type: 'preset', background_preset: 'arena' },
    progress: { level: 12, xp: 5230, level_xp: 3730, next_level_xp: 5690 },
    profileMeta: { gamertag: 'lunaf', region: 'Recife' },
    blocks: gamerBlocks(
      [['steam', 'LunaF'], ['discord', 'luna_f']],
      [{ name: 'Fliper Fighter', rank: 'Mestre' }, { name: 'Neon Racer', hours: 420 }, { name: 'Pixel Quest', hours: 310 }],
      ['twitch', 'youtube'],
    ),
  },
  {
    id: 'hud',
    template: 'hud',
    plan: 'gamer',
    avatarUrl: '/demo/vitor.svg',
    name: 'HUD',
    title: 'Vitor Maia',
    bio: 'IGL em tempo integral. Procurando equipe para o split.',
    theme: { show_level: true, background_type: 'preset', background_preset: 'hiperespaco' },
    progress: { level: 24, xp: 15200, level_xp: 14260, next_level_xp: 16250 },
    profileMeta: { gamertag: 'vmaia', main_game: 'Tático 5v5', looking_for_group: true },
    blocks: gamerBlocks(
      [['riot', 'vmaia#BR1'], ['steam', 'vmaia']],
      [{ name: 'Tático 5v5', rank: 'Imortal', hours: 2100 }, { name: 'Battle Zone', hours: 640 }, { name: 'Arena Prime', hours: 350 }],
      ['twitch', 'discord'],
    ),
  },
  {
    id: 'esports',
    template: 'esports',
    plan: 'gamer',
    avatarUrl: '/demo/trovao.svg',
    name: 'Esports',
    title: 'Time Trovão',
    bio: 'Equipe amadora de Curitiba. Treino aberto às terças.',
    theme: { background_type: 'preset', background_preset: 'brasas' },
    blocks: gamerBlocks(
      [['discord', 'time_trovao']],
      [{ name: 'MOBA Legends', rank: 'Diamante' }, { name: 'Battle Zone', rank: 'Top 500' }, { name: 'Rocket Ball', hours: 900 }],
      ['youtube', 'instagram', 'twitch'],
    ),
  },
  {
    id: 'cozy',
    template: 'cozy',
    plan: 'gamer',
    avatarUrl: '/demo/raposa.svg',
    name: 'Cozy',
    title: 'Bia Campos',
    bio: 'Fazendinhas, chá e lives tranquilas no fim de tarde.',
    theme: { show_level: true },
    progress: { level: 7, xp: 1450, level_xp: 1252, next_level_xp: 1690 },
    profileMeta: { gamertag: 'biacozy' },
    blocks: gamerBlocks(
      [['nintendo', 'SW-1234-5678-9012']],
      [{ name: 'Vale Tranquilo', hours: 700 }, { name: 'Ilha dos Bichos', hours: 520 }, { name: 'Café da Vovó', hours: 180 }],
      ['twitch', 'tiktok'],
    ),
  },
  {
    id: 'terminal',
    template: 'terminal',
    plan: 'gamer',
    avatarUrl: '/demo/robo.svg',
    name: 'Terminal',
    title: 'Theo Dev',
    bio: 'Programo jogos indie e faço live de game jam.',
    profileMeta: { gamertag: 'theodev', main_game: 'Game jam' },
    theme: { background_type: 'preset', background_preset: 'chuva-codigo' },
    blocks: gamerBlocks(
      [['steam', 'theodev']],
      [{ name: 'Bit Runner', hours: 410 }, { name: 'Code Dungeon', rank: 'Top 100' }, { name: 'Orbital', hours: 120 }],
      ['github', 'twitch', 'discord'],
    ),
  },
  {
    id: 'quest',
    template: 'quest',
    plan: 'gamer',
    avatarUrl: '/demo/mago.svg',
    name: 'Quest',
    title: 'Mago Rúbio',
    bio: 'Mestre de RPG de mesa e de MMO. Campanha nova toda lua cheia.',
    theme: { show_level: true },
    progress: { level: 31, xp: 23500, level_xp: 22792, next_level_xp: 24178 },
    profileMeta: { gamertag: 'magorubio', main_game: 'Reinos de Aster' },
    blocks: gamerBlocks(
      [['discord', 'mago_rubio']],
      [{ name: 'Reinos de Aster', rank: 'Arquimago' }, { name: 'Torre Sombria', hours: 860 }, { name: 'Dados & Dragões', hours: 300 }],
      ['youtube', 'twitch'],
    ),
  },
  {
    id: 'pixel',
    template: 'pixel',
    plan: 'premium',
    avatarUrl: '/demo/retro.svg',
    name: 'Pixel',
    title: 'PixelKid',
    bio: 'Speedruns e jogos retrô, ao vivo de terça a sábado.',
    theme: { background_type: 'preset', background_preset: 'grade-neon' },
    blocks: gamerBlocks(
      [['steam', 'pixelkid']],
      [{ name: 'Castelo 8-bit', rank: 'Recorde BR' }, { name: 'Salto Lunar', hours: 300 }, { name: 'Mina Sem Fim', hours: 260 }],
      ['twitch', 'discord', 'youtube'],
    ),
  },
]
