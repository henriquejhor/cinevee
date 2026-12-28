# CineVee Design System

## Design Direction

Nome conceitual:

Cinematic Aurora

A interface do CineVee deve ser escura, cinematográfica, moderna e minimalista.

A estética deve transmitir descoberta e imersão sem parecer uma plataforma tradicional de streaming.

O CineVee NÃO deve parecer um clone da Netflix.

O princípio visual central é:

"O conteúdo é o protagonista; a interface existe para valorizá-lo."

Os pôsteres e backdrops dos filmes e séries devem fornecer a maior parte das cores da experiência.

A interface deve permanecer predominantemente neutra.

## Visual Personality

A interface deve transmitir:

- cinema;
- descoberta;
- simplicidade;
- tecnologia;
- sofisticação;
- leveza;
- personalidade.

Evitar aparência de:

- dashboard SaaS;
- painel administrativo;
- catálogo congestionado;
- clone de serviço de streaming;
- interface excessivamente futurista;
- neon exagerado.

## Mobile First

O CineVee deve ser projetado primeiro para telas aproximadamente entre:

360px e 430px.

Desktop é uma expansão da experiência mobile, não uma interface completamente diferente.

A principal plataforma de utilização é mobile.

As ações mais importantes devem funcionar confortavelmente com uma mão.

Todo elemento interativo relevante deve possuir área de toque mínima de:

48px x 48px.

Nenhuma funcionalidade essencial pode depender exclusivamente de hover.

Hover pode ser utilizado apenas como melhoria em dispositivos desktop.

## DaisyUI

Priorizar tokens semânticos do DaisyUI.

Exemplos:

- bg-base-100
- bg-base-200
- bg-base-300
- text-base-content
- text-base-content/60
- border-base-300
- primary
- primary-content
- secondary
- accent

Evitar espalhar valores de cor hardcoded pelos componentes.

Se algum valor customizado for realmente necessário, mantê-lo centralizado e fácil de substituir.

O tema dark stock do DaisyUI é sobrescrito por tokens próprios do CineVee ("Cinematic Aurora"), todos centralizados em `:root` no `src/styles/global.css` (base azul-escura, violeta refinado em primary, raios `--radius-*`). Componentes continuam usando apenas as classes semânticas acima.

## Color Philosophy

A base da aplicação deve ser escura e neutra.

A UI não deve competir com os pôsteres.

Evitar:

- vermelho dominante;
- dezenas de cores de interface;
- gradientes fortes em todos os elementos;
- bordas neon;
- botões multicoloridos.

Pode existir um glow ou efeito aurora extremamente sutil em pontos específicos, principalmente no Hero e em telas de recomendação.

O efeito deve parecer atmosférico, não decorativo.

## Posters

Pôsteres são os principais elementos visuais do CineVee.

Proporção padrão:

2:3

No mobile, cards de pôster podem ter aproximadamente:

135px a 150px de largura.

O pôster deve ocupar a maior parte do card.

Informações abaixo do pôster devem ser simples:

- título;
- ano;
- nota.

Não colocar informações demais nos cards da Home.

Sinopse, elenco, duração e outras informações pertencem às páginas de detalhes.

Evitar border-radius exageradamente alto nos pôsteres.

## Content Carousels

No mobile, listas de conteúdo devem utilizar scroll horizontal natural.

Preferir:

- flex;
- overflow-x-auto;
- scroll-snap;
- gap.

Evitar bibliotecas de carousel enquanto CSS nativo for suficiente.

O layout deve permitir que uma pequena parte do próximo card apareça na lateral, indicando naturalmente que existe mais conteúdo.

No mobile, não depender de setas.

No desktop, controles discretos podem ser utilizados caso melhorem a experiência.

## Floating Dock

A navegação principal do CineVee será uma dock flutuante inferior.

A inspiração conceitual é a Astro Dev Toolbar, mas o componente deve ter identidade própria.

A dock deve permanecer SEMPRE visível.

Isso vale para:

- mobile;
- tablet;
- desktop.

Destinos principais:

- Início (`/catalogo` — o catálogo aberto; a Landing `/` é a página de apresentação)
- Buscar (`/buscar`)
- Descobrir (`/descobrir`)
- Perfil (`/perfil`)

Estrutura conceitual:

Início | Buscar | Descobrir | Perfil

A lista pessoal continua acessível pelo Perfil; a dock mantém exatamente quatro itens.

O item atualmente ativo deve possuir maior destaque e pode mostrar ícone + texto.

Os demais podem permanecer apenas com ícone.

A dock deve ser compacta.

Ela deve utilizar:

- superfície semitransparente;
- backdrop blur discreto;
- border sutil;
- shadow suave;
- cantos arredondados;
- transições rápidas.

Não exagerar no glassmorphism.

A dock deve respeitar:

env(safe-area-inset-bottom)

Exemplo conceitual de posicionamento:

bottom: calc(1rem + env(safe-area-inset-bottom))

As páginas devem possuir padding inferior suficiente para evitar que conteúdos fiquem escondidos atrás da dock.

## Navigation Behaviour

A navegação deve permanecer consistente em todo o produto.

Não substituir a Floating Dock por navbar tradicional no desktop.

O estado ativo pode expandir discretamente.

Transições devem durar aproximadamente:

200ms a 300ms.

Evitar alterações bruscas de largura que causem layout shift visual desagradável.

O AppHeader reforça a mesma IA:

- logo `CINEVEE` → `/catalogo`;
- atalho discreto "Apresentação" → `/` (coluna esquerda no mobile,
  entre a marca e a conta no desktop, alvo de toque ≥ 48px);
- sino de notificações e conta à direita.

## Home

A Home aberta do produto é o catálogo, em `/catalogo`.

A Landing Page de apresentação fica em `/`.

### Catálogo (`/catalogo`)

Deve priorizar:

1. identidade do CineVee;
2. CTA "Descobrir para mim";
3. descoberta de conteúdos;
4. navegação.

Estrutura:

- Header (com atalho "Apresentação");
- Hero enxuto (sem kicker);
- Em alta;
- Novidades nos streamings;
- Muito bem avaliados;
- Filmes populares;
- Séries populares;
- Seção social oculta (preenchida no browser);
- Floating Dock.

O Header deve ser simples.

Não adicionar menu hambúrguer ou várias ações sem necessidade.

### Landing (`/`)

Mensagem principal:

"Não procure o que assistir. Descubra."

Deve conter, nesta ordem:

- dobra: título, subtítulo anti-scroll-infinito, CTA duplo
  ("Descobrir para mim" primário; "Explorar o catálogo" secundário
  destacado, sem exigir conta) e composição de pôsteres reais do TMDB;
- "Como o CineVee escolhe por você" (fluxo real em 4 passos);
- "Em alta agora" (fileira real, com atalho para o catálogo);
- "Organize e compartilhe";
- fechamento com os mesmos CTAs;
- rodapé com atribuição TMDB.

Regras:

- SSR com Cache-Control curto (mesmo cache de 30min do catálogo);
- pôsteres reais, sem mocks;
- entrada dos pôsteres respeita `prefers-reduced-motion`;
- nenhuma rota pública exige login (`/`, `/catalogo`, `/buscar`,
  `/descobrir`, `/titulo/*`).

## Hero

Hero do catálogo (`/catalogo`):

Mensagem principal:

"O que vamos assistir hoje?"

Mensagem secundária sugerida:

"Encontre filmes e séries que combinam com seu momento."

CTA:

"Descobrir para mim"

Hero da Landing (`/`):

Mensagem principal:

"Não procure o que assistir. Descubra."

Composição: título de alto impacto, subtítulo, CTA duplo e
pôsteres reais do TMDB em leque, com entrada escalonada.

Para ambos:

O Hero deve ter bastante espaço negativo.

Não utilizar banners gigantes tradicionais de streaming.

Pode existir uma aurora/glow muito discreta no fundo.

No mobile, parte da próxima seção deve ficar perceptível para sugerir que existe conteúdo abaixo.

## Questionnaire Experience

O questionário futuro deve parecer uma experiência guiada, não um formulário.

Uma pergunta deve dominar a tela por vez.

Exemplo:

Pergunta 2 de 5

Como você quer se sentir hoje?

[ Quero algo divertido ]
[ Quero sentir tensão ]
[ Quero me emocionar ]
[ Quero algo que me faça pensar ]

[ Tanto faz ]

A interface deve possuir:

- progresso;
- animações discretas;
- opções grandes;
- poucas distrações;
- respostas persistidas imediatamente.

A Floating Dock pode permanecer visível, mas mais discreta durante o questionário.

## Recommendation Experience

Os resultados não devem parecer apenas uma grade de quatro cards iguais.

A melhor recomendação deve receber maior destaque.

Estrutura conceitual:

Recomendação principal

+ aproximadamente três alternativas.

A principal recomendação deverá futuramente exibir uma explicação curta:

"Por que combina com você?"

Essa explicação é um dos diferenciais do produto.

## Refinement

Depois de receber uma recomendação, o usuário poderá futuramente refiná-la sem refazer todo o questionário.

Exemplos:

- Mais recente
- Mais curto
- Mais leve
- Mais intenso
- Mais bem avaliado
- Menos conhecido

Esses controles devem utilizar chips simples e facilmente tocáveis.

## Depth

Utilizar profundidade de forma discreta.

Preferir:

- border border-base-300;
- diferenças entre bg-base-100 e bg-base-200;
- shadow suave;
- backdrop blur apenas onde fizer sentido.

Evitar sombras fortes em todos os elementos.

## Borders

Bordas devem ser sutis.

Não envolver todos os componentes em caixas.

Cards podem depender mais de espaçamento e contraste entre superfícies do que de bordas explícitas.

## Typography

Tipografia deve ser clara e moderna.

Duas faces com papéis distintos, carregadas via CDN com `preconnect` e `display=swap`:

- Plus Jakarta Sans — display: títulos, headlines e marca (`font-display`).
- Inter — leitura: corpo, controles, metadados e notas.

Pesos utilizados: 400, 500, 600 e 700 apenas.

`font-extrabold` resolve para 700 — nenhum peso adicional é carregado.

Números em metadados e notas usam `font-variant-numeric: tabular-nums`.

Fallbacks com métricas casadas (via `size-adjust`/`ascent-override`) evitam CLS no swap das fontes.

Headlines podem ter peso alto, mas não devem ocupar a tela inteira.

Textos secundários devem possuir contraste reduzido utilizando tokens como:

text-base-content/60

ou equivalente.

Evitar excesso de tamanhos diferentes de texto.

## Motion

Animações devem possuir função clara e seguir o modo de uso da superfície.

Curvas e durações ficam centralizadas em tokens (`src/styles/global.css`):

- `--ease-out-quint` — chegadas e elevação de card;
- `--ease-out-expo` — expansão de rótulos, revelações e morphs de estado;
- `--ease-tactile` — pressão e feedback de controle;
- `--dur-press` (120ms), `--dur-fast` (150ms), `--dur-base` (220ms), `--dur-slow` (280ms).

Toda transição utilitária usa `--default-transition-timing-function: var(--ease-tactile)`.

### Dois regimes de motion

1. **Landing Page (`/` — apresentação narrativa):**
   - Permite coreografia narrativa ligada ao progresso da rolagem (sem sequestrar ou travar o scroll nativo), profundidade espacial em perspectiva e demonstrações interativas com pôsteres reais do TMDB como protagonistas.
   - Entrada escalonada do Hero roda uma única vez no carregamento (interruptível, nunca bloqueia cliques).
   - Loops de `requestAnimationFrame` (ex.: parallax do cursor e progresso de scroll) pausam automaticamente fora da viewport (`IntersectionObserver`) e quando a aba está oculta (`document.visibilityState`).
   - Sempre 60fps em GPU (`transform`, `opacity` e `clip-path` leve), sem bounce caricato e sem neon excessivo.
2. **App / Catálogo (`/catalogo`, `/descobrir`, etc. — operação):**
   - Motion operacional rápido, interruptível e tátil (**150–280ms**), nunca atrasando leitura nem uso recorrente.
   - Stagger de listas operacionais limitado aos primeiros itens visíveis (20–30ms por item, teto <200ms).
   - Zero scroll-hijacking e zero revelações que escondam conteúdo crítico acima da dobra.

### Regras universais

Pressão tátil unificada (CSS puro, sem libs):

- superfícies grandes (card, opção do questionário): `scale(0.98)`;
- controles (botão, chip, item da dock): `scale(0.97)`.

Hover e parallax de cursor só em `@media (hover: hover) and (pointer: fine)`.

Utilizar principalmente:

- `transform` e `opacity` (com `clip-path` leve quando comunicar revelação);
- nunca animar `width`, `height`, `top`, `left`, `margin` ou `box-shadow` por frame;
- nunca `transition: all` — sempre listar propriedades exatas;
- nunca dirigir `transform` de filhos via variável CSS herdada do pai em animações contínuas (escrever `transform` diretamente no elemento);
- evitar bounce exagerado, elementos flutuando constantemente e glows pulsantes.

### Progresso progressivo e acessibilidade

- Todo conteúdo é renderizado 100% visível no estado padrão SSR (sem `opacity: 0` preso se o JS falhar).
- Em `prefers-reduced-motion: reduce` ou `html[data-motion="reduced"]` (toggle no `AppHeader`): estado final imediatamente visível, sem deslocamentos de scroll, parallax, shimmer ou tilt; transições de estado/opacidade discretas que ajudam a compreensão são preservadas.
- **`/descobrir`:** barra de progresso fluida (`--ease-out-expo`), cards `[data-option]` com destaque violeta no selecionado, estado de curadoria da IA com shimmer Cinematic Aurora e revelação escalonada (~55ms) nas recomendações (com animação isolada apenas no card substituído durante um `replacement`).
- **Tema Claro Editorial (`html[data-theme="cinevee-light"]`):** variação quente em marfim (`#f4f0e8`, nunca branco puro), grafite profundo (`#17151f`) e violeta denso (`#5e3fd4`) mantendo contraste WCAG AA — incluindo capa `.cinevee-profile-cover`, estrelas de avaliação e anéis de pôster adaptados em todas as telas de descoberta e perfil.
- **Abas do Perfil (`ProfileTabs`):** indicador ativo com `transition:name="profile-tab-indicator"` deslizando via `ClientRouter` entre Visão geral, Sobre, Minha Lista, Assistidos e Avaliações.

## Accessibility

Requisitos mínimos:

- touch target de pelo menos 48x48px;
- foco visível;
- contraste adequado;
- labels acessíveis;
- elementos semânticos;
- navegação possível por teclado;
- ícones decorativos com aria-hidden;
- ícones interativos com nomes acessíveis;
- suporte a prefers-reduced-motion;
- safe areas em dispositivos móveis.

## Design Anti-Patterns

Evitar:

- clone da Netflix;
- visual de dashboard;
- excesso de glassmorphism;
- neon exagerado;
- gradiente em todo componente;
- muitas cores;
- sombras fortes;
- bordas em todo lugar;
- muitos badges;
- excesso de informações nos posters;
- desktop-first;
- hover como única forma de descobrir funcionalidade;
- grandes blocos de texto;
- animações que atrasam a experiência.

## Design Principle

Sempre que houver dúvida entre adicionar um elemento visual ou deixar mais espaço para o conteúdo:

prefira o conteúdo.