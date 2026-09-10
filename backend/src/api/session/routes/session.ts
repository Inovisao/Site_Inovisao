export default {
  routes: [
    { method: 'GET', path: '/session/me', handler: 'session.me' },
    { method: 'GET', path: '/session/users', handler: 'session.users' },
    { method: 'PUT', path: '/session/users/:id', handler: 'session.updateUser' },
  ],
};
