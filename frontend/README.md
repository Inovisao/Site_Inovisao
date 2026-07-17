# INOVISÃO — Front-end

Site institucional e acadêmico do INOVISÃO, laboratório de Visão Computacional e Inteligência Artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, MS.

Esta primeira etapa implementa a área inicial do site: uma seção hero em tela cheia com navegação fixa que muda de aparência conforme a rolagem, uma seção institucional abaixo, além das rotas `People` e `Projects` como páginas provisórias.

## Tecnologias

- [Astro](https://astro.build) — framework principal, renderização de páginas e componentes estáticos
- [React](https://react.dev) — usado apenas no componente de navegação, que exige estado/interação real (observação de rolagem e menu mobile)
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
src/
  assets/
    images/
      fundo.png              # imagem provisória do hero (ver abaixo)
  components/
    navigation/
      Navigation.tsx          # único componente React: header fixo, estado transparente/sólido, menu mobile
    sections/
      HeroSection.astro       # seção hero em tela cheia — única responsável por renderizar fundo.png
  config/
    navigation.ts             # lista única de itens do menu (rótulo + rota)
  layouts/
    BaseLayout.astro          # <html>/<head>/<body> comuns a todas as páginas (fundo branco global)
  pages/
    index.astro                # Home (/) — hero + seção "Sobre o INOVISÃO"
    people.astro                # People (/people) — conteúdo provisório
    projects.astro              # Projects (/projects) — conteúdo provisório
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

**Rota ativa e sublinhado animado**: a função `isActiveRoute` (em `src/config/navigation.ts`) centraliza a detecção do item ativo a partir de `Astro.url.pathname`, normalizando barra final e usando correspondência exata para `Home` (`/`) e correspondência por prefixo para as demais rotas (ex.: `/projects/algum-projeto` mantém `Projects` ativo). Cada link tem um sublinhado via pseudo-elemento `::after` animado com `transform: scaleX()`: fica sempre visível no item ativo e aparece/desaparece suavemente em `hover`/`focus-visible` nos demais. A cor usa `currentColor`, então acompanha automaticamente o texto branco (sobre o hero) ou escuro (sobre o conteúdo).

## Substituindo a imagem provisória do hero

`src/assets/images/fundo.png` é um placeholder azul temporário. Para trocá-lo pela fotografia oficial do laboratório, basta substituir o arquivo mantendo o mesmo nome e caminho — o import em `src/components/sections/HeroSection.astro` não precisa ser alterado. Caso prefira usar outro nome de arquivo, atualize o `import fundoImage from ...` nesse mesmo componente.

## Rotas atuais

| Rota         | Página                | Status                                             |
| ------------ | ---------------------- | --------------------------------------------------- |
| `/`          | `pages/index.astro`    | Hero + navegação dinâmica + seção "Sobre" implementados |
| `/people`    | `pages/people.astro`   | Placeholder — conteúdo real virá do Strapi           |
| `/projects`  | `pages/projects.astro` | Placeholder — conteúdo real virá do Strapi           |

## Integração futura com o Strapi

Nesta etapa não há integração com o Strapi: as páginas `People` e `Projects` contêm apenas título e um aviso de "em construção", sem dados simulados.

A arquitetura já deixa espaço para essa evolução:

- `src/config/navigation.ts` centraliza as rotas do menu, facilitando adicionar novas seções alimentadas por conteúdo dinâmico.
- Cada página (`people.astro`, `projects.astro`) já é um ponto isolado onde chamadas ao Strapi (via `fetch` para a API REST/GraphQL) poderão ser adicionadas futuramente, sem afetar o layout ou a navegação.
- Nenhuma credencial, token ou URL do Strapi está exposta no código — quando a integração for feita, use variáveis de ambiente (`.env`, não versionado) para a URL da API.
