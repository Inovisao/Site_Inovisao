import type { Core } from '@strapi/strapi';

/*
 * Envio de e-mail.
 *
 * O padrão do Strapi é o `sendmail`, que tenta entregar a mensagem pela própria
 * máquina — em um servidor de verdade isso quase sempre termina em spam ou em
 * nada. Com SMTP_HOST preenchido, passamos a falar com o provedor contratado
 * (qualquer um: Resend, Brevo, Mailgun, Gmail…); sem ele nada muda, e o projeto
 * continua rodando localmente sem configuração nenhuma.
 *
 * O remetente precisa ser um endereço que o provedor autorize, senão a mensagem
 * sai daqui e é recusada do outro lado.
 */
const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => {
  const smtpHost = env('SMTP_HOST');

  if (!smtpHost) return {};

  const porta = env.int('SMTP_PORT', 587);

  return {
    email: {
      config: {
        provider: 'nodemailer',
        providerOptions: {
          host: smtpHost,
          port: porta,
          // A 465 fala TLS desde o primeiro byte; as demais começam em texto
          // claro e sobem para TLS (STARTTLS) — é o caso da maioria.
          secure: env.bool('SMTP_SECURE', porta === 465),
          auth: {
            user: env('SMTP_USERNAME'),
            pass: env('SMTP_PASSWORD'),
          },
        },
        settings: {
          defaultFrom: env('SMTP_FROM', 'nao-responda@inovisao.ucdb.br'),
          defaultReplyTo: env('SMTP_REPLY_TO', env('SMTP_FROM', 'nao-responda@inovisao.ucdb.br')),
        },
      },
    },
  };
};

export default config;
