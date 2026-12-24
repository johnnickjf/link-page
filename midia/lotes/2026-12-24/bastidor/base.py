import os
A = '/tmp/w/a'
IMG = '/tmp/w/img'

FONTS = ''
for w in (400, 500, 600, 700, 800):
    for s in ('normal', 'italic'):
        FONTS += f"@font-face{{font-family:PJS;font-weight:{w};font-style:{s};src:url(file://{A}/plus-jakarta-sans-latin-{w}-{s}.woff2)}}\n"
for w in (400, 500, 600, 700, 800):
    FONTS += f"@font-face{{font-family:Ox;font-weight:{w};src:url(file://{A}/oxanium-latin-{w}-normal.woff2)}}\n"
for w in (500, 700):
    FONTS += f"@font-face{{font-family:Mono;font-weight:{w};src:url(file://{A}/jetbrains-mono-latin-{w}-normal.woff2)}}\n"

BASE = FONTS + """
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,sans-serif;position:relative;overflow:hidden;-webkit-font-smoothing:antialiased}
.pj{font-family:PJS;letter-spacing:-0.035em;line-height:1.02;font-weight:800}
em{font-style:italic;font-weight:800}
.abs{position:absolute}
.phone{position:absolute;background:#17112b;padding:2.2%;border-radius:15%/7%;box-shadow:0 0 0 2px #2b2147 inset}
.phone img{display:block;width:100%;border-radius:12.5%/5.8%}
.phone .isl{position:absolute;top:3.2%;left:50%;transform:translateX(-50%);width:28%;height:2.6%;background:#17112b;border-radius:99px}
.grain{position:absolute;inset:0;opacity:.07;pointer-events:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
"""

def logo(kind='cor', h=52, style=''):
    return f'<img src="file://{IMG}/linkland-logo_{kind}.svg" style="height:{h}px;{style}">'

def phone(tela, w, style=''):
    return f'<div class="phone" style="width:{w}px;{style}"><img src="file://{IMG}/tela_{tela}.png"><div class="isl"></div></div>'

def page(path, w, h, css, body, cls=''):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    doc = f'<!doctype html><html><head><meta charset="utf-8"><style>{BASE}html,body{{width:{w}px;height:{h}px}}{css}</style></head><body class="{cls}">{body}</body></html>'
    open(path, 'w').write(doc)
