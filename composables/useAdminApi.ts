import type {
  AdminDashboard,
  AdminEmail,
  AdminEmailLogItem,
  AdminListParams,
  AdminOffer,
  AdminPage,
  AdminPageVisits,
  AdminPending,
  AdminReport,
  AdminReportInfo,
  AdminSupportDetail,
  AdminSupportListItem,
  AdminSupportListParams,
  AdminSuspect,
  AdminUser,
  AdminUserListParams,
  ID,
  InviteContent,
  InviteCoupon,
  InvitePreview,
  InviteRanking,
  InviteSendPayload,
  InviteSent,
  InviteSentParams,
  InviteTemplate,
  InviteTemplatePayload,
  MessageResponse,
  ModerationPayload,
  Paginated,
  ReplySupportPayload,
  ReportStatus,
  SetReferralCodePayload,
  ShareCoupon,
  UpdatePlanPayload,
  UserOrigin,
  VisitMilestone,
} from '~/types/api'

/**
 * Wrapper das rotas de superadmin (`/system/*`). Todas exigem Bearer de um
 * usuário com `is_superadmin` (o useApi já injeta o token).
 */
export function useAdminApi() {
  const { request } = useApi()

  function getDashboard() {
    return request<AdminDashboard>('/system/dashboard')
  }

  function getPending() {
    return request<AdminPending>('/system/pending')
  }

  function listUsers(params: AdminUserListParams = {}) {
    return request<Paginated<AdminUser>>('/system/users', { query: params })
  }

  function getUser(id: ID) {
    return request<AdminUser>(`/system/users/${id}`)
  }

  function updatePlan(id: ID, payload: UpdatePlanPayload) {
    return request<AdminUser>(`/system/users/${id}/plan`, {
      method: 'PATCH',
      body: payload,
    })
  }

  function updateStatus(id: ID, isActive: boolean, payload: ModerationPayload = {}) {
    return request<AdminUser>(`/system/users/${id}/status`, {
      method: 'PATCH',
      body: { is_active: isActive, ...payload },
    })
  }

  function resetPassword(id: ID, newPassword: string) {
    return request<MessageResponse>(`/system/users/${id}/reset-password`, {
      method: 'PATCH',
      body: { new_password: newPassword },
    })
  }

  function verifyEmail(id: ID) {
    return request<AdminUser>(`/system/users/${id}/verify-email`, {
      method: 'PATCH',
    })
  }

  function setReferralCode(id: ID, payload: SetReferralCodePayload) {
    return request<AdminUser>(`/system/users/${id}/referral-code`, {
      method: 'PATCH',
      body: payload,
    })
  }

  function getShareCoupon(id: ID) {
    return request<ShareCoupon>(`/system/users/${id}/share-coupon`)
  }

  function setShareCoupon(id: ID, coupon: string | null) {
    return request<ShareCoupon>(`/system/users/${id}/share-coupon`, {
      method: 'PATCH',
      body: { coupon },
    })
  }

  function listUserPages(id: ID) {
    return request<AdminPage[]>(`/system/users/${id}/pages`)
  }

  function deleteUser(id: ID) {
    return request<MessageResponse>(`/system/users/${id}`, { method: 'DELETE' })
  }

  function sendPremiumInvite(id: ID) {
    return request<MessageResponse>(`/system/users/${id}/invite-premium`, {
      method: 'POST',
    })
  }

  // ---- Moderação ----
  function listReports(params: { status?: ReportStatus; q?: string; page?: number; page_size?: number } = {}) {
    return request<Paginated<AdminReport>>('/system/reports', { query: params })
  }

  function updateReport(id: ID, payload: { status: ReportStatus; resolution?: string }) {
    return request<AdminReport>(`/system/reports/${id}`, { method: 'PATCH', body: payload })
  }

  function listSuspects() {
    return request<AdminSuspect[]>('/system/moderation/suspects')
  }

  function blockPage(id: ID, blocked: boolean, payload: ModerationPayload = {}) {
    return request<AdminPage>(`/system/pages/${id}/block`, {
      method: 'PATCH',
      body: { blocked, ...payload },
    })
  }

  // ---- Convites entre usuários ----
  function listSignupInvites(params: { page?: number; page_size?: number } = {}) {
    return request<InviteRanking>('/system/signup-invites', { query: params })
  }

  function getUserOrigin(id: ID) {
    return request<UserOrigin>(`/system/users/${id}/origin`)
  }

  // ---- Suporte ----
  function listSupportRequests(params: AdminSupportListParams = {}) {
    return request<Paginated<AdminSupportListItem>>('/system/support', {
      query: params,
    })
  }

  function getSupportRequest(id: ID) {
    return request<AdminSupportDetail>(`/system/support/${id}`)
  }

  function replySupportRequest(id: ID, payload: ReplySupportPayload) {
    return request<AdminSupportDetail>(`/system/support/${id}/reply`, {
      method: 'POST',
      body: payload,
    })
  }

  // ---- Convites ----
  function listInviteTemplates() {
    return request<InviteTemplate[]>('/system/invites/templates')
  }

  function createInviteTemplate(payload: InviteTemplatePayload) {
    return request<InviteTemplate>('/system/invites/templates', {
      method: 'POST',
      body: payload,
    })
  }

  function updateInviteTemplate(id: ID, payload: InviteTemplatePayload) {
    return request<InviteTemplate>(`/system/invites/templates/${id}`, {
      method: 'PUT',
      body: payload,
    })
  }

  function deleteInviteTemplate(id: ID) {
    return request<MessageResponse>(`/system/invites/templates/${id}`, {
      method: 'DELETE',
    })
  }

  function listInviteCoupons(refresh = false) {
    return request<InviteCoupon[]>('/system/invites/coupons', {
      query: refresh ? { refresh: true } : undefined,
    })
  }

  function previewInvite(payload: InviteContent & { to_name?: string }) {
    return request<InvitePreview>('/system/invites/preview', {
      method: 'POST',
      body: payload,
    })
  }

  function sendInvite(payload: InviteSendPayload) {
    return request<MessageResponse>('/system/invites/send', {
      method: 'POST',
      body: payload,
    })
  }

  function listSentInvites(params: InviteSentParams = {}) {
    return request<Paginated<InviteSent>>('/system/invites/sent', { query: params })
  }

  // ---- E-mails, visitas e ofertas ----
  function getUserEmails(id: ID) {
    return request<{ report: AdminReportInfo, items: AdminEmail[] }>(`/system/users/${id}/emails`)
  }

  function setMonthlyReport(id: ID, setting: boolean | null) {
    return request<AdminReportInfo>(`/system/users/${id}/monthly-report`, {
      method: 'PATCH',
      body: { setting },
    })
  }

  function sendMonthlyReport(id: ID, again: boolean) {
    return request<MessageResponse>(`/system/users/${id}/monthly-report/send`, {
      method: 'POST',
      body: { again },
    })
  }

  function sendMilestone(pageId: ID, views: VisitMilestone, again: boolean) {
    return request<MessageResponse>(`/system/pages/${pageId}/milestones/${views}/send`, {
      method: 'POST',
      body: { again },
    })
  }

  function listEmails(params: AdminListParams) {
    return request<Paginated<AdminEmailLogItem>>('/system/emails', { query: params })
  }

  function listVisits(params: AdminListParams) {
    return request<Paginated<AdminPageVisits> & { auto_enabled: boolean }>('/system/visits', { query: params })
  }

  function listOffers(params: AdminListParams) {
    return request<Paginated<AdminOffer> & { seen: number, redeemed: number, used: number }>('/system/offers', {
      query: params,
    })
  }

  return {
    getUserEmails,
    setMonthlyReport,
    sendMonthlyReport,
    sendMilestone,
    listEmails,
    listVisits,
    listOffers,
    listInviteTemplates,
    createInviteTemplate,
    updateInviteTemplate,
    deleteInviteTemplate,
    listInviteCoupons,
    previewInvite,
    sendInvite,
    listSentInvites,
    getDashboard,
    getPending,
    listUsers,
    getUser,
    updatePlan,
    updateStatus,
    resetPassword,
    verifyEmail,
    deleteUser,
    sendPremiumInvite,
    setReferralCode,
    getShareCoupon,
    setShareCoupon,
    listUserPages,
    listSupportRequests,
    getSupportRequest,
    replySupportRequest,
    listReports,
    updateReport,
    listSuspects,
    blockPage,
    listSignupInvites,
    getUserOrigin,
  }
}
