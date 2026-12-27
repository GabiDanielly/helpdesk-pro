# HelpDesk Pro

Sistema de gerenciamento de chamados de suporte técnico, desenvolvido para organizar solicitações, acompanhar atendimentos e administrar usuários em um ambiente centralizado.

O HelpDesk Pro possui controle de acesso por perfil, comunicação entre solicitantes e equipe de suporte, histórico de alterações e um ambiente de demonstração isolado para visitantes.

## Tecnologias utilizadas

### Frontend
- React 19
- TypeScript
- Vite
- React Router

### Backend
- Node.js
- Express 5
- TypeScript
- PostgreSQL
- JWT
- bcrypt
- Helmet

### Infraestrutura
- PostgreSQL com Neon
- Vercel
- Git e GitHub

## Funcionalidades

- Autenticação de usuários com e-mail e senha.
- Controle de acesso baseado em perfis.
- Gerenciamento de usuários.
- Abertura e acompanhamento de chamados.
- Classificação por categoria e prioridade.
- Atualização do status dos chamados.
- Comunicação por mensagens entre solicitantes e suporte.
- Histórico de alterações dos chamados.
- Solicitação de cancelamento de chamados.
- Aprovação ou rejeição de solicitações de cancelamento.
- Dashboard com indicadores.
- Ambiente de demonstração com dados isolados por visitante.
- Limites de utilização para ambientes de demonstração.
- Limpeza automática de demonstrações expiradas.

## Perfis de acesso

- **Administrador (ADMIN):** gerencia usuários e possui acesso administrativo aos chamados e solicitações de cancelamento.
- **Suporte (SUPPORT):** acompanha e gerencia os chamados, responde aos solicitantes e administra solicitações de cancelamento.
- **Solicitante (REQUESTER):** abre chamados, acompanha suas próprias solicitações, envia mensagens e solicita cancelamentos.

## Gerenciamento de chamados

Os chamados possuem os seguintes status:
- Aberto
- Em andamento
- Aguardando solicitante
- Resolvido
- Cancelado

As prioridades disponíveis são:

- Baixa
- Média
- Alta
- Urgente

O sistema também mantém um histórico das alterações realizadas e permite a comunicação entre os envolvidos por meio de mensagens.

## Ambiente de demonstração

O HelpDesk Pro possui um ambiente de demonstração com isolamento individual por visitante.

Cada nova demonstração possui:
- Usuários próprios para os três perfis de acesso.
- Chamados e mensagens independentes.
- Chave de acesso específica para o ambiente.
- Expiração após 24 horas.
- Limpeza automática de ambientes expirados.

### Limites da demonstração

Para preservar os recursos e evitar uso excessivo, existem limites de criação por ambiente:

- Até 5 usuários adicionais, além dos 3 usuários iniciais.
- Até 10 chamados.
- Até 50 mensagens.

Esses limites são aplicados somente aos ambientes de demonstração. Os usuários reais não estão sujeitos a essas quotas.

## Segurança

O sistema implementa mecanismos de segurança, incluindo:

- Senhas armazenadas com hash bcrypt.
- Autenticação baseada em JWT.
- Verificação de autenticação e permissões no backend.
- Proteção de rotas administrativas.
- Helmet para proteção de cabeçalhos HTTP.
- Limitação de tentativas de autenticação.
- Rate limiting com armazenamento compartilhado no PostgreSQL.
- Proteção de ambientes de demonstração.
- Isolamento de dados entre usuários reais e demonstrações.
- Validação de dados recebidos pela API.
- Variáveis sensíveis mantidas em arquivos de ambiente.

## Estrutura do projeto

```text
HelpDesk/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/
│   │   └── utils/
│   ├── database/
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vercel.json
│
├── .gitignore
└── README.md
```

## Requisitos

- Node.js
- npm
- PostgreSQL ou uma instância PostgreSQL no Neon

## Configuração e execução local

### 1. Clonar o repositório

```bash
git clone https://github.com/GabiDanielly/helpdesk-pro.git
cd helpdesk-pro
```

### 2. Configurar o banco de dados

Configure uma instância PostgreSQL e disponibilize a connection string para o backend.

O projeto utiliza PostgreSQL e pode trabalhar com uma instância local ou com o Neon.

### 3. Configurar as variáveis de ambiente

Na pasta `backend`, crie um arquivo `.env` com as configurações necessárias, seguindo o modelo `.env.example`, caso disponível.

Principais variáveis utilizadas:

```env
DATABASE_URL=
JWT_SECRET=
CRON_SECRET=
FRONTEND_URL=
DEMO_ACCESS_ENABLED=true
```

Na pasta `frontend`, configure o arquivo `.env` com:

```env
VITE_API_URL= http://localhost:3000/api
```

Não compartilhe arquivos `.env` nem envie credenciais para o GitHub.

### 4. Executar o backend

Abra um terminal na pasta `backend`:

```bash
npm install
npm run dev
```

O backend será iniciado em:

`http://localhost:3000`

### 5. Executar o frontend

Abra outro terminal na pasta `frontend`:

```bash
npm install
npm run dev
```

O frontend será iniciado em:

`http://localhost:5173`

## Deploy

A arquitetura de publicação planejada utiliza:

- **Frontend:** Vercel.
- **Backend:** Vercel.
- **Banco de dados:** Neon PostgreSQL.

O frontend possui configuração de reescrita de rotas para permitir o acesso direto às páginas da aplicação e evitar erros 404 durante a navegação.

As variáveis de ambiente devem ser configuradas separadamente nos projetos correspondentes da Vercel.

## Autor

Desenvolvido como projeto pessoal de Gabriela Danielly.

**HelpDesk Pro** — Central de gerenciamento de chamados de suporte técnico.