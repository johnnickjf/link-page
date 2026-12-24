# Lote semanal LinkLand 24/12/2026: 5 posts 1080x1350 (HTML + Playwright).
# Base: lote de 17/12 (base.py, render.js). Rode: python3 gen.py && node render.js
import sys; sys.path.insert(0, '/tmp/w')
from base import *
OUT = '/tmp/w/html'
def ic(d, sw=2.6): return f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
ARROW = ic('<path d="M5 12h14M13 6l6 6-6 6"/>')
CHECK = ic('<path d="M20 6 9 17l-5-5"/>', 3)
QR = f'<img src="file://{IMG}/qr.svg" style="display:block;width:100%">'

COMMON = """
.pager{position:absolute;top:78px;right:80px;font:700 24px PJS;padding:10px 20px;border-radius:99px}
.foot{position:absolute;left:80px;right:80px;bottom:64px;display:flex;justify-content:space-between;align-items:center;font:600 26px PJS}
.h{position:absolute;left:80px;right:80px;font-size:92px;text-wrap:balance}
.sub{position:absolute;left:80px;font:500 31px/1.42 Inter}
.demo{position:absolute;font:500 22px/1.4 Inter}
.tag{display:inline-block;font:700 24px PJS;padding:10px 20px;border-radius:99px}
.ctab{display:inline-flex;gap:14px;align-items:center;background:#fff;color:#3b1690;font:800 30px PJS;padding:24px 38px;border-radius:99px}
"""
def frame(n, tot, foot_r, body, kind='cor', foot_l='linkland.me'):
    pg = f'<div class="pager">{n}/{tot}</div>' if tot > 1 else ''
    return f'{logo(kind,50,"position:absolute;left:80px;top:74px")}{pg}{body}<div class="foot"><span>{foot_l}</span><span>{foot_r}</span></div>'

# ===== 01 · Criadores · "Frase da bio" (carrossel 4, claro)
c1 = COMMON + """
body.white{background:#fff;color:#111827} body.lav{background:#f6f3ff;color:#111827}
.pager{background:#f6f3ff;color:#6f3ce0;border:2px solid #e7defd} .lav .pager{background:#fff}
.foot{color:#6f3ce0} h1 em{color:#6f3ce0} .tag{background:#e7defd;color:#3b1690}
.prof{position:absolute;left:80px;right:80px;top:680px;background:#fff;border-radius:40px;padding:50px;display:flex;gap:40px;align-items:center;box-shadow:0 24px 60px rgba(59,22,144,.12)}
.av{width:190px;height:190px;flex:none;border-radius:50%;background:linear-gradient(140deg,#9b7bf2,#6f3ce0);color:#fff;font:800 86px PJS;display:grid;place-items:center}
.prof b{font:800 40px PJS;letter-spacing:-.02em;display:block;margin-bottom:12px}
.prof span{font:500 33px/1.45 Inter;color:#4b5563}
.ask{position:absolute;right:80px;top:1040px;background:#3b1690;color:#fff;font:700 36px PJS;padding:26px 38px;border-radius:34px 34px 8px 34px}
.pc{position:absolute;left:80px;right:80px;border-radius:32px;padding:34px 40px;display:flex;gap:32px;align-items:center}
.pc i{font:800 64px PJS;font-style:normal;width:58px;flex:none;opacity:.9}
.pc b{display:block;font:800 42px PJS;letter-spacing:-.025em;margin-bottom:6px} .pc span{font:500 29px/1.4 Inter}
.res{position:absolute;left:80px;right:80px;top:985px;font:800 42px/1.35 PJS;letter-spacing:-.02em}
.res u{text-decoration:none;border-bottom:8px solid}
.ba{position:absolute;left:80px;right:80px}
.ba .o{font:500 31px/1.35 Inter;color:#6b7280;text-decoration:line-through;text-decoration-color:#9ca3af;margin-bottom:12px}
.ba .n{font:700 36px/1.35 PJS;letter-spacing:-.015em;color:#3b1690;background:#f6f3ff;border-left:10px solid #6f3ce0;border-radius:8px 24px 24px 8px;padding:24px 30px}
.lb{font:700 23px PJS;color:#6f3ce0;margin-bottom:10px}
.nt{position:absolute;left:80px;width:500px;display:flex;gap:20px;align-items:flex-start;font:500 31px/1.4 Inter;color:#374151}
.nt i{color:#6f3ce0;font-size:38px;flex:none;margin-top:2px}
.dk{background:#3b1690;color:#fff}
"""
page(f'{OUT}/01/slide-01.html',1080,1350,c1,frame(1,4,'Arrasta →','''
<div class="abs" style="left:80px;top:210px"><span class="tag">Para criadores</span></div>
<h1 class="h pj" style="top:290px">Sua frase da bio explica <em>ou só enfeita?</em></h1>
<div class="prof"><div class="av">M</div><div><b>Mari</b><span>✨ sonhadora · café · um dia de cada vez ✨</span></div></div>
<div class="ask">Legal. Mas você faz o quê?</div>
<div class="demo" style="left:80px;top:1190px;color:#6b5aa6">Perfil fictício, só demonstração.</div>'''),'lav')
page(f'{OUT}/01/slide-02.html',1080,1350,c1,frame(2,4,'Salva a fórmula','''
<h1 class="h pj" style="top:200px;font-size:82px">Uma frase, <em>três partes</em></h1>
<div class="pc" style="top:345px;background:#6f3ce0;color:#fff"><i>1</i><div><b>O que você faz</b><span>Sem cargo difícil. Fala como falaria pra uma amiga.</span></div></div>
<div class="pc" style="top:545px;background:#fce7f3;color:#9d174d"><i>2</i><div><b>Pra quem</b><span>Quem lê precisa pensar “opa, sou eu”.</span></div></div>
<div class="pc" style="top:745px;background:#261254;color:#fff"><i>3</i><div><b>O que tem de novo, e quando</b><span>Vídeo toda terça, dica todo dia, live na sexta.</span></div></div>
<div class="res"><u style="border-color:#6f3ce0">Receitas rápidas</u> <u style="border-color:#f9a8d4">pra quem chega tarde do trabalho.</u> <u style="border-color:#261254">Vídeo novo toda terça.</u></div>'''),'white')
page(f'{OUT}/01/slide-03.html',1080,1350,c1,frame(3,4,'Falta 1 →','''
<h1 class="h pj" style="top:200px;font-size:82px">Antes e <em>depois</em></h1>
<div class="ba" style="top:350px"><div class="lb">Viagem</div><div class="o">Apaixonada por viajar 🌎</div><div class="n">Roteiros baratos pra quem viaja só no feriado. Um destino por semana.</div></div>
<div class="ba" style="top:635px"><div class="lb">Maquiagem</div><div class="o">Make é vida 💄</div><div class="n">Maquiagem de 10 minutos pra quem sai cedo. Tutorial toda segunda.</div></div>
<div class="ba" style="top:920px"><div class="lb">Estudos</div><div class="o">Estudante | concurseiro | foco</div><div class="n">Minha rotina de estudo pra concurso, sem romantizar. Resumo todo domingo.</div></div>
<div class="demo" style="left:80px;top:1205px;color:#6b7280">Exemplos fictícios, só demonstração.</div>'''),'white')
page(f'{OUT}/01/slide-04.html',1080,1350,c1,frame(4,4,'Grátis pra começar',f'''
<h1 class="h pj" style="top:200px;font-size:82px">Escreveu? <em>Usa nos dois lugares.</em></h1>
<div class="nt" style="top:480px"><i>{CHECK}</i><div>Na bio do Instagram</div></div>
<div class="nt" style="top:560px"><i>{CHECK}</i><div>No topo da sua página de links, embaixo do nome</div></div>
<div class="nt" style="top:710px;width:490px"><div>Quem toca no link lê a mesma coisa e sabe que chegou no lugar certo.</div></div>
<div class="abs" style="left:80px;top:1010px"><span class="ctab dk" style="font-size:28px;padding:24px 32px">Crie a sua em linkland.me {ARROW}</span></div>
{phone('criadora2',340,'right:85px;top:410px;transform:rotate(3deg)')}
<div class="demo" style="right:80px;top:1172px;width:360px;text-align:center;color:#6b5aa6;font-size:21px">Lia Martins é fictícia, só demonstração. Visual do Premium.</div>'''),'lav')

# ===== 02 · Gamers · "Pré-live" (carrossel 2, gamer) · formato novo: tela de "a live já vai começar"
c2 = COMMON + """
body{background:radial-gradient(700px 600px at 95% 5%,rgba(164,18,143,.5),transparent 65%),radial-gradient(800px 700px at 0% 70%,rgba(90,18,214,.5),transparent 65%),radial-gradient(600px 500px at 70% 100%,rgba(0,120,143,.4),transparent 65%),#080420;color:#fff}
.pager{background:rgba(255,255,255,.08);color:#3dff9e;border:2px solid rgba(61,255,158,.4);font-family:Ox}
.h{font:800 80px/1.04 Ox} .h em{font-style:normal;color:#3dff9e}
.foot{color:#3dff9e;font-family:Ox} .demo{color:#aaa3d2}
.scr{position:absolute;left:80px;right:80px;top:190px;height:470px;border:2px solid #3dff9e;background:rgba(8,4,32,.65);text-align:center;padding-top:62px;clip-path:polygon(26px 0,100% 0,100% calc(100% - 26px),calc(100% - 26px) 100%,0 100%,0 26px)}
.scr small{font:700 34px Ox;letter-spacing:.06em;color:#c9c2ea}
.scr b{display:block;font:800 250px/1.1 Ox;color:#3dff9e;text-shadow:0 0 50px rgba(61,255,158,.45)}
.chat{position:absolute;left:80px;right:80px;top:960px}
.m{font:500 32px/1.3 Inter;background:rgba(255,255,255,.08);border-radius:14px;padding:18px 26px;margin-bottom:14px;width:fit-content}
.m b{font:700 32px Ox;margin-right:14px}
.f{display:flex;gap:20px;align-items:flex-start;margin-bottom:32px}
.f .k{width:52px;height:52px;flex:none;border:2px solid #3dff9e;color:#3dff9e;display:grid;place-items:center;font-size:28px}
.f b{display:block;font:700 34px/1.2 Ox} .f span{display:block;font:500 26px/1.4 Inter;color:#d3cdf0;margin-top:5px}
"""
page(f'{OUT}/02/slide-01.html',1080,1350,c2,frame(1,2,'Arrasta →','''<div class="grain"></div>
<div class="scr"><small>A live começa em</small><b>05:00</b></div>
<h1 class="h" style="top:710px">Antes do “ao vivo”, <em>confere sua bio.</em></h1>
<div class="chat"><div class="m"><b style="color:#ff7ad9">duda_gg</b>que dia tem live?</div><div class="m"><b style="color:#7fd8ff">rafa.exe</b>passa o link do Discord</div><div class="m"><b style="color:#ffd84d">nino77</b>qual teu ID pra jogar junto?</div></div>
<div class="demo" style="right:80px;top:1190px;font-size:22px">Chat fictício, só demonstração.</div>''','negativo'))
its=[('Link da live no topo','É o primeiro botão que a pessoa vê.'),
('Dias e horário na frase','“Ter e qui, 20h” já responde metade do chat.'),
('Convite do Discord','O pessoal acha o servidor sem te pedir.'),
('IDs com botão de copiar','Quem quer jogar junto copia e te adiciona.'),
('Teste no celular','Abre a página e toca em cada botão.')]
page(f'{OUT}/02/slide-02.html',1080,1350,c2,frame(2,2,'linkland.me/gamer',f'''<div class="grain"></div>
<h1 class="h" style="top:190px;font-size:76px">Checklist <em>pré-live</em></h1>
<div class="abs" style="left:80px;top:350px;width:530px">{''.join(f'<div class="f"><div class="k">{CHECK}</div><div><b>{t}</b><span>{s}</span></div></div>' for t,s in its)}</div>
{phone('gamer-cozy',340,'right:70px;top:350px;transform:rotate(3deg)')}
<div class="demo" style="right:70px;top:1115px;width:350px;text-align:center">Perfil fictício, só demonstração. Tema Cozy, do plano Gamer.</div>
<div class="sub" style="top:1160px;color:#3dff9e;font:700 30px/1.4 Ox;width:560px">Os 5 itens cabem no plano grátis.</div>''','negativo','Monte a sua grátis'))

# ===== 03 · Pequenos negócios · "QR Code fora do Instagram" (carrossel 2, rosa)
c3 = COMMON + """
body{background:#ffe6f1;color:#111827} body.white{background:#fff}
.pager{background:#fff;color:#be185d;border:2px solid #f9c6dd} .foot{color:#be185d} h1 em{color:#be185d} .tag{background:#fff;color:#be185d}
.table{position:absolute;left:0;right:0;top:1090px;bottom:0;background:#f7bfd8}
.sign{position:absolute;left:300px;top:575px;width:480px;height:575px;background:#fff;border-radius:28px;padding:40px 54px;text-align:center;box-shadow:0 30px 60px rgba(157,23,77,.2)}
.sign b{display:block;font:800 40px/1.12 PJS;letter-spacing:-.025em;color:#261254;margin-bottom:28px}
.sign .q{width:310px;margin:0 auto 24px} .sign span{font:600 27px/1.35 Inter;color:#4b5563}
.base{position:absolute;left:250px;top:1140px;width:580px;height:40px;border-radius:12px;background:#e58bb3}
.g{position:absolute;left:80px;right:80px;top:385px;display:grid;grid-template-columns:1fr 1fr;gap:22px}
.c{background:#ffeef5;border-radius:28px;padding:28px 30px;height:196px} .c b{display:block;font:800 36px PJS;letter-spacing:-.025em;color:#9d174d;margin-bottom:8px} .c span{font:500 27px/1.38 Inter;color:#374151}
.tip{position:absolute;left:80px;right:80px;top:1062px;background:#261254;color:#fff;border-radius:28px;padding:28px 34px;font:500 28px/1.42 Inter} .tip b{color:#f9a8d4}
"""
page(f'{OUT}/03/slide-01.html',1080,1350,c3,frame(1,2,'Arrasta →',f'''<div class="table"></div>
<div class="abs" style="left:80px;top:200px"><span class="tag">Pequenos negócios</span></div>
<h1 class="h pj" style="top:275px;font-size:86px">O cliente tá na sua frente. <em>E o seu link?</em></h1>
<div class="base"></div><div class="sign"><b>Cardápio<br>e WhatsApp</b><div class="q">{QR}</div><span>Aponte a câmera do celular</span></div>
<div class="demo" style="left:80px;right:80px;text-align:center;top:1205px;color:#831843">Plaquinha de exemplo. Este QR abre linkland.me.</div>'''))
cs=[('Balcão','Enquanto a pessoa espera ou paga.'),('Embalagem','O pedido chega e o contato vai junto.'),('Vitrine','Tá fechado? Dá pra ver tudo mesmo assim.'),('Mesa','Cardápio sem precisar chamar ninguém.'),('Cartão de visita','Um QR no lugar de cinco endereços.'),('Etiqueta ou tag','Medidas, trocas e como cuidar da peça.')]
page(f'{OUT}/03/slide-02.html',1080,1350,c3,frame(2,2,'Salva pra lembrar',f'''
<h1 class="h pj" style="top:190px;font-size:76px">6 lugares pra colar o <em>QR Code da sua página</em></h1>
<div class="g">{''.join(f'<div class="c"><b>{t}</b><span>{s}</span></div>' for t,s in cs)}</div>
<div class="tip"><b>Antes de imprimir:</b> teste com dois celulares. Na LinkLand, o QR Code da página vem no plano Premium.</div>'''),'white')

# ===== 04 · Geral · "Faxina da bio" (único, escuro) · linha do tempo por minuto
c4 = COMMON + """
body{background:radial-gradient(900px 800px at 85% 10%,#4a259a 0%,rgba(74,37,154,0) 60%),#261254;color:#fff}
.foot{color:#d9ccff} .h em{color:#b69cff}
.tl{position:absolute;left:80px;right:80px;top:440px}
.r{display:flex;gap:34px;position:relative;height:152px}
.r .t{width:104px;height:104px;flex:none;border-radius:50%;background:#6f3ce0;display:grid;place-items:center;text-align:center;font:800 46px/1 PJS;z-index:1}
.r:not(:last-child):before{content:"";position:absolute;left:49px;top:100px;height:56px;width:6px;background:#6f3ce0}
.r b{display:block;font:800 38px/1.2 PJS;letter-spacing:-.02em} .r span{display:block;font:500 28px/1.4 Inter;color:#d9ccff;margin-top:6px}
.r:last-child .t{background:#fff;color:#3b1690}
"""
rs=[('Abra como visita','No celular, pelo link do seu perfil.'),('Toque em cada botão','Link quebrado: conserta ou apaga.'),('Tire o que venceu','Promoção antiga, evento que passou, agenda velha.'),('Releia nome, foto e frase','Ainda é isso que você faz hoje?'),('Escolha o destaque do mês','E sobe ele pro topo da página.')]
page(f'{OUT}/04/post.html',1080,1350,c4,frame(1,1,'Salva pra todo começo de mês',f'''
<h1 class="h pj" style="top:200px;font-size:94px">Faxina na bio <em>em 5 minutos</em></h1>
<div class="tl">{''.join(f'<div class="r"><div class="t">{i}’</div><div><b>{t}</b><span>{s}</span></div></div>' for i,(t,s) in enumerate(rs,1))}</div>''','negativo'))

# ===== 05 · Criadores e negócios · "Visita x clique" (único, roxo) · formato novo: matriz 2x2
c5 = COMMON + """
body{background:#6f3ce0;color:#fff} .foot{color:#ece6ff} h1 em{color:#d9ccff}
.mx{position:absolute;left:150px;right:80px;top:500px;display:grid;grid-template-columns:1fr 1fr;gap:20px}
.x{border-radius:30px;padding:32px 30px;height:300px;background:#fff;color:#111827} .x b{display:block;font:800 38px/1.12 PJS;letter-spacing:-.025em;color:#3b1690;margin-bottom:14px} .x span{font:500 27px/1.4 Inter;color:#374151}
.x.d{background:#261254} .x.d b{color:#fff} .x.d span{color:#d9ccff}
.ax{position:absolute;font:700 27px PJS;color:#fff;text-align:center}
.vy{writing-mode:vertical-rl;transform:rotate(180deg);left:88px;height:300px}
"""
page(f'{OUT}/05/post.html',1080,1350,c5,frame(1,1,'Salva pra olhar no fim do mês','''
<h1 class="h pj" style="top:190px;font-size:86px">Visita e clique: <em>o que seus números contam</em></h1>
<div class="ax" style="left:150px;width:415px;top:445px">Poucos cliques</div><div class="ax" style="left:585px;width:415px;top:445px">Muitos cliques</div>
<div class="ax vy" style="top:500px">Muitas visitas</div><div class="ax vy" style="top:820px">Poucas visitas</div>
<div class="mx">
<div class="x"><b>Chegam, mas não escolhem</b><span>Reveja o texto dos botões e deixe menos opções no topo.</span></div>
<div class="x d"><b>Tá funcionando</b><span>Não mexe no que está no topo. Atualiza só o que venceu.</span></div>
<div class="x"><b>Quase ninguém chegou</b><span>Primeiro divulgue o link. Depois você mexe na página.</span></div>
<div class="x d"><b>Página boa, falta gente</b><span>Leve o link pra mais lugares: stories, WhatsApp, e-mail.</span></div>
</div>
<div class="sub" style="top:1150px;font-size:27px;right:80px;color:#fff">É um ponto de partida, não uma regra. Na LinkLand você vê as visitas e os cliques de cada botão.</div>''','mono-branco'))
print('ok')
