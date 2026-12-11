# Como contribuir

Que bom que você quer melhorar o sistema! Ele foi feito para passar de turma em turma.

## Antes de começar
1. Leia o [README](README.md) e rode o site no seu computador (VS Code + Live Server). Ele abre em modo demonstração, sem precisar de banco de dados.
2. Veja as ideias em aberto em [docs/manutencao.md](docs/manutencao.md) e nas *Issues* do GitHub.

## Onde mexer
| Quero mudar... | Arquivo |
|---|---|
| Cores, categorias, chamadas, link do Drive | `js/config.js` |
| Visual da interface | `css/estilo.css` |
| Visual dos slides do Instagram | `css/slides.css` e `js/slides.js` |
| Telas e botões | `js/app.js` |
| Comunicação com o banco | `js/api.js` (só ele conversa com o Supabase) |
| Tabelas e permissões | `supabase/schema.sql` |

## Regras de ouro
- **Nunca** publique nomes, e-mails, senhas ou a chave `service_role` do Supabase. Dados da turma ficam em `supabase/convites.sql` e `js/dados-demo.local.js`, que o `.gitignore` não envia.
- Se mudar uma permissão no site, mude também no `schema.sql`. É o banco que realmente protege os dados.
- Teste no modo demonstração (claro e escuro, computador e celular) antes de enviar.
- Escreva a mensagem do commit em português, dizendo o que mudou.

## Enviando a melhoria
1. Faça um *fork* do repositório (ou peça acesso ao dono).
2. Crie um *branch*, faça as mudanças e envie um *Pull Request* explicando o que mudou e por quê.
