import type { AdminUser, Block, BlockType, GamerProfile, ID, Page, PageKind, PageTab, Plan, PlanLimits, Theme } from './api'

/** Situação do acesso de quem o admin cadastrou. null = a pessoa se cadastrou sozinha. */
export type AccessStatus = 'not_sent' | 'sent' | 'entered'

export interface CreateAccountPayload {
  name: string
  email: string
  plan: Exclude<Plan, 'custom'>
}

/** `created: false` = o e-mail já tinha conta e nada foi alterado. */
export interface CreateAccountResult {
  created: boolean
  user: AdminUser
  /** Só vem nesta resposta: no servidor fica apenas o hash. */
  password: string | null
}

export interface AccountAccess {
  status: AccessStatus
  created_by: string | null
  created_at: string
  sent_at: string | null
  sent_via: 'email' | 'link' | 'password' | null
  sent_by: string | null
  expires_at: string | null
  password_expires_at: string | null
  password_locked: boolean
  completed_at: string | null
}

/** Dono da página que o admin está editando: as regras são as do plano dele. */
export interface AssistedOwner {
  id: ID
  name: string
  email: string
  plan: Plan
  is_active: boolean
  features: string[]
  limits: PlanLimits
  access_status: AccessStatus | null
}

export interface AssistedPage {
  owner: AssistedOwner
  page: Page
  tabs: PageTab[]
  blocks: Block[]
  /** Muda se qualquer parte da página mudar: protege contra salvar por cima. */
  revision: string
  /** Visível para os visitantes agora. */
  on_air: boolean
}

/** A página inteira como deve ficar. O servidor grava tudo junto ou nada. */
export interface PageDocument {
  title: string
  bio: string | null
  avatar_url: string | null
  template: string
  theme: Theme
  kind: PageKind
  profile_meta: GamerProfile | null
  tabs: { id?: ID, key?: string, name: string, icon: string | null }[]
  blocks: { id?: ID, tab: string | null, type: BlockType, config: Block['config'], is_active: boolean }[]
}

export interface PageReview {
  summary: string[]
  revision: string
  on_air: boolean
}

export interface PageEdit {
  id: ID
  action: 'create' | 'edit' | 'publish' | 'unpublish' | 'restore'
  page_id: ID | null
  page_slug: string
  admin_name: string | null
  summary: string[]
  can_restore: boolean
  created_at: string
}

export interface PreviewLink {
  url: string
  expires_at: string
}
