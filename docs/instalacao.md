# Instalação

Passo a passo para colocar o sistema no ar. Leva cerca de 40 minutos e não custa nada.

Você vai precisar de:
- conta no [GitHub](https://github.com);
- conta no [Supabase](https://supabase.com), que dá para criar entrando com o GitHub;
- [VS Code](https://code.visualstudio.com) com a extensão **Live Server**, e o [Git](https://git-scm.com) instalado.

> **Privacidade:** os arquivos `supabase/convites.sql` e `js/dados-demo.local.js` têm nomes e e-mails reais da turma. Eles estão no `.gitignore`, então **não vão para o GitHub**. Guarde esses arquivos só no seu computador.

## 1. Testar no computador

1. No VS Code, abra a pasta do projeto (**File → Open Folder**).
2. Clique com o botão direito no `index.html` → **Open with Live Server**.
3. O site abre em **modo demonstração**. Use a faixa verde do topo para ver o sistema como professor, pós-graduação ou aluno.

## 2. Publicar o código no GitHub

1. No VS Code, abra **Source Control** (`Ctrl+Shift+G`) → **Publish to GitHub** → **public repository**.
2. Confira que os arquivos `convites.sql` e `dados-demo.local.js` **não** aparecem na lista. O `.gitignore` já cuida disso.
3. No GitHub, abra o repositório → **Settings → Pages → Branch: main / (root) → Save**.
4. Em 1 a 2 minutos aparece o endereço do site, por exemplo `https://seu-usuario.github.io/postagens-alimentos/`. Anote esse endereço.

Se o Git pedir nome e e-mail, rode no terminal do VS Code:
```
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"
```

## 3. Criar o banco de dados (Supabase)

1. Em [supabase.com](https://supabase.com), clique em **New project**, escolha a região **South America (São Paulo)** e crie uma senha para o banco. Guarde essa senha, mas **não** coloque no código.
2. Abra **SQL Editor → New query**, cole o conteúdo inteiro de `supabase/schema.sql` e clique em **Run**.
3. **Professores como administradores:** abra `supabase/convites.sql` (se não existir, copie o `convites.exemplo.sql` com esse nome), troque pelos **e-mails reais dos professores**, cole no SQL Editor e clique em **Run**.

O `schema.sql` cria as tabelas e as regras de segurança. O `convites.sql` faz os professores entrarem já como administradores. Alunos e pós-graduação se cadastram sozinhos e um professor libera em **Participantes**.

## 4. Configurar o login

1. Em **Authentication → URL Configuration**, cole o endereço do site (passo 2.4) em **Site URL** e em **Redirect URLs**.
2. Em **Authentication → Providers → Email**, deixe **Confirm email** ligado.

## 5. Conectar o site ao banco

1. No Supabase, abra **Project Settings → API** e copie a **Project URL** e a chave **anon public**.
2. No VS Code, abra `js/config.js` e preencha:
   ```js
   export const SUPABASE_URL = "https://xxxx.supabase.co";
   export const SUPABASE_ANON_KEY = "eyJ...";
   ```
3. No mesmo arquivo, se quiser, cole o link da pasta do projeto no Google Drive em `DRIVE_URL`.
4. Salve. Em **Source Control**, escreva "Conecta ao Supabase", clique em **Commit** e depois em **Sync Changes**.

> A chave **anon** é pública por natureza: quem protege os dados são as regras do `schema.sql`. **Nunca** coloque a chave `service_role` nem a senha do banco no código.

## 6. Convidar os professores

1. No Supabase: **Authentication → Users → Add user → Send invitation** (ou "Invite user"), digite o e-mail do professor e envie. Repita para cada um.
2. O professor recebe um e-mail, clica no link e cai na tela **"Bem-vindo(a)! Crie sua senha"** do site. Depois de criar a senha, já entra como professor.
3. *(Opcional)* Para o e-mail sair em português: **Authentication → Emails → Invite user** e troque o texto, por exemplo:
   - Assunto: `Convite: sistema de postagens @alimentos.ufrrj`
   - Mensagem: `<p>Olá! Você foi convidado(a) para o sistema de postagens da extensão de Engenharia de Alimentos da UFRRJ.</p><p><a href="{{ .ConfirmationURL }}">Clique aqui para criar sua senha</a></p>`

> O envio de e-mail gratuito do Supabase manda **poucos e-mails por hora**. Se um convite não chegar, confira o spam e espere um pouco antes de reenviar.

## 7. Primeiro acesso e posts antigos

1. Abra o site e crie sua conta. Confirme pelo link que chega no e-mail.
2. No Supabase, abra `supabase/importar-posts-antigos.sql`, troque `seu-email@ufrrj.br` pelo seu e-mail e rode no SQL Editor. Isso coloca no sistema os posts que já foram publicados.

## Problemas comuns

| Problema | Solução |
|---|---|
| O site mostra "Modo demonstração" | O `js/config.js` está sem a URL ou a chave do Supabase. |
| "Email not confirmed" | A pessoa precisa clicar no link de confirmação que chegou no e-mail (veja o spam). |
| Alguém entrou como "Aguardando liberação" | É o normal para alunos e pós-graduação: um professor libera em **Participantes**. Se for um professor, confira se o e-mail está igual ao do `convites.sql`. |
| O link do convite ou do "esqueci minha senha" não abre a tela de senha | Confira em **Authentication → URL Configuration** se o Site URL é o endereço do site. |
| Não consigo enviar imagem | Confira se o `schema.sql` rodou sem erro. Ele cria o espaço `imagens`. |
| O site parou de carregar os dados | O plano gratuito do Supabase pausa projetos sem uso. Entre no painel e clique em **Restore project**. |
| Quero aceitar outro tipo de e-mail (ex.: Hotmail) | Edite `DOMINIOS_PERMITIDOS` em `js/config.js`. Hoje aceita `@ufrrj.br` e `@gmail.com`; deixe `[]` para aceitar qualquer e-mail. |
