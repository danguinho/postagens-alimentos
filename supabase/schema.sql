-- =====================================================================
-- Postagens @alimentos.ufrrj — estrutura do banco de dados (Supabase)
--
-- Como usar: no painel do Supabase, abra "SQL Editor", cole este arquivo
-- inteiro e clique em "Run". Pode rodar de novo sem perder dados.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Convites
--    Quem se cadastrar com um destes e-mails já entra com o papel e a
--    turma definidos aqui (sem precisar de liberação).
--    papel: professor | pos (pós-graduação, mesmas permissões de professor)
--           | responsavel (aluno que publica no Instagram) | aluno
-- ---------------------------------------------------------------------
create table if not exists public.convites (
  email text primary key,
  nome  text not null,
  papel text not null check (papel in ('aluno', 'responsavel', 'pos', 'professor')),
  turma text
);

-- Os convites de cada turma ficam em um arquivo separado (supabase/convites.sql),
-- que NÃO vai para o GitHub, para não publicar nomes e e-mails.
-- Veja o modelo em supabase/convites.exemplo.sql.

-- ---------------------------------------------------------------------
-- 2. Perfis
--    papel: pendente     -> se cadastrou, aguarda um professor liberar
--           aluno        -> escreve posts
--           responsavel  -> aluno que também publica no Instagram
--           pos          -> pós-graduação (revisa, como professor)
--           professor    -> revisa, aprova, agenda e libera alunos
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text not null,
  email     text not null,
  papel     text not null default 'pendente'
            check (papel in ('pendente', 'aluno', 'responsavel', 'pos', 'professor')),
  turma     text,
  criado_em timestamptz not null default now()
);

-- (para quem já tinha rodado uma versão anterior deste arquivo)
alter table public.perfis add column if not exists turma text;
alter table public.perfis drop constraint if exists perfis_papel_check;
alter table public.perfis add constraint perfis_papel_check
  check (papel in ('pendente', 'aluno', 'responsavel', 'pos', 'professor'));

-- Cria o perfil automaticamente quando alguém se cadastra
create or replace function public.criar_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  convite public.convites;
begin
  select * into convite from public.convites
   where lower(email) = lower(new.email);

  insert into public.perfis (id, nome, email, papel, turma)
  values (
    new.id,
    coalesce(convite.nome, new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    new.email,
    coalesce(convite.papel, 'pendente'),
    convite.turma
  );
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- Funções de apoio usadas nas regras de acesso
create or replace function public.meu_papel()
returns text language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid()
$$;

create or replace function public.sou_ativo()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('aluno', 'responsavel', 'pos', 'professor'), false)
$$;

-- professores e pós-graduação revisam (mesmas permissões)
create or replace function public.sou_professor()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('professor', 'pos'), false)
$$;

-- ---------------------------------------------------------------------
-- 3. Posts
--    conteudo (JSON): { capa: {...}, slides: [...], referencias: [...] }
-- ---------------------------------------------------------------------
create table if not exists public.posts (
  id              uuid primary key default gen_random_uuid(),
  titulo          text not null,
  categoria       text not null default 'CONHECIMENTO',
  autor_id        uuid not null references public.perfis (id),
  responsavel_id  uuid references public.perfis (id),
  status          text not null default 'rascunho'
                  check (status in ('rascunho', 'revisao', 'ajustes', 'aprovado', 'publicado')),
  conteudo        jsonb not null default '{}'::jsonb,
  data_agendada   date,
  data_publicada  date,
  link_instagram  text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index if not exists posts_status_idx on public.posts (status);

-- Regras de mudança de status (valem mesmo se alguém tentar burlar o site)
create or replace function public.validar_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p text := public.meu_papel();
begin
  new.atualizado_em := now();

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    -- só professor aprova, pede ajustes ou agenda
    if new.status in ('aprovado', 'ajustes') and not public.sou_professor() then
      raise exception 'Só professores podem aprovar ou pedir ajustes.';
    end if;
    -- publicar: professor ou aluno responsável pela postagem
    if new.status = 'publicado' and not (public.sou_professor() or p = 'responsavel') then
      raise exception 'Só o responsável pela postagem ou um professor pode marcar como publicado.';
    end if;
  end if;

  -- alunos não mudam a autoria nem a data agendada
  if tg_op = 'UPDATE' and not public.sou_professor() then
    new.autor_id := old.autor_id;
    new.data_agendada := old.data_agendada;
  end if;
  return new;
end $$;

drop trigger if exists antes_de_salvar_post on public.posts;
create trigger antes_de_salvar_post
  before insert or update on public.posts
  for each row execute function public.validar_post();

-- ---------------------------------------------------------------------
-- 4. Comentários e sugestões dos professores
--    trecho + sugestao = sugestão de troca de texto (o autor pode aceitar)
-- ---------------------------------------------------------------------
create table if not exists public.comentarios (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  autor_id   uuid not null references public.perfis (id),
  slide      int,
  trecho     text,
  sugestao   text,
  texto      text,
  resolvido  boolean not null default false,
  criado_em  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. Histórico (quem fez o quê e quando)
-- ---------------------------------------------------------------------
create table if not exists public.historico (
  id        uuid primary key default gen_random_uuid(),
  post_id   uuid not null references public.posts (id) on delete cascade,
  autor_id  uuid references public.perfis (id),
  acao      text not null,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. Regras de acesso (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.convites enable row level security;
alter table public.perfis      enable row level security;
alter table public.posts       enable row level security;
alter table public.comentarios enable row level security;
alter table public.historico   enable row level security;

-- perfis
drop policy if exists "ver perfis" on public.perfis;
create policy "ver perfis" on public.perfis for select
  using (id = auth.uid() or public.sou_ativo());

drop policy if exists "editar o proprio nome" on public.perfis;
create policy "editar o proprio nome" on public.perfis for update
  using (id = auth.uid() or public.sou_professor());

-- impede que alguém mude o próprio papel (só professor muda papéis)
create or replace function public.proteger_papel()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() vazio = mudança feita pelo painel do Supabase (dono do projeto): liberada
  if auth.uid() is not null
     and (new.papel is distinct from old.papel or new.turma is distinct from old.turma)
     and not public.sou_professor() then
    raise exception 'Só professores podem mudar papéis e turmas.';
  end if;
  return new;
end $$;
drop trigger if exists antes_de_mudar_papel on public.perfis;
create trigger antes_de_mudar_papel
  before update on public.perfis
  for each row execute function public.proteger_papel();

-- posts: todos os participantes ativos veem todos os posts
drop policy if exists "ver posts" on public.posts;
create policy "ver posts" on public.posts for select using (public.sou_ativo());

drop policy if exists "criar posts" on public.posts;
create policy "criar posts" on public.posts for insert
  with check (public.sou_ativo() and autor_id = auth.uid());

drop policy if exists "editar posts" on public.posts;
create policy "editar posts" on public.posts for update using (
  public.sou_professor()
  or autor_id = auth.uid()
  or public.meu_papel() = 'responsavel'
);

drop policy if exists "apagar posts" on public.posts;
create policy "apagar posts" on public.posts for delete using (
  public.sou_professor() or (autor_id = auth.uid() and status = 'rascunho')
);

-- comentários
drop policy if exists "ver comentarios" on public.comentarios;
create policy "ver comentarios" on public.comentarios for select using (public.sou_ativo());

drop policy if exists "criar comentarios" on public.comentarios;
create policy "criar comentarios" on public.comentarios for insert
  with check (public.sou_ativo() and autor_id = auth.uid());

drop policy if exists "resolver comentarios" on public.comentarios;
create policy "resolver comentarios" on public.comentarios for update using (
  public.sou_professor()
  or autor_id = auth.uid()
  or exists (select 1 from public.posts p where p.id = post_id and p.autor_id = auth.uid())
);

-- histórico
drop policy if exists "ver historico" on public.historico;
create policy "ver historico" on public.historico for select using (public.sou_ativo());

drop policy if exists "registrar historico" on public.historico;
create policy "registrar historico" on public.historico for insert
  with check (public.sou_ativo() and autor_id = auth.uid());

-- ---------------------------------------------------------------------
-- 7. Imagens (Storage)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('imagens', 'imagens', true)
on conflict (id) do nothing;

drop policy if exists "enviar imagens" on storage.objects;
create policy "enviar imagens" on storage.objects for insert to authenticated
  with check (bucket_id = 'imagens' and public.sou_ativo());

drop policy if exists "ver imagens" on storage.objects;
create policy "ver imagens" on storage.objects for select
  using (bucket_id = 'imagens');
