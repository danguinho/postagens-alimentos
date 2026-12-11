# Manutenção e evolução

Guia para quem for cuidar do projeto nas próximas turmas.

## Tarefas de rotina

- **No começo de cada semestre:** os alunos novos se cadastram no site e um professor libera em **Participantes**, escolhendo o papel e a turma (ex.: `2027.1`).
- **Professor novo:** inclua o e-mail no `convites.sql`, rode no SQL Editor e envie o convite em **Authentication → Users → Invite user**. Ele só precisa criar a senha.
- **Pessoa nova no meio do semestre:** ela cria a conta e um professor (ou alguém da pós-graduação) libera em **Participantes**, escolhendo o papel e a turma.
- **Depois das férias:** se o site não carregar os dados, entre no painel do Supabase e reative o projeto (o plano gratuito pausa projetos sem uso).
- **Espaço:** o plano gratuito tem limite de armazenamento. As imagens já são reduzidas antes do envio, mas vale olhar o uso em **Storage** de vez em quando.

## Mudar o visual

- **Cores, fontes e símbolo dos slides:** `js/config.js` (objeto `VISUAL`). As cores atuais foram tiradas de uma imagem do novo símbolo do curso. Troque pelos códigos oficiais quando tiver o arquivo original.
- **Símbolo:** substitua `img/simbolo.png` (usado nos slides) e `img/logo-horizontal.png` (usado na interface) por versões em alta resolução, de preferência PNG com fundo transparente ou SVG.
- **Layout dos slides:** `css/slides.css`. Os slides têm 1080 × 1350 px (formato retrato do Instagram).
- **Categorias e chamadas da capa:** `CATEGORIAS` e `CHAMADAS` em `js/config.js`.

## Trocar o Supabase por outro serviço

O Supabase pode deixar de ser a melhor opção, por limite do plano gratuito, por política da universidade ou porque a UFRRJ passou a oferecer um servidor. O sistema foi feito para essa troca ser localizada:

1. **Só `js/api.js` conversa com o banco.** As telas (`app.js`) chamam funções como `api.listarPosts()`, `api.salvarPost()`, `api.enviarImagem()`.
2. Para trocar de serviço, escreva uma nova implementação dessas funções (veja `criarSupabaseApi()` como modelo), com **os mesmos nomes e o mesmo formato de retorno**.
3. As regras de acesso que hoje estão no `supabase/schema.sql` (quem pode aprovar, publicar, mudar papéis) precisam ser recriadas no novo serviço. Não basta esconder botões no site.
4. Para levar os dados: no Supabase, **Table Editor** → cada tabela → **Export to CSV**. As imagens ficam em **Storage** → `imagens`.

Opções que podem servir: Firebase (Google), PocketBase (servidor próprio simples), Appwrite, ou um servidor da universidade.

## Próximo passo planejado: lembrete de postagem

Objetivo: enviar um e-mail para quem vai postar **um dia antes da data agendada** (e opcionalmente avisar os professores quando houver post esperando revisão). Precisa do Supabase já funcionando.

Como fazer (resumo):

1. Criar uma conta gratuita em um serviço de envio de e-mail (ex.: [Resend](https://resend.com) ou [Brevo](https://brevo.com)) e gerar uma chave de API.
2. No Supabase, criar uma **Edge Function** `lembrete-postagem` que:
   - busca os posts com `status = 'aprovado'` e `data_agendada = amanhã`;
   - busca o e-mail do `responsavel_id` (ou dos professores, se não houver responsável);
   - envia o e-mail com o título, a data e o link do post.
3. Guardar a chave do serviço de e-mail em **Edge Functions → Secrets** (nunca no código do site).
4. Agendar a função para rodar todo dia (por exemplo, às 9h) com **Integrations → Cron** (pg_cron) do Supabase.

Alternativa sem Edge Function: um **GitHub Action** agendado (`schedule:` com cron) que roda um script e chama o Supabase com uma chave guardada em *GitHub Secrets*.

## Ideias para as próximas turmas

- Notificar por e-mail quando um post for enviado para revisão ou aprovado (mesma estrutura do lembrete).
- Calculadoras de engenharia de alimentos (valor F, rotulagem nutricional) para virar conteúdo.
- Página pública com todos os posts publicados e as referências completas (link da bio).
- Mais modelos de slide (linha do tempo, tabela nutricional, quiz).
