## Objetivo

Trocar a identidade atual (verde-limão sobre verde-escuro) por uma paleta clínica em teal, com tema claro como padrão e opção de tema escuro.

## Paleta

| Papel | Claro | Escuro |
|---|---|---|
| Fundo | `#f7fbfb` | `#061417` |
| Superfície / card | `#ffffff` e `#e2f1f0` | `#0b2a2f` |
| Acento (primário) | `#0f8a86` | `#1fb6a6` |
| Acento escuro / texto forte | `#0b4f56` | `#e6f6f3` |
| Texto | `#0b2b2e` | `#e6f6f3` |
| Texto fraco | `#5b7b7d` | `#8fb0ae` |
| Borda | `#d3e6e4` | `#12383d` |
| Erro | `#c0392b` | `#ff8080` |

Regra: acento teal usado com moderação (números de KPI, barras do gráfico, botão primário, chips ativos); o resto em neutros frios claros para leitura clínica.

## O que muda

1. **`src/styles.css`**
   - Reescrever o bloco "Painel de Agendamentos": as variáveis `--bg`, `--card`, `--borda`, `--texto`, `--acento` etc. passam a ter valores claros no `:root` e valores escuros dentro de `.dark`.
   - Ajustar sombras (mais suaves no claro), o gradiente radial do `body` (halo teal discreto) e os estados `hover`/`ativo` para contraste adequado em fundo claro.
   - Alinhar também os tokens shadcn (`--background`, `--primary`, `--ring`, etc.) à mesma paleta, para que componentes shadcn combinem.
   - Tipografia: manter a stack de sistema; apenas reforçar pesos e espaçamento onde o contraste muda.

2. **Alternância de tema**
   - Pequeno provedor de tema (classe `.dark` no `<html>`, preferência salva no `localStorage`, com fallback para a preferência do sistema).
   - Botão de sol/lua na `topbar` do dashboard e na tela de login.

3. **Ajustes pontuais de componente**
   - `src/routes/_authenticated/dashboard.tsx`, `src/routes/index.tsx`, `src/components/PainelGoogle.tsx`, `src/components/PainelUnidades.tsx`: revisar apenas casos de cor fixa/contraste (ex.: texto sobre botão de acento, pílulas de status), sem mexer em lógica.

## Fora de escopo

Nenhuma mudança em sincronização, autenticação, banco ou regras de unidade — apenas apresentação.

## Detalhes técnicos

Tailwind v4: tokens em `src/styles.css`, variante escura via `@custom-variant dark` já existente. Sem `tailwind.config.js`. Cores em oklch nos tokens shadcn; o bloco legado do painel pode manter hex.