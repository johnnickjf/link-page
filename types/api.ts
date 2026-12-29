/**
 * Tipos do contrato consumido pelo front.
 * Alinhado aos schemas do backend (link-land/src). Nenhum `any`.
 */

/** Ids são UUID (string) no backend. */
export type ID = string

/** Enum de plano do backend (seção 4). */
export type Plan = 'free' | 'premium' | 'gamer' | 'custom'

// ---------------------------------------------------------------------------
// Auth / usuário
// ---------------------------------------------------------------------------

/** Resposta de POST /auth/token e /auth/refresh (JWT). Não há refresh token. */
export interface AuthToken {
  access_token: string
  token_type: string
  expires_in?: number
  /** Senha provisória: o token só serve para criar a senha em /primeiro-acesso. */
  first_access?: boolean
}

/** Limites efetivos do plano (null = ilimitado). */
export interface PlanLimits {
  max_pages: number | null
  max_blocks_per_page: number | null
}

/** Feature flags do plano custom (espelha CustomFeaturesSchema do backend). */
export interface CustomFeatures {
  max_pages?: number | null
  max_blocks_per_page?: number | null
  block_types: string[]
  templates: string[]
  custom_background: boolean
  custom_font: boolean
  hide_branding: boolean
  qr_code: boolean
  multi_tab: boolean
  games_unlimited?: boolean
  gamer_header?: boolean
  services_unlimited?: boolean
  service_booking?: boolean
}

/** GET /user/me — inclui `plan`, `email_verified` e os limites (aninhados). */
export interface User {
  id: ID
  email: string
  name: string
  plan: Plan
  is_superadmin: boolean
  is_active: boolean
  email_verified: boolean
  /** Limites efetivos resolvidos pelo back. */
  limits: PlanLimits
  /** Somente preenchido quando plan === 'custom'. */
  custom_features?: CustomFeatures | null
  /** Features efetivas, resolvidas pelo catálogo de planos do back. */
  features?: string[]
  /** Conta criada com código de cupom (o checkout mensal tenta o desconto). */
  has_referral?: boolean
  created_at?: string
  updated_at?: string
}

export interface RegisterPayload {
  email: string
  password: string
  name: string
  referral_code?: string
  /** Página cujo botão "Convidar" trouxe a pessoa. */
  invited_by?: string
  /** Versão dos Termos mostrada no cadastro (utils/legal.ts). */
  terms_version?: string
}

/** Convite de uma página pública. `coupon` null = não prometer desconto. */
export interface PageInvite {
  slug: string
  title: string
  coupon: string | null
  discount: string
  /** O cupom é do dono da página: vai no próprio link do convite. */
  own_coupon?: boolean
}

export interface VerifyEmailPayload {
  token: string
}

export interface ResendVerificationPayload {
  email: string
}

export interface ForgotPasswordPayload {
  email: string
}

export interface ResetPasswordPayload {
  token: string
  new_password: string
}

export interface ChangePasswordPayload {
  current_password: string
  new_password: string
}

/** Troca de senha desloga as outras sessões; o token novo mantém a atual. */
export interface ChangePasswordResponse {
  message: string
  access_token: string
  token_type: string
}

// ---------------------------------------------------------------------------
// Blocos
// ---------------------------------------------------------------------------

export type BlockType =
  | 'link' | 'social' | 'whatsapp' | 'email' | 'text' | 'image' | 'map'
  | 'gameid' | 'games' | 'badges' | 'embed' | 'pix' | 'services'

export type GamePlatform =
  | 'steam' | 'xbox' | 'psn' | 'nintendo' | 'riot' | 'epic' | 'battlenet'
  | 'discord' | 'ea' | 'ubisoft' | 'roblox' | 'other'

export interface GameIdConfig {
  platform: GamePlatform
  handle: string
  /** Sem URL, o visitante copia o ID. */
  url?: string
  label?: string
}

export type PixKind = 'random' | 'phone' | 'email' | 'document' | 'code'

export interface PixConfig {
  kind: PixKind
  value: string
  /** Quem recebe, como aparece para quem paga. */
  name: string
  /** Em centavos; ausente = quem paga escolhe. */
  amount?: number
  label?: string
  /** "Copia e cola" pronto. Só o servidor preenche. */
  code: string
}

export interface ServiceItem {
  name: string
  /** Em centavos; ausente = a combinar. */
  price?: number
  details?: string
}

export interface ServicesConfig {
  title?: string
  phone: string
  items: ServiceItem[]
  /** Pergunta dia e período antes de abrir o WhatsApp (Premium). */
  booking?: boolean
}

/** Campos do editor: preços ficam como texto enquanto a pessoa digita. */
export interface PixForm {
  kind: PixKind
  value: string
  name: string
  amount: string
  label: string
}
export interface ServicesForm {
  title: string
  phone: string
  items: { name: string, price: string, details: string }[]
  booking: boolean
}

export interface GameItem {
  name: string
  cover_url?: string
  hours?: number
  rank?: string
}

export interface GamesConfig {
  title?: string
  items: GameItem[]
}

export interface BadgeItem {
  title: string
  icon?: string
  description?: string
}

export interface BadgesConfig {
  title?: string
  items: BadgeItem[]
}

export interface EmbedConfig {
  provider: 'twitch' | 'youtube' | 'discord'
  /** Identificador já validado pelo back (canal, id do vídeo, id do servidor). */
  value: string
  label?: string
}

export interface LinkConfig {
  label: string
  url: string
  icon?: string
}

export interface SocialConfig {
  /** ex.: 'instagram' | 'tiktok' | 'youtube' | 'x' | 'facebook' | 'linkedin'. */
  network: string
  url: string
}

export interface WhatsappConfig {
  /** Apenas dígitos no backend (ex.: 5511999998888). */
  phone: string
  message?: string
  label?: string
}

export interface EmailConfig {
  email: string
  label?: string
  subject?: string
}

export interface TextConfig {
  content: string
}

export interface ImageConfig {
  url: string
  alt?: string
  link?: string
}

export interface MapConfig {
  /** Endereço/CEP em texto livre, ou "lat,lng" já normalizado pelo backend. */
  address: string
  label?: string
}

/** Mapa type -> config correspondente. */
export interface BlockConfigByType {
  link: LinkConfig
  social: SocialConfig
  whatsapp: WhatsappConfig
  email: EmailConfig
  text: TextConfig
  image: ImageConfig
  map: MapConfig
  gameid: GameIdConfig
  games: GamesConfig
  badges: BadgesConfig
  embed: EmbedConfig
  pix: PixConfig
  services: ServicesConfig
}

/** Bloco completo (rotas autenticadas), união discriminada por `type`. */
export type Block = {
  [K in BlockType]: {
    id: ID
    page_id: ID
    /** Seção à qual o bloco pertence. null = página sem seções (legado/atual). */
    tab_id: ID | null
    type: K
    config: BlockConfigByType[K]
    position: number
    is_active: boolean
  }
}[BlockType]

/** Bloco no shape leve do /public/{slug}. `id` serve para contar cliques. */
export type PublicBlock = {
  [K in BlockType]: {
    id?: string | null
    type: K
    config: BlockConfigByType[K]
    position: number
  }
}[BlockType]

export interface CreateBlockPayload<K extends BlockType = BlockType> {
  type: K
  config: BlockConfigByType[K]
  position?: number
  is_active?: boolean
  /** Seção destino. Omitido = página sem seções (comportamento atual). */
  tab_id?: ID | null
}

export interface UpdateBlockPayload {
  config?: BlockConfigByType[BlockType]
  is_active?: boolean
}

export interface ReorderBlocksPayload {
  page_id: ID
  order: ID[]
  /** Reordena dentro de uma seção. Omitido = página sem seções. */
  tab_id?: ID | null
}

// ---------------------------------------------------------------------------
// Seções (páginas internas / abas) — feature premium
// ---------------------------------------------------------------------------

export interface PageTab {
  id: ID
  page_id: ID
  name: string
  icon?: string | null
  position: number
  created_at?: string
  updated_at?: string
}

export interface CreateTabPayload {
  name: string
  icon?: string | null
}

export interface UpdateTabPayload {
  name?: string
  icon?: string | null
}

/** Seção no shape público (com seus blocos já filtrados). */
export interface PublicTab {
  id: ID
  name: string
  icon?: string | null
  blocks: PublicBlock[]
}

// ---------------------------------------------------------------------------
// Páginas / templates
// ---------------------------------------------------------------------------

/**
 * Personalização da página (campo `theme`, JSON no back). Todos opcionais —
 * o template fornece os defaults e o theme sobrescreve só o que vier preenchido.
 * O índice livre tolera chaves futuras sem quebrar.
 */
export interface Theme {
  /** Formato do botão de link → muda o border-radius. */
  button_style?: 'rounded' | 'square' | 'pill'
  /** Cor de fundo do botão (hex). Também vira a cor de destaque. */
  button_color?: string
  /** Cor do texto do botão (hex). */
  button_text_color?: string
  /** Posição do ícone no botão. Default: 'inline' (ao lado do texto). */
  button_icon_position?: 'inline' | 'fixed'
  /** Alinhamento do texto do botão. Default: 'center'. */
  button_text_align?: 'left' | 'center' | 'right'
  /** Cor do texto (título/bio) (hex). */
  text_color?: string
  /** Tipo de fundo da página. */
  background_type?: 'color' | 'gradient' | 'image' | 'preset'
  /** Fundo pronto (background_type 'preset'): id em utils/backgrounds.ts. */
  background_preset?: string
  /** Formato da foto. Ausente = o formato original do template. */
  avatar_shape?: 'circle' | 'square' | 'cover'
  /** Cor (color) ou URL (image). */
  background_value?: string
  /** Gradiente. */
  background_from?: string
  background_to?: string
  background_direction?: string
  /** Fonte (allowlist) — Tier 2. */
  font?: string
  /** Premium: oculta a assinatura "feito com LinkLand". */
  hide_branding?: boolean
  /** Mostra nível e barra de XP na página pública (opt-in). */
  show_level?: boolean
  [key: string]: unknown
}

export type PageKind = 'standard' | 'gamer'

/** Cabeçalho do perfil gamer (`page.profile_meta`). */
export interface GamerProfile {
  gamertag?: string
  main_game?: string
  region?: string
  looking_for_group?: boolean
}

export interface Page {
  id: ID
  user_id?: ID
  slug: string
  title: string
  bio?: string | null
  avatar_url?: string | null
  /** Id do template (ex.: 'minimal'). */
  template: string
  theme?: Theme | null
  is_published: boolean
  /** Página tirada do ar pela moderação; só vem para o dono. */
  blocked_at?: string | null
  blocked_reason?: string | null
  kind?: PageKind
  profile_meta?: GamerProfile | null
  created_at?: string
  updated_at?: string
}

export interface CreatePagePayload {
  slug: string
  title: string
  bio?: string
  avatar_url?: string
  template?: string
  kind?: PageKind
}

/** PUT /page não troca slug (seção 14.1 do back). */
export type UpdatePagePayload = Partial<
  Pick<Page, 'title' | 'bio' | 'avatar_url' | 'template' | 'theme' | 'kind' | 'profile_meta'>
>

export interface PublishPayload {
  is_published: boolean
}

/** GET /template (público) — config estática do backend. */
export interface Template {
  id: string
  name: string
  description?: string
  premium?: boolean
  /** Plano mínimo que libera o template. */
  plan?: 'free' | 'premium' | 'gamer'
  category?: 'general' | 'gamer'
}

/** Retorno de GET /public/{slug} (somente leitura, SSR). */
/** Nível e XP de uma página, calculados pelo back a partir das contagens. */
export interface PageProgress {
  level: number
  xp: number
  /** XP em que o nível atual começa. */
  level_xp: number
  /** XP do próximo nível; null no nível máximo. */
  next_level_xp: number | null
}

export interface PublicPage {
  slug: string
  title: string
  bio?: string | null
  avatar_url?: string | null
  template: string
  theme?: Theme | null
  kind?: PageKind
  profile_meta?: GamerProfile | null
  /** Só vem quando o dono ligou `theme.show_level`. */
  progress?: PageProgress | null
  blocks: PublicBlock[]
  /** Vazio quando a página não usa seções. Toggle só aparece com 2+. */
  tabs?: PublicTab[]
}

// ---------------------------------------------------------------------------
// Estatísticas (só contagens agregadas)
// ---------------------------------------------------------------------------

export interface DayStats {
  /** Data pura (YYYY-MM-DD), no fuso de Brasília. */
  day: string
  views: number
  clicks: number
}

export interface PageStats {
  days: number
  views: number
  clicks: number
  daily: DayStats[]
  blocks: { block_id: ID, type: string, label: string, clicks: number }[]
  progress: PageProgress
}

export interface StatsSummary {
  days: number
  pages: { page_id: ID, views: number, clicks: number, progress: PageProgress }[]
}

// ---------------------------------------------------------------------------
// Erros
// ---------------------------------------------------------------------------

/** Corpo de erro: `{ error }` (handlers do back) / `{ message }` / `{ detail }` (422). */
export interface ApiErrorBody {
  error?: string
  message?: string
  detail?: string | Array<{ msg: string; loc?: Array<string | number> }>
}

// ---------------------------------------------------------------------------
// Painel superadmin (/system)
// ---------------------------------------------------------------------------

/** AdminUserResponse — usuário no painel. Limites no nível raiz (≠ /user/me). */
export interface AdminUser {
  id: ID
  email: string
  name: string
  plan: Plan
  max_pages: number | null
  max_blocks_per_page: number | null
  is_superadmin: boolean
  is_active: boolean
  email_verified: boolean
  referral_code: string | null
  custom_features: CustomFeatures | null
  suspended_at?: string | null
  suspension_reason?: string | null
  /** null = a pessoa se cadastrou sozinha. */
  access_status?: 'not_sent' | 'sent' | 'entered' | null
  created_at?: string
  updated_at?: string
}

/** GET /system/users/{id}/pages — gestão simples: link + status. */
export interface AdminPage {
  id: ID
  slug: string
  title: string
  template: string
  is_published: boolean
  blocked_at?: string | null
  blocked_reason?: string | null
  created_at: string
}

/** Medida de moderação: `reason` aparece para o dono e `notify` manda e-mail. */
export interface ModerationPayload {
  reason?: string
  notify?: boolean
}

export type ReportStatus = 'open' | 'resolved' | 'dismissed'

export interface ReportedPage {
  id: ID
  slug: string
  title: string
  is_published: boolean
  blocked_at: string | null
}

export interface ReportedOwner {
  id: ID
  name: string
  email: string
  is_active: boolean
}

/** GET /system/reports — `page`/`owner` nulos = a página ou a conta já foi excluída. */
export interface AdminReport {
  id: ID
  protocol: string
  page_slug: string
  reason: string
  details: string | null
  reporter_name: string | null
  reporter_email: string | null
  status: ReportStatus
  resolution: string | null
  resolved_at: string | null
  created_at: string
  page: ReportedPage | null
  owner: ReportedOwner | null
}

/** GET /system/moderation/suspects — sinal de aposta para conferir na mão. */
export interface AdminSuspect {
  page: ReportedPage
  owner: ReportedOwner
  match: string
  where: string
}

/** GET /system/signup-invites — cadastros por página que convidou. */
export interface InviteRankItem {
  page_slug: string | null
  page_id: ID | null
  inviter_id: ID | null
  inviter_name: string | null
  inviter_email: string | null
  signups: number
  subscribers: number
  last_at: string
}

export interface InviteRanking extends Paginated<InviteRankItem> {
  total_signups: number
  total_subscribers: number
}

/** GET /system/users/{id}/origin — de onde veio o cadastro e quem ele trouxe. */
export interface UserOrigin {
  invited_by: {
    page_slug: string | null
    page_id: ID | null
    inviter_id: ID | null
    inviter_name: string | null
    coupon: string | null
    created_at: string
  } | null
  invited: {
    id: ID
    name: string
    email: string
    plan: Plan
    page_slug: string | null
    created_at: string
  }[]
  invited_total: number
  terms_version: string | null
  terms_accepted_at: string | null
}

export interface AdminDashboard {
  total_users: number
  active_users: number
  users_by_plan: Partial<Record<Plan, number>>
  total_pages: number
  total_blocks: number
  /** Campos novos: opcionais para o front funcionar com o backend anterior. */
  published_pages?: number
  new_users_30d?: number
  views_30d?: number
  clicks_30d?: number
  open_reports?: number
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface AdminUserListParams {
  page?: number
  page_size?: number
  plan?: Plan
  q?: string
  has_referral?: boolean
  access?: NonNullable<AdminUser['access_status']>
}

/** GET /system/pending — o que espera o admin. `setup` (a gente monta) já está em `support`. */
export interface AdminPending {
  reports: number
  support: number
  setup: number
  access: number
}

// ---- E-mails, visitas e ofertas ----

export type EmailStatus = 'sending' | 'sent' | 'failed'

export interface AdminEmail {
  id: ID
  kind: string
  subject: string
  to_email: string
  status: EmailStatus
  attempts: number
  manual: boolean
  created_at: string
}

export interface AdminEmailLogItem extends AdminEmail {
  user_id: ID
  user_name: string
}

/** Resumo mensal de uma pessoa. `setting` null = automático pelo plano. */
export interface AdminReportInfo {
  setting: boolean | null
  active: boolean
  plan_includes: boolean
  opted_out: boolean
  month: string
  already_sent_at: string | null
}

export type VisitMilestone = 100 | 500 | 1000

export interface AdminMilestone {
  views: VisitMilestone
  reached: boolean
  status: 'before_launch' | 'due' | 'sent' | 'failed' | 'skipped' | null
  reason: string | null
  sent_at: string | null
}

export interface AdminPageVisits {
  page_id: ID
  slug: string
  title: string
  is_published: boolean
  blocked: boolean
  user_id: ID
  user_name: string
  user_email: string
  plan: Plan
  views: number
  clicks: number
  views_30d: number
  milestones: AdminMilestone[]
  cannot_email: string | null
}

export type AdminOfferStatus = 'shown' | 'expired' | 'redeemed' | 'lost' | 'used'

export interface AdminOffer {
  id: ID
  user_id: ID
  user_name: string
  user_email: string
  number: number
  status: AdminOfferStatus
  code: string
  percent_off: number
  started_at: string
  redeemed_at: string | null
  used_at: string | null
  used_plan: Plan | null
}

/** Filtros comuns das listas do admin; cada tela manda só os que usa. */
export type AdminListParams = Record<string, string | number | boolean | undefined>

/** PATCH /system/users/{id}/plan — custom exige custom_features. */
export interface UpdatePlanPayload {
  plan: Plan
  max_pages?: number | null
  max_blocks_per_page?: number | null
  custom_features?: CustomFeatures
}

/** PATCH /system/users/{id}/referral-code — null/vazio remove o código. */
export interface SetReferralCodePayload {
  referral_code: string | null
}

/** GET/PATCH /system/users/{id}/share-coupon — o cupom que a pessoa divulga. */
export interface ShareCoupon {
  coupon: string | null
  /** null = não deu para conferir na Stripe agora. */
  active: boolean | null
  discount: string
  signups: number
  subscribers: number
}

export interface MessageResponse {
  message: string
}

// ---------------------------------------------------------------------------
// Suporte (/support, /system/support)
// ---------------------------------------------------------------------------

export type SupportType =
  | 'support'
  | 'question'
  | 'suggestion'
  | 'bug_report'
  | 'billing'
  | 'other'

export type SupportStatus = 'open' | 'answered' | 'closed'

/** POST /support — enviado pelo próprio usuário autenticado. */
export interface CreateSupportPayload {
  type: SupportType
  email: string
  message: string
}

/** Retorno da criação — confirmação simples para o usuário. */
export interface SupportRequestConfirmation {
  id: ID
  type: SupportType
  email: string
  message: string
  status: SupportStatus
  created_at: string
}

/** Dados do usuário embutidos nas respostas do painel admin. */
export interface SupportUserInfo {
  id: ID
  name: string
  email: string
  plan?: Plan | null
  is_active?: boolean | null
  created_at?: string | null
}

/** Item leve da listagem do painel (sem a mensagem completa). */
export interface AdminSupportListItem {
  id: ID
  type: SupportType
  email: string
  status: SupportStatus
  created_at: string
  user: SupportUserInfo
  /** Pedido de "a gente monta a página para você". */
  is_setup?: boolean
}

export interface AdminSupportListParams {
  page?: number
  page_size?: number
  status?: SupportStatus
  type?: SupportType
  q?: string
  setup?: boolean
}

/** Detalhe completo — usado na tela de visualização/resposta do admin. */
export interface AdminSupportDetail {
  id: ID
  type: SupportType
  email: string
  message: string
  status: SupportStatus
  created_at: string
  replied_at: string | null
  reply_message: string | null
  replied_by: SupportUserInfo | null
  user: SupportUserInfo
}

export interface ReplySupportPayload {
  message: string
}

// ---------------------------------------------------------------------------
// Convites do admin (/system/invites/*)
// ---------------------------------------------------------------------------

export type InviteArea = 'gamer' | 'premium' | 'general'
export type InviteGoal = 'use' | 'promote' | 'ambassador'
export type InviteTarget = 'register' | 'gamer' | 'home'

/** O que vira o e-mail. Aceita {nome}, {cupom}, {desconto} e {link}. */
export interface InviteContent {
  subject: string
  message: string
  cta_label: string
  cta_target: InviteTarget
  coupon: string | null
}

export interface InviteTemplatePayload extends InviteContent {
  name: string
  area: InviteArea
  goal: InviteGoal
}

export interface InviteTemplate extends InviteTemplatePayload {
  id: ID
  created_at: string
  updated_at: string
}

export interface InviteCoupon {
  code: string
  discount: string
}

export interface InvitePreview {
  subject: string
  html: string
}

export interface InviteSendPayload extends InviteContent {
  to_name: string
  to_email: string
  template_id?: ID | null
  test?: boolean
}

export interface InviteSent {
  id: ID
  to_name: string
  to_email: string
  subject: string
  message: string
  coupon: string | null
  template_name: string | null
  created_at: string
  signups: number
  subscribers: number
}

export interface InviteSentParams {
  q?: string
  email?: string
  page?: number
  page_size?: number
}
