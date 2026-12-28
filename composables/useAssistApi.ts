import type { Block, BlockType, CreatePagePayload, ID, MessageResponse, Page, Paginated } from '~/types/api'
import type {
  AccountAccess,
  AssistedPage,
  CreateAccountPayload,
  CreateAccountResult,
  PageDocument,
  PageEdit,
  PageReview,
  PreviewLink,
} from '~/types/assist'

/**
 * Rotas de superadmin para cadastrar uma pessoa, entregar o acesso e montar a página
 * dela. As rotas comuns (/page, /block, /tab) continuam só do dono.
 */
export function useAssistApi() {
  const { request } = useApi()
  const user = (id: ID) => `/system/users/${id}`
  const page = (userId: ID, pageId: ID) => `${user(userId)}/pages/${pageId}`

  return {
    // ---- Cadastro e acesso ----
    createAccount: (body: CreateAccountPayload) =>
      request<CreateAccountResult>('/system/accounts', { method: 'POST', body }),
    getAccess: (id: ID) => request<AccountAccess>(`${user(id)}/access`),
    newPassword: (id: ID) =>
      request<{ password: string, access: AccountAccess }>(`${user(id)}/access/password`, { method: 'POST' }),
    releasePassword: (id: ID) =>
      request<AccountAccess>(`${user(id)}/access/release`, { method: 'POST' }),
    accessLink: (id: ID) =>
      request<{ url: string, access: AccountAccess }>(`${user(id)}/access/link`, { method: 'POST' }),
    sendAccessEmail: (id: ID, email: string) =>
      request<AccountAccess>(`${user(id)}/access/email`, { method: 'POST', body: { email } }),
    revokeAccess: (id: ID) => request<AccountAccess>(`${user(id)}/access`, { method: 'DELETE' }),

    // ---- Páginas da pessoa ----
    createPage: (id: ID, body: CreatePagePayload) =>
      request<Page>(`${user(id)}/pages`, { method: 'POST', body }),
    openEditor: (userId: ID, pageId: ID) => request<AssistedPage>(`${page(userId, pageId)}/editor`),
    checkBlock: (userId: ID, pageId: ID, body: { id?: ID, type: BlockType, config: Block['config'] }) =>
      request<{ config: Block['config'] }>(`${page(userId, pageId)}/blocks/check`, { method: 'POST', body }),
    review: (userId: ID, pageId: ID, revision: string, document: PageDocument) =>
      request<PageReview>(`${page(userId, pageId)}/review`, {
        method: 'POST',
        body: { base_revision: revision, document },
      }),
    save: (userId: ID, pageId: ID, revision: string, document: PageDocument) =>
      request<AssistedPage>(`${page(userId, pageId)}/document`, {
        method: 'PUT',
        body: { base_revision: revision, document },
      }),
    publish: (userId: ID, pageId: ID, revision: string, isPublished: boolean) =>
      request<AssistedPage>(`${page(userId, pageId)}/publish`, {
        method: 'PATCH',
        body: { base_revision: revision, is_published: isPublished },
      }),
    getPreviewLink: (userId: ID, pageId: ID) =>
      request<PreviewLink | null>(`${page(userId, pageId)}/preview-link`),
    createPreviewLink: (userId: ID, pageId: ID) =>
      request<PreviewLink>(`${page(userId, pageId)}/preview-link`, { method: 'POST' }),
    revokePreviewLink: (userId: ID, pageId: ID) =>
      request<MessageResponse>(`${page(userId, pageId)}/preview-link`, { method: 'DELETE' }),

    // ---- Histórico ----
    listEdits: (id: ID, params: { page?: number, page_size?: number } = {}) =>
      request<Paginated<PageEdit>>(`${user(id)}/page-edits`, { query: params }),
    reviewRestore: (id: ID, editId: ID) =>
      request<PageReview>(`${user(id)}/page-edits/${editId}/restore`),
    restore: (id: ID, editId: ID, revision: string) =>
      request<AssistedPage>(`${user(id)}/page-edits/${editId}/restore`, {
        method: 'POST',
        body: { base_revision: revision },
      }),
  }
}
