# <samp>ALUCAR</samp>

<samp>

Plataforma de aluguel de veículos que integra autenticação, catálogo de veículos, gerenciamento de reservas, pagamentos via PIX e histórico de transações.
  
O sistema foi desenvolvido para proporcionar uma experiência de locação simples e intuitiva, permitindo que o usuário consulte os veículos disponíveis, realize reservas, efetue pagamentos e acompanhe o status de suas transações.

A solução integra frontend, backend, banco de dados e gateway de pagamento, garantindo a consistência dos dados e o controle do ciclo de vida das reservas e dos pagamentos.</samp>

### ○ <samp>DEPLOY</samp>
 <samp> Frontend **[https://alucar-frontend-18b0.onrender.com/](https://alucar-frontend-18b0.onrender.com/)**</samp>\
 <samp> Backend **[https://alucar-2kib.onrender.com/api/docs/](https://alucar-2kib.onrender.com/api/docs/)**</samp>


## <samp>Tecnologias e arquitetura</samp>

🎨 Layout [***Figma***](https://www.figma.com/design/UoYL6yIXrcdy74pMMyYAj1/JuntoSeFaz?node-id=0-1&t=r3EDlQYb4umrgwdN-1).</samp>

<details>
<summary><strong>Backend</strong></summary>

</br>

| Node.js | Express | TypeScript | Prisma |
| :---: | :---: | :---: | :---: |
| <samp>Node.js 20+</samp> | <samp>Express 5</samp> | <samp>TypeScript 5</samp> | <samp>Prisma 7</samp> |

| PostgreSQL | Zod | JWT | Argon2 |
| :---: | :---: | :---: | :---: |
| <samp>PostgreSQL 16</samp> | <samp>Zod 4</samp> | <samp>JWT 9</samp> | <samp>Argon2</samp> |

```text
backend/
├── prisma/                 # schema, migrations e seed
├── src/
│   ├── config/             # ambiente e Prisma
│   ├── controllers/        # entrada HTTP
│   ├── docs/               # OpenAPI/Swagger
│   ├── integrations/       # cliente do gateway Juntos Se Faz
│   ├── jobs/               # expiração e recuperação de reservas
│   ├── mappers/            # conversão para respostas públicas
│   ├── middlewares/        # autenticação, validação e erros
│   ├── repositories/       # consultas ao banco
│   ├── routes/             # definição das rotas
│   ├── services/           # regras de negócio e transações
│   ├── types/              # contratos internos
│   ├── utils/              # logger, erros, datas, paginação, idempotência
│   └── validators/         # schemas Zod
└── tests/
    ├── unit/
    └── integration/
```

</details>

<details>
<summary><strong>Frontend</strong></summary>

</br>

| React | Next.js | TypeScript | Tailwind CSS |
| :---: | :---: | :---: | :---: |
| <samp>React 19</samp> | <samp>Next.js 16</samp> | <samp>TypeScript 5</samp> | <samp>Tailwind CSS 4</samp> |

| shadcn/ui | Radix UI | React Day Picker | QRCode React |
| :---: | :---: | :---: | :---: |
| <samp>shadcn/ui</samp> | <samp>Radix UI</samp> | <samp>React Day Picker 10</samp> | <samp>QRCode React 4</samp> |

```text
frontend/
├── app/                    # páginas e layouts
├── components/
│   ├── auth/               # autenticação e rotas protegidas
│   ├── booking/            # fluxo de reserva e pagamento
│   ├── home/               # catálogo e busca
│   ├── shared/             # header, footer e marca
│   └── ui/                 # componentes reutilizáveis
└── lib/
    ├── services/           # cliente HTTP da API
    ├── types/              # contratos da API
    ├── validation/         # validações do frontend
    └── utils/              # utilitários
```

</details>

<samp>O frontend não acessa o gateway nem o banco diretamente. Toda operação sensível passa pela API do backend.</samp>

## <samp>Gateway e fluxo de pagamentos</samp>

<samp>A gateway escolhida foi a **Juntos Se Faz**, utilizando a URL padrão:</samp>

```text
https://www.juntosefaz.com.br/gateway/api/v1
```
### <samp>Fluxo</samp>

<img width="1020" height="450" alt="image" src="https://github.com/user-attachments/assets/e50fadc2-a225-42d2-98c8-0d6d56703131" />

<samp><kbd>1.</kbd> O frontend solicita a criação de uma reserva ao backend.</samp>\
<samp><kbd>2.</kbd>  Após o processamento da reserva, o frontend cria um pagamento PIX pelo backend.</samp>\
<samp><kbd>3.</kbd>  O backend valida propriedade da reserva, valor e idempotência, e chama `POST /payments` no gateway.</samp>\
<samp><kbd>4.</kbd>  O retorno do gateway é sanitizado e persistido em `payments` (`gatewayPaymentId`, `pixCode`, status e resposta).</samp>\
<samp><kbd>5.</kbd>  O frontend exibe o status persistido e o código PIX para cópia/QR Code demonstrativo do sandbox.</samp>\
<samp><kbd>6.</kbd>  Em sandbox, o frontend solicita aprovação ou recusa ao backend.</samp>\
<samp><kbd>7.</kbd>  O backend chama `POST /payments/:id/approve` ou `/decline` no gateway e persiste pagamento e reserva na mesma transação.</samp>\
<samp><kbd>8.</kbd>  Falhas do gateway mantêm o pagamento pendente ou registram o erro conforme o contrato, sem aprovação automática e sem fallback local.</samp>

<samp>O PostgreSQL é a fonte de verdade dos estados da aplicação. O backend não usa consultas `GET` do gateway para sobrescrever o status persistido.</samp>

## <samp>Documentação - Swagger UI</samp>

<samp>Com o backend em execução:</samp>

- <samp>Swagger UI: `/api/docs`</samp>
- <samp>OpenAPI JSON: `/api/docs.json`</samp>

<samp>Para testar endpoints protegidos:</samp>

1. <samp>Acesse o Swagger UI.</samp>
2. <samp>Execute `POST /api/v1/auth/register` ou use um usuário existente.</samp>
3. <samp>Execute `POST /api/v1/auth/login` e copie o valor de `data.accessToken`.</samp>
4. <samp>Clique em **Authorize**, cole o token no campo Bearer e confirme.</samp>
5. <samp>Execute os endpoints de veículos, reservas e pagamentos diretamente pela interface.</samp>

<samp>O Swagger UI persiste a autorização durante a sessão e inclui exemplos de requisição, schemas e códigos de erro.</samp>

## <samp>Execução local</samp>

### <samp>Backend</samp>

```bash
cd backend
npm ci
cp .env.example .env
```

<samp>Configure o `backend/.env` no mínimo com:</samp>

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/alucar?schema=public
JWT_SECRET=uma-chave-aleatoria-com-no-minimo-32-caracteres
PAYMENT_GATEWAY_URL=https://www.juntosefaz.com.br/gateway/api/v1
PAYMENT_GATEWAY_API_KEY=seu-token-do-sandbox
```

<samp>Depois gere o cliente Prisma, aplique as migrations, popule os veículos de demonstração e inicie a API:</samp>

```bash
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run dev
```

<samp>API local: `http://localhost:3333`</samp>

### <samp>Frontend</samp>

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

<samp>Conteúdo de `frontend/.env.local`:</samp>

```env
NEXT_PUBLIC_API_URL=http://localhost:3333
```

<samp>Aplicação local: `http://localhost:3000`</samp>

### <samp>Docker Compose</samp>

<samp>Backend, PostgreSQL, migrations e seed opcional:</samp>

```bash
cd backend
PAYMENT_GATEWAY_API_KEY=seu-token-do-sandbox docker compose up --build -d
```

<samp>Seed de veículos:</samp>

```bash
cd backend
PAYMENT_GATEWAY_API_KEY=seu-token-do-sandbox docker compose --profile seed run --rm seed
```

<samp>Frontend:</samp>

```bash
cd frontend
docker compose up --build -d
```

<samp>A variável `NEXT_PUBLIC_API_URL` é usada em tempo de build do frontend.</samp>

## <samp>Variáveis de ambiente</samp>

### <samp>Backend</samp>

| Variável                         | Obrigatória     | Descrição                                                   |
| -------------------------------- | --------------- | ----------------------------------------------------------- |
| `NODE_ENV`                       | Não             | `development`, `test` ou `production`; padrão `development` |
| `PORT`                           | Não             | Porta HTTP; padrão `3333`                                   |
| `CORS_ORIGIN`                    | Sim em produção | Origens permitidas, separadas por vírgula                   |
| `PAYLOAD_LIMIT`                  | Não             | Limite do corpo das requisições; padrão `1mb`               |
| `RATE_LIMIT_WINDOW_MS`           | Não             | Janela do rate limit                                        |
| `RATE_LIMIT_MAX`                 | Não             | Máximo de requisições por janela                            |
| `DATABASE_URL`                   | Sim             | URL de conexão PostgreSQL                                   |
| `JWT_SECRET`                     | Sim             | Segredo com no mínimo 32 caracteres                         |
| `JWT_EXPIRES_IN`                 | Não             | Validade do JWT; padrão `1h`                                |
| `BOOKING_PROCESSING_DELAY_MS`    | Não             | Atraso do processamento da reserva                          |
| `BOOKING_PAYMENT_TIMEOUT_MS`     | Não             | Prazo para pagamento da reserva                             |
| `BOOKING_EXPIRATION_INTERVAL_MS` | Não             | Intervalo do job de expiração                               |
| `PAYMENT_GATEWAY_URL`            | Não             | URL do gateway; padrão sandbox Juntos Se Faz                |
| `PAYMENT_GATEWAY_API_KEY`        | Sim             | Token Bearer do gateway; somente no backend                 |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Não             | Reservado para futura validação de webhooks                 |
| `PAYMENT_GATEWAY_TIMEOUT_MS`     | Não             | Timeout das chamadas ao gateway; padrão `10000`             |

### <samp>Frontend</samp>

| Variável              | Obrigatória | Descrição              |
| --------------------- | ----------- | ---------------------- |
| `NEXT_PUBLIC_API_URL` | Sim         | URL pública do backend |

## <samp>Testes e qualidade</samp>

<samp>Backend:</samp>

```bash
cd backend
npm run validate
npm test
npm run build
```

- <samp>`npm test`: 21 testes unitários.</samp>
- <samp>`npm run test:integration`: testes de integração com PostgreSQL real, incluindo o serviço de pagamentos e as principais rotas HTTP (autenticação, veículos, reservas e pagamentos).</samp>
- <samp>`npm run validate`: ESLint, Prettier e TypeScript.</samp>

<samp>Frontend:</samp>

```bash
cd frontend
npm run validate
npm run build
```

## <samp>Uso de inteligência artificial</samp>

<samp>A IA foi utilizada como ferramenta de apoio ao desenvolvimento, revisão e documentação, sem substituir a validação manual do código.</samp>

- <samp>**Ferramenta:** OpenCode, agente de código com IA.</samp>
- <samp>**Etapas em que foi empregada:** planejamento das tasks, auditoria do fluxo de pagamentos, refatoração da integração com o sandbox, remoção da simulação interna, criação de testes automatizados, atualização do Swagger, ajustes de interface e elaboração desta documentação.</samp>
- <samp>**Funcionalidades e trechos auxiliados:** serviço de pagamentos, cliente e mapeamento do gateway, rotas e controllers, testes unitários e de integração, documentação OpenAPI, fluxo de reserva/pagamento no frontend, layout de reservas e estilização do calendário.</samp>
- <samp>**Finalidade:** acelerar a implementação, revisar decisões de modelagem e ampliar a cobertura de testes, mantendo as regras de negócio e a validação sob responsabilidade do desenvolvedor.</samp>
- <samp>**Revisão e validação:** o código foi revisado, formatado e verificado com ESLint, Prettier, TypeScript, testes unitários, testes de integração, build de produção e smoke controlado no sandbox real do gateway.</samp>

