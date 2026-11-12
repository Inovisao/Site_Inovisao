# INOVISÃO — Front-end

Site institucional e acadêmico do INOVISÃO, laboratório de Visão Computacional e Inteligência Artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, MS.

Esta primeira etapa implementa a área inicial do site: uma seção hero em tela cheia com navegação fixa que muda de aparência conforme a rolagem, uma seção institucional abaixo, além das rotas `People` e `Projects` como páginas provisórias.

## Tecnologias

- [Astro](https://astro.build) — framework principal, renderização de páginas e componentes estáticos
- [React](https://react.dev) — usado apenas no componente de navegação, que exige estado/interação real (observação de rolagem, menu mobile e seletor de idioma)
- TypeScript
- [Tailwind CSS v4](https://tailwindcss.com) (configuração CSS-first via `@theme`, ver `src/styles/global.css`)
- [Motion](https://motion.dev) (`motion/react`) — animação do painel do menu mobile

O back-end (Strapi + PostgreSQL) vive em `../backend` e ainda não está integrado ao front-end (ver seção [Integração futura com o Strapi](#integração-futura-com-o-strapi)).

## Requisitos

- Node.js `>= 22.12.0`
- npm

## Instalação

```sh
npm install
```

## Desenvolvimento

```sh
npm run dev
```

Abre o servidor local em `http://localhost:4321`.

## Build de produção

```sh
npm run build
npm run preview   # opcional: pré-visualiza o build gerado
```

## Verificação de tipos

```sh
npm run astro check
```

## Estrutura de pastas

```text
public/
  images/
    languages/
      bandeira_brasil.png     # bandeira usada para trocar PARA português
      bandeira_eua.png        # bandeira usada para trocar PARA inglês

src/
  assets/
    images/
      fundo.png              # imagem provisória do hero (ver abaixo)
  components/
    navigation/
      Navigation.tsx          # único componente React: header fixo, estado transparente/sólido, menu mobile, seletor de idioma
    sections/
      HeroSection.astro       # seção hero em tela cheia — única responsável por renderizar fundo.png
      AboutSection.astro      # seção "Sobre o INOVISÃO", compartilhada pelas duas versões de idioma
      PlaceholderSection.astro # conteúdo temporário de People/Projects, compartilhado pelas duas versões de idioma
  config/
    navigation.ts             # monta os itens do menu traduzidos + detecção de rota ativa
  i18n/
    config.ts                 # tipo Locale e idioma padrão
    routes.ts                 # mapa central de rotas por idioma + função para achar a página equivalente
    translations.ts           # dicionário de textos, tipado (Translations)
    utils.ts                  # getLocaleFromPath (idioma a partir da URL) e getTranslations
  layouts/
    BaseLayout.astro          # <html>/<head>/<body> comuns a todas as páginas (fundo branco global, lang e hreflang dinâmicos)
  pages/
    index.astro                # Home em inglês (/)
    people.astro                # People (/people)
    projects.astro              # Projects (/projects)
    pt-br/
      index.astro                # Home em português (/pt-br)
      integrantes.astro          # Integrantes (/pt-br/integrantes)
      projetos.astro             # Projetos (/pt-br/projetos)
  styles/
    global.css                 # import do Tailwind + tema (@theme) + utilitário de altura do hero
```

## Comportamento do hero e da navegação

- `fundo.png` é renderizada **somente** dentro de `HeroSection.astro`. O `body` e o layout global (`BaseLayout.astro`) têm fundo branco; não há imagem nem cor de fundo aplicada fora do hero.
- O hero usa a classe utilitária `.hero-min-h` (definida em `global.css`), que aplica `min-height: 100svh` com fallback automático para `100vh` em navegadores sem suporte à unidade `svh`.
- A imagem rola normalmente junto com a página (sem `background-attachment: fixed`) e sai naturalmente de tela ao descer.
- Abaixo do hero, a Home tem uma seção `#sobre` com fundo branco e texto escuro, criada apenas para demonstrar a rolagem — o conteúdo real virá do Strapi.

### Navegação dinâmica (`Navigation.tsx`)

Há **uma única barra de navegação**, fixa no topo (`position: fixed`), que muda de aparência com base na posição do hero:

- Uma sentinela invisível (`#hero-sentinel`) é posicionada no final do `HeroSection.astro`.
- `Navigation.tsx` observa essa sentinela com `IntersectionObserver` (com `rootMargin` igual à altura real do header, medida via `ref`, sem valores fixos de scroll). Enquanto o hero ainda estiver atrás do header, a navegação fica transparente com texto branco; assim que o hero passa, ela alterna para fundo branco com texto azul-escuro — nos dois sentidos, sem salto de layout.
- Em páginas sem hero (`People`, `Projects`), a navegação sempre usa o estado sólido, pois o componente recebe `hasHero={false}`.
- O mesmo componente controla o menu mobile (único estado de abrir/fechar da navegação).

**Rota ativa e sublinhado animado**: a função `isActiveRoute` (em `src/config/navigation.ts`) centraliza a detecção do item ativo a partir de `Astro.url.pathname`, normalizando barra final e usando correspondência exata para a Home de cada idioma (`/` em inglês, `/pt-br` em português) e correspondência por prefixo para as demais rotas (ex.: `/projects/algum-projeto` mantém `Projects` ativo). Cada link tem um sublinhado via pseudo-elemento `::after` animado com `transform: scaleX()`: fica sempre visível no item ativo e aparece/desaparece suavemente em `hover`/`focus-visible` nos demais. A cor usa `currentColor`, então acompanha automaticamente o texto branco (sobre o hero) ou escuro (sobre o conteúdo).

## Substituindo a imagem provisória do hero

`src/assets/images/fundo.png` é um placeholder azul temporário. Para trocá-lo pela fotografia oficial do laboratório, basta substituir o arquivo mantendo o mesmo nome e caminho — o import em `src/components/sections/HeroSection.astro` não precisa ser alterado. Caso prefira usar outro nome de arquivo, atualize o `import fundoImage from ...` nesse mesmo componente.

## Rotas atuais

| Inglês (padrão) | Português (`/pt-br`)      | Página                                            | Status                                    |
| ---------------- | -------------------------- | -------------------------------------------------- | ------------------------------------------ |
| `/`               | `/pt-br`                   | `pages/index.astro` / `pages/pt-br/index.astro`     | Hero + navegação dinâmica + seção "Sobre"  |
| `/people`         | `/pt-br/integrantes`       | `pages/people.astro` / `pages/pt-br/integrantes.astro` | Placeholder — conteúdo real virá do Strapi |
| `/projects`       | `/pt-br/projetos`          | `pages/projects.astro` / `pages/pt-br/projetos.astro`  | Placeholder — conteúdo real virá do Strapi |

## Internacionalização (i18n)

O site tem dois idiomas: **inglês** (padrão, sem prefixo) e **português do Brasil** (prefixo `/pt-br`, com slugs traduzidos). Não é usada a configuração nativa de i18n do Astro: como as rotas em português têm *slugs* diferentes dos ingleses (`/people` → `/pt-br/integrantes`, não `/pt-br/people`), foi implementado um mapa de rotas próprio, tipado, em `src/i18n/`.

- **Idioma atual**: `getLocaleFromPath` (`src/i18n/utils.ts`) deriva o idioma exclusivamente da URL (`/pt-br` ou `/pt-br/...` → `pt-BR`; qualquer outra rota → `en`). Não depende de estado em memória, então funciona após reload, URL digitada diretamente, e os botões voltar/avançar do navegador.
- **Mapa de rotas**: `ROUTES` (`src/i18n/routes.ts`) centraliza a URL de cada página nos dois idiomas. `getEquivalentPath(currentPath, targetLocale)` identifica a página atual e retorna sua URL no idioma de destino — é isso que faz a troca de idioma preservar a página em que o usuário está, em vez de sempre voltar para a Home.
- **Traduções**: `translations` (`src/i18n/translations.ts`) é um dicionário tipado (`Translations`) com uma entrada por idioma; como o tipo é o mesmo para as duas chaves de `Record<Locale, Translations>`, o TypeScript aponta qualquer texto faltando em um dos idiomas. `getTranslations(locale)` devolve o objeto de textos correspondente.
- **Navegação traduzida**: `getNavItems(locale)` (`src/config/navigation.ts`) monta a lista de links (rótulo + rota) a partir de `ROUTES` e `translations` — é a única fonte consumida pelos menus desktop e mobile dentro de `Navigation.tsx`. `isActiveRoute` foi generalizada para reconhecer a Home de cada idioma (`/` e `/pt-br`) com correspondência exata.
- **Bandeira de troca de idioma**: dentro de `Navigation.tsx`, `LanguageSwitchLink` é um link real (`<a href={...}>`, não `onClick`) apontando para a página equivalente no outro idioma — funciona com JavaScript ainda carregando, nova aba e indexação por buscadores. Mostra sempre a bandeira do idioma de **destino** (nunca as duas ao mesmo tempo): em inglês, a bandeira do Brasil (vai para português); em português, a bandeira dos EUA (vai para inglês). O mesmo componente é reaproveitado no desktop e no menu mobile, com contêiner e imagem de tamanho fixo idêntico nos dois locais, evitando qualquer salto de layout ao trocar de idioma.
- **Atributo `lang`**: `BaseLayout.astro` define `<html lang={locale}>` (`en` ou `pt-BR`) a partir de `getLocaleFromPath`.
- **SEO**: cada página gera `<link rel="alternate" hreflang="...">` para as versões em inglês, português e `x-default` (apontando para o inglês), a partir do `pageKey` passado ao `BaseLayout`. Os caminhos são relativos porque `astro.config.mjs` ainda não define `site` (domínio de produção); ao configurá-lo, esses links podem virar URLs absolutas.
- **Como adicionar uma tradução/texto novo**: adicione a chave em `Translations` (`i18n/translations.ts`) e preencha o valor nas duas entradas (`en` e `pt-BR`) — o TypeScript avisa se faltar alguma.
- **Como adicionar uma página nova nos dois idiomas**: registre a chave em `PageKey` e as duas rotas em `ROUTES` (`i18n/routes.ts`); crie o arquivo em `pages/` (inglês) e em `pages/pt-br/` (português), reaproveitando um componente de seção compartilhado quando o conteúdo for parecido (ver `AboutSection.astro`/`PlaceholderSection.astro`).
- **Como testar as duas versões**: rode `npm run dev` e acesse `/` (inglês) e `/pt-br` (português); clique na bandeira em cada uma para confirmar que abre a página equivalente, e não a Home.
- **Preferência de idioma**: não há redirecionamento automático por idioma do navegador nem uso de `localStorage`/cookies — o idioma é definido apenas pela URL, evitando flash de conteúdo incorreto e mantendo a renderização estática simples.
- **Strapi**: os conteúdos dinâmicos futuros (Integrantes, Projetos, Publicações) precisarão de suporte a idioma no Strapi (o plugin de i18n do Strapi permite localizar entradas de conteúdo). Isso ainda não foi configurado — nesta etapa, todo o texto do front-end vem de `i18n/translations.ts`.

## Integração futura com o Strapi

Nesta etapa não há integração com o Strapi: as páginas `People` e `Projects` contêm apenas título e um aviso de "em construção", sem dados simulados.

A arquitetura já deixa espaço para essa evolução:

- `src/config/navigation.ts` centraliza as rotas do menu, facilitando adicionar novas seções alimentadas por conteúdo dinâmico.
- Cada página (`people.astro`, `projects.astro`) já é um ponto isolado onde chamadas ao Strapi (via `fetch` para a API REST/GraphQL) poderão ser adicionadas futuramente, sem afetar o layout ou a navegação.
- Nenhuma credencial, token ou URL do Strapi está exposta no código — quando a integração for feita, use variáveis de ambiente (`.env`, não versionado) para a URL da API.

## Kit de movimento

Animações prontas para qualquer página, sem escrever animação nova. Os valores (durações, curva, distâncias) vêm de `src/lib/motion.ts`.

**Em arquivos `.astro`** — basta o atributo ou a classe (`src/styles/motion.css`, comportamento em `src/scripts/motionKit.ts`):

| Uso | O que faz |
| --- | --- |
| `data-reveal="up\|down\|left\|right\|scale\|blur\|fade"` | o elemento entra quando aparece na tela |
| `data-reveal-group="up"` | os filhos diretos entram em sequência |
| `data-split="words"` | o texto entra palavra por palavra (só texto puro) |
| `data-magnetic="0.2"` | o elemento é puxado na direção do ponteiro |
| `data-spotlight` | luz que segue o ponteiro dentro do cartão |
| `data-tilt="6"` | inclinação 3D conforme o ponteiro |
| `.ui-shiny` `.ui-marquee` `.ui-float` `.ui-underline` `.ui-press` `.ui-equalizer` | utilitários de brilho, faixa deslizante, flutuação, sublinhado, toque e "tocando agora" |

**Em ilhas React** — os mesmos efeitos como componentes, em `src/components/motion`:

```tsx
import { Reveal, RevealGroup, RevealItem, TextReveal, Magnetic, SpotlightCard, TiltCard, Marquee, ShinyText } from '../motion';
```

Regras do kit: sem JS nada fica escondido; com "reduzir movimento" o conteúdo aparece no lugar; os efeitos de ponteiro não rodam em telas de toque. Não use `data-reveal` em um elemento que já é animado por outro script (como as seções da página do Hemerson): os dois disputariam a opacidade.
