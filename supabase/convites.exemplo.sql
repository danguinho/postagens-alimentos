-- =====================================================================
-- Convites da turma: quem se cadastrar com um destes e-mails já entra
-- com o papel e a turma definidos aqui, sem precisar de liberação.
--
-- COMO USAR: copie este arquivo para "convites.sql" (que não vai para o
-- GitHub), troque pelos dados reais e rode no Supabase > SQL Editor,
-- DEPOIS do schema.sql. Pode rodar de novo a cada turma nova.
--
-- papel: professor | pos (pós-graduação, revisa como professor)
--        | responsavel (aluno que publica no Instagram) | aluno
-- =====================================================================
insert into public.convites (email, nome, papel, turma) values
  ('professora@ufrrj.br', 'Profª Dra. Nome da Professora', 'professor', '2026.2'),
  ('mestranda@ufrrj.br', 'Nome da Mestranda', 'pos', '2026.2'),
  ('aluna@ufrrj.br', 'Nome da Aluna', 'aluno', '2026.2')
on conflict (email) do update set nome = excluded.nome, papel = excluded.papel, turma = excluded.turma;
