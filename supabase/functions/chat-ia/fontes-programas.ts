export type FontePrograma = {
  id: string;
  nomes: string[];
  edicao: string;
  tipo: "matriz_geral" | "programa_edicao" | "edital_com_programa_de_outra_edicao";
  instituicao: string;
  titulo: string;
  url: string;
  verificadoEm: string;
  observacao: string;
};

// Catálogo de fontes oficiais. "programa_edicao" significa que a página/documento
// corresponde àquela edição; não significa que o conteúdo integral foi importado.
export const FONTES_PROGRAMAS: FontePrograma[] = [
  {
    id: "enem",
    nomes: ["enem", "exame nacional do ensino medio"],
    edicao: "Matriz de referência (consulta em 2026)",
    tipo: "matriz_geral",
    instituicao: "INEP",
    titulo: "Matrizes de Referência do Enem",
    url: "https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/matrizes-de-referencia-enem",
    verificadoEm: "2026-11-30",
    observacao: "Matriz geral de referência; não é uma lista de previsão nem substitui o edital/calendário da edição.",
  },
  {
    id: "fuvest",
    nomes: ["fuvest", "usp", "universidade de sao paulo"],
    edicao: "Vestibular 2027",
    tipo: "programa_edicao",
    instituicao: "FUVEST / USP",
    titulo: "Programa do Vestibular 2027",
    url: "https://www.fuvest.br/wp-content/uploads/fuvest2027-programa-vestibular.pdf",
    verificadoEm: "2026-11-30",
    observacao: "Programa oficial da edição 2027; confirmar a edição mais recente ao iniciar novos ciclos.",
  },
  {
    id: "ita",
    nomes: ["ita", "instituto tecnologico de aeronautica"],
    edicao: "Edital 2027; programa do Anexo D identificado como Vestibular 2026",
    tipo: "edital_com_programa_de_outra_edicao",
    instituicao: "ITA",
    titulo: "Edital do Vestibular ITA 2027",
    url: "https://vestibular.ita.br/instrucoes/edital_2027.pdf",
    verificadoEm: "2026-11-30",
    observacao: "O edital 2027 remete ao Anexo D, cujo cabeçalho identifica o programa como Vestibular 2026; não tratar como programa 2027 confirmado.",
  },
  {
    id: "puc-campinas",
    nomes: ["puc campinas", "pontificia universidade catolica de campinas"],
    edicao: "Vestibular 2027 – 1º semestre",
    tipo: "programa_edicao",
    instituicao: "PUC-Campinas",
    titulo: "Manual do Candidato do Vestibular 2027",
    url: "https://vestibular.puc-campinas.edu.br/wp-content/uploads/2026/08/manual-candidato-vestibular-1.pdf",
    verificadoEm: "2026-11-30",
    observacao: "Manual oficial da edição; contém programas das disciplinas. Regras e conteúdos específicos podem variar por curso.",
  },
];

function normalizarFonte(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function buscarFontePrograma(vestibular: string): FontePrograma | undefined {
  const alvo = normalizarFonte(vestibular);
  if (!alvo) return undefined;
  return FONTES_PROGRAMAS.find((fonte) =>
    fonte.nomes.some((nome) => {
      const alias = normalizarFonte(nome);
      return alvo === alias || alvo.includes(alias);
    })
  );
}

// Reconhece apenas instituições citadas como termos completos no pedido; nomes ambíguos não são inferidos.
function normalizarFrase(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

export function detectarFontePrograma(texto: string): FontePrograma | undefined {
  const frase = " " + normalizarFrase(texto) + " ";
  return FONTES_PROGRAMAS.find((fonte) =>
    fonte.nomes.some((nome) => frase.includes(" " + normalizarFrase(nome) + " "))
  );
}

type AlvoDetectado = { nome?: string; ambiguo: boolean };

// Alvos comuns do seletor. Capturar o vestibular citado na mensagem evita que o valor padrão do seletor (ENEM) sobreponha o pedido do aluno.
export function detectarVestibularAlvo(texto: string): AlvoDetectado | undefined {
  const frase = " " + texto.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\\s+/g, " ") + " ";
  const alvos = [
    { nome: "ENEM", aliases: ["enem", "exame nacional do ensino medio"] },
    { nome: "FUVEST", aliases: ["fuvest", "usp", "universidade de sao paulo"] },
    { nome: "UNICAMP", aliases: ["unicamp", "universidade estadual de campinas"] },
    { nome: "UNESP", aliases: ["unesp"] },
    { nome: "PUC-Campinas", aliases: ["puc campinas", "pontificia universidade catolica de campinas"] },
    { nome: "PUC-SP", aliases: ["puc sp", "puc-sp"] },
    { nome: "FAMERP", aliases: ["famerp"] },
    { nome: "UNIFESP", aliases: ["unifesp"] },
    { nome: "Mackenzie", aliases: ["mackenzie"] },
    { nome: "ITA", aliases: ["ita", "instituto tecnologico de aeronautica"] },
  ];
  const encontrado = alvos.find((alvo) => alvo.aliases.some((alias) => frase.includes(" " + alias + " ")));
  if (encontrado) return { nome: encontrado.nome, ambiguo: false };
  if (frase.includes(" puc ")) return { ambiguo: true };
  return undefined;
}
