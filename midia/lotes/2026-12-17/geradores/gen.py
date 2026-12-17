# Lote semanal LinkLand 17/12/2026: 5 posts 1080x1350 (HTML + Playwright).
# Base: Geradores/pacote-conteudo_2026-12-12 (base.py, gen_posts.py). Rode: python3 gen.py && node render.js
import sys; sys.path.insert(0, '/tmp/w')
from base import *
OUT = '/tmp/w/html'
ARROW = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
LOCK = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0"/></svg>'

COMMON = """
.pager{position:absolute;top:78px;right:80px;font:700 24px PJS;padding:10px 20px;border-radius:99px}
.foot{position:absolute;left:80px;right:80px;bottom:64px;display:flex;justify-content:space-between;align-items:center;font:600 26px PJS}
.h{position:absolute;left:80px;right:80px;font-size:92px}
.sub{position:absolute;left:80px;font:500 31px/1.42 Inter}
.demo{font:500 21px Inter}
.tag{display:inline-block;font:700 24px PJS;padding:10px 20px;border-radius:99px}
"""

def frame(theme, n, tot, foot_r, body, logo_kind=None):
    lk = logo_kind or ('cor' if theme in ('light', 'white', 'lav', 'peach') else 'negativo')
    pg = f'<div class="pager">{n}/{tot}</div>' if tot > 1 else ''
    return f'{logo(lk,50,"position:absolute;left:80px;top:74px")}{pg}{body}<div class="foot"><span>linkland.me</span><span>{foot_r}</span></div>'

# ============================================ 01 · Criadores · "Uma marca abriu sua bio" (carrossel 3, claro)
c1 = COMMON + """
body.white{background:#fff;color:#111827} body.lav{background:#f6f3ff;color:#111827} body.pur{background:#6f3ce0;color:#fff}
.white .pager,.lav .pager{background:#f6f3ff;color:#6f3ce0;border:2px solid #e7defd}
.pur .pager{background:rgba(255,255,255,.12);color:#fff;border:2px solid rgba(255,255,255,.2)}
.white .foot,.lav .foot{color:#6f3ce0} .pur .foot{color:#ece6ff}
h1 em{color:#6f3ce0} .pur h1 em{color:#d9ccff}
.tag{background:#fce7f3;color:#be185d}
.clock{position:absolute;right:80px;top:560px;width:300px;height:300px;border-radius:50%;background:#f6f3ff;border:3px solid #e7defd;display:grid;place-items:center;text-align:center}
.clock b{display:block;font:800 120px/1 PJS;color:#6f3ce0;letter-spacing:-0.04em}
.clock span{font:600 26px Inter;color:#4b5563}
.q{position:absolute;left:80px;width:560px;font:600 32px/1.35 Inter;color:#3b1690;background:#f6f3ff;border-radius:26px;padding:26px 30px}
.chk{display:flex;gap:24px;align-items:flex-start;margin-bottom:44px}
.chk .n{width:76px;height:76px;flex:none;border-radius:22px;background:#6f3ce0;color:#fff;font:800 38px PJS;display:grid;place-items:center}
.chk b{display:block;font:800 38px PJS;letter-spacing:-0.025em;margin-bottom:8px}
.chk span{font:500 27px/1.4 Inter;color:#4b5563}
.ctab{display:inline-flex;gap:14px;align-items:center;background:#fff;color:#3b1690;font:800 30px PJS;padding:24px 38px;border-radius:99px}
.blk{display:flex;gap:16px;align-items:center;font:600 30px Inter;margin-bottom:22px;color:#fff}
.blk i{width:52px;height:52px;border-radius:16px;background:rgba(255,255,255,.16);display:grid;place-items:center;font-size:26px;font-style:normal;color:#3dff9e}
"""
b = frame('white', 1, 3, 'Arrasta →', f'''
<div style="position:absolute;left:80px;top:220px"><span class="tag">Para criadores</span></div>
<h1 class="h pj" style="top:300px">Uma marca abriu sua bio. <em>Ela acha como falar com você?</em></h1>
<div class="q" style="top:700px">“Adorei o perfil… mas cadê o contato?”</div>
<div class="q" style="top:870px">“Tem portfólio? Trabalhos anteriores?”</div>
<div class="q" style="top:1040px">“Ela fala sobre o quê, mesmo?”</div>
<div class="clock" style="top:800px"><div><b>3</b><span>dúvidas que<br>travam o contato</span></div></div>''')
page(f'{OUT}/01/slide-01.html', 1080, 1350, c1, b, 'white')

b = frame('lav', 2, 3, 'Salva pra revisar', f'''
<h1 class="h pj" style="top:200px;font-size:78px">O que precisa estar <em>à vista</em></h1>
<div style="position:absolute;left:80px;width:560px;top:420px">
<div class="chk"><div class="n">1</div><div><b>Quem é você</b><span>Foto, nome e uma frase sobre o que você cria.</span></div></div>
<div class="chk"><div class="n">2</div><div><b>Seu melhor trabalho</b><span>Portfólio, mídia kit ou o post que mais deu certo.</span></div></div>
<div class="chk"><div class="n">3</div><div><b>Como falar com você</b><span>Um botão de e-mail com nome claro, tipo “Parcerias”.</span></div></div>
<div class="chk"><div class="n">4</div><div><b>Onde mais te achar</b><span>Suas redes juntas, com os ícones.</span></div></div>
</div>
{phone('criadora', 330, 'right:70px;top:420px;transform:rotate(3deg)')}
<div class="demo" style="position:absolute;right:70px;top:1150px;width:340px;text-align:center;color:#6b5aa6">Joana Cria é fictícia,<br>só demonstração.</div>''')
page(f'{OUT}/01/slide-02.html', 1080, 1350, c1, b, 'lav')

b = frame('pur', 3, 3, 'Grátis pra começar', f'''
<h1 class="h pj" style="top:210px;font-size:84px">Tudo isso cabe <em>num link só.</em></h1>
<div class="sub" style="top:440px;width:900px;color:#ece6ff">Na LinkLand, já no plano grátis:</div>
<div style="position:absolute;left:80px;top:540px">
<div class="blk"><i>{CHECK}</i>Botão de e-mail para contato</div>
<div class="blk"><i>{CHECK}</i>Links para portfólio e mídia kit</div>
<div class="blk"><i>{CHECK}</i>Suas redes com ícone</div>
<div class="blk"><i>{CHECK}</i>WhatsApp com mensagem pronta</div>
</div>
<div class="sub" style="top:900px;width:900px;color:#ece6ff">Mudou o portfólio? Troca o link, salva, e já está no ar.</div>
<div style="position:absolute;left:80px;top:1060px"><span class="ctab">Crie sua página em linkland.me {ARROW}</span></div>''')
page(f'{OUT}/01/slide-03.html', 1080, 1350, c1, b, 'pur')

# ============================================ 02 · Gamers · "Ficha do jogador" (único, gamer) · formato novo
c2 = COMMON + """
body{background:radial-gradient(700px 600px at 95% 5%,rgba(164,18,143,.5),transparent 65%),radial-gradient(800px 700px at 0% 70%,rgba(90,18,214,.5),transparent 65%),radial-gradient(600px 500px at 70% 100%,rgba(0,120,143,.4),transparent 65%),#080420;color:#fff}
.h{top:180px;font:800 76px/1.02 Ox;letter-spacing:-0.01em} .h em{font-style:normal;color:#3dff9e}
.sub{top:360px;color:#c9c2ea;font-size:28px}
.sheet{position:absolute;left:80px;width:600px;top:450px;border:2px solid rgba(61,255,158,.5);background:rgba(8,4,32,.6);padding:24px 26px;clip-path:polygon(22px 0,100% 0,100% calc(100% - 22px),calc(100% - 22px) 100%,0 100%,0 22px)}
.sheet .tt{font:700 22px Ox;letter-spacing:.18em;color:#3dff9e;margin-bottom:14px}
.f{display:flex;gap:16px;align-items:flex-start;padding:16px 0;border-top:1px dashed rgba(255,255,255,.16)}
.f .k{width:44px;height:44px;flex:none;border:2px solid #3dff9e;color:#3dff9e;display:grid;place-items:center;font-size:24px}
.f b{display:block;font:700 30px Ox;letter-spacing:.01em}
.f span{display:block;font:500 22px/1.35 Inter;color:#c9c2ea;margin-top:4px}
.f .pl{display:inline-block;font:700 17px Ox;letter-spacing:.08em;padding:4px 10px;margin-left:10px;vertical-align:middle;border:1px solid #b69cff;color:#b69cff}
.f .fr{border-color:#3dff9e;color:#3dff9e}
.foot{color:#3dff9e;font-family:Ox}
.demo{position:absolute;color:#8f87bd}
"""
fields = [('Nick e IDs', 'Steam, PSN, Riot, Discord… cada um com botão de copiar.', 'GRÁTIS'),
          ('Main e elo', 'Seus mais jogados com capa, elo e horas.', 'GRÁTIS · ATÉ 3'),
          ('Nível da página', 'XP por visita e clique. Mostrar é opcional.', 'GRÁTIS'),
          ('Conquistas', 'Campeonatos, recordes e títulos em destaque.', 'PLANO GAMER'),
          ('Live e squad', 'Player da Twitch ou YouTube e widget do Discord.', 'PLANO GAMER')]
ff = ''.join(f'<div class="f"><div class="k">{CHECK}</div><div><b>{t}<span class="pl{" fr" if p.startswith("GR") else ""}">{p}</span></b><span>{s}</span></div></div>' for t, s, p in fields)
b = frame('gamer', 1, 1, 'linkland.me/gamer', f'''<div class="grain"></div>
<h1 class="h">Sua bio é sua <em>ficha de jogador.</em></h1>
<div class="sub">Tá preenchida ou tá no modo convidado?</div>
<div class="sheet"><div class="tt">FICHA DO JOGADOR · 5 CAMPOS</div>{ff}</div>
{phone('gamer-arcade', 300, 'right:62px;top:470px;transform:rotate(4deg)')}
<div class="demo" style="right:62px;top:1150px;width:320px;text-align:center">Perfil fictício,<br>só demonstração.</div>''', 'negativo')
b = b.replace('<span>linkland.me</span>', '<span>Monte a sua grátis</span>')
page(f'{OUT}/02/post.html', 1080, 1350, c2, b)

# ============================================ 03 · Pequenos negócios · "Horário de fim de ano" (carrossel 3, pêssego)
c3 = COMMON + """
body.peach{background:#ffe3d8;color:#111827} body.white{background:#fff;color:#111827} body.deep{background:#261254;color:#fff}
.peach .pager,.white .pager{background:#fff;color:#d9481f;border:2px solid #fbc9b5}
.deep .pager{background:rgba(255,255,255,.1);color:#ffb59a;border:2px solid rgba(255,255,255,.18)}
.peach .foot,.white .foot{color:#d9481f} .deep .foot{color:#d9ccff}
.peach h1 em,.white h1 em{color:#d9481f} .deep h1 em{color:#ffb59a}
.tag{background:#fff;color:#d9481f}
.cal{position:absolute;left:80px;right:80px;top:760px;display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.day{background:#fff;border-radius:26px;padding:40px 18px;text-align:center;box-shadow:0 14px 30px rgba(217,72,31,.12)}
.day small{display:block;font:700 22px PJS;color:#d9481f;letter-spacing:.06em}
.day b{display:block;font:800 96px/1.1 PJS;letter-spacing:-0.03em;color:#111827}
.day span{display:block;font:600 22px Inter;color:#4b5563;margin-top:4px}
.day.x{background:#d9481f} .day.x small,.day.x b,.day.x span{color:#fff}
.it{display:flex;gap:24px;align-items:flex-start;margin-bottom:40px}
.it .n{width:76px;height:76px;flex:none;border-radius:22px;background:#d9481f;color:#fff;font:800 38px PJS;display:grid;place-items:center}
.it b{display:block;font:800 38px PJS;letter-spacing:-0.025em;margin-bottom:8px}
.it span{font:500 27px/1.4 Inter;color:#4b5563}
.it q{display:inline-block;margin-top:10px;font:600 25px Inter;background:#fff7f3;border:2px solid #fbc9b5;color:#b33a16;padding:8px 16px;border-radius:14px;quotes:none}
.ctab{display:inline-flex;gap:14px;align-items:center;background:#fff;color:#3b1690;font:800 30px PJS;padding:24px 38px;border-radius:99px}
.mock{position:absolute;left:80px;right:80px;top:720px;background:#fff7f3;border-radius:34px;padding:30px}
.mb{background:#fff;border:2px solid #fbc9b5;color:#3b1690;border-radius:20px;height:84px;display:grid;place-items:center;font:700 29px Inter;margin-bottom:16px}
.mb.hi{background:#d9481f;border-color:#d9481f;color:#fff}
.md{font:500 20px Inter;color:#9a4a2c;text-align:center}
"""
b = frame('peach', 1, 3, 'Arrasta →', f'''
<div style="position:absolute;left:80px;top:220px"><span class="tag">Pequenos negócios</span></div>
<h1 class="h pj" style="top:300px;font-size:86px">Seu horário de fim de ano <em>tá na bio?</em></h1>
<div class="sub" style="top:540px;width:880px;color:#4b5563">Senão, o cliente vai perguntar no direct. Um por um.</div>
<div class="cal">
<div class="day"><small>DEZ</small><b>23</b><span>até 20h</span></div>
<div class="day x"><small>DEZ</small><b>24</b><span>até 14h</span></div>
<div class="day x"><small>DEZ</small><b>25</b><span>fechado</span></div>
<div class="day"><small>DEZ</small><b>26</b><span>normal</span></div>
</div>
<div class="demo" style="position:absolute;left:80px;top:1120px;color:#9a4a2c">Horários de exemplo, só demonstração.</div>''')
page(f'{OUT}/03/slide-01.html', 1080, 1350, c3, b, 'peach')

b = frame('white', 2, 3, 'Salva pra lembrar', f'''
<h1 class="h pj" style="top:200px;font-size:78px">4 avisos pra deixar <em>no topo</em></h1>
<div style="position:absolute;left:80px;right:80px;top:410px">
<div class="it"><div class="n">1</div><div><b>Horário das festas</b><span>Dias com horário especial e dias fechado.</span><br><q>“24/12 até 14h · 25/12 fechado”</q></div></div>
<div class="it"><div class="n">2</div><div><b>Prazo de encomenda</b><span>Até quando dá pra pedir para o Natal e o Ano-Novo.</span></div></div>
<div class="it"><div class="n">3</div><div><b>Férias coletivas</b><span>De quando a quando, e quando volta.</span></div></div>
<div class="it"><div class="n">4</div><div><b>Como pedir</b><span>O botão do WhatsApp logo embaixo do aviso.</span></div></div>
</div>''')
page(f'{OUT}/03/slide-02.html', 1080, 1350, c3, b, 'white')

b = frame('deep', 3, 3, 'Grátis pra começar', f'''
<h1 class="h pj" style="top:220px;font-size:84px">Muda em 1 minuto. <em>Volta em 1 minuto.</em></h1>
<div class="sub" style="top:480px;width:880px;color:#d9ccff">Na LinkLand você escreve o aviso no texto de um botão, arrasta ele pro topo e salva: já está no ar.</div>
<div class="sub" style="top:610px;width:880px;color:#fff">Passou janeiro? Apaga o aviso e pronto.</div>
<div class="mock"><div class="mb hi">🎄 24/12 até 14h · 25/12 fechado</div><div class="mb">Encomendas de Natal até 20/12</div><div class="mb">Pedir pelo WhatsApp</div><div class="md">Exemplo fictício, só demonstração.</div></div>
<div style="position:absolute;left:80px;top:1130px"><span class="ctab">Crie sua página em linkland.me {ARROW}</span></div>''')
page(f'{OUT}/03/slide-03.html', 1080, 1350, c3, b, 'deep')

# ============================================ 04 · Geral · "Link na bio sem tecniquês" (carrossel 2, escuro)
c4 = COMMON + """
body{background:radial-gradient(900px 800px at 80% 20%,#4a259a 0%,rgba(74,37,154,0) 60%),#261254;color:#fff}
.pager{background:rgba(255,255,255,.1);color:#d9ccff;border:2px solid rgba(255,255,255,.18)}
.foot{color:#d9ccff}
.h em{color:#b69cff}
.tag{background:rgba(255,255,255,.12);color:#f9a8d4}
.words{position:absolute;left:80px;right:80px;top:760px;display:flex;flex-wrap:wrap;gap:18px}
.w{font:800 46px PJS;letter-spacing:-0.02em;padding:18px 28px;border-radius:99px;border:2px solid rgba(182,156,255,.4);color:#fff}
.w.on{background:#fff;color:#3b1690;border-color:#fff}
.gl{position:absolute;left:80px;right:80px;top:300px}
.g{padding:24px 0;border-top:1px solid rgba(255,255,255,.14)}
.g b{display:block;font:800 38px PJS;letter-spacing:-0.02em;color:#fff}
.g span{display:block;font:500 27px/1.4 Inter;color:#d9ccff;margin-top:6px}
"""
b = frame('dark', 1, 2, 'Arrasta →', f'''
<div style="position:absolute;left:80px;top:220px"><span class="tag">Sem tecniquês</span></div>
<h1 class="h pj" style="top:300px;font-size:88px">6 palavras que todo mundo usa <em>e ninguém explica.</em></h1>
<div class="words"><span class="w on">Link na bio</span><span class="w">Página de links</span><span class="w">Bloco</span><span class="w">Template</span><span class="w">Visita</span><span class="w">Clique</span></div>
<div class="sub" style="top:1080px;color:#d9ccff">Arrasta que a gente traduz.</div>''')
page(f'{OUT}/04/slide-01.html', 1080, 1350, c4, b, 'dark')

gl = [('Link na bio', 'O endereço no seu perfil que leva a pessoa pra fora do Instagram.'),
      ('Página de links', 'Uma página que junta tudo atrás desse endereço: redes, WhatsApp, site.'),
      ('Bloco', 'Cada pedaço da página: um botão, suas redes, o WhatsApp.'),
      ('Template', 'O visual pronto. Troca o template e a página toda muda de cara.'),
      ('Visita', 'Alguém abriu sua página.'),
      ('Clique', 'Alguém tocou num botão. Na LinkLand você vê quantas visitas e cliques teve.')]
gg = ''.join(f'<div class="g"><b>{t}</b><span>{s}</span></div>' for t, s in gl)
b = frame('dark', 2, 2, 'Salva e manda pra alguém', f'''
<h1 class="h pj" style="top:190px;font-size:72px">Agora <em>sim:</em></h1>
<div class="gl">{gg}</div>''')
page(f'{OUT}/04/slide-02.html', 1080, 1350, c4, b, 'dark')

# ============================================ 05 · Gamers · oferta "Plano Gamer" (único, gamer)
c5 = COMMON + """
body{background:radial-gradient(700px 600px at 0% 0%,rgba(90,18,214,.55),transparent 65%),radial-gradient(800px 700px at 100% 60%,rgba(164,18,143,.45),transparent 65%),radial-gradient(600px 500px at 30% 100%,rgba(0,120,143,.4),transparent 65%),#080420;color:#fff}
.h{top:180px;font:800 80px/1.02 Ox;letter-spacing:-0.01em} .h em{font-style:normal;color:#3dff9e}
.ul{position:absolute;left:80px;width:560px;top:440px}
.u{display:flex;gap:16px;align-items:center;font:600 29px/1.3 Inter;margin-bottom:22px;color:#eeeaff}
.u i{width:46px;height:46px;flex:none;border:2px solid #3dff9e;color:#3dff9e;display:grid;place-items:center;font-size:22px;font-style:normal}
.price{position:absolute;left:80px;right:80px;top:1070px;border:2px solid #3dff9e;background:rgba(61,255,158,.08);padding:24px 30px;clip-path:polygon(18px 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%,0 18px)}
.price b{font:800 52px Ox;color:#3dff9e}
.price span{font:600 27px Inter;color:#fff}
.price small{display:block;font:500 23px Inter;color:#c9c2ea;margin-top:8px}
.foot{color:#3dff9e;font-family:Ox}
.demo{position:absolute;color:#8f87bd}
"""
ups = ['5 temas: HUD, Esports, Cozy, Terminal e Quest', 'Até 24 jogos por bloco', 'Conquistas em destaque',
       'Player da Twitch e do YouTube', 'Widget do Discord', '30 blocos e sem o “Criado por LinkLand”']
uu = ''.join(f'<div class="u"><i>{CHECK}</i>{u}</div>' for u in ups)
b = frame('gamer', 1, 1, 'linkland.me/gamer', f'''<div class="grain"></div>
<h1 class="h">O que o <em>plano Gamer</em> destrava</h1>
<div class="ul">{uu}</div>
{phone('gamer-hud', 300, 'right:62px;top:420px;transform:rotate(4deg)')}
<div class="demo" style="right:62px;top:1010px;width:320px;text-align:center;font-size:20px">Tema HUD · perfil fictício</div>
<div class="price"><b>R$0,99</b> <span>no 1º mês com o cupom DESCONTO</span><small>Depois, R$9,90/mês. Cancele quando quiser.</small></div>''', 'negativo')
b = b.replace('<span>linkland.me</span>', '<span>Assine em</span>')
page(f'{OUT}/05/post.html', 1080, 1350, c5, b)
print('ok')
