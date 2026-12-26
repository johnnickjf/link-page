/**
 * Textos das páginas de venda em /para/<id>: uma por área (utils/professions.ts) e a
 * geral. Ficam à parte para a home e o editor não carregarem o que não mostram.
 */
export interface SalesCopy {
  /** Título da aba e do Google. */
  title: string
  description: string
  headline: string
  intro: string
  /** `premium`: o recurso é pago, e o cartão avisa. */
  points: { icon: string, title: string, text: string, premium?: boolean }[]
}

export const GENERAL_PAGE = 'negocios'

export const SALES_COPY: Record<string, SalesCopy> = {
  [GENERAL_PAGE]: {
    title: 'Página de links para pequenos negócios',
    description: 'Barbearia, salão, academia, confeitaria e mais: modelos prontos com serviços, preços, Pix e pedido pelo WhatsApp. Grátis para começar.',
    headline: 'Seu negócio inteiro em um link',
    intro: 'Serviços com preço, Pix, endereço e pedido no WhatsApp numa página pronta para a bio. Escolha o modelo da sua área e comece.',
    points: [
      { icon: 'i-lucide-layout-template', title: 'Modelo da sua área', text: 'Barbearia, salão, academia, doceria, consultório e mais. Você só troca os textos.' },
      { icon: 'i-lucide-message-circle', title: 'Pedido que chega escrito', text: 'O cliente toca no serviço e o WhatsApp abre com a mensagem pronta para enviar.' },
      { icon: 'i-lucide-qr-code', title: 'Pix na página', text: 'O cliente copia o código e paga pelo app do banco dele, direto para você.' },
    ],
  },
  barbearia: {
    title: 'Página para barbearia: preços e horários no WhatsApp',
    description: 'Monte a página da sua barbearia com serviços, preços, Pix e pedido de horário pelo WhatsApp. Grátis para começar.',
    headline: 'A página da sua barbearia, com preço e horário',
    intro: 'O cliente vê o que você faz e quanto custa, escolhe e já chama no WhatsApp com o pedido escrito.',
    points: [
      { icon: 'i-lucide-list-checks', title: 'Preço à vista', text: 'Corte, barba e combo com valor. Menos “quanto custa?” no direct.' },
      { icon: 'i-lucide-calendar-check', premium: true, title: 'Pedido de horário', text: 'O cliente escolhe o dia e o período, e o pedido chega pronto no seu WhatsApp.' },
      { icon: 'i-lucide-map-pin', title: 'Um link para a bio', text: 'Instagram, endereço, Pix e serviços na mesma página.' },
    ],
  },
  'salao-de-beleza': {
    title: 'Página para salão de beleza e manicure: preços e agenda',
    description: 'Página para salão, manicure e maquiadora com tabela de preços, fotos, Pix e pedido de horário pelo WhatsApp. Grátis para começar.',
    headline: 'Seu salão bonito também no link da bio',
    intro: 'Tabela de preços, fotos dos trabalhos e pedido de horário numa página que combina com o seu trabalho.',
    points: [
      { icon: 'i-lucide-list-checks', title: 'Tabela que se atualiza', text: 'Mudou o preço? Troque no celular e a página já mostra o novo.' },
      { icon: 'i-lucide-calendar-check', premium: true, title: 'Pedido de horário', text: 'A cliente escolhe o serviço, o dia e o período. Você só confirma no WhatsApp.' },
      { icon: 'i-lucide-qr-code', title: 'Pix para o sinal', text: 'Mostre o código para copiar e receba o sinal antes do horário.' },
    ],
  },
  'academia-e-personal': {
    title: 'Página para academia e personal trainer: planos e aulas',
    description: 'Página para academia, estúdio e personal trainer com planos, aula experimental, Pix e WhatsApp. Grátis para começar.',
    headline: 'Transforme quem visita em aula marcada',
    intro: 'Planos, grade de aulas e aula experimental num link só, com pedido direto no seu WhatsApp.',
    points: [
      { icon: 'i-lucide-calendar-check', premium: true, title: 'Aula experimental', text: 'A pessoa escolhe o dia e o período, e você recebe o pedido pronto.' },
      { icon: 'i-lucide-list-checks', title: 'Planos claros', text: 'Mensal, personal e consultoria com valor e o que está incluído.' },
      { icon: 'i-lucide-clock', title: 'Grade sempre no ar', text: 'O link da grade e das regras num lugar só, para o aluno não precisar perguntar.' },
    ],
  },
  confeitaria: {
    title: 'Página para confeitaria e doceira: cardápio e encomendas',
    description: 'Cardápio com preços, fotos, encomenda pelo WhatsApp e Pix para confeitaria, doceira e boleira. Grátis para começar.',
    headline: 'Seu cardápio de doces pronto para receber encomenda',
    intro: 'O cliente vê o bolo e o preço, toca em pedir e a encomenda chega escrita no seu WhatsApp.',
    points: [
      { icon: 'i-lucide-list-checks', title: 'Cardápio com preço', text: 'Bolo, doces e kit festa com valor e quantas pessoas serve.' },
      { icon: 'i-lucide-message-circle', title: 'Encomenda escrita', text: 'A conversa já abre com o nome do doce e o preço. Você só combina a entrega.' },
      { icon: 'i-lucide-qr-code', title: 'Pix para reservar', text: 'O cliente copia o código e paga o sinal da encomenda pelo banco dele.' },
    ],
  },
  restaurante: {
    title: 'Página para restaurante, lanchonete e delivery: cardápio',
    description: 'Cardápio do dia com preço, pedido pelo WhatsApp, Pix e mapa para restaurante, lanchonete e marmita. Grátis para começar.',
    headline: 'Do cardápio ao pedido, em um toque',
    intro: 'Prato do dia, preço, endereço e pedido pelo WhatsApp num link que cabe na bio e na embalagem.',
    points: [
      { icon: 'i-lucide-utensils', title: 'Prato do dia sempre certo', text: 'Troque pelo celular em segundos. A página já mostra o novo.' },
      { icon: 'i-lucide-message-circle', title: 'Pedido direto com você', text: 'O pedido chega no seu WhatsApp, sem taxa por venda da LinkLand.' },
      { icon: 'i-lucide-qr-code', title: 'QR Code na mesa', text: 'No Premium você baixa o QR Code da página para a mesa, o balcão e a sacola.' },
    ],
  },
  consultorio: {
    title: 'Página para consultório, psicólogo e nutricionista',
    description: 'Página profissional para psicologia, nutrição e consultórios, com atendimentos, endereço e pedido de horário pelo WhatsApp.',
    headline: 'Uma página séria para o seu consultório',
    intro: 'Atendimentos, endereço e pedido de horário num visual limpo, que passa confiança desde o primeiro toque.',
    points: [
      { icon: 'i-lucide-calendar-check', premium: true, title: 'Pedido de horário', text: 'O paciente escolhe o dia e o período. Você confirma pelo WhatsApp.' },
      { icon: 'i-lucide-eye-off', title: 'Preço só se quiser', text: 'Sem valor, o atendimento aparece como “a combinar”. Siga as regras do seu conselho.' },
      { icon: 'i-lucide-map-pin', title: 'Fácil de encontrar', text: 'Endereço, redes e contato no mesmo link, para a bio e o cartão.' },
    ],
  },
  fotografia: {
    title: 'Página para fotógrafo: portfólio, pacotes e orçamento',
    description: 'Portfólio, pacotes de ensaio com preço, Pix para o sinal e pedido pelo WhatsApp para fotógrafos. Grátis para começar.',
    headline: 'Seu portfólio e seus pacotes no mesmo link',
    intro: 'Quem gostou da foto já vê o pacote, o preço e pede a data, sem você repetir o orçamento.',
    points: [
      { icon: 'i-lucide-images', title: 'Portfólio em destaque', text: 'Links para seus álbuns e, no Premium, fotos direto na página.' },
      { icon: 'i-lucide-list-checks', title: 'Pacotes explicados', text: 'Quantas fotos, quanto tempo e quanto custa cada ensaio.' },
      { icon: 'i-lucide-qr-code', title: 'Sinal pelo Pix', text: 'O cliente copia o código e reserva a data.' },
    ],
  },
  'consertos-e-reformas': {
    title: 'Página para eletricista, encanador, pintor e reformas',
    description: 'Página para prestador de serviço com lista de trabalhos, visita para orçamento, Pix e WhatsApp. Grátis para começar.',
    headline: 'Mostre o que você conserta e receba o pedido pronto',
    intro: 'Um link para mandar no grupo do bairro, com seus serviços e o pedido de visita direto no WhatsApp.',
    points: [
      { icon: 'i-lucide-calendar-check', premium: true, title: 'Visita marcada', text: 'O cliente escolhe o serviço, o dia e o período. Você responde quando der.' },
      { icon: 'i-lucide-hammer', title: 'Tudo o que você faz', text: 'Quem veio pela elétrica descobre que você também pinta.' },
      { icon: 'i-lucide-qr-code', title: 'Pix na hora', text: 'Terminou o serviço? O cliente copia o código e paga pelo banco dele.' },
    ],
  },
}

/** Endereços das páginas (também entram no sitemap). */
export const SALES_PATHS = Object.keys(SALES_COPY).map((id) => `/para/${id}`)
