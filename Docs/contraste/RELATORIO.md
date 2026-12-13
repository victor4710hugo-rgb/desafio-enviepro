# Auditoria de contraste — Issue #7 (modo claro)

Data: 2026-12-12 · Critério: WCAG 2.1 — Contraste mínimo (1.4.3), razão ≥ 4,5:1 para texto normal.

## Método

1. Cada par texto/fundo dos design tokens foi avaliado com a fórmula oficial de
   luminância relativa WCAG (mesmo cálculo utilizado pelo WebAIM).
2. Para cada par foi gerado um print do **WebAIM Contrast Checker**
   (`webaim.org/resources/contrastchecker`) com as cores do token, comprovando
   a razão e o selo **WCAG AA: Pass** — um arquivo PNG por par nesta pasta.
3. Fundos translúcidos do tema escuro (chips de status, cartão de login) foram
   compostos sobre a cor base antes da medição (ex.: `rose-bg` = `rgba(242,149,139,.16)`
   sobre o modal `#26211E` → `#47342F`).

## Resultado geral

**23 pares avaliados · 23 aprovados (AA) · 0 falhas**

Menor razão encontrada: **4,64:1** (texto branco sobre o Rosé Principal `#B25968`
do botão "Entrar" do login — texto normal, passa no AA; AAA exigiria 7:1).

## Tema claro

| Par texto/fundo | Cores | Razão | AA | Print WebAIM |
|---|---|---|---|---|
| Texto principal sobre modal | `#2E2A26` / `#FFFDFB` | 14,03:1 | Pass | `claro-texto-sobre-modal.png` |
| Texto principal sobre fundo | `#2E2A26` / `#F7EFE9` | 12,52:1 | Pass | `claro-texto-sobre-fundo.png` |
| Texto secundário sobre modal | `#4F4A44` / `#FFFDFB` | 8,64:1 | Pass | `claro-texto-muted-modal.png` |
| Texto subtítle (placeholder) sobre modal | `#6B655E` / `#FFFDFB` | 5,67:1 | Pass | `claro-texto-subtle-modal.png` |
| Botão primário | `#FFFFFF` / `#6B665F` | 5,69:1 | Pass | `claro-botao-primario.png` |
| Alerta (rose) | `#A63F36` / `#F8E3E0` | 5,04:1 | Pass | `claro-alerta-rose.png` |
| Sucesso (sage) | `#2F6A4B` / `#DCEEE3` | 5,29:1 | Pass | `claro-sucesso-sage.png` |
| Atenção (champagne) | `#6E4900` / `#FBEBC8` | 6,81:1 | Pass | `claro-atencao-champagne.png` |
| Informação (mauve) | `#4B3F54` / `#E6DFEA` | 7,53:1 | Pass | `claro-info-mauve.png` |
| Login — texto sobre fundo | `#452228` / `#FCF2F4` | 12,66:1 | Pass | `claro-login-texto.png` |
| Login — botão Entrar | `#FFFFFF` / `#B25968` | 4,64:1 | Pass | `claro-login-botao.png` |
| Login — subtítulo sobre cartão | `#5E3F45` / `#FFFFFF` | 9,24:1 | Pass | `claro-login-subtitulo.png` |

## Tema escuro

| Par texto/fundo | Cores | Razão | AA | Print WebAIM |
|---|---|---|---|---|
| Texto principal sobre modal | `#F4F0EB` / `#26211E` | 14,04:1 | Pass | `escuro-texto-sobre-modal.png` |
| Texto secundário sobre modal | `#BFB7AE` / `#26211E` | 8,04:1 | Pass | `escuro-texto-muted-modal.png` |
| Texto subtítle (placeholder) sobre modal | `#9A9189` / `#26211E` | 5,15:1 | Pass | `escuro-texto-subtle-modal.png` |
| Botão primário | `#221E1B` / `#E9DDD0` | 12,38:1 | Pass | `escuro-botao-primario.png` |
| Alerta (rose) | `#F2958B` / `#47342F`* | 5,25:1 | Pass | `escuro-alerta-rose.png` |
| Sucesso (sage) | `#86CBA5` / `#353C34`* | 6,01:1 | Pass | `escuro-sucesso-sage.png` |
| Atenção (champagne) | `#F3D08B` / `#473D2E`* | 7,19:1 | Pass | `escuro-atencao-champagne.png` |
| Informação (mauve) | `#DDBCCF` / `#423638`* | 6,70:1 | Pass | `escuro-info-mauve.png` |
| Login — texto sobre fundo | `#F6ECEE` / `#221418` | 15,37:1 | Pass | `escuro-login-texto.png` |
| Login — botão Entrar | `#FFFFFF` / `#B25968` | 4,64:1 | Pass | `escuro-login-botao.png` |
| Login — subtítulo sobre cartão | `#D8BCC2` / `#34272A`* | 8,09:1 | Pass | `escuro-login-subtitulo.png` |

\* Fundo translúcido composto sobre a cor base do tema escuro (modal `#26211E`,
fundo do login `#221418`), conforme método item 3.

## Referências

- WCAG 2.1 — Critério de Sucesso 1.4.3 (Contrast Minimum): texto normal ≥ 4,5:1;
  texto grande ≥ 3:1.
- WebAIM — Contrast Checker: https://webaim.org/resources/contrastchecker/
- Fórmula de luminância relativa: https://www.w3.org/WAI/GL/wiki/Relative_luminance
