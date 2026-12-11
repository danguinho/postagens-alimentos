// =====================================================================
// Buscador de artigos científicos
// Usa a API gratuita do OpenAlex (https://openalex.org), que reúne
// milhões de artigos, incluindo os da SciELO. Não precisa de chave.
// =====================================================================

const API = "https://api.openalex.org/works";
const CAMPOS = "id,doi,display_name,publication_year,authorships,primary_location,biblio,open_access,language,type";

export async function buscarArtigos(termo, { soAberto = false, desde = "", pagina = 1 } = {}) {
  const filtros = ["type:article"];
  if (soAberto) filtros.push("is_oa:true");
  if (desde) filtros.push(`from_publication_date:${desde}-01-01`);
  const url = `${API}?search=${encodeURIComponent(termo)}&filter=${filtros.join(",")}&per-page=10&page=${pagina}&select=${CAMPOS}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error("Não foi possível buscar agora. Tente de novo em instantes.");
  const dados = await resp.json();
  return { total: dados.meta?.count || 0, artigos: (dados.results || []).map(simplificar) };
}

function simplificar(w) {
  const fonte = w.primary_location?.source;
  return {
    titulo: limpar(w.display_name || "Sem título"),
    autores: (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
    revista: fonte?.display_name || "",
    ano: w.publication_year || "",
    volume: w.biblio?.volume || "",
    numero: w.biblio?.issue || "",
    paginas: [w.biblio?.first_page, w.biblio?.last_page].filter(Boolean).join("-"),
    doi: (w.doi || "").replace(/^https?:\/\/doi\.org\//, ""),
    link: w.doi || w.primary_location?.landing_page_url || w.id,
    acessoAberto: !!w.open_access?.is_oa,
    idioma: w.language || "",
  };
}

const limpar = (t) => String(t).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// "João Antônio da Silva" -> "SILVA, J. A."
const PARTICULAS = new Set(["da", "de", "do", "das", "dos", "e", "van", "von", "der", "del", "la", "le"]);
const SUFIXOS = new Set(["junior", "júnior", "jr", "jr.", "filho", "neto", "sobrinho"]);
export function autorABNT(nome) {
  const partes = nome.replace(/,/g, " ").split(/\s+/).filter(Boolean);
  if (partes.length === 1) return partes[0].toUpperCase();
  let sobrenome = partes.pop();
  if (SUFIXOS.has(sobrenome.toLowerCase()) && partes.length > 1) sobrenome = `${partes.pop()} ${sobrenome}`;
  const iniciais = partes.filter((p) => !PARTICULAS.has(p.toLowerCase()))
    .map((p) => p.split("-").map((x) => x[0].toUpperCase() + ".").join("-")).join(" ");
  return `${sobrenome.toUpperCase()}, ${iniciais}`.trim();
}

// Referência de artigo no formato ABNT (NBR 6023)
export function referenciaABNT(a) {
  const autores = a.autores.length > 3
    ? `${autorABNT(a.autores[0])} et al.`
    : a.autores.map(autorABNT).join("; ");
  const partes = [];
  if (autores) partes.push(autores.endsWith(".") ? autores : `${autores}.`);
  partes.push(`${a.titulo.replace(/\.$/, "")}.`);
  const detalhes = [a.revista, a.volume && `v. ${a.volume}`, a.numero && `n. ${a.numero}`,
    a.paginas && `p. ${a.paginas}`, a.ano].filter(Boolean).join(", ");
  if (detalhes) partes.push(`${detalhes}.`);
  if (a.doi) partes.push(`DOI: ${a.doi}.`);
  return partes.join(" ");
}
