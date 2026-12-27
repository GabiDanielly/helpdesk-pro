# HelpDesk Pro

Sistema de gerenciamento de chamados de suporte técnico, desenvolvido para organizar solicitações, acompanhar atendimentos e administrar usuários.

## Tecnologias utilizadas

### Frontend
- React
- TypeScript
- Vite

### Backend
- Node.js
- Express
- TypeScript
- PostgreSQL
- JWT
- bcrypt

## Funcionalidades
- Autenticação de usuários.
- Controle de acesso por perfil.
- Gerenciamento de usuários.
- Abertura e acompanhamento de chamados.
- Classificação por categoria e prioridade.
- Atualização de status dos chamados.
- Comunicação por mensagens.
- Histórico de alterações.
- Solicitação de cancelamento de chamados.
- Aprovação ou rejeição de solicitações de cancelamento.
- Dashboard com indicadores.

## Perfis de acesso
- **Administrador:** gerencia usuários e possui acesso administrativo aos chamados.
- **Suporte:** acompanha e gerencia os chamados.
- **Solicitante:** abre chamados, acompanha suas solicitações e envia mensagens.

## Requisitos
- Node.js
- PostgreSQL
- npm

## Configuração do projeto

### 1. Banco de dados
Crie um banco de dados chamado `helpdesk_pro` no PostgreSQL.

Execute os arquivos SQL nesta ordem:

1. `backend/database/schema.sql`
2. `backend/database/seed.sql`

### 2. Variáveis de ambiente
Na pasta `backend`, crie um arquivo `.env` com base no `.env.example`.

Preencha as credenciais do PostgreSQL e configure uma chave JWT aleatória e segura.

### 3. Backend
No terminal, entre na pasta `backend` e execute:

```bash
npm install
npm run dev
```

O backend será iniciado em:
`http://localhost:3000`

### 4. Frontend
Em outro terminal, entre na pasta `frontend` e execute:

```bash
npm install
npm run dev
```

O frontend será iniciado em:
`http://localhost:5173`

## Segurança
- Senhas armazenadas com hash bcrypt.
- Autenticação baseada em JWT.
- Verificação de permissões no backend.
- Proteção de rotas administrativas.
- Helmet e limitação de tentativas de login.
- Variáveis sensíveis mantidas em arquivos `.env`.

## Status do projeto
Projeto em desenvolvimento.