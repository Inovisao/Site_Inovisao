import type { Core } from '@strapi/strapi';

/*
 * Quem pode falar com esta API pelo navegador.
 *
 * O padrão do Strapi é liberar qualquer origem, o que em produção significa que
 * qualquer site pode usar a API em nome de quem está logado. Em produção, então,
 * a lista vem de INOVISAO_SITE_ORIGINS (origens separadas por vírgula) e nada
 * mais entra — se a variável não for definida, o site não conversa com a API: uma
 * falha barulhenta e fácil de achar, bem melhor que uma porta aberta em silêncio.
 *
 * Em desenvolvimento, as portas locais de sempre já vêm liberadas (o site em
 * `npm run dev`, o build servido em preview e o ambiente dos testes de ponta a
 * ponta), para ninguém precisar configurar nada para rodar o projeto.
 */
const DEV_ORIGINS = [
  'http://localhost:4321',
  'http://localhost:4322',
  'http://localhost:4325',
  'http://localhost:4330',
  'http://127.0.0.1:4321',
];

const siteOrigins = ({ env }: Core.Config.Shared.ConfigParams): string[] => {
  const configuradas = env('INOVISAO_SITE_ORIGINS', '')
    .split(',')
    .map((origem: string) => origem.trim())
    .filter(Boolean);

  return env('NODE_ENV') === 'production' ? configuradas : [...configuradas, ...DEV_ORIGINS];
};

/*
 * Com as fotos num balde (ver config/plugins.ts), o painel do Strapi precisa ter
 * permissão de mostrar imagens daquele endereço — senão as miniaturas aparecem
 * quebradas e parece que o envio falhou, quando o arquivo está lá.
 */
const securityMiddleware = ({ env }: Core.Config.Shared.ConfigParams) => {
  const balde = env('R2_PUBLIC_URL');
  if (!balde) return 'strapi::security';

  const origem = balde.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io', origem],
          'media-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io', origem],
          upgradeInsecureRequests: null,
        },
      },
    },
  };
};

const config = (params: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => [
  'strapi::logger',
  'strapi::errors',
  securityMiddleware(params),
  {
    name: 'strapi::cors',
    config: { origin: siteOrigins(params) },
  },
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  // Cache das leituras anônimas (ver src/middlewares/cachePublico.ts).
  'global::cachePublico',
  // Revisão pendente só no registro principal (ver src/middlewares/revisaoPrivada.ts).
  'global::revisaoPrivada',
];

export default config;
