import type { PixKind, ServiceItem } from '~/types/api'

/** Preços trafegam em centavos: nada de conta com vírgula flutuante. */
export function priceLabel(cents: number): string {
  const value = (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })
  return `R$ ${value}`
}

/** "40", "39,90", "R$ 1.200,50" → centavos. null = vazio; NaN = não entendi. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/r\$|\s/gi, '')
  if (!clean) return null
  const match = clean.match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))?$/)
  if (!match) return Number.NaN
  return Number(match[1]!.replace(/\./g, '')) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

/** O contrário de parsePrice, para preencher o campo ao editar. */
export function priceInput(cents?: number | null): string {
  if (cents === null || cents === undefined) return ''
  return cents % 100 ? (cents / 100).toFixed(2).replace('.', ',') : String(cents / 100)
}

export const PIX_KINDS: { value: PixKind, label: string, field: string, placeholder: string }[] = [
  { value: 'random', label: 'Chave aleatória', field: 'Chave aleatória', placeholder: '123e4567-e12b-12d1-a456-426655440000' },
  { value: 'phone', label: 'Celular', field: 'Celular', placeholder: '(11) 98765-4321' },
  { value: 'email', label: 'E-mail', field: 'E-mail', placeholder: 'voce@exemplo.com' },
  { value: 'document', label: 'CPF ou CNPJ', field: 'CPF ou CNPJ', placeholder: '00.000.000/0001-00' },
  { value: 'code', label: 'Código copia e cola', field: 'Código do seu banco', placeholder: '00020126…' },
]

/** Limites de serviços: o backend confere (link-land/src/utils/plan.py). */
export const FREE_SERVICES = 5
export const PAID_SERVICES = 30

export const BOOKING_PERIODS = ['Manhã', 'Tarde', 'Noite'] as const

/** Conversa no WhatsApp com o pedido já escrito. */
export function serviceUrl(phone: string, item: ServiceItem, booking?: { day: string, period: string }): string {
  const price = item.price ? ` (${priceLabel(item.price)})` : ''
  const message = booking
    ? `Oi! Quero marcar um horário: ${item.name}${price}.\nDia: ${booking.day}\nPeríodo: ${booking.period.toLowerCase()}\nTem vaga?`
    : `Oi! Vim pela sua página e quero: ${item.name}${price}.`
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`
}

/** Hoje e os próximos dias, por extenso ("sexta-feira, 2 de janeiro"). */
export function nextDays(count = 21): string[] {
  const format = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return Array.from({ length: count }, (_, i) => {
    const day = new Date()
    day.setDate(day.getDate() + i)
    const text = format.format(day)
    return i === 0 ? `Hoje, ${text}` : i === 1 ? `Amanhã, ${text}` : text.charAt(0).toUpperCase() + text.slice(1)
  })
}
