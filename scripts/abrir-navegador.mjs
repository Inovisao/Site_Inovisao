/*
 * Abre o site no navegador padrão quando o `npm run dev` termina de subir.
 *
 * Espera o site (Astro) e a API (Strapi) responderem — assim a primeira tela já
 * chega com os dados, em vez de mostrar erro até recarregar — e então abre o
 * endereço com o comando de cada sistema: rundll32 no Windows, `open` no macOS e
 * `xdg-open` no Linux. Não depende de nenhum pacote.
 *
 * Para não abrir (ex.: já existe uma aba aberta), rode com BROWSER=none:
 *   Windows (PowerShell):  $env:BROWSER="none"; npm run dev
 *   macOS / Linux:         BROWSER=none npm run dev
 */
import { spawn } from 'node:child_process';

const SITE_URL = process.env.DEV_SITE_URL ?? 'http://localhost:4321/';
const API_HEALTH_URL = process.env.DEV_API_HEALTH_URL ?? 'http://localhost:1337/_health';
// O primeiro `develop` do Strapi compila o painel administrativo e pode demorar.
const TIMEOUT_MS = 4 * 60 * 1000;
const INTERVAL_MS = 1000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Status HTTP da resposta, ou null enquanto o servidor ainda não sobe.
const statusOf = async (url) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    return response.status;
  } catch {
    return null;
  }
};

const openInBrowser = (url) => {
  const [command, args] =
    process.platform === 'win32'
      ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];

  const child = spawn(command, args, { detached: true, stdio: 'ignore' });
  // Sem navegador disponível (ex.: servidor sem interface gráfica): só avisa.
  child.on('error', () => console.log(`[navegador] Não foi possível abrir automaticamente. Acesse ${url}`));
  child.unref();
};

const main = async () => {
  if (process.env.BROWSER === 'none' || process.env.CI) return;

  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    const [site, api] = await Promise.all([statusOf(SITE_URL), statusOf(API_HEALTH_URL)]);
    if (site !== null && api !== null && api < 500) {
      /*
       * Site no ar mas respondendo erro (500): abre mesmo assim. A página de
       * erro do Astro mostra o arquivo e a linha do problema — esperar em
       * silêncio só deixava a pessoa sem saber por que nada abria.
       */
      if (site >= 500) {
        console.log(`[navegador] O site subiu com erro (${site}). Abrindo ${SITE_URL} para mostrar o arquivo e a linha do problema.`);
      } else {
        console.log(`[navegador] Site e API prontos — abrindo ${SITE_URL}`);
      }
      openInBrowser(SITE_URL);
      return;
    }
    await wait(INTERVAL_MS);
  }

  console.log(`[navegador] O site ou a API não responderam a tempo. Acesse ${SITE_URL} quando estiverem prontos.`);
};

main();
