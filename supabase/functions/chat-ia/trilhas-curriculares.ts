type TrilhaCurricular = {
  fonteId: string;
  disciplina: string;
  tema: string;
  rotuloEdicao: string;
  url: string;
  cobertura: string[];
  nota?: string;
};

// Recorte didático curado a partir dos programas oficiais citados. Não representa
// previsão de incidência nem substitui a leitura do documento integral.
const TRILHAS: TrilhaCurricular[] = [
  {
    fonteId: "fuvest",
    disciplina: "Matemática",
    tema: "geometria",
    rotuloEdicao: "FUVEST 2027",
    url: "https://www.fuvest.br/wp-content/uploads/fuvest2027-programa-vestibular.pdf",
    cobertura: [
      "figuras planas: retas, segmentos, ângulos, polígonos, circunferência, arcos, círculos e setores",
      "elementos geométricos, propriedades, perímetro e área; cálculo por composição, decomposição ou aproximação",
      "congruência, semelhança de triângulos e relações métricas em triângulos, polígonos regulares e círculos",
      "simetrias, translações, reflexões, rotações, ampliações e reduções; efeitos da homotetia em perímetro, área e volume",
      "trigonometria em triângulos, identidades, lei dos senos e lei dos cossenos",
      "pavimentações do plano e composição de polígonos",
      "poliedros e corpos redondos; prismas, pirâmides, troncos, cilindros, cones e esferas; planificações, inscrição, áreas, volumes e capacidade",
      "plano cartesiano: coordenadas, distância entre pontos, retas, circunferências e suas posições relativas",
    ],
    nota: "Programa de uma edição específica (2027); confirme a edição exigida para o próximo processo seletivo.",
  },
  {
    fonteId: "ita",
    disciplina: "Matemática",
    tema: "geometria",
    rotuloEdicao: "Programa do ITA 2026 citado no edital 2027",
    url: "https://vestibular.ita.br/instrucoes/edital_2027.pdf",
    cobertura: [
      "geometria plana: polígonos, circunferência, círculo, congruência, semelhança de triângulos, relações métricas e áreas",
      "geometria analítica plana: coordenadas, distância entre pontos, retas, ângulos, paralelismo, perpendicularismo e distância ponto-reta",
      "circunferência analítica: equação, tangentes e interseções com retas",
      "cônicas: elementos e equações da elipse, hipérbole e parábola; lugares geométricos e equações do segundo grau",
      "geometria espacial: posições relativas de retas e planos, poliedros, prismas, pirâmides, troncos, cilindros, cones e esferas; áreas e volumes",
    ],
    nota: "O edital 2027 contém um Anexo D com cabeçalho de programa do Vestibular 2026; a edição não deve ser apresentada como programa 2027 confirmado.",
  },
  {
    fonteId: "puc-campinas",
    disciplina: "Matemática",
    tema: "geometria",
    rotuloEdicao: "PUC-Campinas 2027 – 1º semestre",
    url: "https://vestibular.puc-campinas.edu.br/wp-content/uploads/2026/08/manual-candidato-vestibular-1.pdf",
    cobertura: [
      "geometria plana: retas, semirretas, segmentos, ângulos, polígonos, circunferência e círculo",
      "congruência de figuras planas, semelhança de triângulos e relações métricas",
      "áreas de polígonos, círculos, coroas e setores circulares",
      "geometria espacial: posições de retas e planos, ângulos diedros e poliédricos, poliedros regulares",
      "prismas, pirâmides, cilindros, cones e troncos; cálculo de áreas e volumes",
      "esfera, secções, fusos e cunhas esféricas; áreas e volumes; relação de Euler",
    ],
    nota: "O programa pode ser acrescido de prova específica por curso. O manual é da edição 2027, com provas marcadas para 23 e 24 de outubro de 2026; essa edição já ocorreu, então consulte o manual da próxima edição antes de tratar a lista como atual.",
  },
];

function normalizar(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function detectarTemaCurricular(texto: string): string | undefined {
  const frase = normalizar(texto);
  if (/\bgeometr(ia|ico|ica|icos|icas)\b/.test(frase)) return "geometria";
  return undefined;
}

export function carregarTrilhaCurricular(fonteId: string, tema: string): string {
  const trilha = TRILHAS.find((item) => item.fonteId === fonteId && normalizar(tema).includes(item.tema));
  if (!trilha) return "";
  return [
    "[Trilha curricular para gerar material | " + trilha.disciplina + " | " + trilha.rotuloEdicao + "]",
    "Recorte de tópicos extraído do programa oficial. Use estes itens como limite da trilha e mantenha a ressalva da edição. A lista não prova incidência em uma prova futura.",
    ...trilha.cobertura.map((item) => "- " + item),
    trilha.nota || "",
    "Fonte oficial: " + trilha.url,
    "Use os materiais existentes no acervo que acompanham esta trilha. Se faltar algum tipo (resumo, questão ou flashcard), crie material didático autoral e identifique-o como gerado pela IA; não o apresente como questão oficial.",
  ].filter(Boolean).join("\n");
}
