// =====================================================================
// Gerador de slides (roda no navegador)
// Monta cada slide em HTML no tamanho do Instagram (1080 x 1350)
// e exporta como PNG dentro de um .zip junto com a legenda.
// O visual fica em css/slides.css e as cores em config.js (VISUAL).
// =====================================================================
import { VISUAL } from "./config.js";

export const LAYOUTS = {
  "imagem-e-texto": "Imagem + texto",
  "so-texto": "Só texto",
  "imagem-inteira": "Imagem inteira",
  "mito-verdade": "Mito ou verdade",
  "comparacao": "Comparação lado a lado",
  "passo-a-passo": "Passo a passo",
  "numero": "Número em destaque",
};

// layouts que usam imagem
export const COM_IMAGEM = ["imagem-e-texto", "imagem-inteira"];
export const VEREDITOS = ["MITO", "VERDADE", "DEPENDE"];

// Campos de texto de cada slide que podem receber comentários/sugestões
export const CAMPOS_TEXTO = ["titulo", "texto", "tituloA", "textoA", "tituloB", "textoB", "numero"];

export function esc(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// **negrito** e *itálico*; parágrafos separados por linha em branco
export function textoParaHtml(texto = "") {
  return String(texto)
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => "<p>" + esc(p.trim())
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>") + "</p>")
    .join("");
}

const tituloHtml = (t = "") => esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

export function aplicarVisual(raiz = document.documentElement) {
  const v = VISUAL;
  const vars = { amarelo: v.amarelo, "texto-caixa": v.textoCaixa, destaque: v.destaque, oliva: v.oliva,
    "marca-titulo": v.marcaTitulo, pessego: v.pessego, creme: v.creme, "texto-corpo": v.textoCorpo, "texto-forte": v.textoForte,
    "fonte-capa": `"${v.fonteCapa}"`, "fonte-titulo": `"${v.fonteTitulo}"`, "fonte-texto": `"${v.fonteTexto}"` };
  for (const [k, val] of Object.entries(vars)) raiz.style.setProperty(`--sl-${k}`, val);
}

// Modo da arte: "canva" (slides prontos enviados como imagem) ou "gerador" (montados pelo sistema)
export const modoCanva = (post) => (post.conteudo?.modo_arte || "gerador") === "canva";
export const totalSlides = (post) => (modoCanva(post) ? (post.conteudo.arte || []).length : montarSlides(post).length);

// Lista de slides finais: capa + slides do aluno + referências
export function montarSlides(post) {
  const c = post.conteudo || {};
  // capa + slides + slide final da UFRRJ (as referências vão na legenda, como no Instagram)
  return [{ layout: "capa", ...(c.capa || {}) }, ...(c.slides || []), { layout: "encerramento" }];
}

// Problemas que impedem a geração/aprovação
export function verificarPost(post) {
  const c = post.conteudo || {};
  const problemas = [];
  if (modoCanva(post)) {
    if (!c.capa?.titulo?.trim()) problemas.push("Dê um título ao post.");
    if (!(c.arte || []).length) problemas.push("Envie os slides do Canva (imagens PNG ou JPG).");
    if (!(c.referencias || "").trim()) problemas.push("Adicione pelo menos uma referência.");
    return problemas;
  }
  if (!c.capa?.titulo?.trim()) problemas.push("A capa precisa de um título.");
  if (!c.capa?.imagem) problemas.push("A capa precisa de uma imagem.");
  if (c.capa?.imagem && !c.capa?.credito) problemas.push("Informe o crédito da imagem da capa.");
  (c.slides || []).forEach((s, i) => {
    const n = i + 2;
    const vazio = (x) => !String(x || "").trim();
    if (COM_IMAGEM.includes(s.layout) && !s.imagem) problemas.push(`Slide ${n}: esse layout precisa de imagem.`);
    if (COM_IMAGEM.includes(s.layout) && s.imagem && !s.credito) problemas.push(`Slide ${n}: informe o crédito da imagem.`);
    if (["imagem-e-texto", "so-texto", "passo-a-passo", "mito-verdade", "numero"].includes(s.layout) && vazio(s.texto))
      problemas.push(`Slide ${n}: está sem texto.`);
    if (s.layout === "mito-verdade" && (vazio(s.titulo) || !s.veredito)) problemas.push(`Slide ${n}: escreva a afirmação e escolha mito, verdade ou depende.`);
    if (s.layout === "comparacao" && (vazio(s.tituloA) || vazio(s.tituloB) || vazio(s.textoA) || vazio(s.textoB)))
      problemas.push(`Slide ${n}: preencha os dois lados da comparação.`);
    if (s.layout === "numero" && vazio(s.numero)) problemas.push(`Slide ${n}: informe o número em destaque.`);
  });
  if (!(c.slides || []).length) problemas.push("Adicione pelo menos um slide além da capa.");
  if (!(c.referencias || "").trim()) problemas.push("Adicione pelo menos uma referência.");
  return problemas;
}

export function slideHtml(s, n, total, categoria) {
  const credito = s.imagem && s.credito ? `<div class="sl-credito">${esc(s.credito)}</div>` : "";

  if (s.layout === "capa") {
    const fundo = s.imagem ? `<img class="sl-fundo" src="${esc(s.imagem)}" alt="">` : `<div class="sl-fundo sl-sem-imagem">Imagem da capa</div>`;
    return `<div class="sl capa">${fundo}<div class="sl-escurece"></div>
      <div class="sl-tag">${esc(categoria || "CONHECIMENTO")}</div><img class="sl-logo" src="${VISUAL.logo}" alt="">
      <div class="sl-caixa">${tituloHtml(s.titulo) || "Título da capa"}</div>
      <div class="sl-chamada">${esc(s.chamada || "")}</div><div class="sl-setas">&gt;&gt;&gt;&gt;</div>${credito}</div>`;
  }
  if (s.layout === "encerramento") return `<div class="sl encerramento"><img src="${VISUAL.encerramento}" alt=""></div>`;
  if (s.layout === "imagem-inteira") {
    const img = s.imagem ? `<img class="sl-fundo" src="${esc(s.imagem)}" alt="">` : `<div class="sl-fundo sl-sem-imagem">Imagem</div>`;
    return `<div class="sl imagem-inteira">${img}${credito}</div>`;
  }

  // demais slides: cartão branco com o quadrado de aspas
  const titulo = s.titulo ? `<div class="sl-titulo">${esc(s.titulo)}</div><div class="sl-linha"></div>` : "";
  let corpo;
  if (s.layout === "mito-verdade") {
    const v = (s.veredito || "DEPENDE").toUpperCase();
    const rot = { MITO: "Mito", VERDADE: "Verdade", DEPENDE: "Depende" }[v] || v;
    corpo = `<div class="sl-titulo">Mito ou verdade?</div><div class="sl-linha"></div>
      <p class="sl-mito"><span class="afirmacao">“${esc(s.titulo || "Afirmação")}”</span> – <span class="v-${v.toLowerCase()}">${rot}</span>.
      ${textoParaHtml(s.texto).replace(/^<p>|<\/p>$/g, "")}</p>`;
  } else if (s.layout === "comparacao") {
    const lado = (t, x) => `<div class="sl-lado"><div class="sl-lado-titulo">${esc(t || "")}</div><div class="sl-texto">${textoParaHtml(x)}</div></div>`;
    corpo = `${titulo}<div class="sl-lados">${lado(s.tituloA, s.textoA)}${lado(s.tituloB, s.textoB)}</div>`;
  } else if (s.layout === "passo-a-passo") {
    const passos = String(s.texto || "").split("\n").map((x) => x.trim()).filter(Boolean);
    corpo = `${titulo}<ol class="sl-passos">${passos.map((p, i) => `<li><span class="sl-passo-n">${i + 1}</span><span>${textoParaHtml(p).replace(/^<p>|<\/p>$/g, "")}</span></li>`).join("")}</ol>`;
  } else if (s.layout === "numero") {
    corpo = `${titulo}<div class="sl-numero">${esc(s.numero || "00%")}</div><div class="sl-texto">${textoParaHtml(s.texto)}</div>`;
  } else {
    corpo = `${titulo}<div class="sl-texto">${textoParaHtml(s.texto)}</div>`;
  }
  const foto = s.layout === "imagem-e-texto"
    ? (s.imagem ? `<img class="sl-foto" src="${esc(s.imagem)}" alt="">` : `<div class="sl-foto sl-sem-imagem">Imagem</div>`) : "";
  const classe = s.layout === "numero" ? "destaque-numero" : s.layout; // "numero" já é usado na interface
  return `<div class="sl interno ${classe}">${foto}
    ${s.layout !== "imagem-e-texto" ? `<div class="sl-moldura"></div><div class="sl-moldura-baixo"></div>` : ""}
    <div class="sl-cartao"><div class="sl-aspas">”</div>${corpo}</div>
    <div class="sl-pagina">${n}/${total}</div>${credito}</div>`;
}

// Prévia: miniaturas escaladas
export function renderizarPrevia(container, post, largura = 260) {
  if (modoCanva(post)) {
    const arte = post.conteudo.arte || [];
    container.innerHTML = arte.length ? arte.map((url, i) => `
      <figure class="miniatura arte" style="width:${largura}px">
        <a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Slide ${i + 1}" loading="lazy"></a>
        <figcaption>${i + 1}</figcaption>
      </figure>`).join("") : `<p class="vazio">Nenhum slide enviado ainda.<br>Envie as imagens exportadas do Canva.</p>`;
    return;
  }
  const slides = montarSlides(post);
  const escala = largura / 1080;
  container.innerHTML = slides.map((s, i) => `
    <figure class="miniatura" style="width:${largura}px;height:${1350 * escala}px">
      <div class="miniatura-escala" style="transform:scale(${escala})">${slideHtml(s, i + 1, slides.length, post.categoria)}</div>
      <figcaption>${i + 1}</figcaption>
    </figure>`).join("");
}

export function montarLegenda(post, perfis = []) {
  const c = post.conteudo || {};
  const nome = (id) => perfis.find((p) => p.id === id)?.nome || "";
  const refs = (c.referencias || "").split("\n").map((r) => r.trim()).filter(Boolean);
  const alts = montarSlides(post).map((s, i) => (s.descricao ? `Slide ${i + 1}: ${s.descricao}` : null)).filter(Boolean);
  return [
    c.legenda || "(legenda do post)",
    "",
    "📚 Referências:",
    ...refs.map((r) => `• ${r}`),
    ...(alts.length ? ["", "Texto alternativo das imagens (acessibilidade):", ...alts] : []),
    "",
    (() => {
      const cr = c.creditos || {};
      const texto = (cr.texto || "").trim() || nome(post.autor_id);
      const arte = (cr.arte || "").trim();
      return arte && arte !== texto ? `Texto: ${texto} | Slides: ${arte}` : `Texto e slides: ${texto}`;
    })(),
  ].join("\n");
}

// Exporta PNGs + legenda em um .zip
export async function baixarPacote(post, perfis) {
  if (modoCanva(post)) return baixarArteCanva(post, perfis);
  const [{ toPng }, { default: JSZip }] = await Promise.all([
    import("https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/+esm"),
    import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"),
  ]);
  const slides = montarSlides(post);
  const palco = document.createElement("div");
  palco.className = "palco-exportacao";
  document.body.appendChild(palco);
  const zip = new JSZip();
  try {
    for (let i = 0; i < slides.length; i++) {
      palco.innerHTML = slideHtml(slides[i], i + 1, slides.length, post.categoria);
      await Promise.all([...palco.querySelectorAll("img")].map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })));
      const png = await toPng(palco.firstElementChild, { width: 1080, height: 1350, pixelRatio: 1, cacheBust: true });
      zip.file(`slide-${String(i + 1).padStart(2, "0")}.png`, png.split(",")[1], { base64: true });
    }
    zip.file("legenda.txt", montarLegenda(post, perfis));
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (post.titulo || "post").normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } finally {
    palco.remove();
  }
}

// Arte do Canva: junta as imagens enviadas + legenda em um .zip
async function baixarArteCanva(post, perfis) {
  const { default: JSZip } = await import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm");
  const zip = new JSZip();
  const arte = post.conteudo.arte || [];
  for (let i = 0; i < arte.length; i++) {
    const resp = await fetch(arte[i]);
    const blob = await resp.blob();
    const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    zip.file(`slide-${String(i + 1).padStart(2, "0")}.${ext}`, blob);
  }
  zip.file("legenda.txt", montarLegenda(post, perfis));
  baixarBlob(await zip.generateAsync({ type: "blob" }), post);
}

function baixarBlob(blob, post) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (post.titulo || "post").normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
