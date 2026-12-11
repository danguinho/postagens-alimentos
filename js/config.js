// =====================================================================
// Configuração do site
// =====================================================================

// Dados do projeto no Supabase (painel do Supabase > Project Settings > API).
// A "anon key" é pública por natureza: pode ficar aqui sem problema,
// porque quem protege os dados são as regras de acesso do schema.sql.
// Enquanto estiver vazio, o site roda em MODO DEMONSTRAÇÃO (dados só no seu navegador).
export const SUPABASE_URL = "https://dvxobljpeelknyftadwm.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_tIqVpn3L6dVa3QZyCeqG8w_bav_tcsq";

// Link da pasta compartilhada do projeto no Google Drive (fotos, artes do Canva, arquivos grandes).
// Aparece no menu e no painel. Deixe "" para esconder.
export const DRIVE_URL = "";

// Só aceita cadastro com e-mail destes domínios (deixe [] para aceitar qualquer e-mail).
// Quem não está na lista de convites ainda precisa ser liberado por um professor.
export const DOMINIOS_PERMITIDOS = ["ufrrj.br", "gmail.com"];

// Visual dos slides gerados pelo sistema — o mesmo padrão dos posts do @alimentos.ufrrj
// (capa com foto e caixa amarela; slides internos creme/rosado com o quadrado de aspas;
// slide final da UFRRJ). Cores tiradas dos posts; troque pelos códigos do Canva se tiver.
export const VISUAL = {
  amarelo: "#D4C24A",        // caixa do título da capa e etiqueta
  textoCaixa: "#2B2312",     // texto da caixa amarela
  destaque: "#A3231C",       // parte do título da capa entre **asteriscos**
  oliva: "#8E7B43",          // quadrado de aspas, números, detalhes
  marcaTitulo: "#E6DD9D",    // fundo amarelo-claro dos títulos internos
  pessego: "#F3DCD3",        // faixa rosada à esquerda
  creme: "#F7F4EE",          // fundo dos slides internos
  textoCorpo: "#7B7466",     // texto dos slides internos
  textoForte: "#6B6250",     // negrito e títulos internos
  fonteCapa: "Luckiest Guy", // título da capa
  fonteTitulo: "Crimson Text", // títulos internos (serifa)
  fonteTexto: "Poppins",     // texto
  logo: "img/selo.png",      // selo do curso usado nos posts
  encerramento: "img/encerramento.jpg", // último slide (UFRRJ)
  assinatura: "@alimentos.ufrrj",
};

export const CATEGORIAS = ["CONHECIMENTO", "TECNOLOGIA", "CURIOSIDADE", "MITO OU VERDADE"];
export const CHAMADAS = ["Descubra a seguir", "Saiba mais a seguir", "Entenda mais a seguir"];
export const CREDITOS = [
  "Foto própria",
  "Banco de imagens livre (Unsplash, Pexels...)",
  "Imagem gerada por IA",
  "Artigo/figura com licença aberta",
];

export const MODO_DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY;
