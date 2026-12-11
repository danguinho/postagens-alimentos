-- =====================================================================
-- Professores já cadastrados como administradores
--
-- Quem estiver nesta lista entra como PROFESSOR assim que a conta for
-- criada. O jeito mais fácil é CONVIDAR (Supabase > Authentication >
-- Users > Invite user): o professor recebe um e-mail, clica no link e
-- só cria a senha.
--
-- Alunos e pós-graduação NÃO precisam estar aqui: eles se cadastram
-- sozinhos no site e um professor libera em "Participantes".
--
-- COMO USAR: copie para convites.sql (fora do GitHub), troque pelos e-mails reais e rode no Supabase > SQL Editor,
-- DEPOIS do schema.sql. Pode rodar de novo quando quiser.
-- =====================================================================
insert into public.convites (email, nome, papel, turma) values
  ('professora@ufrrj.br', 'Profª Dra. Nome da Professora', 'professor', '2026.2'),
  ('professor@gmail.com', 'Prof. Dr. Nome do Professor', 'professor', '2026.2')
on conflict (email) do update set nome = excluded.nome, papel = excluded.papel, turma = excluded.turma;
