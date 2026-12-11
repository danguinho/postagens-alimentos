// =====================================================================
// Camada de dados
//
// TODA a comunicação com o banco de dados passa por este arquivo.
// Se um dia o projeto trocar o Supabase por outro serviço, basta
// reescrever as funções de "supabaseApi" mantendo os mesmos nomes
// e o mesmo formato de retorno — as telas (app.js) não precisam mudar.
// =====================================================================
import { SUPABASE_URL, SUPABASE_ANON_KEY, MODO_DEMO } from "./config.js";
import { POSTS_PUBLICADOS } from "./posts-publicados.js";

// Modo demonstração: usa a turma real se existir o arquivo local (fora do GitHub),
// senão usa as pessoas de exemplo.
const DADOS = MODO_DEMO
  ? await import("./dados-demo.local.js").catch(() => import("./dados-demo.js"))
  : {};

// ---------------------------------------------------------------------
// Regras de status (as mesmas do schema.sql, repetidas aqui para o
// site avisar antes de tentar salvar)
// ---------------------------------------------------------------------
// Revisores: professores e pós-graduação (mestrandos/doutorandos) têm as mesmas permissões
export const REVISORES = ["professor", "pos"];
export const ehRevisor = (papel) => REVISORES.includes(papel);

export function podeMudarStatus(papel, de, para) {
  if (de === para) return true;
  if (["aprovado", "ajustes"].includes(para)) return ehRevisor(papel);
  if (para === "publicado") return ehRevisor(papel) || papel === "responsavel";
  return ["aluno", "responsavel", ...REVISORES].includes(papel);
}

// Reduz a imagem antes de enviar (máx. 1600 px, JPEG) para economizar espaço
async function reduzirImagem(arquivo, max = 1600, qualidade = 0.85) {
  const url = URL.createObjectURL(arquivo);
  const img = await new Promise((ok, erro) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = erro;
    i.src = url;
  });
  const escala = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(url);
  return new Promise((ok) => canvas.toBlob(ok, "image/jpeg", qualidade));
}

// =====================================================================
// Implementação com Supabase
// =====================================================================
async function criarSupabaseApi() {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  // Chegou por link de convite ou de "esqueci minha senha"? (o Supabase manda type=invite / type=recovery)
  const parametros = new URLSearchParams(location.hash.replace(/^#/, "") + "&" + location.search.replace(/^\?/, ""));
  let precisaSenha = ["invite", "recovery"].includes(parametros.get("type"));
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  sb.auth.onAuthStateChange((evento) => { if (evento === "PASSWORD_RECOVERY") precisaSenha = true; });
  let perfil = null;

  const ok = ({ data, error }) => {
    if (error) throw new Error(traduzirErro(error.message));
    return data;
  };

  async function carregarPerfil() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return (perfil = null);
    perfil = ok(await sb.from("perfis").select("*").eq("id", user.id).single());
    return perfil;
  }

  return {
    modoDemo: false,
    async iniciar() { return carregarPerfil(); },
    usuarioAtual: () => perfil,

    async entrar(email, senha) {
      ok(await sb.auth.signInWithPassword({ email, password: senha }));
      return carregarPerfil();
    },
    async cadastrar(nome, email, senha) {
      const dados = ok(await sb.auth.signUp({ email, password: senha, options: { data: { nome } } }));
      // se o Supabase pedir confirmação de e-mail, ainda não há sessão
      if (!dados.session) return { precisaConfirmar: true };
      await carregarPerfil();
      return { precisaConfirmar: false };
    },
    async redefinirSenha(email) {
      ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] }));
    },
    async sair() { await sb.auth.signOut(); perfil = null; },
    precisaDefinirSenha: () => precisaSenha,
    async definirSenha(senha) {
      ok(await sb.auth.updateUser({ password: senha }));
      precisaSenha = false;
    },

    async listarPerfis() {
      return ok(await sb.from("perfis").select("*").order("nome"));
    },
    async mudarPapel(id, papel) {
      ok(await sb.from("perfis").update({ papel }).eq("id", id));
    },
    async mudarTurma(id, turma) {
      ok(await sb.from("perfis").update({ turma }).eq("id", id));
    },

    async listarPosts() {
      return ok(await sb.from("posts").select("*").order("atualizado_em", { ascending: false }));
    },
    async obterPost(id) {
      return ok(await sb.from("posts").select("*").eq("id", id).single());
    },
    async criarPost(campos) {
      return ok(await sb.from("posts").insert({ ...campos, autor_id: perfil.id }).select().single());
    },
    async salvarPost(id, campos) {
      return ok(await sb.from("posts").update(campos).eq("id", id).select().single());
    },
    async apagarPost(id) {
      ok(await sb.from("posts").delete().eq("id", id));
    },

    async listarComentarios(postId) {
      return ok(await sb.from("comentarios").select("*").eq("post_id", postId).order("criado_em"));
    },
    async criarComentario(c) {
      return ok(await sb.from("comentarios").insert({ ...c, autor_id: perfil.id }).select().single());
    },
    async resolverComentario(id) {
      ok(await sb.from("comentarios").update({ resolvido: true }).eq("id", id));
    },

    async listarHistorico(postId) {
      return ok(await sb.from("historico").select("*").eq("post_id", postId).order("criado_em", { ascending: false }));
    },
    async registrar(postId, acao) {
      await sb.from("historico").insert({ post_id: postId, autor_id: perfil.id, acao });
    },

    async enviarImagem(arquivo, { max = 1600, qualidade = 0.85 } = {}) {
      const blob = await reduzirImagem(arquivo, max, qualidade);
      const caminho = `${perfil.id}/${Date.now()}.jpg`;
      ok(await sb.storage.from("imagens").upload(caminho, blob, { contentType: "image/jpeg" }));
      return sb.storage.from("imagens").getPublicUrl(caminho).data.publicUrl;
    },
  };
}

function traduzirErro(msg) {
  const mapa = {
    "Invalid login credentials": "E-mail ou senha incorretos.",
    "User already registered": "Este e-mail já está cadastrado.",
    "Email not confirmed": "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).",
    "Password should be at least 6 characters": "A senha precisa ter pelo menos 6 caracteres.",
  };
  return mapa[msg] || msg;
}

// =====================================================================
// MODO DEMONSTRAÇÃO — tudo fica salvo só neste navegador (localStorage)
// Serve para testar o site antes de configurar o Supabase.
// =====================================================================
const CHAVE = "postagens-demo-v10";

function dadosIniciais() {
  const agora = new Date().toISOString();
  const perfis = DADOS.PESSOAS_DEMO.map((p) => ({ ...p, turma: DADOS.TURMA_DEMO, criado_em: agora }));

  // Posts reais já publicados no @alimentos.ufrrj (ver js/posts-publicados.js)
  const publicados = POSTS_PUBLICADOS.map((p, i) => ({
    id: `p-${i + 1}`, titulo: p.titulo, categoria: p.categoria, autor_id: DADOS.AUTORES_POSTS?.[p.titulo] || DADOS.AUTOR_IMPORTADOS, responsavel_id: null,
    status: "publicado", conteudo: JSON.parse(JSON.stringify(p.conteudo)),
    data_agendada: null, data_publicada: p.data_publicada, link_instagram: null, criado_em: agora, atualizado_em: agora,
  }));

  return { usuario: DADOS.USUARIO_INICIAL, perfis, posts: publicados, comentarios: [], historico: [] };
}

function criarDemoApi() {
  let bd = JSON.parse(localStorage.getItem(CHAVE) || "null") || dadosIniciais();
  const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(bd));
  const id = () => Math.random().toString(36).slice(2, 10);
  const agora = () => new Date().toISOString();
  const eu = () => bd.perfis.find((p) => p.id === bd.usuario) || null;
  const copia = (x) => JSON.parse(JSON.stringify(x));
  salvar();

  return {
    modoDemo: true,
    async iniciar() { return eu(); },
    usuarioAtual: eu,

    // login de mentira: escolhe um usuário da lista
    usuariosDemo: () => copia(bd.perfis),
    trocarUsuarioDemo(uid) { bd.usuario = uid; salvar(); },
    reiniciarDemo() { localStorage.removeItem(CHAVE); bd = dadosIniciais(); salvar(); },

    async entrar(email) {
      const p = bd.perfis.find((x) => x.email === email.toLowerCase());
      if (!p) throw new Error("No modo demonstração, use um dos e-mails da lista abaixo.");
      bd.usuario = p.id; salvar(); return eu();
    },
    async cadastrar(nome, email) {
      if (bd.perfis.some((p) => p.email === email.toLowerCase())) throw new Error("Este e-mail já está cadastrado.");
      const novo = { id: "u-" + id(), nome, email: email.toLowerCase(), papel: "pendente", criado_em: agora() };
      bd.perfis.push(novo); bd.usuario = novo.id; salvar();
      return { precisaConfirmar: false };
    },
    async redefinirSenha() {},
    async sair() { bd.usuario = null; salvar(); },
    precisaDefinirSenha: () => false,
    async definirSenha() {},

    async listarPerfis() { return copia(bd.perfis); },
    async mudarPapel(uid, papel) {
      if (!ehRevisor(eu()?.papel)) throw new Error("Só professores podem mudar papéis.");
      bd.perfis.find((p) => p.id === uid).papel = papel; salvar();
    },

    async mudarTurma(uid, turma) {
      if (!ehRevisor(eu()?.papel)) throw new Error("Só professores podem mudar a turma.");
      bd.perfis.find((p) => p.id === uid).turma = turma; salvar();
    },

    async listarPosts() {
      return copia(bd.posts).sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em));
    },
    async obterPost(pid) { return copia(bd.posts.find((p) => p.id === pid)); },
    async criarPost(campos) {
      const novo = { id: "p-" + id(), categoria: "CONHECIMENTO", responsavel_id: null, status: "rascunho",
        data_agendada: null, data_publicada: null, link_instagram: null,
        ...campos, autor_id: bd.usuario, criado_em: agora(), atualizado_em: agora() };
      bd.posts.push(novo); salvar(); return copia(novo);
    },
    async salvarPost(pid, campos) {
      const p = bd.posts.find((x) => x.id === pid);
      const papel = eu().papel;
      if (campos.status && !podeMudarStatus(papel, p.status, campos.status))
        throw new Error("Você não tem permissão para essa mudança de status.");
      if (!ehRevisor(papel)) { delete campos.data_agendada; delete campos.autor_id; }
      Object.assign(p, campos, { atualizado_em: agora() }); salvar(); return copia(p);
    },
    async apagarPost(pid) { bd.posts = bd.posts.filter((p) => p.id !== pid); salvar(); },

    async listarComentarios(pid) { return copia(bd.comentarios.filter((c) => c.post_id === pid)); },
    async criarComentario(c) {
      const novo = { id: "c-" + id(), slide: null, trecho: null, sugestao: null, texto: null, ...c,
        autor_id: bd.usuario, resolvido: false, criado_em: agora() };
      bd.comentarios.push(novo); salvar(); return copia(novo);
    },
    async resolverComentario(cid) { bd.comentarios.find((c) => c.id === cid).resolvido = true; salvar(); },

    async listarHistorico(pid) {
      return copia(bd.historico.filter((h) => h.post_id === pid)).sort((a, b) => b.criado_em.localeCompare(a.criado_em));
    },
    async registrar(pid, acao) {
      bd.historico.push({ id: "h-" + id(), post_id: pid, autor_id: bd.usuario, acao, criado_em: agora() }); salvar();
    },

    async enviarImagem(arquivo, { max = 1080, qualidade = 0.8 } = {}) {
      const blob = await reduzirImagem(arquivo, Math.min(max, 1080), Math.min(qualidade, 0.85));
      return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    },
  };
}

export const api = MODO_DEMO ? criarDemoApi() : await criarSupabaseApi();
