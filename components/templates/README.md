# Templates da página pública

Um template é **só identidade**: classes, cabeçalho e CSS. A estrutura (redes,
blocos, assinatura, WhatsApp) vem do `TemplateShell.vue`, e a lógica de tema
(`page.theme` virando variáveis CSS) do `useTemplateLayout`.

## Criar um template

1. Copie um template parecido e troque o `rootClass`, o cabeçalho e o CSS.
2. Registre em `TemplateRenderer.vue`.
3. Registre em `link-land/src/page/services/template_service.py` (é o catálogo,
   e é dele que sai o plano que libera o template).
4. Adicione o id em `TEMPLATES` de `e2e/fixtures.ts` para ganhar screenshots.

## Contrato de variáveis

Definidas no root do template; o `theme` do usuário sobrescreve por cima.

| Variável | Para quê |
|---|---|
| `--lp-accent` / `--lp-accent-fg` | destaque (hover, foco, glow, aba selecionada) e o texto em cima dele |
| `--lp-text` | título e textos principais |
| `--lp-muted` | bio e textos secundários |
| `--lp-link-bg` / `--lp-link-fg` | fundo e texto dos botões |
| `--lp-link-border` | borda dos botões |
| `--lp-link-radius` | raio dos botões |
| `--lp-link-shadow` | sombra dos botões no hover |
| `--lp-link-justify` / `--lp-link-text-align` | alinhamento (vem do `theme`) |
| `--lp-social-fg` | ícones de redes (vem do `theme`; senão `--lp-muted`) |

Componente novo de bloco consome essas variáveis, sempre com fallback. Assim
funciona em todos os templates, inclusive nos futuros, sem saber qual é.

## Foto, fundos prontos e botões do topo

Um template novo precisa funcionar com tudo isto. Os testes em `e2e/looks.spec.ts` conferem.

- **Foto:** o `<img>` (ou a inicial) leva a classe `lp-avatar`. Moldura em volta leva `lp-avatar-frame`,
  cantos decorativos `lp-avatar-corners`. `theme.avatar_shape` (`circle`, `square`, `cover`) é aplicado
  no `assets/css/main.css`; sem ele, o formato do template fica como está. A capa é do `TemplateShell`.
- **Fundos prontos:** `theme.background_type = 'preset'` + `background_preset`. O `TemplateShell` desenha
  o fundo e troca `--lp-text`, `--lp-muted` e botões translúcidos por cores que leem bem em cima dele
  (`useTemplateLayout`). Decoração de fundo do template some com `.lp-has-bg`.
- **Topo:** deixe os primeiros 56 px livres. É onde ficam Convidar e Compartilhar na página publicada.

### Criar um fundo

1. Metadados e cores de texto em `utils/backgrounds.ts`; desenho em `utils/backgroundArt.ts` (CSS/SVG) ou
   `utils/backgroundPainters.ts` (canvas, só para os animados).
2. Mesmo id em `link-land/src/page/services/background_service.py`, que decide o plano.

### Criar uma combinação

Uma linha em `utils/kits.ts`, sempre com um fundo do Free. Rode `npx playwright test looks`: ele recusa
combinação sem contraste em qualquer um dos temas.
