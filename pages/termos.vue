<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Termos de Uso · LinkLand' })
</script>

<template>
  <LegalShell>
    <div class="prose prose-gray dark:prose-invert max-w-none">
      <h1>Termos de Uso</h1>
      <p class="lead">
        Última atualização: {{ TERMS_DATE_LABEL }}
      </p>
      <p>
        Estes Termos de Uso regulam o acesso e a utilização do <strong>LinkLand</strong>
        (disponível em <strong>linkland.me</strong>), plataforma de criação de páginas de links
        operada por:
      </p>
      <ul>
        <li><strong>Responsável:</strong> Johnnick Landim</li>
        <li><strong>CNPJ:</strong> 49.143.393/0001-81</li>
        <li><strong>Localização:</strong> Juiz de Fora – MG, Brasil</li>
        <li><strong>Contato:</strong> <a href="mailto:contato@linkland.me">contato@linkland.me</a></li>
      </ul>
      <p>
        Ao criar uma conta ou usar o LinkLand, você declara que leu, entendeu e concordou com estes
        Termos. Se não concordar, não utilize o serviço.
      </p>

      <hr />

      <h2>1. O Serviço</h2>
      <p>
        O LinkLand é uma plataforma <em>SaaS</em> (Software como Serviço) que permite criar páginas
        pessoais ou profissionais de links — também chamadas de <em>bio links</em> — de forma simples
        e personalizável. A plataforma é acessível via navegador web e não requer instalação.
      </p>

      <h2>2. Elegibilidade</h2>
      <p>Para usar o LinkLand você deve:</p>
      <ul>
        <li>Ter ao menos <strong>18 anos</strong>, ou entre 13 e 17 anos com autorização expressa dos responsáveis legais;</li>
        <li>Ter capacidade legal para celebrar contratos segundo a legislação brasileira;</li>
        <li>Não ter sido suspenso ou excluído da plataforma anteriormente.</li>
      </ul>

      <h2>3. Conta de Usuário</h2>
      <p>
        Ao se registrar, você se compromete a fornecer informações verdadeiras e a mantê-las atualizadas.
        Você é o único responsável pela confidencialidade de suas credenciais (e-mail e senha) e por todas
        as atividades realizadas em sua conta. Em caso de acesso não autorizado, notifique-nos
        imediatamente pelo e-mail <a href="mailto:contato@linkland.me">contato@linkland.me</a>.
      </p>

      <h2 id="uso-aceitavel">4. Uso Aceitável</h2>

      <h3>4.1 O que é proibido</h3>
      <p>Você não pode usar o LinkLand para publicar, divulgar ou levar pessoas a:</p>
      <ul>
        <li><strong>Apostas e jogos de azar</strong>, conforme a seção 4.2;</li>
        <li>Golpes, fraudes, <em>phishing</em>, pirâmides financeiras, malware ou spam;</li>
        <li>Páginas que se passem por outra pessoa, marca, órgão público ou entidade;</li>
        <li>
          Qualquer conteúdo que sexualize, exponha ou coloque em risco <strong>crianças e
          adolescentes</strong>;
        </li>
        <li>Pornografia, conteúdo sexual explícito ou exploração sexual;</li>
        <li>Ódio, discriminação, ameaça, assédio, terrorismo ou incentivo à violência ou à automutilação;</li>
        <li>Venda de drogas, armas, documentos falsos ou outros produtos e serviços ilegais;</li>
        <li>Conteúdo que viole direitos autorais, marcas, imagem ou privacidade de outra pessoa;</li>
        <li>Coleta de dados pessoais sem autorização;</li>
        <li>Acesso indevido a sistemas, contas ou dados, ou ações que prejudiquem o funcionamento da plataforma;</li>
        <li>Outras atividades proibidas pela lei brasileira.</li>
      </ul>

      <h3 id="apostas">4.2 Apostas, cassino e jogos de azar</h3>
      <p>
        É proibido divulgar no LinkLand, em texto, imagem, botão, link ou de qualquer outra forma:
      </p>
      <ul>
        <li>Casas de aposta esportiva, cassinos on-line e jogos como o do “tigrinho”, roletas e caça-níqueis;</li>
        <li>Links de afiliado, códigos de bônus e convites para essas plataformas;</li>
        <li>Grupos de palpites, “sinais” ou métodos para ganhar em apostas;</li>
        <li>Rifas e sorteios pagos sem a autorização exigida em lei.</li>
      </ul>
      <p>
        Essa é uma regra da plataforma. Ela vale para todos os planos e para qualquer operador,
        <strong>mesmo que ele seja autorizado a funcionar no Brasil ou em outro país</strong>.
      </p>
      <p>
        Videogames, transmissões, campeonatos e times de <em>e-sports</em> são bem-vindos, desde que a
        página não divulgue apostas sobre eles.
      </p>

      <h3>4.3 O que podemos fazer</h3>
      <p>
        Quando uma página ou conta descumpre estes Termos, podemos, conforme a gravidade e a repetição:
      </p>
      <ul>
        <li>Recusar ou remover um link ou conteúdo;</li>
        <li>Tirar a página do ar;</li>
        <li>Suspender a conta, o que tira do ar todas as páginas dela;</li>
        <li>Excluir a conta.</li>
      </ul>
      <p>
        Avisamos o responsável por e-mail, com o motivo e a forma de contestar. Nos casos graves, como
        golpe, risco a crianças e adolescentes ou ordem de autoridade, a medida é imediata e o aviso
        pode vir depois ou não ser enviado, se a lei ou a investigação impedir.
      </p>

      <h3 id="denuncias">4.4 Como denunciar</h3>
      <p>
        Qualquer pessoa pode denunciar uma página em
        <NuxtLink to="/denunciar">linkland.me/denunciar</NuxtLink> ou pelo link “Denunciar” no rodapé das
        páginas públicas. Não é preciso ter conta. Ao enviar, você recebe um número de protocolo.
      </p>
      <p>
        Quem informa nome e e-mail pode ser avisado da decisão. A denúncia sem identificação também é
        analisada, como um alerta. Denúncias falsas ou repetidas de má-fé podem ser desconsideradas e,
        se vierem de uma conta do LinkLand, levar às medidas da seção 4.3.
      </p>

      <h3 id="contestar">4.5 Como contestar uma decisão</h3>
      <p>
        Tanto o dono da página quanto quem denunciou podem pedir uma nova análise respondendo ao aviso
        ou escrevendo para <a :href="`mailto:${CONTACT_EMAIL}`">{{ CONTACT_EMAIL }}</a>, com o endereço da
        página e a explicação. Uma pessoa vai rever o caso e responder por e-mail. Se a decisão for
        revertida, a página ou a conta volta ao ar.
      </p>

      <h2>5. Planos e Pagamento</h2>

      <h3>5.1 Plano Free</h3>
      <p>
        Gratuito, sem necessidade de cartão de crédito, com funcionalidades limitadas conforme descrito
        na plataforma. Pode ser descontinuado ou alterado com aviso prévio de 30 dias.
      </p>

      <h3>5.2 Plano Premium</h3>
      <ul>
        <li><strong>Recursos:</strong> todos os recursos pagos da plataforma, inclusive os do Plano Gamer;</li>
        <li><strong>Valor:</strong> R$ {{ brl(PREMIUM_PRICE_MONTHLY) }} por mês ou R$ {{ brl(PREMIUM_PRICE_YEARLY) }} por ano;</li>
        <li><strong>Cobrança:</strong> mensal ou anual, conforme o período escolhido, via cartão de crédito, processada pela <strong>Stripe Payments</strong>;</li>
        <li><strong>Renovação:</strong> automática ao fim de cada ciclo;</li>
        <li><strong>Acesso:</strong> imediato após confirmação do pagamento.</li>
      </ul>

      <h3>5.2.1 Plano Gamer</h3>
      <p>
        Inclui os recursos para perfis gamer descritos na plataforma. Não inclui os demais recursos do
        Plano Premium. Valor de R$ {{ brl(GAMER_PRICE_MONTHLY) }} por mês ou R$ {{ brl(GAMER_PRICE_YEARLY) }} por ano,
        com as mesmas condições de cobrança, renovação e acesso. As seções seguintes valem para todos
        os planos pagos.
      </p>

      <h3>5.3 Falha de Pagamento</h3>
      <p>
        Em caso de falha no pagamento (cartão recusado, limite excedido etc.), enviaremos um e-mail de
        aviso. Se a situação não for regularizada dentro do prazo informado pela operadora de pagamento,
        o acesso às funcionalidades Premium poderá ser suspenso automaticamente.
      </p>

      <h3>5.4 Cupons e Convites</h3>
      <p>
        Cupons e descontos de convite valem pelo prazo e para os planos informados na oferta, não se
        somam a outros cupons e não podem ser trocados por dinheiro. Quando o desconto for só do
        primeiro mês, os meses seguintes são cobrados pelo valor normal do plano. O convite para usar o
        LinkLand não gera comissão, salvo acordo por escrito.
      </p>

      <h2>6. Cancelamento e Reembolso</h2>

      <h3>6.1 Cancelamento</h3>
      <p>
        Você pode cancelar sua assinatura a qualquer momento pelo <strong>portal de gerenciamento da
        assinatura</strong> acessível em <em>Configurações → Gerenciar assinatura</em>. O cancelamento
        não gera multa ou fidelidade. Após o cancelamento, o acesso Premium permanece ativo até o fim do
        período já pago.
      </p>

      <h3>6.2 Reembolso</h3>
      <p>
        Solicitações de reembolso realizadas em até <strong>7 (sete) dias corridos</strong> após a
        cobrança serão atendidas integralmente. Após esse prazo, não há reembolso proporcional para o
        período já em curso. Para solicitar reembolso, entre em contato pelo e-mail
        <a href="mailto:contato@linkland.me">contato@linkland.me</a> informando o e-mail da
        conta e a data da cobrança.
      </p>

      <h3>6.3 Dados após o Cancelamento</h3>
      <p>
        Ao encerrar o plano Premium, sua conta retorna ao plano Free. Seus dados (páginas e blocos)
        são mantidos, mas o acesso a funcionalidades exclusivas do Premium é bloqueado. Páginas que
        excedam os limites do plano Free não são excluídas, mas podem ser desativadas automaticamente.
      </p>

      <h3>6.4 Conta Suspensa ou Excluída por Violação</h3>
      <p>
        A suspensão, por si só, não cancela a assinatura. Com a conta suspensa, você pode pedir o
        cancelamento pelo e-mail <a :href="`mailto:${CONTACT_EMAIL}`">{{ CONTACT_EMAIL }}</a>. Se a conta
        for excluída, a assinatura é cancelada e não há novas cobranças. Ficam mantidos os direitos de
        reembolso previstos na seção 6.2 e na lei.
      </p>

      <h2>7. Propriedade Intelectual</h2>

      <h3>7.1 Seu Conteúdo</h3>
      <p>
        Você é o titular do conteúdo que cria e publica no LinkLand (textos, imagens, links). Ao
        publicar, você concede ao LinkLand uma licença não exclusiva, gratuita e mundial para exibir
        esse conteúdo exclusivamente nos limites do serviço (ex.: renderizar sua página pública). Essa
        licença é revogada quando você exclui o conteúdo ou encerra sua conta.
      </p>

      <h3>7.2 Nossa Plataforma</h3>
      <p>
        O código-fonte, design, marca, logotipo e funcionalidades do LinkLand são propriedade de
        Johnnick Landim. É proibido copiar, reproduzir, modificar, distribuir ou criar produtos
        derivados sem autorização escrita prévia. Os temas, combinações de cores e fundos prontos podem
        ser usados livremente nas páginas criadas no LinkLand.
      </p>

      <h2>8. Disponibilidade do Serviço</h2>
      <p>
        O LinkLand é fornecido "como está" (<em>as is</em>). Empreendemos esforços razoáveis para
        manter o serviço disponível, mas não garantimos disponibilidade ininterrupta. Podemos realizar
        manutenções programadas (com aviso) ou de emergência (sem aviso) a qualquer momento.
      </p>

      <h2>9. Limitação de Responsabilidade</h2>
      <p>
        O conteúdo das páginas é de responsabilidade de quem publica. Na máxima extensão permitida pela
        legislação brasileira, o LinkLand não se responsabiliza por:
      </p>
      <ul>
        <li>Perda de dados decorrente de falhas técnicas ou caso fortuito;</li>
        <li>Danos indiretos, lucros cessantes ou perda de oportunidades;</li>
        <li>Conteúdo publicado por usuários em suas páginas públicas;</li>
        <li>Ações de terceiros (ex.: hackers, provedores de hospedagem).</li>
      </ul>
      <p>
        Nada nestes Termos afasta direitos do consumidor nem deveres que a lei impõe à plataforma,
        inclusive o de agir quando notificada sobre conteúdo ilegal.
      </p>

      <h2>10. Alterações nos Termos</h2>
      <p>
        Podemos atualizar estes Termos a qualquer momento. Alterações relevantes serão comunicadas
        por e-mail com pelo menos <strong>15 (quinze) dias</strong> de antecedência. O uso continuado
        do serviço após a entrada em vigor das alterações constitui aceitação dos novos Termos.
      </p>
      <p>
        Esta versão vale desde já para contas criadas a partir de {{ TERMS_DATE_LABEL }}. Para as contas
        que já existiam, vale 15 dias depois do envio do aviso por e-mail.
      </p>

      <h2>11. Lei Aplicável e Foro</h2>
      <p>
        Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro da
        Comarca de <strong>Juiz de Fora – MG</strong>. Se você for consumidor, pode escolher o foro da
        cidade onde mora.
      </p>

      <h2>12. Contato</h2>
      <p>
        Dúvidas sobre estes Termos? Entre em contato pelo e-mail
        <a href="mailto:contato@linkland.me">contato@linkland.me</a>.
      </p>
    </div>
  </LegalShell>
</template>
