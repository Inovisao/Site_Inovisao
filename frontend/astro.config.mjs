import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

/*
 * Endereço público do site.
 *
 * Sem ele, as versões alternativas de idioma e a URL canônica saem como
 * caminhos relativos — e buscador algum consegue usá-las assim. Fica em
 * variável porque o endereço muda entre o provisório da hospedagem e o
 * domínio da universidade; sem a variável, o site funciona igual, só sem os
 * endereços absolutos.
 */
const site = process.env.PUBLIC_SITE_URL || undefined;

export default defineConfig({
  site,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});