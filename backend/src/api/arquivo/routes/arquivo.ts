export default {
  routes: [
    // Pública como era /uploads: as fotos aparecem no site para qualquer visitante.
    { method: 'GET', path: '/arquivos/:chave', handler: 'arquivo.ler', config: { auth: false } },
  ],
};
