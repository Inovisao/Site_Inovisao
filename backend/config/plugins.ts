import type { Core } from '@strapi/strapi';
import { isStrongPassword } from '../src/utils/passwordPolicy';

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
 * sai daqui e é recusada do outro lado (ver src/utils/authSettings.ts, que
 * assina os e-mails automáticos com esse mesmo endereço).
 */
const email = ({ env }: Core.Config.Shared.ConfigParams) => {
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

/*
 * Onde ficam as fotos enviadas (perfis, capas de projeto).
 *
 * O padrão do Strapi é a pasta public/uploads, dentro do servidor. Em
 * hospedagem moderna o disco é descartado a cada publicação: as fotos que os
 * integrantes mandaram sumiriam na primeira atualização, e o banco continuaria
 * apontando para arquivos que não existem mais. Por isso, em produção, elas vão
 * para um balde (Cloudflare R2, que fala o mesmo protocolo da Amazon S3).
 *
 * Com R2_BUCKET vazio, nada muda: em desenvolvimento as fotos seguem no disco,
 * sem conta em lugar nenhum.
 */
const upload = ({ env }: Core.Config.Shared.ConfigParams) => {
  const bucket = env('R2_BUCKET');
  if (!bucket) return {};

  return {
    upload: {
      config: {
        provider: 'aws-s3',
        providerOptions: {
          // Endereço público do balde: é o que vai parar no banco e no site.
          baseUrl: env('R2_PUBLIC_URL'),
          s3Options: {
            credentials: {
              accessKeyId: env('R2_ACCESS_KEY_ID'),
              secretAccessKey: env('R2_SECRET_ACCESS_KEY'),
            },
            // O R2 não tem regiões como a Amazon, mas o cliente exige uma.
            region: 'auto',
            endpoint: env('R2_ENDPOINT', `https://${env('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`),
            params: { Bucket: bucket },
          },
        },
      },
    },
  };
};

/*
 * Senha forte no cadastro e na troca de senha (ver src/utils/passwordPolicy.ts).
 * Contas criadas pelo próprio servidor, como as de desenvolvimento, não passam
 * por aqui.
 */
const usersPermissions = () => ({
  'users-permissions': {
    config: {
      validationRules: {
        validatePassword: isStrongPassword,
      },
      /*
       * Atrás do proxy da hospedagem, o servidor vê o laboratório inteiro como
       * um endereço só: com o padrão (10 por minuto), a 11ª pessoa a entrar no
       * mesmo minuto era recusada. Com a política de senha forte, 60 por minuto
       * continua longe de servir para adivinhar uma.
       */
      ratelimit: { enabled: true, interval: { min: 1 }, max: 60 },
    },
  },
});

const config = (params: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  ...email(params),
  ...upload(params),
  ...usersPermissions(),
});

export default config;
