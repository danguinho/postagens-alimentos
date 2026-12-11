// =====================================================================
// Telas do site. Os dados vêm de api.js; os slides, de slides.js.
// =====================================================================
import { api, podeMudarStatus, ehRevisor } from "./api.js";
import { buscarArtigos, referenciaABNT } from "./artigos.js";
import { CATEGORIAS, CHAMADAS, CREDITOS, DOMINIOS_PERMITIDOS, DRIVE_URL } from "./config.js";
import { LAYOUTS, VEREDITOS, CAMPOS_TEXTO, modoCanva, totalSlides, esc, textoParaHtml, aplicarVisual, montarSlides, verificarPost,
         renderizarPrevia, baixarPacote } from "./slides.js";

aplicarVisual();
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const app = $("#app");
const LOGO = "img/logo-horizontal.png";

let perfil = null;
let perfis = [];
let alteracoesPendentes = false;

// ---------------------------------------------------------------------
// utilidades
// ---------------------------------------------------------------------
const PAPEIS = { pendente: "Aguardando liberação", aluno: "Aluno(a)", responsavel: "Aluno(a) · publica no Instagram", pos: "Pós-graduação · revisão", professor: "Professor(a)" };
const STATUS = { rascunho: "Rascunho", revisao: "Em revisão", ajustes: "Ajustes pedidos", aprovado: "Agendado", publicado: "Publicado" };
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const hojeISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fmtData = (iso) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
const fmtCurta = (iso) => (iso ? fmtData(iso).slice(0, 5) : "");
const fmtDataHora = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
function tempoAtras(iso) {
  const min = Math.round((Date.now() - new Date(iso)) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : d < 30 ? `há ${d} dias` : fmtData(iso);
}
// ---------- tema claro / escuro ----------
const temaAtual = () => document.documentElement.dataset.tema || "claro";
function trocarTema() {
  const novo = temaAtual() === "escuro" ? "claro" : "escuro";
  document.documentElement.dataset.tema = novo;
  try { localStorage.setItem("tema", novo); } catch (e) {}
  $$(".botao-tema").forEach(atualizarBotaoTema);
}
function atualizarBotaoTema(b) {
  const escuro = temaAtual() === "escuro";
  b.textContent = escuro ? "☀️" : "🌙";
  b.title = b.ariaLabel = escuro ? "Usar tema claro" : "Usar tema escuro";
}
const botaoTemaHtml = `<button type="button" class="botao-tema fantasma"></button>`;
function ligarBotoesTema() { $$(".botao-tema").forEach((b) => { atualizarBotaoTema(b); b.onclick = trocarTema; }); }
// segue o sistema enquanto a pessoa não escolher manualmente
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  let escolhido = null; try { escolhido = localStorage.getItem("tema"); } catch (_) {}
  if (!escolhido) { document.documentElement.dataset.tema = e.matches ? "escuro" : "claro"; $$(".botao-tema").forEach(atualizarBotaoTema); }
});

const nomeDe = (id) => perfis.find((p) => p.id === id)?.nome || "—";

// ---------- ícones por papel ----------
// professor: selo com capelo e estrela · pós-graduação: frasco de laboratório · aluno: folhinha
const ICONES = {
  professor: `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7A68C4"/><stop offset="1" stop-color="#3D905C"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#gp)"/><path d="M4.5 10 12 6.5 19.5 10 12 13.5Z" fill="#fff"/><path d="M8 11.8v2.6c0 1.2 1.8 2.1 4 2.1s4-.9 4-2.1v-2.6L12 13.6Z" fill="#fff" opacity=".85"/><path d="M18.3 10.6v3.4" stroke="#B9EBA4" stroke-width="1.2" stroke-linecap="round"/><path d="m18 3.2.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2Z" fill="#FFE08A"/></svg>`,
  pos: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#3D905C"/><path d="M10 6h4M10.6 6v4.2L7.4 16a1.3 1.3 0 0 0 1.1 2h7a1.3 1.3 0 0 0 1.1-2l-3.2-5.8V6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.8 14.6h6.4l.9 1.7a.6.6 0 0 1-.5.9H8.4a.6.6 0 0 1-.5-.9Z" fill="#B9EBA4"/></svg>`,
  aluno: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 7-7" fill="none" stroke="#3D905C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
ICONES.responsavel = ICONES.aluno;
const TITULO_ICONE = { professor: "Professor(a)", pos: "Pós-graduação", aluno: "Aluno(a)", responsavel: "Aluno(a) · publica no Instagram" };
const iconePapel = (papel) => ICONES[papel] ? `<span class="icone-papel ip-${papel}" title="${TITULO_ICONE[papel]}">${ICONES[papel]}</span>` : "";
// nome com o ícone do papel (busca pelo id ou, nos créditos, pelo nome)
function nomeHtml(id) {
  const p = perfis.find((x) => x.id === id);
  return p ? `<span class="nome-pessoa">${iconePapel(p.papel)}${esc(p.nome)}</span>` : "—";
}
function nomeLivreHtml(nome) {
  const p = perfis.find((x) => x.nome.toLowerCase() === String(nome).trim().toLowerCase());
  return p ? nomeHtml(p.id) : esc(nome);
}
const iniciais = (nome = "") => nome.split(/\s+/).filter((p) => !/^(prof|dr)/i.test(p)).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
// créditos: quem escreveu o texto e quem fez os slides (se for outra pessoa)
function creditos(p) {
  const c = p.conteudo?.creditos || {};
  const texto = (c.texto || "").trim() || nomeDe(p.autor_id);
  const arte = (c.arte || "").trim();
  return { texto, arte: arte && arte !== texto ? arte : "" };
}
const creditosHtml = (p) => { const c = creditos(p); return `texto: ${nomeLivreHtml(c.texto)}${c.arte ? ` · slides: ${nomeLivreHtml(c.arte)}` : ""}`; };
const tituloLimpo = (t = "") => t.replace(/\*\*/g, "").trim();

function rotuloStatus(p) {
  if (p.status === "aprovado") return p.data_agendada ? `Agendado ${fmtCurta(p.data_agendada)}` : "Aprovado · sem data";
  if (p.status === "publicado") return p.data_publicada ? `Publicado ${fmtCurta(p.data_publicada)}` : "Publicado";
  return STATUS[p.status];
}
const badge = (p) => `<span class="status st-${p.status}">${esc(rotuloStatus(p))}</span>`;

function toast(msg) {
  $$(".toast").forEach((x) => x.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; t.setAttribute("role", "status");
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// Janela de diálogo com campos; resolve com os valores do formulário ou null
function modal(titulo, camposHtml, textoConfirmar = "Confirmar", validar = () => null) {
  return new Promise((resolver) => {
    const fundo = document.createElement("div");
    fundo.className = "modal-fundo";
    fundo.innerHTML = `<form class="modal cartao" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <h2>${esc(titulo)}</h2>${camposHtml}<div class="msg"></div>
      <div class="acoes"><button type="button" class="fantasma" data-cancelar>Cancelar</button>
      <button type="submit" class="principal">${esc(textoConfirmar)}</button></div></form>`;
    document.body.appendChild(fundo);
    const form = $("form", fundo);
    const fechar = (v) => { fundo.remove(); resolver(v); };
    $("[data-cancelar]", fundo).onclick = () => fechar(null);
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(null); });
    form.onsubmit = (e) => {
      e.preventDefault();
      const valores = Object.fromEntries(new FormData(form));
      const erro = validar(valores);
      if (erro) { $(".msg", form).innerHTML = `<div class="erro">${esc(erro)}</div>`; return; }
      fechar(valores);
    };
    ($("input, select, textarea", form) || $("button[type=submit]", form)).focus();
  });
}

async function tentar(fn, msgOk) {
  try { const r = await fn(); if (msgOk) toast(msgOk); return r; }
  catch (e) { console.error(e); toast("⚠️ " + (e.message || "Algo deu errado.")); throw e; }
}

// ---------------------------------------------------------------------
// estrutura geral (topo + menu)
// ---------------------------------------------------------------------
function moldura(ativo) {
  const prof = ehRevisor(perfil.papel);
  const pendentes = perfis.filter((p) => p.papel === "pendente").length;
  const demo = api.modoDemo ? `<div class="faixa-demo"><div class="dentro">
      <strong>Modo demonstração</strong><span class="so-desktop"> — os dados ficam só neste navegador.</span> Ver como:
      <select id="demo-usuario">${api.usuariosDemo().map((u) => `<option value="${u.id}" ${u.id === perfil.id ? "selected" : ""}>${esc(u.nome)} (${PAPEIS[u.papel]})</option>`).join("")}</select>
      <button id="demo-reiniciar">Recomeçar teste</button></div></div>` : "";
  app.innerHTML = `${demo}
    <header class="topo"><div class="topo-dentro">
      <a class="marca" href="#/posts"><img src="${LOGO}" alt="Engenharia de Alimentos"><span>Postagens</span></a>
      <nav class="menu" aria-label="Menu principal">
        <a href="#/posts" class="${ativo === "posts" ? "ativo" : ""}">Posts</a>
        <a href="#/calendario" class="${ativo === "calendario" ? "ativo" : ""}">Calendário</a>
        ${prof ? `<a href="#/participantes" class="${ativo === "participantes" ? "ativo" : ""}">Participantes${pendentes ? ` (${pendentes})` : ""}</a>` : ""}
        ${DRIVE_URL ? `<a href="${esc(DRIVE_URL)}" target="_blank" rel="noopener">Drive ↗</a>` : ""}
      </nav>
      <div class="usuario"><div class="avatar" aria-hidden="true">${esc(iniciais(perfil.nome))}</div>
        <div class="nome"><strong>${iconePapel(perfil.papel)}${esc(perfil.nome)}</strong><br><span class="papel-topo">${esc(PAPEIS[perfil.papel])}${perfil.turma ? ` · turma ${esc(perfil.turma)}` : ""}</span></div>
        ${botaoTemaHtml}<button id="sair">Sair</button></div>
    </div></header><main id="conteudo"></main>`;
  ligarBotoesTema();
  $("#sair").onclick = async () => { await api.sair(); perfil = null; location.hash = "#/entrar"; render(); };
  if (api.modoDemo) {
    $("#demo-usuario").onchange = (e) => { api.trocarUsuarioDemo(e.target.value); iniciar(); };
    $("#demo-reiniciar").onclick = () => { if (confirm("Apagar as alterações e voltar ao início (só os posts já publicados)?")) { api.reiniciarDemo(); iniciar(); } };
  }
  return $("#conteudo");
}

// ---------------------------------------------------------------------
// entrar / criar conta
// ---------------------------------------------------------------------
function telaEntrada(aba = "entrar") {
  const demoLista = api.modoDemo ? `<div class="aviso" style="margin-top:16px"><strong>Modo demonstração.</strong> Entre como um destes usuários de teste:
      <div class="demo-usuarios">${api.usuariosDemo().map((u) => `<button type="button" data-uid="${u.id}"><span>${iconePapel(u.papel)}${esc(u.nome)}</span> <small>${PAPEIS[u.papel]}</small></button>`).join("")}</div></div>` : "";
  app.innerHTML = `<div class="tela-entrada"><div class="caixa-entrada cartao" style="position:relative">
    <div style="position:absolute;top:12px;right:12px">${botaoTemaHtml}</div>
    <div class="logo"><img src="${LOGO}" alt="Engenharia de Alimentos UFRRJ"><h1>Postagens @alimentos.ufrrj</h1>
      <p>Espaço da extensão para escrever, revisar e agendar os posts.</p></div>
    <div class="abas" role="tablist"><button class="${aba === "entrar" ? "ativo" : ""}" data-aba="entrar">Entrar</button>
      <button class="${aba === "criar" ? "ativo" : ""}" data-aba="criar">Criar conta</button></div>
    <form id="form-entrada">
      ${aba === "criar" ? `<label class="campo"><span>Nome completo</span><input name="nome" required autocomplete="name"></label>` : ""}
      <label class="campo"><span>E-mail</span>
        <input name="email" type="email" required autocomplete="email" placeholder="seunome@${DOMINIOS_PERMITIDOS[0] || "email.com"}">
        ${aba === "criar" && DOMINIOS_PERMITIDOS.length ? `<div class="dica">Use seu e-mail ${DOMINIOS_PERMITIDOS.map((d) => "@" + d).join(" ou ")}.</div>` : ""}</label>
      <label class="campo"><span>Senha</span><input name="senha" type="password" ${api.modoDemo ? "" : "required minlength=6"} autocomplete="${aba === "criar" ? "new-password" : "current-password"}"></label>
      <div class="msg"></div>
      <button class="principal" style="width:100%">${aba === "criar" ? "Criar conta" : "Entrar"}</button>
      ${aba === "entrar" ? `<p style="text-align:center;margin:12px 0 0"><a href="#" id="esqueci">Esqueci minha senha</a></p>` :
        `<p class="dica">Depois do cadastro, um(a) professor(a) libera seu acesso.</p>`}
    </form>${demoLista}</div></div>`;

  ligarBotoesTema();
  $$("[data-aba]").forEach((b) => (b.onclick = () => telaEntrada(b.dataset.aba)));
  $$("[data-uid]").forEach((b) => (b.onclick = () => { api.trocarUsuarioDemo(b.dataset.uid); iniciar(); }));
  const msg = (html) => ($(".msg").innerHTML = html);
  $("#esqueci")?.addEventListener("click", async (e) => {
    e.preventDefault();
    const email = $("[name=email]").value.trim();
    if (!email) return msg(`<div class="erro">Digite seu e-mail acima primeiro.</div>`);
    await api.redefinirSenha(email);
    msg(`<div class="sucesso">Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.</div>`);
  });
  $("#form-entrada").onsubmit = async (e) => {
    e.preventDefault();
    const { nome, email, senha } = Object.fromEntries(new FormData(e.target));
    const dominio = email.split("@")[1]?.toLowerCase();
    if (aba === "criar" && DOMINIOS_PERMITIDOS.length && !DOMINIOS_PERMITIDOS.some((d) => dominio === d || dominio?.endsWith("." + d)))
      return msg(`<div class="erro">Use seu e-mail ${DOMINIOS_PERMITIDOS.map((d) => "@" + d).join(" ou ")}.</div>`);
    try {
      if (aba === "criar") {
        const r = await api.cadastrar(nome.trim(), email.trim(), senha);
        if (r.precisaConfirmar) return msg(`<div class="sucesso">Conta criada! Abra o e-mail de confirmação que enviamos e depois entre aqui.</div>`);
      } else {
        await api.entrar(email.trim(), senha);
      }
      iniciar();
    } catch (err) { msg(`<div class="erro">${esc(err.message)}</div>`); }
  };
}

// Tela de criar senha: aparece para quem chega pelo e-mail de convite (professores)
// ou pelo link de "esqueci minha senha"
function telaDefinirSenha() {
  const primeiro = (perfil?.nome || "").split(/\s+/).filter((x) => !/^(prof|dr)/i.test(x))[0] || "";
  app.innerHTML = `<div class="tela-entrada"><div class="caixa-entrada cartao">
    <div class="logo"><img src="${LOGO}" alt="Engenharia de Alimentos UFRRJ">
      <h1>${primeiro ? `Bem-vindo(a), ${esc(primeiro)}!` : "Crie sua senha"}</h1>
      <p>Crie uma senha para entrar no sistema de postagens da extensão.</p></div>
    <form id="form-senha">
      <label class="campo"><span>Nova senha</span><input name="senha" type="password" required minlength="6" autocomplete="new-password"></label>
      <label class="campo"><span>Repita a senha</span><input name="senha2" type="password" required minlength="6" autocomplete="new-password"></label>
      <div class="msg"></div>
      <button class="principal" style="width:100%">Salvar senha e entrar</button>
      <p class="dica">Mínimo de 6 caracteres.</p>
    </form></div></div>`;
  $("#form-senha").onsubmit = async (e) => {
    e.preventDefault();
    const { senha, senha2 } = Object.fromEntries(new FormData(e.target));
    if (senha !== senha2) return ($(".msg").innerHTML = `<div class="erro">As senhas não são iguais.</div>`);
    try {
      await api.definirSenha(senha);
      history.replaceState(null, "", "#/posts");
      toast("Senha criada! Bem-vindo(a) ao sistema.");
      iniciar();
    } catch (err) { $(".msg").innerHTML = `<div class="erro">${esc(err.message)}</div>`; }
  };
}

function telaAguardando() {
  app.innerHTML = `<div class="tela-entrada"><div class="caixa-entrada cartao" style="text-align:center">
    <div class="logo"><img src="${LOGO}" alt=""><h1>Quase lá, ${esc(perfil.nome.split(" ")[0])}!</h1>
    <p>Seu cadastro foi recebido. Um(a) professor(a) da extensão precisa liberar seu acesso. Depois disso, é só entrar de novo.</p></div>
    <button id="atualizar" class="principal">Já fui liberado(a)</button> <button id="sair">Sair</button></div></div>`;
  $("#atualizar").onclick = iniciar;
  $("#sair").onclick = async () => { await api.sair(); perfil = null; telaEntrada(); };
}

// ---------------------------------------------------------------------
// lista de posts
// ---------------------------------------------------------------------
const filtros = { status: "todos", meus: false, busca: "" };

async function telaPosts() {
  const main = moldura("posts");
  const posts = await api.listarPosts();
  const hoje = hojeISO();
  const agendados = posts.filter((p) => p.status === "aprovado" && p.data_agendada >= hoje).sort((a, b) => a.data_agendada.localeCompare(b.data_agendada));
  const proximo = agendados[0];
  const conta = (s) => posts.filter((p) => p.status === s).length;
  const mes = hoje.slice(0, 7);
  const pubMes = posts.filter((p) => p.status === "publicado" && p.data_publicada?.startsWith(mes)).length;
  const prof = ehRevisor(perfil.papel);

  const primeiroNome = perfil.nome.split(/\s+/).filter((x) => !/^(prof|dr)/i.test(x))[0] || perfil.nome;
  const IC = {
    cal: `<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`,
    lupa: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>`,
    lapis: `<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>`,
    check: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>`,
  };
  main.innerHTML = `
    <section class="boas-vindas">
      <div><p class="bv-sobre">Extensão · Engenharia de Alimentos UFRRJ${perfil.turma ? ` · turma ${esc(perfil.turma)}` : ""}</p>
        <h1>Olá, ${esc(primeiroNome)}!</h1>
        <p>${prof ? "Acompanhe os textos da turma, revise e agende as próximas postagens." : "Escreva seu próximo post, acompanhe a revisão e veja o que já foi publicado."}</p></div>
      <div class="bv-acoes"><button class="destaque" id="novo">+ Novo post</button>
        ${DRIVE_URL ? `<a class="botao bv-drive" href="${esc(DRIVE_URL)}" target="_blank" rel="noopener">Drive do projeto ↗</a>` : ""}</div>
    </section>
    <div class="metricas">
      <div class="cartao metrica" data-filtro="aprovado"><span class="m-icone mi-roxo">${IC.cal}</span><div><div class="rotulo">Próximo post</div>
        <div class="valor">${proximo ? fmtCurta(proximo.data_agendada) : "—"}</div><div class="extra">${proximo ? esc(proximo.titulo) : "Nada agendado"}</div></div></div>
      <div class="cartao metrica" data-filtro="revisao"><span class="m-icone mi-azul">${IC.lupa}</span><div><div class="rotulo">${prof ? "Esperando revisão" : "Em revisão"}</div>
        <div class="valor">${conta("revisao")}</div><div class="extra">texto(s)</div></div></div>
      <div class="cartao metrica" data-filtro="ajustes"><span class="m-icone mi-laranja">${IC.lapis}</span><div><div class="rotulo">Ajustes pedidos</div>
        <div class="valor">${conta("ajustes")}</div><div class="extra">aguardando o(a) autor(a)</div></div></div>
      <div class="cartao metrica" data-filtro="publicado"><span class="m-icone mi-verde">${IC.check}</span><div><div class="rotulo">Publicados</div>
        <div class="valor">${conta("publicado")}</div><div class="extra">${pubMes} neste mês</div></div></div>
    </div>
    <div class="cartao">
      <div class="filtros" role="toolbar" aria-label="Filtros">
        ${["todos", "rascunho", "revisao", "ajustes", "aprovado", "publicado"].map((s) =>
          `<button class="chip ${filtros.status === s ? "ativo" : ""}" data-status="${s}">${s === "todos" ? "Todos" : s === "aprovado" ? "Agendados" : s === "publicado" ? "Publicados" : STATUS[s]}<span class="n">${s === "todos" ? posts.length : conta(s)}</span></button>`).join("")}
        <button class="chip ${filtros.meus ? "ativo" : ""}" id="meus">Só os meus</button>
        <input type="search" id="busca" placeholder="Buscar por título" value="${esc(filtros.busca)}" aria-label="Buscar">
      </div>
      <ul class="lista-posts" id="lista"></ul>
    </div>`;

  const desenhar = () => {
    let lista = posts.filter((p) => (filtros.status === "todos" || p.status === filtros.status)
      && (!filtros.meus || p.autor_id === perfil.id)
      && (!filtros.busca || p.titulo.toLowerCase().includes(filtros.busca.toLowerCase())));
    if (filtros.status === "aprovado") lista.sort((a, b) => (a.data_agendada || "9").localeCompare(b.data_agendada || "9"));
    if (filtros.status === "publicado") lista.sort((a, b) => (b.data_publicada || "").localeCompare(a.data_publicada || ""));
    $("#lista").innerHTML = lista.length ? lista.map((p) => {
      let meta = `${creditosHtml(p)} · atualizado ${tempoAtras(p.atualizado_em)}`;
      if (p.status === "aprovado" && p.responsavel_id) meta += ` · posta: ${nomeHtml(p.responsavel_id)}`;
      return `<li><a href="#/post/${p.id}"><span class="titulo">${esc(p.titulo)}</span>${badge(p)}<span class="meta">${meta}</span></a></li>`;
    }).join("") : `<li class="vazio">Nenhum post por aqui.</li>`;
  };
  desenhar();
  $$("[data-status]").forEach((b) => (b.onclick = () => { filtros.status = b.dataset.status; telaPosts(); }));
  $$("[data-filtro]").forEach((b) => (b.onclick = () => { filtros.status = b.dataset.filtro; telaPosts(); }));
  $("#meus").onclick = () => { filtros.meus = !filtros.meus; telaPosts(); };
  $("#busca").oninput = (e) => { filtros.busca = e.target.value; desenhar(); };
  $("#novo").onclick = () => (location.hash = "#/post/novo");
}

// ---------------------------------------------------------------------
// calendário
// ---------------------------------------------------------------------
let mesCal = hojeISO().slice(0, 7);

async function telaCalendario() {
  const main = moldura("calendario");
  const posts = await api.listarPosts();
  const [ano, mes] = mesCal.split("-").map(Number);
  const primeiro = new Date(ano, mes - 1, 1);
  const inicio = new Date(primeiro); inicio.setDate(1 - primeiro.getDay());
  const hoje = hojeISO();
  const itens = posts.flatMap((p) => {
    if (p.status === "aprovado" && p.data_agendada) return [{ p, data: p.data_agendada }];
    if (p.status === "publicado" && p.data_publicada) return [{ p, data: p.data_publicada }];
    return [];
  });
  const semData = posts.filter((p) => p.status === "aprovado" && !p.data_agendada);
  const dias = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicio); d.setDate(inicio.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (i >= 35 && d.getMonth() !== mes - 1) break;
    const doDia = itens.filter((x) => x.data === iso);
    dias.push(`<div class="cal-dia ${d.getMonth() !== mes - 1 ? "fora" : ""} ${iso === hoje ? "hoje" : ""}">
      <span class="num">${d.getDate()}</span>
      ${doDia.map(({ p }) => `<a class="cal-item st-${p.status}" href="#/post/${p.id}" title="${esc(p.titulo)}">${esc(p.titulo)}</a>`).join("")}</div>`);
  }
  main.innerHTML = `<div class="cabecalho"><div><h1>Calendário</h1><p>Posts agendados e publicados no Instagram.</p></div></div>
    <div class="cartao">
      <div class="cal-topo"><button class="fantasma" id="ant" aria-label="Mês anterior">‹</button>
        <h2>${MESES[mes - 1][0].toUpperCase() + MESES[mes - 1].slice(1)} de ${ano}</h2>
        <button id="hoje">Hoje</button><button class="fantasma" id="prox" aria-label="Próximo mês">›</button></div>
      <div class="cal-grade">${["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map((d) => `<div class="dia-semana">${d}</div>`).join("")}${dias.join("")}</div>
      <div class="legenda-cal"><span class="status st-aprovado">Agendado</span><span class="status st-publicado">Publicado</span></div>
    </div>
    ${semData.length ? `<div class="aviso" style="margin-top:14px"><strong>Aprovados sem data:</strong> ${semData.map((p) => `<a href="#/post/${p.id}">${esc(p.titulo)}</a>`).join(", ")}</div>` : ""}`;
  const mudar = (n) => { const d = new Date(ano, mes - 1 + n, 1); mesCal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; telaCalendario(); };
  $("#ant").onclick = () => mudar(-1);
  $("#prox").onclick = () => mudar(1);
  $("#hoje").onclick = () => { mesCal = hojeISO().slice(0, 7); telaCalendario(); };
}

// ---------------------------------------------------------------------
// participantes (só professores)
// ---------------------------------------------------------------------
async function telaParticipantes() {
  if (!ehRevisor(perfil.papel)) return (location.hash = "#/posts");
  perfis = await api.listarPerfis();
  const main = moldura("participantes");
  const ordem = { pendente: 0, professor: 1, pos: 2, responsavel: 3, aluno: 4 };
  const lista = [...perfis].sort((a, b) => ordem[a.papel] - ordem[b.papel] || a.nome.localeCompare(b.nome));
  const grupos = [
    ["pendente", "Aguardando liberação"], ["professor", "Professores"], ["pos", "Pós-graduação"],
    ["responsavel", "Publicam no Instagram"], ["aluno", "Alunos"],
  ];
  const cartaoPessoa = (p) => `<div class="pessoa ${p.papel === "pendente" ? "pendente" : ""}">
      <div class="pessoa-topo"><div class="avatar av-${p.papel}">${esc(iniciais(p.nome))}</div>
        <div class="pessoa-info"><strong>${iconePapel(p.papel)}${esc(p.nome)}</strong>${p.id === perfil.id ? " <em>(você)</em>" : ""}
          <span>${esc(p.email)}</span></div></div>
      <div class="pessoa-campos">
        <label>Papel <select data-papel="${p.id}" aria-label="Papel de ${esc(p.nome)}" ${p.id === perfil.id ? "disabled" : ""}>
          ${Object.entries(PAPEIS).map(([k, v]) => `<option value="${k}" ${p.papel === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label>Turma <input data-turma="${p.id}" value="${esc(p.turma || "")}" placeholder="2026.2" maxlength="10"></label>
        ${p.papel === "pendente" ? `<button class="destaque pequeno" data-liberar="${p.id}">Liberar acesso</button>` : ""}
      </div></div>`;
  main.innerHTML = `<div class="cabecalho"><div><h1>Participantes</h1>
      <p>Libere os novos cadastros, defina papéis e turmas e quem publica no Instagram.</p></div></div>
    ${grupos.map(([papel, titulo]) => { const doGrupo = lista.filter((p) => p.papel === papel);
      return doGrupo.length ? `<h2 class="grupo-titulo">${iconePapel(papel)}${titulo} <span class="n">${doGrupo.length}</span></h2>
        <div class="pessoas">${doGrupo.map(cartaoPessoa).join("")}</div>` : ""; }).join("")}
    <p class="dica" style="margin-top:16px">Pessoas novas: inclua o e-mail na tabela <code>convites</code> do Supabase antes do cadastro (veja o guia de instalação), e elas já entram com o papel e a turma certos. Ou mude aqui depois que a pessoa se cadastrar.</p>`;
  $$("[data-turma]").forEach((inp) => (inp.onchange = async () => {
    await tentar(() => api.mudarTurma(inp.dataset.turma, inp.value.trim() || null), "Turma atualizada");
  }));
  $$("[data-papel]").forEach((s) => (s.onchange = async () => {
    await tentar(() => api.mudarPapel(s.dataset.papel, s.value), "Papel atualizado");
    telaParticipantes();
  }));
  $$("[data-liberar]").forEach((b) => (b.onclick = async () => {
    await tentar(() => api.mudarPapel(b.dataset.liberar, "aluno"), "Acesso liberado");
    telaParticipantes();
  }));
}

// ---------------------------------------------------------------------
// página de um post (editor, leitura, prévia, comentários, histórico)
// ---------------------------------------------------------------------
function postVazio() {
  return {
    id: null, titulo: "", categoria: CATEGORIAS[0], autor_id: perfil.id, status: "rascunho", responsavel_id: null,
    data_agendada: null, data_publicada: null, link_instagram: null,
    conteudo: { modo_arte: "canva", arte: [], capa: { titulo: "", chamada: CHAMADAS[0], imagem: "", credito: "" },
      slides: [{ layout: "so-texto", titulo: "", texto: "", imagem: "", credito: "", descricao: "" }],
      referencias: "", legenda: "" },
  };
}

function pegar(obj, caminho) { return caminho.split(".").reduce((o, k) => o?.[k], obj); }
function definir(obj, caminho, valor) {
  const partes = caminho.split("."); const ult = partes.pop();
  partes.reduce((o, k) => (o[k] ??= {}), obj)[ult] = valor;
}

async function telaPost(id) {
  const main = moldura("posts");
  main.innerHTML = `<p class="vazio">Carregando…</p>`;
  const novo = id === "novo";
  let post = novo ? postVazio() : await api.obterPost(id);
  if (!post) { main.innerHTML = `<p class="vazio">Post não encontrado. <a href="#/posts">Voltar</a></p>`; return; }
  let comentarios = novo ? [] : await api.listarComentarios(post.id);
  let historico = novo ? [] : await api.listarHistorico(post.id);

  const papel = perfil.papel;
  const prof = ehRevisor(papel);
  const souAutor = post.autor_id === perfil.id;
  const podeEditar = () => prof || (souAutor && ["rascunho", "revisao", "ajustes"].includes(post.status));
  let editando = podeEditar() && (souAutor || novo);
  let abaLateral = new URLSearchParams(location.hash.split("?")[1]).get("aba") || "previa";
  let mostrarResolvidos = false;
  let rascunhoComentario = { slide: "", trecho: "", sugestao: "", texto: "" };
  alteracoesPendentes = false;

  // -------- topo e ações ---------------------------------------------
  function acoesHtml() {
    const b = [];
    if (post.id && !editando && podeEditar()) b.push(`<button data-acao="editar">Editar texto</button>`);
    if (editando && !novo && !souAutor) b.push(`<button data-acao="parar">Voltar à leitura</button>`);
    if (souAutor && post.status === "rascunho") b.push(`<button class="principal" data-acao="enviar">Enviar para revisão</button>`);
    if (souAutor && post.status === "ajustes") b.push(`<button class="principal" data-acao="enviar">Reenviar para revisão</button>`);
    if (prof && ["revisao", "ajustes"].includes(post.status)) {
      if (post.status === "revisao") b.push(`<button data-acao="ajustes">Pedir ajustes</button>`);
      b.push(`<button class="principal" data-acao="aprovar">Aprovar e agendar</button>`);
    }
    if (prof && post.status === "aprovado") b.push(`<button data-acao="agendar">Mudar data</button><button data-acao="reabrir">Voltar para revisão</button>`);
    if (["aprovado", "publicado"].includes(post.status)) b.push(`<button class="destaque" data-acao="baixar">⬇ Baixar slides e legenda</button>`);
    if (post.status === "aprovado" && (prof || papel === "responsavel")) b.push(`<button class="principal" data-acao="publicar">Marcar como publicado</button>`);
    if (post.status === "publicado" && (prof || papel === "responsavel")) b.push(`<button data-acao="dadosPublicacao">${post.data_publicada && post.link_instagram ? "Editar data/link" : "Completar data e link"}</button>`);
    if (post.conteudo?.link_drive) b.push(`<a class="botao" href="${esc(post.conteudo.link_drive)}" target="_blank" rel="noopener">Arquivos no Drive ↗</a>`);
    if (post.status === "publicado" && post.link_instagram) b.push(`<a class="botao" href="${esc(post.link_instagram)}" target="_blank" rel="noopener">Ver no Instagram ↗</a>`);
    if (post.id && post.status === "rascunho" && (souAutor || prof)) b.push(`<button class="fantasma perigo" data-acao="apagar">Apagar</button>`);
    return b.join("");
  }
  function subHtml() {
    if (novo && !post.id) return `<span class="status st-rascunho">Novo</span> · ${esc(perfil.nome)}`;
    let s = `${badge(post)} · ${creditosHtml(post)}`;
    if (post.status === "aprovado" && post.responsavel_id) s += ` · quem posta: ${nomeHtml(post.responsavel_id)}`;
    return s;
  }

  main.innerHTML = `
    <div class="post-topo"><div><a class="voltar" href="#/posts">← Todos os posts</a>
      <h1 id="titulo-pagina">${esc(post.titulo || "Novo post")}</h1><div class="sub" id="sub">${subHtml()}</div></div>
      <div class="acoes" id="acoes">${acoesHtml()}</div></div>
    <div id="avisos"></div>
    <div class="post-grade">
      <div class="cartao" id="principal"></div>
      <aside class="cartao painel-lateral">
        <div class="abas" role="tablist">
          <button data-aba="previa">Prévia</button>
          <button data-aba="comentarios">Comentários <span class="cont" id="n-coment"></span></button>
          <button data-aba="historico">Histórico</button>
        </div>
        <div class="aba-conteudo" id="lateral"></div>
      </aside>
    </div>`;

  function atualizarTopo() {
    $("#titulo-pagina").textContent = post.titulo || "Novo post";
    $("#sub").innerHTML = subHtml();
    $("#acoes").innerHTML = acoesHtml();
    $$("[data-acao]").forEach((b) => (b.onclick = () => acoes[b.dataset.acao]()));
  }

  // -------- coluna principal: editor ou leitura ------------------------
  function campoImagem(caminho, rotulo) {
    const url = pegar(post.conteudo, caminho);
    return `<div class="campo"><span style="display:block;font-size:13px;font-weight:600;margin-bottom:5px">${rotulo}</span>
      <div class="envio-imagem">${url ? `<img class="mini" src="${esc(url)}" alt="">` : `<div class="mini">sem imagem</div>`}
        <div class="botoes"><label class="botao pequeno">${url ? "Trocar imagem" : "Enviar imagem"}
          <input type="file" accept="image/*" data-imagem="${caminho}" hidden></label>
          ${url ? `<button class="fantasma pequeno perigo" data-remover-imagem="${caminho}">Remover</button>` : ""}
          <span class="dica" style="margin:0">JPG ou PNG. A imagem é ajustada automaticamente.</span></div></div></div>`;
  }
  const campoCredito = (caminho) => `<label class="campo"><span>Crédito da imagem *</span>
      <input data-campo="${caminho}" list="lista-creditos" value="${esc(pegar(post.conteudo, caminho) || "")}" placeholder="Ex.: Foto própria (seu nome)"></label>`;

  // campos do editor conforme o tipo de slide
  function camposSlide(s, i) {
    const inp = (campo, rotulo, extra = "") => `<label class="campo"><span>${rotulo}</span><input data-campo="slides.${i}.${campo}" value="${esc(s[campo] || "")}" ${extra}></label>`;
    const area = (campo, rotulo, ph, linhas = 4) => `<label class="campo"><span>${rotulo}</span><textarea data-campo="slides.${i}.${campo}" rows="${linhas}" placeholder="${ph}">${esc(s[campo] || "")}</textarea></label>`;
    const imagem = `<div class="duas-col">${campoImagem(`slides.${i}.imagem`, "Imagem *")}${campoCredito(`slides.${i}.credito`)}</div>
      ${inp("descricao", "Descrição da imagem (acessibilidade)", 'placeholder="O que aparece na imagem?"')}`;
    const paragrafos = "Deixe uma linha em branco para separar parágrafos.";
    switch (s.layout) {
      case "imagem-e-texto": return inp("titulo", "Título do slide", 'maxlength="40"') + imagem + area("texto", "Texto *", paragrafos);
      case "imagem-inteira": return imagem + `<p class="dica">Bom para infográficos e esquemas já prontos.</p>`;
      case "mito-verdade": return inp("titulo", "Afirmação *", 'maxlength="90" placeholder="Ex.: Ovo aumenta o colesterol"')
        + `<label class="campo"><span>Veredito *</span><select data-campo="slides.${i}.veredito">${["", ...VEREDITOS].map((v) => `<option value="${v}" ${s.veredito === v ? "selected" : ""}>${v || "Escolha…"}</option>`).join("")}</select></label>`
        + area("texto", "Explicação *", paragrafos, 3);
      case "comparacao": return inp("titulo", "Título do slide", 'maxlength="40" placeholder="Ex.: Integral x Branco"')
        + `<div class="duas-col"><div>${inp("tituloA", "Lado A *", 'maxlength="22"')}${area("textoA", "Texto do lado A *", "", 3)}</div>
           <div>${inp("tituloB", "Lado B *", 'maxlength="22"')}${area("textoB", "Texto do lado B *", "", 3)}</div></div>`;
      case "passo-a-passo": return inp("titulo", "Título do slide", 'maxlength="40"') + area("texto", "Passos * (um por linha)", "Lave as mãos\nHigienize a bancada\n...", 5);
      case "numero": return inp("titulo", "Título do slide", 'maxlength="40"')
        + inp("numero", "Número em destaque *", 'maxlength="8" placeholder="Ex.: 70%"') + area("texto", "O que o número significa *", "", 3);
      default: return inp("titulo", "Título do slide", 'maxlength="40"') + area("texto", "Texto *", paragrafos);
    }
  }

  function editorHtml() {
    const c = post.conteudo;
    const canva = modoCanva(post);
    return `<form id="editor" autocomplete="off">
      <datalist id="lista-creditos">${CREDITOS.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>
      <div class="secao"><div class="secao-titulo"><h3><span class="numero">1</span> Sobre o post</h3></div>
        <div class="duas-col">
          <label class="campo"><span>Título do post *</span>
            <input data-campo="capa.titulo" value="${esc(c.capa.titulo)}" placeholder="${canva ? "Lavar o arroz tira os nutrientes?" : "Lavar o arroz: **tira os nutrientes?**"}" maxlength="90">
            ${canva ? "" : `<div class="dica">Coloque entre **asteriscos** a parte que deve sair em destaque.</div>`}</label>
          <label class="campo"><span>Categoria</span><select data-campo-post="categoria">${CATEGORIAS.map((x) => `<option ${post.categoria === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        </div>
        <span class="rotulo-campo">Como os slides vão ser feitos?</span>
        <div class="modo-arte" role="radiogroup">
          <button type="button" role="radio" aria-checked="${canva}" class="opcao-modo ${canva ? "ativo" : ""}" data-modo="canva">
            <strong>🎨 Arte pronta do Canva</strong><span>Faça os slides no Canva e envie as imagens aqui. Recomendado.</span></button>
          <button type="button" role="radio" aria-checked="${!canva}" class="opcao-modo ${!canva ? "ativo" : ""}" data-modo="gerador">
            <strong>⚙️ Gerar pelo sistema</strong><span>Escreva os textos e o sistema monta os slides no padrão do perfil.</span></button>
        </div>
      </div>
      ${canva ? `<div class="secao"><div class="secao-titulo"><h3><span class="numero">2</span> Slides do Canva *</h3>
          <span class="dica" style="margin:0">${(c.arte || []).length} slide(s)</span></div>
        <label class="zona-envio" id="zona-envio">
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple id="enviar-arte" hidden>
          <strong>Arraste os slides aqui ou clique para escolher</strong>
          <span>PNG ou JPG, todos de uma vez, na ordem (1, 2, 3...). Dá para mudar a ordem depois.</span>
        </label>
        <p class="dica">No Canva: <b>Compartilhar → Baixar → PNG → todas as páginas</b>. Se baixar um arquivo .zip, descompacte antes de enviar.</p>
        <div class="grade-arte">${(c.arte || []).map((url, i, arr) => `<div class="item-arte">
            <img src="${esc(url)}" alt="Slide ${i + 1}"><span class="n-arte">${i + 1}</span>
            <div class="acoes-arte">
              <button type="button" class="pequeno" data-arte-mover="${i}:-1" ${i === 0 ? "disabled" : ""} aria-label="Mover para a esquerda">←</button>
              <button type="button" class="pequeno" data-arte-mover="${i}:1" ${i === arr.length - 1 ? "disabled" : ""} aria-label="Mover para a direita">→</button>
              <button type="button" class="pequeno perigo" data-arte-remover="${i}" aria-label="Remover slide ${i + 1}">✕</button></div>
          </div>`).join("")}</div>
      </div>` : `      <div class="secao"><div class="secao-titulo"><h3><span class="numero">2</span> Capa</h3></div>
        <label class="campo"><span>Título da capa *</span>
          <input data-campo="capa.titulo" value="${esc(c.capa.titulo)}" placeholder="Lavar o arroz: **tira os nutrientes?**" maxlength="90">
          <div class="dica">Coloque entre **asteriscos** a parte que deve sair em destaque (verde).</div></label>
        <div class="duas-col">
          <label class="campo"><span>Categoria</span><select data-campo-post="categoria">${CATEGORIAS.map((x) => `<option ${post.categoria === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
          <label class="campo"><span>Chamada</span><select data-campo="capa.chamada">${CHAMADAS.map((x) => `<option ${c.capa.chamada === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        </div>
        <div class="duas-col">${campoImagem("capa.imagem", "Imagem de fundo *")}${campoCredito("capa.credito")}</div>
      </div>
      <div class="secao"><div class="secao-titulo"><h3><span class="numero">3</span> Slides</h3>
        <span class="dica" style="margin:0">Use **negrito** para destacar palavras.</span></div>
        ${c.slides.map((s, i) => `<div class="bloco-slide">
          <div class="secao-titulo"><strong>Slide ${i + 2}</strong><div class="acoes">
            <button type="button" class="fantasma pequeno" data-mover="${i}:-1" ${i === 0 ? "disabled" : ""} aria-label="Mover para cima">↑</button>
            <button type="button" class="fantasma pequeno" data-mover="${i}:1" ${i === c.slides.length - 1 ? "disabled" : ""} aria-label="Mover para baixo">↓</button>
            <button type="button" class="fantasma pequeno perigo" data-remover-slide="${i}">Remover</button></div></div>
          <label class="campo"><span>Tipo de slide</span><select data-layout="${i}">${Object.entries(LAYOUTS).map(([k, v]) => `<option value="${k}" ${s.layout === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          ${camposSlide(s, i)}
        </div>`).join("")}
        <button type="button" id="add-slide">+ Adicionar slide</button>
      </div>
`}
      <div class="secao"><div class="secao-titulo"><h3><span class="numero">${canva ? 3 : 4}</span> Referências *</h3>
        <button type="button" class="pequeno" id="buscar-artigos">🔎 Buscar artigos científicos</button></div>
        <label class="campo"><textarea data-campo="referencias" rows="4" placeholder="Uma referência por linha, no formato ABNT.">${esc(c.referencias)}</textarea>
        <div class="dica">Prefira artigos científicos, livros técnicos e legislação (ANVISA, MAPA).</div></label></div>
      <div class="secao"><div class="secao-titulo"><h3><span class="numero">${canva ? 4 : 5}</span> Legenda do Instagram</h3></div>
        <label class="campo"><textarea data-campo="legenda" rows="3" placeholder="Texto que vai na legenda do post.">${esc(c.legenda || "")}</textarea>
        <div class="dica">As referências e a descrição das imagens são adicionadas automaticamente no final.</div></label></div>
      <div class="secao"><div class="secao-titulo"><h3><span class="numero">${canva ? 5 : 6}</span> Créditos</h3></div>
        <div class="duas-col">
          <label class="campo"><span>Texto escrito por</span><input data-campo="creditos.texto" value="${esc(c.creditos?.texto || "")}" placeholder="${esc(nomeDe(post.autor_id) === "—" ? perfil.nome : nomeDe(post.autor_id))}"></label>
          <label class="campo"><span>Slides feitos por</span><input data-campo="creditos.arte" value="${esc(c.creditos?.arte || "")}" placeholder="Deixe vazio se foi a mesma pessoa"></label>
        </div>
        <div class="dica">Se ficar vazio, o texto é creditado a quem criou o post no sistema. Os nomes vão para a legenda do Instagram.</div>
        <label class="campo" style="margin-top:12px"><span>Link da pasta ou arte no Drive (opcional)</span>
          <input data-campo="link_drive" type="url" value="${esc(c.link_drive || "")}" placeholder="https://drive.google.com/..."></label></div>
      <div class="secao" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <button class="principal" type="submit">Salvar</button><span class="dica" id="estado-salvo" style="margin:0"></span></div>
    </form>`;
  }

  function leituraHtml() {
    if (modoCanva(post)) {
      const arte = post.conteudo.arte || [];
      return `<div class="secao leitura">
        <div class="dica-selecao">💬 Clique em um slide para comentar sobre ele.</div>
        <div class="grade-arte leitura-arte">${arte.map((url, i) => `<button type="button" class="item-arte" data-comentar-slide="${i + 1}" title="Comentar o slide ${i + 1}">
            <img src="${esc(url)}" alt="Slide ${i + 1}" loading="lazy"><span class="n-arte">${i + 1}</span></button>`).join("")
          || `<p class="vazio">Os slides ainda não foram enviados.</p>`}</div>
        <div class="bloco-leitura" style="margin-top:14px"><div class="rot">Créditos</div><div class="txt"><p>Texto: ${nomeLivreHtml(creditos(post).texto)}${creditos(post).arte ? `<br>Slides: ${nomeLivreHtml(creditos(post).arte)}` : ""}</p></div></div>
        ${post.conteudo.legenda ? `<div class="bloco-leitura"><div class="rot">Legenda</div><div class="txt">${textoParaHtml(post.conteudo.legenda)}</div></div>` : ""}
        ${post.conteudo.referencias ? `<div class="bloco-leitura"><div class="rot">Referências</div><div class="txt">${post.conteudo.referencias.split("\n").filter(Boolean).map((r) => `<p>${esc(r)}</p>`).join("")}</div></div>` : ""}
      </div>`;
    }
    const abertos = comentarios.filter((c) => !c.resolvido && c.trecho);
    const marcar = (html, nSlide) => abertos.filter((c) => c.slide === nSlide)
      .reduce((h, c) => h.replace(esc(c.trecho), `<mark>${esc(c.trecho)}</mark>`), html);
    const slides = montarSlides(post);
    return `<div class="secao leitura">
      <div class="dica-selecao">💬 Selecione um trecho do texto para comentar ou sugerir uma alteração.</div>
      ${slides.map((s, i) => {
        const n = i + 1;
        if (s.layout === "encerramento") return "";
        const titulo = s.layout === "capa" ? marcar(esc(tituloLimpo(s.titulo)), n) : marcar(esc(s.titulo || ""), n);
        return `<div class="bloco-leitura" data-slide="${n}"><div class="rot">Slide ${n} · ${s.layout === "capa" ? "Capa" : LAYOUTS[s.layout]}</div>
          ${titulo ? `<div class="tit">${titulo}</div>` : ""}
          ${s.imagem ? `<div class="dica">🖼 ${esc(s.credito || "sem crédito")}${s.descricao ? " — " + esc(s.descricao) : ""}</div>` : ""}
          ${s.veredito ? `<div class="dica"><strong>Veredito:</strong> ${esc(s.veredito)}</div>` : ""}
          ${s.numero ? `<div class="tit">${marcar(esc(s.numero), n)}</div>` : ""}
          ${s.layout === "comparacao" ? `<div class="duas-col">
            <div><div class="tit">${marcar(esc(s.tituloA || ""), n)}</div><div class="txt">${marcar(textoParaHtml(s.textoA || ""), n)}</div></div>
            <div><div class="tit">${marcar(esc(s.tituloB || ""), n)}</div><div class="txt">${marcar(textoParaHtml(s.textoB || ""), n)}</div></div></div>` : ""}
          <div class="txt">${marcar(textoParaHtml(s.texto || ""), n)}</div></div>`;
      }).join("")}
      <div class="bloco-leitura"><div class="rot">Créditos</div><div class="txt"><p>Texto: ${nomeLivreHtml(creditos(post).texto)}${creditos(post).arte ? `<br>Slides: ${nomeLivreHtml(creditos(post).arte)}` : ""}</p></div></div>
      ${post.conteudo.legenda ? `<div class="bloco-leitura"><div class="rot">Legenda</div><div class="txt">${textoParaHtml(post.conteudo.legenda)}</div></div>` : ""}
      ${post.conteudo.referencias ? `<div class="bloco-leitura"><div class="rot">Referências</div><div class="txt">${post.conteudo.referencias.split("\n").filter(Boolean).map((r) => `<p>${esc(r)}</p>`).join("")}</div></div>` : ""}
    </div>`;
  }

  function desenharPrincipal() {
    $("#principal").innerHTML = editando ? editorHtml() : leituraHtml();
    if (editando) ligarEditor(); else ligarLeitura();
  }

  let tempoPrevia;
  function marcarAlterado() {
    alteracoesPendentes = true;
    const e = $("#estado-salvo"); if (e) e.textContent = "Alterações não salvas";
    clearTimeout(tempoPrevia);
    tempoPrevia = setTimeout(() => { if (abaLateral === "previa") desenharLateral(); }, 400);
  }

  function ligarEditor() {
    const form = $("#editor");
    $$("[data-campo]", form).forEach((el) => el.addEventListener("input", () => { definir(post.conteudo, el.dataset.campo, el.value); marcarAlterado(); }));
    $$("[data-campo-post]", form).forEach((el) => el.addEventListener("input", () => { post[el.dataset.campoPost] = el.value; marcarAlterado(); }));
    $$("[data-layout]", form).forEach((el) => (el.onchange = () => { post.conteudo.slides[+el.dataset.layout].layout = el.value; marcarAlterado(); desenharPrincipal(); }));
    $$("[data-mover]", form).forEach((b) => (b.onclick = () => {
      const [i, d] = b.dataset.mover.split(":").map(Number); const s = post.conteudo.slides;
      [s[i], s[i + d]] = [s[i + d], s[i]]; marcarAlterado(); desenharPrincipal();
    }));
    $$("[data-remover-slide]", form).forEach((b) => (b.onclick = () => {
      if (!confirm("Remover este slide?")) return;
      post.conteudo.slides.splice(+b.dataset.removerSlide, 1); marcarAlterado(); desenharPrincipal();
    }));
    if ($("#add-slide")) $("#add-slide").onclick = () => {
      post.conteudo.slides.push({ layout: "so-texto", titulo: "", texto: "", imagem: "", credito: "", descricao: "" });
      marcarAlterado(); desenharPrincipal();
      $$(".bloco-slide").at(-1)?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    $$("[data-imagem]", form).forEach((inp) => (inp.onchange = async () => {
      const arq = inp.files[0]; if (!arq) return;
      if (arq.size > 15 * 1024 * 1024) return toast("Imagem muito grande (máx. 15 MB).");
      toast("Enviando imagem…");
      const url = await tentar(() => api.enviarImagem(arq));
      definir(post.conteudo, inp.dataset.imagem, url); marcarAlterado(); desenharPrincipal();
    }));
    $$("[data-remover-imagem]", form).forEach((b) => (b.onclick = () => { definir(post.conteudo, b.dataset.removerImagem, ""); marcarAlterado(); desenharPrincipal(); }));
    $$("[data-modo]", form).forEach((b) => (b.onclick = () => {
      if (post.conteudo.modo_arte === b.dataset.modo) return;
      post.conteudo.modo_arte = b.dataset.modo;
      if (b.dataset.modo === "gerador" && !post.conteudo.slides?.length)
        post.conteudo.slides = [{ layout: "so-texto", titulo: "", texto: "", imagem: "", credito: "", descricao: "" }];
      marcarAlterado(); desenharPrincipal();
    }));
    const zona = $("#zona-envio");
    if (zona) {
      const enviarArte = async (arquivos) => {
        const lista = [...arquivos].filter((f) => f.type.startsWith("image/"))
          .sort((x, y) => x.name.localeCompare(y.name, "pt-BR", { numeric: true }));
        if (!lista.length) return toast("Envie imagens PNG ou JPG.");
        post.conteudo.arte = post.conteudo.arte || [];
        for (let i = 0; i < lista.length; i++) {
          if (lista[i].size > 20 * 1024 * 1024) { toast(`"${lista[i].name}" é muito grande (máx. 20 MB).`); continue; }
          toast(`Enviando slide ${i + 1} de ${lista.length}…`);
          post.conteudo.arte.push(await tentar(() => api.enviarImagem(lista[i], { max: 1350, qualidade: 0.92 })));
        }
        toast("Slides enviados. Confira a ordem.");
        marcarAlterado(); desenharPrincipal();
      };
      $("#enviar-arte").onchange = (e) => enviarArte(e.target.files);
      zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("arrastando"); });
      zona.addEventListener("dragleave", () => zona.classList.remove("arrastando"));
      zona.addEventListener("drop", (e) => { e.preventDefault(); zona.classList.remove("arrastando"); enviarArte(e.dataTransfer.files); });
    }
    $$("[data-arte-mover]", form).forEach((b) => (b.onclick = () => {
      const [i, d] = b.dataset.arteMover.split(":").map(Number); const a = post.conteudo.arte;
      [a[i], a[i + d]] = [a[i + d], a[i]]; marcarAlterado(); desenharPrincipal();
    }));
    $$("[data-arte-remover]", form).forEach((b) => (b.onclick = () => {
      if (!confirm("Remover este slide?")) return;
      post.conteudo.arte.splice(+b.dataset.arteRemover, 1); marcarAlterado(); desenharPrincipal();
    }));
    $("#buscar-artigos").onclick = abrirBuscador;
    form.onsubmit = async (e) => { e.preventDefault(); await salvar(); };
  }

  // -------- buscador de artigos (OpenAlex) ---------------------------
  function abrirBuscador() {
    const fundo = document.createElement("div");
    fundo.className = "modal-fundo";
    const sugestao = tituloLimpo(post.conteudo.capa.titulo).replace(/[?!:]/g, "");
    fundo.innerHTML = `<div class="modal cartao buscador" role="dialog" aria-modal="true" aria-label="Buscar artigos científicos">
      <div class="secao-titulo"><h2>Buscar artigos científicos</h2><button type="button" class="fantasma" data-fechar aria-label="Fechar">✕</button></div>
      <form id="form-busca" class="busca-linha">
        <input name="termo" value="${esc(sugestao)}" placeholder="Ex.: sodium chloride food preservation" required>
        <button class="principal">Buscar</button></form>
      <div class="busca-filtros">
        <label><input type="checkbox" name="aberto"> Só acesso aberto</label>
        <label>Desde <select name="desde"><option value="">qualquer ano</option>${[2020, 2015, 2010, 2000].map((a) => `<option>${a}</option>`).join("")}</select></label>
      </div>
      <p class="dica">Dica: buscar em inglês traz muito mais resultados. A busca inclui artigos da SciELO.</p>
      <div id="resultados"></div>
    </div>`;
    document.body.appendChild(fundo);
    const fechar = () => fundo.remove();
    $("[data-fechar]", fundo).onclick = fechar;
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
    const res = $("#resultados", fundo);
    let artigos = [];
    $("#form-busca", fundo).onsubmit = async (e) => {
      e.preventDefault();
      const termo = $("[name=termo]", fundo).value.trim();
      if (!termo) return;
      res.innerHTML = `<p class="vazio">Buscando…</p>`;
      try {
        const r = await buscarArtigos(termo, { soAberto: $("[name=aberto]", fundo).checked, desde: $("[name=desde]", fundo).value });
        artigos = r.artigos;
        res.innerHTML = artigos.length ? `<p class="dica">${r.total.toLocaleString("pt-BR")} resultados — mostrando os mais relevantes.</p>` + artigos.map((a, i) => `
          <div class="artigo">
            <div class="artigo-titulo">${esc(a.titulo)}</div>
            <div class="artigo-meta">${esc(a.autores.slice(0, 3).join(", "))}${a.autores.length > 3 ? " et al." : ""}</div>
            <div class="artigo-meta">${esc(a.revista)}${a.ano ? " · " + a.ano : ""}
              ${a.acessoAberto ? `<span class="status st-publicado">Acesso aberto</span>` : ""}
              ${a.idioma === "pt" ? `<span class="status st-revisao">Português</span>` : ""}</div>
            <div class="acoes" style="margin-top:6px">
              <button type="button" class="pequeno destaque" data-add="${i}">+ Adicionar referência</button>
              <a class="botao pequeno" href="${esc(a.link)}" target="_blank" rel="noopener">Abrir ↗</a></div>
          </div>`).join("") : `<p class="vazio">Nada encontrado. Tente outras palavras (em inglês costuma funcionar melhor).</p>`;
        $$("[data-add]", res).forEach((b) => (b.onclick = () => {
          const ref = referenciaABNT(artigos[+b.dataset.add]);
          const atual = (post.conteudo.referencias || "").trim();
          if (atual.includes(ref)) return toast("Essa referência já está na lista.");
          post.conteudo.referencias = atual ? `${atual}\n${ref}` : ref;
          const campo = $("[data-campo=referencias]"); if (campo) campo.value = post.conteudo.referencias;
          marcarAlterado();
          b.textContent = "✓ Adicionada"; b.disabled = true;
          toast("Referência adicionada. Confira os dados antes de enviar.");
        }));
      } catch (err) {
        res.innerHTML = `<div class="erro">${esc(err.message || "Não foi possível buscar. Verifique sua internet.")}</div>`;
      }
    };
    $("[name=termo]", fundo).focus();
  }

  async function salvar(silencioso = false) {
    post.titulo = tituloLimpo(post.conteudo.capa.titulo) || "Sem título";
    const campos = { titulo: post.titulo, categoria: post.categoria, conteudo: post.conteudo };
    if (!post.id) {
      const criado = await tentar(() => api.criarPost(campos));
      post = { ...post, ...criado };
      await api.registrar(post.id, "criou o post");
      alteracoesPendentes = false;
      history.replaceState(null, "", `#/post/${post.id}`);
    } else {
      // se o autor editar um post em revisão, ele continua em revisão
      const salvo = await tentar(() => api.salvarPost(post.id, campos));
      post = { ...post, ...salvo };
    }
    alteracoesPendentes = false;
    const e = $("#estado-salvo"); if (e) e.textContent = `Salvo às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
    atualizarTopo();
    if (!silencioso) toast("Salvo");
  }

  // seleção de texto → comentar
  function ligarLeitura() {
    const area = $("#principal");
    $$("[data-comentar-slide]", area).forEach((b) => (b.onclick = () => {
      rascunhoComentario = { slide: b.dataset.comentarSlide, trecho: "", sugestao: "", texto: "" };
      abaLateral = "comentarios"; desenharLateral(); $("#form-coment [name=texto]")?.focus();
    }));
    let botao = null;
    const limpar = () => { botao?.remove(); botao = null; };
    area.onmouseup = area.ontouchend = () => setTimeout(() => {
      limpar();
      const sel = getSelection(); const texto = sel.toString().trim();
      if (!texto || sel.rangeCount === 0) return;
      const bloco = sel.anchorNode?.parentElement?.closest("[data-slide]");
      if (!bloco || !area.contains(bloco)) return;
      const r = sel.getRangeAt(0).getBoundingClientRect();
      botao = document.createElement("button");
      botao.className = "destaque pequeno botao-flutuante"; botao.textContent = "💬 Comentar trecho";
      botao.style.left = `${r.left + scrollX}px`; botao.style.top = `${r.bottom + scrollY + 6}px`;
      botao.onmousedown = (ev) => ev.preventDefault();
      botao.onclick = () => {
        rascunhoComentario = { slide: bloco.dataset.slide, trecho: texto, sugestao: "", texto: "" };
        limpar(); abaLateral = "comentarios"; desenharLateral();
        $("#c-sugestao")?.focus();
      };
      document.body.appendChild(botao);
    }, 10);
    document.addEventListener("mousedown", (e) => { if (botao && e.target !== botao) limpar(); }, { once: true });
  }

  // -------- painel lateral ---------------------------------------------
  function desenharLateral() {
    const abertos = comentarios.filter((c) => !c.resolvido);
    $("#n-coment").textContent = abertos.length || "";
    $("#n-coment").hidden = !abertos.length;
    $$("[data-aba]").forEach((b) => b.classList.toggle("ativo", b.dataset.aba === abaLateral));
    const el = $("#lateral");
    if (abaLateral === "previa") {
      el.innerHTML = `<div class="previa" id="previa"></div>`;
      renderizarPrevia($("#previa"), post, Math.min(340, el.clientWidth - 34));
    } else if (abaLateral === "historico") {
      el.innerHTML = historico.length ? `<ul class="historico">${historico.map((h) =>
        `<li><strong>${nomeHtml(h.autor_id)}</strong> ${esc(h.acao)}<span>${fmtDataHora(h.criado_em)}</span></li>`).join("")}</ul>`
        : `<p class="vazio">Nada por aqui ainda.</p>`;
    } else {
      desenharComentarios(el);
    }
  }

  function desenharComentarios(el) {
    if (!post.id) { el.innerHTML = `<p class="vazio">Salve o post para receber comentários.</p>`; return; }
    const nSlides = modoCanva(post) ? totalSlides(post) : montarSlides(post).length - 1;
    const r = rascunhoComentario;
    const visiveis = comentarios.filter((c) => mostrarResolvidos || !c.resolvido).sort((a, b) => a.resolvido - b.resolvido || b.criado_em.localeCompare(a.criado_em));
    const nResolvidos = comentarios.filter((c) => c.resolvido).length;
    el.innerHTML = `<form class="form-comentario" id="form-coment">
        <label class="campo" style="margin-bottom:8px"><span>Onde</span><select name="slide">
          <option value="">Comentário geral</option>${Array.from({ length: nSlides }, (_, i) => `<option value="${i + 1}" ${String(i + 1) === String(r.slide) ? "selected" : ""}>Slide ${i + 1}${i === 0 ? " (capa)" : ""}</option>`).join("")}</select></label>
        <label class="campo" style="margin-bottom:8px"><span>Trecho</span><input name="trecho" value="${esc(r.trecho)}" placeholder="Selecione no texto ou digite"></label>
        <label class="campo" style="margin-bottom:8px"><span>Sugestão de troca (opcional)</span><input id="c-sugestao" name="sugestao" value="${esc(r.sugestao)}" placeholder="Como o trecho deveria ficar"></label>
        <label class="campo" style="margin-bottom:8px"><span>Comentário</span><textarea name="texto" rows="2">${esc(r.texto)}</textarea></label>
        <div class="msg"></div><button class="principal pequeno">Comentar</button>
      </form>
      ${visiveis.map((c) => {
        const podeAceitar = c.sugestao && !c.resolvido && (prof || souAutor) && c.slide && !modoCanva(post);
        const podeResolver = !c.resolvido && (prof || souAutor || c.autor_id === perfil.id);
        return `<div class="comentario ${c.sugestao ? "sugestao" : ""} ${c.resolvido ? "resolvido" : ""}">
          <div class="quem">${nomeHtml(c.autor_id)}<span>${tempoAtras(c.criado_em)}</span></div>
          <div class="onde">${c.slide ? `Slide ${c.slide}` : "Geral"}${c.sugestao ? " · sugestão" : ""}${c.resolvido ? " · resolvido" : ""}</div>
          ${c.sugestao ? `<div class="troca"><del>${esc(c.trecho)}</del> → <ins>${esc(c.sugestao)}</ins></div>`
            : c.trecho ? `<div class="troca">“${esc(c.trecho)}”</div>` : ""}
          ${c.texto ? `<div class="corpo">${esc(c.texto)}</div>` : ""}
          ${podeAceitar || podeResolver ? `<div class="acoes">
            ${podeAceitar ? `<button class="pequeno" data-aceitar="${c.id}">✓ Aceitar sugestão</button>` : ""}
            ${podeResolver ? `<button class="fantasma pequeno" data-resolver="${c.id}">Marcar como resolvido</button>` : ""}</div>` : ""}
        </div>`;
      }).join("") || `<p class="vazio">Nenhum comentário em aberto.</p>`}
      ${nResolvidos ? `<button class="fantasma pequeno" id="ver-resolvidos">${mostrarResolvidos ? "Esconder" : "Mostrar"} resolvidos (${nResolvidos})</button>` : ""}`;

    const form = $("#form-coment");
    form.oninput = () => { rascunhoComentario = Object.fromEntries(new FormData(form)); };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      if (!v.texto.trim() && !v.sugestao.trim()) { $(".msg", form).innerHTML = `<div class="erro">Escreva um comentário ou uma sugestão.</div>`; return; }
      if (v.sugestao.trim() && (!v.trecho.trim() || !v.slide)) { $(".msg", form).innerHTML = `<div class="erro">Para sugerir uma troca, informe o slide e o trecho.</div>`; return; }
      const c = await tentar(() => api.criarComentario({ post_id: post.id, slide: v.slide ? +v.slide : null,
        trecho: v.trecho.trim() || null, sugestao: v.sugestao.trim() || null, texto: v.texto.trim() || null }), "Comentário enviado");
      comentarios.push(c);
      rascunhoComentario = { slide: "", trecho: "", sugestao: "", texto: "" };
      desenharLateral(); if (!editando) desenharPrincipal();
    };
    $("#ver-resolvidos")?.addEventListener("click", () => { mostrarResolvidos = !mostrarResolvidos; desenharLateral(); });
    $$("[data-resolver]", el).forEach((b) => (b.onclick = async () => {
      await tentar(() => api.resolverComentario(b.dataset.resolver));
      comentarios.find((c) => c.id === b.dataset.resolver).resolvido = true;
      desenharLateral(); if (!editando) desenharPrincipal();
    }));
    $$("[data-aceitar]", el).forEach((b) => (b.onclick = () => aceitarSugestao(comentarios.find((c) => c.id === b.dataset.aceitar))));
  }

  async function aceitarSugestao(c) {
    const cont = post.conteudo;
    const alvos = c.slide === 1 ? [["capa", "titulo"]]
      : CAMPOS_TEXTO.map((campo) => [`slides.${c.slide - 2}`, campo]);
    let aplicado = false;
    for (const [base, campo] of alvos) {
      const obj = pegar(cont, base);
      if (obj && typeof obj[campo] === "string" && obj[campo].includes(c.trecho)) {
        obj[campo] = obj[campo].replace(c.trecho, c.sugestao); aplicado = true; break;
      }
    }
    if (!aplicado) return toast("Não achei esse trecho no texto (talvez já tenha sido alterado). Edite à mão e marque como resolvido.");
    await salvar(true);
    await api.resolverComentario(c.id); c.resolvido = true;
    await api.registrar(post.id, `aceitou uma sugestão de ${nomeDe(c.autor_id)}`);
    historico = await api.listarHistorico(post.id);
    toast("Sugestão aplicada");
    desenharPrincipal(); desenharLateral();
  }

  // -------- ações de status ---------------------------------------------
  async function mudarStatus(campos, acao) {
    if (!podeMudarStatus(papel, post.status, campos.status || post.status)) return toast("Você não tem permissão para isso.");
    if (alteracoesPendentes || !post.id) await salvar(true);
    const salvo = await tentar(() => api.salvarPost(post.id, campos));
    post = { ...post, ...salvo };
    await api.registrar(post.id, acao);
    historico = await api.listarHistorico(post.id);
    editando = editando && podeEditar();
    atualizarTopo(); desenharPrincipal(); desenharLateral();
  }

  function mostrarProblemas(problemas) {
    $("#avisos").innerHTML = problemas.length ? `<div class="aviso"><strong>Falta pouco! Antes de seguir, resolva:</strong><ul>${problemas.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>` : "";
    if (problemas.length) $("#avisos").scrollIntoView({ behavior: "smooth", block: "center" });
    return problemas.length > 0;
  }

  const opcoesResponsavel = (atual) => perfis.filter((p) => p.papel === "responsavel" || ehRevisor(p.papel))
    .map((p) => `<option value="${p.id}" ${p.id === atual ? "selected" : ""}>${esc(p.nome)}</option>`).join("");

  const acoes = {
    editar: () => { editando = true; desenharPrincipal(); },
    parar: () => { if (alteracoesPendentes && !confirm("Descartar alterações não salvas?")) return; editando = false; telaPost(post.id); },
    enviar: async () => {
      if (mostrarProblemas(verificarPost(post))) return;
      await mudarStatus({ status: "revisao" }, post.status === "ajustes" ? "reenviou para revisão" : "enviou para revisão");
      toast("Enviado! Os professores já podem revisar.");
    },
    ajustes: async () => {
      const v = await modal("Pedir ajustes", `<label class="campo"><span>Mensagem para o(a) autor(a) (opcional)</span>
        <textarea name="texto" rows="3" placeholder="O que precisa mudar no geral?"></textarea></label>
        <p class="dica">Comentários e sugestões que você já fez continuam visíveis para o(a) autor(a).</p>`, "Pedir ajustes");
      if (!v) return;
      if (v.texto.trim()) comentarios.push(await api.criarComentario({ post_id: post.id, texto: v.texto.trim() }));
      await mudarStatus({ status: "ajustes" }, "pediu ajustes");
    },
    aprovar: async () => {
      if (mostrarProblemas(verificarPost(post))) return;
      const v = await modal("Aprovar e agendar", `
        <label class="campo"><span>Data da postagem *</span><input type="date" name="data" min="${hojeISO()}" required></label>
        <label class="campo"><span>Quem vai postar</span><select name="resp"><option value="">Definir depois</option>${opcoesResponsavel(post.responsavel_id)}</select>
        <div class="dica">Aparecem aqui alunos marcados como "publica no Instagram" em Participantes.</div></label>`, "Aprovar");
      if (!v) return;
      await mudarStatus({ status: "aprovado", data_agendada: v.data, responsavel_id: v.resp || null }, `aprovou e agendou para ${fmtData(v.data)}`);
    },
    agendar: async () => {
      const v = await modal("Mudar data", `
        <label class="campo"><span>Data da postagem *</span><input type="date" name="data" value="${post.data_agendada || ""}" required></label>
        <label class="campo"><span>Quem vai postar</span><select name="resp"><option value="">Definir depois</option>${opcoesResponsavel(post.responsavel_id)}</select></label>`, "Salvar");
      if (!v) return;
      await mudarStatus({ data_agendada: v.data, responsavel_id: v.resp || null }, `reagendou para ${fmtData(v.data)}`);
    },
    reabrir: async () => { if (confirm("Voltar este post para revisão? A data agendada continua salva.")) await mudarStatus({ status: "revisao" }, "voltou o post para revisão"); },
    baixar: async () => {
      toast("Gerando as imagens…");
      try { await baixarPacote(post, perfis); }
      catch (e) { console.error(e); toast("Não consegui gerar as imagens. Verifique sua internet e tente de novo."); }
    },
    dadosPublicacao: async () => {
      const v = await modal("Data e link da publicação", `
        <label class="campo"><span>Data em que foi publicado</span><input type="date" name="data" value="${post.data_publicada || ""}"></label>
        <label class="campo"><span>Link do post no Instagram</span><input type="url" name="link" value="${esc(post.link_instagram || "")}" placeholder="https://www.instagram.com/p/..."></label>`, "Salvar",
        (x) => (x.link && !/^https:\/\/(www\.)?instagram\.com\//.test(x.link) ? "O link precisa ser do Instagram." : null));
      if (!v) return;
      await mudarStatus({ data_publicada: v.data || null, link_instagram: v.link || null }, "atualizou a data/link da publicação");
      toast("Dados da publicação salvos");
    },
    publicar: async () => {
      const v = await modal("Marcar como publicado", `
        <label class="campo"><span>Data em que foi publicado *</span><input type="date" name="data" value="${hojeISO()}" required></label>
        <label class="campo"><span>Link do post no Instagram</span><input type="url" name="link" placeholder="https://www.instagram.com/p/..."></label>`, "Confirmar",
        (x) => (x.link && !/^https:\/\/(www\.)?instagram\.com\//.test(x.link) ? "O link precisa ser do Instagram." : null));
      if (!v) return;
      await mudarStatus({ status: "publicado", data_publicada: v.data, link_instagram: v.link || null }, `publicou no Instagram em ${fmtData(v.data)}`);
      toast("Post marcado como publicado 🎉");
    },
    apagar: async () => {
      if (!confirm("Apagar este rascunho? Não dá para desfazer.")) return;
      await tentar(() => api.apagarPost(post.id), "Rascunho apagado");
      alteracoesPendentes = false; location.hash = "#/posts";
    },
  };

  $$("[data-aba]").forEach((b) => (b.onclick = () => { abaLateral = b.dataset.aba; desenharLateral(); }));
  atualizarTopo();
  desenharPrincipal();
  desenharLateral();
}

// ---------------------------------------------------------------------
// roteamento
// ---------------------------------------------------------------------
window.addEventListener("beforeunload", (e) => { if (alteracoesPendentes) { e.preventDefault(); e.returnValue = ""; } });
let hashAnterior = location.hash;
window.addEventListener("hashchange", () => {
  if (alteracoesPendentes && !confirm("Você tem alterações não salvas. Sair mesmo assim?")) {
    history.replaceState(null, "", hashAnterior); return;
  }
  alteracoesPendentes = false;
  hashAnterior = location.hash;
  render();
});

async function render() {
  hashAnterior = location.hash;
  if (perfil && api.precisaDefinirSenha()) return telaDefinirSenha();
  if (!perfil) return telaEntrada();
  if (perfil.papel === "pendente") return telaAguardando();
  const [rota, id] = location.hash.replace(/^#\//, "").split("?")[0].split("/");
  try {
    if (rota === "post" && id) return await telaPost(id);
    if (rota === "calendario") return await telaCalendario();
    if (rota === "participantes") return await telaParticipantes();
    if (rota !== "posts") history.replaceState(null, "", "#/posts");
    return await telaPosts();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="tela-entrada"><div class="caixa-entrada cartao"><h2>Algo deu errado</h2>
      <div class="erro">${esc(e.message)}</div><button class="principal" onclick="location.reload()">Recarregar</button></div></div>`;
  }
}

async function iniciar() {
  try {
    perfil = await api.iniciar();
    if (perfil && perfil.papel !== "pendente") perfis = await api.listarPerfis();
  } catch (e) { console.error(e); perfil = null; }
  render();
}
iniciar();
