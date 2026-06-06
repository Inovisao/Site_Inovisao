# Refinador de Instruções — Engenharia de Prompt

> Projeto Acadêmico | Disciplina: Lógica Aplicada | Grupo: Operários

---

## Descrição

Aplicação CLI (Command Line Interface) desenvolvida em Node.js + TypeScript que simula um sistema de Engenharia de Prompt. O usuário informa tema, público e objetivo, e o sistema gera um prompt refinado e estruturado para uso com modelos de IA.

---

## Estrutura de Pastas

```
prompt-refinador/
├── src/
│   └── index.ts        ← Código-fonte principal (TypeScript)
├── dist/               ← Código compilado (gerado pelo build)
├── package.json        ← Dependências e scripts npm
├── tsconfig.json       ← Configurações do TypeScript
├── .gitignore
└── README.md
```

---

## Instalação e Execução

### Pré-requisitos
- **Node.js** versão 16 ou superior
- **npm** versão 8 ou superior

### Passo a passo

```bash
# 1. Acesse a pasta do projeto
cd prompt-refinador

# 2. Instale as dependências
npm install

# 3. Execute em modo de desenvolvimento
npm run dev
```

### Outros comandos disponíveis

```bash
# Compilar para JavaScript
npm run build

# Executar versão compilada
npm start
```

---

## Dependências

### Produção
| Pacote | Versão | Função |
|--------|--------|--------|
| `chalk` | ^4.1.2 | Colorir e estilizar o terminal |
| `figlet` | ^1.7.0 | Gerar o banner ASCII "OPERARIOS" |
| `inquirer` | ^8.2.6 | Interface interativa no terminal |

### Desenvolvimento
| Pacote | Versão | Função |
|--------|--------|--------|
| `typescript` | ^5.4.5 | Compilador TypeScript |
| `ts-node` | ^10.9.2 | Executar TypeScript diretamente |
| `@types/node` | ^20 | Tipos do Node.js |
| `@types/figlet` | ^1.5.8 | Tipos do Figlet |
| `@types/inquirer` | ^8.2.10 | Tipos do Inquirer |

---

## Conceitos Acadêmicos Demonstrados

### Estrutura de Repetição — ENQUANTO (while)
A estrutura `while` é usada em dois pontos:

1. **Validação de campos obrigatórios**: O laço repete a solicitação de cada campo enquanto ele estiver vazio, impedindo entradas inválidas.

2. **Loop do menu principal**: O menu permanece ativo enquanto o usuário não escolher a opção de sair.

```typescript
// Exemplo real do código:
while (valor.trim() === "") {
  // Solicita entrada ao usuário
  // Se vazio → exibe erro e repete
  // Se preenchido → sai do laço
}
```

---

## ✦ Funcionalidades

- [x] Banner ASCII "OPERARIOS" via Figlet
- [x] Menu principal interativo com Inquirer
- [x] Geração de prompt refinado com mais de 5 linhas
- [x] Validação com `while` em todos os campos obrigatórios
- [x] Exibição em caixa visual com separadores `═══`
- [x] Explicação acadêmica completa na própria aplicação
- [x] Interface colorida com Chalk
- [x] Animação de loading no processamento

---

## Grupo

**Operários** — Disciplina de Lógica Aplicada 


 ██████╗ ██████╗ ███████╗██████╗  █████╗ ██████╗ ██╗ ██████╗ ███████╗
██╔═══██╗██╔══██╗██╔════╝██╔══██╗██╔══██╗██╔══██╗██║██╔═══██╗██╔════╝
██║   ██║██████╔╝█████╗  ██████╔╝███████║██████╔╝██║██║   ██║███████╗
██║   ██║██╔═══╝ ██╔══╝  ██╔══██╗██╔══██║██╔══██╗██║██║   ██║╚════██║
╚██████╔╝██║     ███████╗██║  ██║██║  ██║██║  ██║██║╚██████╔╝███████║
 ╚═════╝ ╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝ ╚═════╝ ╚══════╝