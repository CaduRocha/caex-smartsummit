# CAEX · Portal de Patrocinadores do Smart Summit

Este é o sistema do Smart Summit com dois ambientes no mesmo login:

- **Gestão** (`/gestao`): edições, cotas, patrocinadores, entregas, mensagens, usuários, auditoria e "Ver como patrocinador".
- **Portal do patrocinador** (`/portal`): início, identidade da marca, materiais do estande, mensagens, minha empresa, central de ajuda e meu acesso.

O sistema decide sozinho o ambiente pelo perfil de quem entrou.

**O que esta fase cobre:** Fundação, identidade da marca, artes, mensagens e "Ver como patrocinador".
**O que fica para depois:** STAFF e Kit VIP.

Tecnologia: Next.js 16, React 19, Tailwind 4 e Supabase (Auth, Postgres com RLS e Storage).

---

## 1. O que você precisa

- **Node.js 20 ou mais novo.** Para conferir, rode `node -v`.
- **Um projeto Supabase do evento.** O plano Free serve para testar.

## 2. Configurar o banco (Supabase)

1. **Rode o SQL.** No painel do Supabase, abra **SQL Editor → New query** e rode, nesta ordem:
   1. `supabase/01_esquema.sql`: cria as tabelas, as regras de acesso (RLS), as funções e o bucket privado `entregas`.
   2. `supabase/02_carga_ss27.sql`: cria a edição SS27 com as 6 cotas e as 12 peças. Pode rodar de novo sem duplicar nada.
2. **Ajuste o login.** Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**. Só a Gestão cria acessos.
3. **Configure os endereços.** Em **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** `http://localhost:3000/**`
4. **Opcional: modelos de e-mail.** Em **Authentication → Emails**, troque o link dos modelos *Invite* e *Reset password* por
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type={{ .Type }}&next=/definir-senha`.
   Os links padrão também funcionam. Este formato só é mais robusto quando o e-mail é aberto em outro navegador.

## 3. Instalar e configurar o app

```bash
npm install
cp .env.example .env.local
```

Preencha o `.env.local` com os dados de **Project Settings → API Keys** e **Data API**:

| Variável | De onde vem |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave *publishable* (ou *anon*) |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave *secret* (ou *service_role*). **Fica só no servidor. Nunca publique nem cole em chat.** |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |
| `NEXT_PUBLIC_MAX_UPLOAD_MB` | `100`, para permitir arquivos de arte (`art:`) de até 100 MiB (exige plano/configuração compatíveis no Supabase) |
| `RESEND_API_KEY` / `EMAIL_FROM` | Opcional. Sem eles, os avisos aparecem só no terminal. |

## 4. Criar o primeiro gestor

```bash
npm run criar-gestor -- seu@investsmart.com.br "Seu Nome" "SenhaProvisoria1"
```

O comando cria um **Administrador geral** com senha provisória. No primeiro acesso, o sistema pede a troca da senha.

Se preferir pelo painel:
1. Em **Authentication → Users → Add user**, crie o usuário e marque *Auto Confirm*.
2. Edite o e-mail em `supabase/03_primeiro_gestor.sql` e rode o arquivo no SQL Editor.

## 5. Rodar

```bash
npm run dev
```

Abra http://localhost:3000 e entre com o gestor.

**Roteiro de teste:**
1. **Gestão → Patrocinadores → Novo patrocinador.** Use o modo *Senha provisória* para testar sem e-mail.
2. **Saia e entre com o contato do patrocinador.** O cabeçalho fica roxo. Envie a logomarca e as artes.
3. **Volte à Gestão → Entregas.** Aprove ou peça correção.
4. **Troque mensagens** pelos dois lados.
5. **Na ficha do patrocinador, clique em "Ver como patrocinador".** A visualização é só de leitura.

Outros comandos:

- `npm run typecheck`: confere os tipos.
- `npm run build && npm start`: roda a versão de produção local.

---

## Como funciona (resumo)

- **Um login, dois ambientes.** Quem está em `admin_users` vai para a Gestão. Quem tem acesso ativo de contato vai para o Portal. Quem tem os dois escolhe em `/escolher`.
- **Formas de acesso de um contato:**
  - Convite por e-mail, sem prazo de validade.
  - Senha provisória definida pela Gestão, com troca obrigatória no primeiro acesso.
  - Cadastro sem acesso, para convidar depois.
- **Isolamento.** Toda tabela tem RLS. Um patrocinador nunca vê dados de outra empresa, nem no Storage. Isso foi testado no banco.
- **Perfis da Gestão:**
  - Administrador geral.
  - Administrador da edição.
  - Operacional: revisa entregas, sem mensagens e sem criar edições.
  - Leitura.

  Qualquer pessoa da Gestão com permissão de entregas aprova.
- **Arquivos.**
  - Vão para o bucket privado `entregas`, em `<participação>/<item>/<arquivo>`.
  - O envio é retomável, em partes de 6 MB.
  - O download usa link assinado de 60 segundos.
  - Toda versão fica guardada.
- **Prazos.** A Gestão define em **Edições → Prazos**. Os patrocinadores já cadastrados recebem aviso.
- **Auditoria.** Envios, decisões, mensagens, acessos e visualizações "ver como" ficam registrados em **Gestão → Auditoria**.

## Limitações conhecidas

- **Limite de upload.** Para permitir arquivos de arte (`art:`) de até 100 MiB, configure pelo menos esse limite em **Storage → Settings** no Supabase, defina `NEXT_PUBLIC_MAX_UPLOAD_MB=100` e atualize o bucket `entregas` para `104857600` bytes. O SQL `supabase/01_esquema.sql` configura esse valor para novas instalações; em projetos existentes, rode no SQL Editor:
  ```sql
  update storage.buckets
  set file_size_limit = 104857600
  where id = 'entregas';
  ```
  O plano do projeto também precisa aceitar esse tamanho. Outros tipos de entrega e o bucket/formulário `documentos` continuam limitados a 50 MiB no aplicativo.
- **E-mails de convite e recuperação.** Saem pelo servidor de e-mail padrão do Supabase, que tem limite baixo de envios por hora. Antes de divulgar, configure um SMTP próprio em **Authentication → Emails → SMTP**.
- **Avisos do sistema** (nova entrega, correção, mensagem, prazos). Precisam do `RESEND_API_KEY`.

## Para publicar depois (Vercel)

1. Importe o repositório na Vercel.
2. Cadastre as mesmas variáveis. `NEXT_PUBLIC_SITE_URL` passa a ser `https://caex.smartsummit.com.br`.
3. No Supabase, acrescente esse domínio em **Site URL** e **Redirect URLs**.
