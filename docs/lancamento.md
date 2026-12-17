# Abrir o portal às pessoas

Para o Host, com o site já no ar. Não exige e-mail configurado, nem Google, nem
R2: o convite é um link que você manda por onde preferir.

## 1. Antes de convidar

1. **Um segundo Host.** Contas → *Convidar pessoa* → papel *Host*. Se o único
   Host perder a senha, só o admin do Strapi recupera o portal.
2. **A trilha.** No Render, defina `INOVISAO_SEED_TRILHA=true` e reinicie: entram
   os 5 módulos do laboratório. Depois remova a variável. Sem isso, a aba Trilha
   diz que a coordenação ainda está montando o conteúdo.
3. **As etapas de entrada** (opcional). São elas que trancam Visão Geral, Perfil e
   Projetos até a pessoa concluir. Crie-as no fim da aba Trilha **antes** dos
   convites: uma etapa nova nunca tranca quem já tinha cadastro.

## 2. Coordenadores primeiro

O integrante escolhe o orientador numa lista, e a lista só tem quem já está
aprovado na categoria Coordenação.

1. Contas → *Convidar pessoa* → papel *Coordenador* → *Criar conta e link*.
2. Copie o link e mande só para aquela pessoa. Ela escolhe a senha e entra.
3. O painel pede o cadastro dela, na aba Perfil. Quando ela enviar, aprove em
   Auditoria.

O link vale 7 dias. Passou disso, gere outro em *Link de acesso*.

Se o cadastro da pessoa já existe no site, escolha-o em *Cadastro já existente*:
a conta nasce ligada a ele, e ela só confere os dados.

## 3. Integrantes

Dois caminhos, os dois valem:

- **Pela página de cadastro** (`/pt-br/cadastro`): a pessoa cria a conta, preenche
  e espera. O coordenador que ela escolheu, ou o Host, decide em Auditoria.
- **Por convite**, como acima, com o papel *Integrante*.

## 4. No dia a dia

| Situação | O que fazer |
| --- | --- |
| Alguém esqueceu a senha | Contas → *Link de acesso* na linha da pessoa. Vale 7 dias, e a senha antiga para de funcionar na hora |
| Suspeita de que outra pessoa usa uma conta | O mesmo *Link de acesso*: encerra todas as sessões abertas dela |
| Aprovou ou devolveu um cadastro | Avise a pessoa: sem SMTP o portal não manda e-mail. Na tela de espera ela tem *Verificar agora* |
| Cadastro com algo errado | Auditoria → escreva o parecer → *Solicitar ajustes*. A pessoa corrige e reenvia |
| Alguém saiu do laboratório | Cadastros → Integrantes → situação *Ex-integrante*. Para tirar o acesso, *Bloquear* em Contas |
| Conta marcada "Sem cadastro" | *Ligar cadastro*, ou peça que a pessoa preencha |

## Quem faz o quê

| | Integrante | Coordenador | Host |
| --- | --- | --- | --- |
| Editar o próprio perfil | com aprovação | com aprovação | direto |
| Enviar projeto e publicação | com aprovação | com aprovação | publica na hora |
| Decidir sobre os envios | não | da própria equipe | todos |
| Agenda e trilha | lê | cadastra | cadastra |
| Contas e convites | não | não | sim |

No primeiro acesso depois desta atualização nada muda para quem já está dentro:
as sessões abertas continuam valendo até a senha ser trocada.
