/** Destinos de compartilhamento que funcionam por link, sem SDK nem rastreador. */
export interface ShareTarget {
  id: string
  label: string
  icon: string
  /** Cor da marca do destino, no círculo do ícone. */
  color: string
  href: (text: string, url: string, subject: string) => string
}

const q = encodeURIComponent

export const SHARE_TARGETS: ShareTarget[] = [
  { id: 'whatsapp', label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', color: '#128c4b', href: (t, u) => `https://wa.me/?text=${q(`${t} ${u}`)}` },
  { id: 'telegram', label: 'Telegram', icon: 'i-simple-icons-telegram', color: '#1c7fb8', href: (t, u) => `https://t.me/share/url?url=${q(u)}&text=${q(t)}` },
  { id: 'facebook', label: 'Facebook', icon: 'i-simple-icons-facebook', color: '#1666d8', href: (_t, u) => `https://www.facebook.com/sharer/sharer.php?u=${q(u)}` },
  { id: 'x', label: 'X', icon: 'i-simple-icons-x', color: '#111111', href: (t, u) => `https://twitter.com/intent/tweet?text=${q(t)}&url=${q(u)}` },
  { id: 'linkedin', label: 'LinkedIn', icon: 'i-simple-icons-linkedin', color: '#0a5ba8', href: (_t, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${q(u)}` },
  { id: 'email', label: 'E-mail', icon: 'i-lucide-mail', color: '#6f3ce0', href: (t, u, s) => `mailto:?subject=${q(s)}&body=${q(`${t}\n\n${u}`)}` },
]

/** Link de quem divulga com cupom próprio: o site guarda o código até o cadastro. */
export function couponUrl(origin: string, coupon: string): string {
  return `${origin}/?referral_code=${encodeURIComponent(coupon)}`
}

/**
 * Link do convite: a home (ou /gamer) guarda de qual página a pessoa veio. `ownCoupon` é o
 * cupom de quem é dono da página, que já vai no link.
 */
export function inviteUrl(origin: string, slug: string, gamer = false, ownCoupon = ''): string {
  const coupon = ownCoupon ? `referral_code=${encodeURIComponent(ownCoupon)}&` : ''
  return `${origin}${gamer ? '/gamer' : '/'}?${coupon}convite=${encodeURIComponent(slug)}`
}

/** Texto do convite. Só fala em desconto quando o cupom está ativo (`discount`). */
export function inviteMessage(title: string, discount = ''): string {
  const offer = discount ? ` Por este link você ganha ${discount}. Vale só no plano mensal.` : ''
  return `${title.trim()} está te convidando para usar o LinkLand, a página que junta todos os seus links num lugar só.${offer}`
}
