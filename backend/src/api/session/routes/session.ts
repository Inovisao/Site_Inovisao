export default {
  routes: [
    { method: 'GET', path: '/session/me', handler: 'session.me' },
    { method: 'GET', path: '/session/users', handler: 'session.users' },
    { method: 'PUT', path: '/session/users/:id', handler: 'session.updateUser' },
    // Convite: cria a conta de alguém e devolve o código para a pessoa escolher a senha (só Host).
    { method: 'POST', path: '/session/invites', handler: 'session.invite' },
    // Novo código de acesso para quem esqueceu a senha (só Host).
    { method: 'POST', path: '/session/users/:id/access-link', handler: 'session.accessLink' },
    // O que a tela de entrada pode oferecer: nada de pessoal, por isso é aberta.
    { method: 'GET', path: '/session/options', handler: 'session.options', config: { auth: false } },
    // Cadastro recusado (desfecho final): Host ou o coordenador da pessoa.
    { method: 'POST', path: '/session/registrations/:id/refuse', handler: 'session.refuseRegistration' },
  ],
};
