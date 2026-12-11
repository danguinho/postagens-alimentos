# Postagens @alimentos.ufrrj

Sistema da extensão de Engenharia de Alimentos da UFRRJ para **escrever, revisar, agendar e publicar** os posts científicos do Instagram [@alimentos.ufrrj](https://www.instagram.com/alimentos.ufrrj/). Ele substitui o grupo de WhatsApp e o Drive compartilhado.

## O que o sistema faz

- **Login com perfis e turmas.** Professores (🎓 selo especial), pós-graduação (🧪 frasco) e alunos (🌱 folhinha), cada um com seu ícone. Quem está na lista de convites da turma já entra com o papel certo, e os demais esperam um professor liberar.
- **Lista de posts com status e datas.** Os status são rascunho, em revisão, ajustes pedidos, agendado e publicado. Dá para filtrar e buscar.
- **Calendário** com o que já foi publicado e o que está agendado.
- **Arte do Canva:** o aluno envia os slides que fez no Canva (PNG/JPG), confere a ordem, e os professores comentam slide por slide.
- **Ou gerar pelo sistema:** 7 modelos de slide no mesmo padrão dos posts do perfil (capa com caixa amarela, slides creme com aspas e slide final da UFRRJ): só texto, imagem + texto, imagem inteira, mito ou verdade, comparação, passo a passo e número em destaque.
- **Buscador de artigos científicos** dentro do editor (OpenAlex, inclui SciELO), que adiciona a referência já no formato ABNT.
- **Versão noturna**, que segue o tema do celular ou do computador e tem um botão 🌙/☀️ para trocar.
- **Link para o Drive do projeto**, no menu e em cada post, para as artes do Canva e os arquivos grandes.
- **Histórico dos posts já publicados** no @alimentos.ufrrj, com textos, legendas e referências.
- **Revisão.** Professores selecionam um trecho do texto para comentar ou sugerir uma troca, e o autor aceita a sugestão com um clique.
- **Publicação.** O aluno responsável baixa um `.zip` com os slides em PNG (1080×1350) e a legenda pronta, posta no Instagram e marca como publicado.
- **Histórico** de quem fez o quê em cada post.

## Experimente sem instalar nada

Enquanto o arquivo `js/config.js` estiver sem os dados do Supabase, o site roda em **modo demonstração**. Ele mostra os posts já publicados e salva o que você fizer só no seu navegador, e uma faixa no topo deixa trocar de usuário (aluno, professor, responsável).

```bash
# na pasta do projeto
python -m http.server 8000
# abra http://localhost:8000
```

## Como funciona por dentro

```
index.html            página única do site
css/estilo.css        visual da interface
css/slides.css        visual dos slides do Instagram
js/config.js          configurações: Supabase, cores, categorias, domínio de e-mail
js/api.js             TODA a comunicação com o banco de dados (Supabase ou modo demonstração)
js/app.js             telas: entrada, lista, calendário, participantes, página do post
js/slides.js          gerador de slides, prévia e exportação (.zip)
js/posts-publicados.js posts já publicados antes do sistema (histórico)
js/dados-demo.js      pessoas de exemplo do modo demonstração
js/artigos.js         buscador de artigos (OpenAlex) e formatação ABNT
supabase/schema.sql   banco de dados e regras de acesso
supabase/convites.exemplo.sql  modelo da lista de convites de cada turma
supabase/importar-posts-antigos.sql  coloca o histórico no banco
img/                  símbolo do curso, selo dos posts, slide final e artes dos posts publicados
docs/                 guias de instalação, uso e manutenção
```

O site não precisa de build nem de servidor próprio. São arquivos estáticos hospedados de graça no **GitHub Pages**, e o login, o banco de dados e as imagens ficam no **Supabase** (plano gratuito).

> **Sobre o Supabase:** ele foi escolhido por ser gratuito e simples, mas pode ser preciso trocá-lo no futuro. Por isso toda a comunicação com o banco está isolada em `js/api.js`. Para mudar de serviço, basta reescrever esse arquivo mantendo os mesmos nomes de funções. Veja [docs/manutencao.md](docs/manutencao.md).

## Privacidade

Nomes e e-mails da turma **não ficam no GitHub**. Eles ficam em `supabase/convites.sql` e `js/dados-demo.local.js`, que estão no `.gitignore` e existem só no computador de quem administra o projeto. Cada turma nova cria os seus a partir dos modelos.

## Documentação

- [Instalação (Supabase + GitHub Pages)](docs/instalacao.md): para quem vai colocar o sistema no ar.
- [Guia de uso](docs/guia-de-uso.md): para alunos e professores.
- [Manutenção e evolução](docs/manutencao.md): para quem for cuidar do projeto nas próximas turmas.

## Como contribuir

Este é um projeto aberto para as próximas turmas da extensão. Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Créditos

Criado por **Daniel Moure Monteiro** (Engenharia de Alimentos, UFRRJ, turma de extensão 2026.2) para a extensão de divulgação científica do curso.
Licença [MIT](LICENSE): pode usar, copiar e modificar, mantendo o crédito.
