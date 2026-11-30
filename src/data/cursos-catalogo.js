/**
 * cursos-catalogo.js — Catálogo completo dos 13 preparatórios (ENEM + SP)
 * e helpers compartilhados de progresso entre Meus Cursos e Dashboard.
 */

export const LS_PROGRESSO_KEY = 'vp_cursos_progresso';

function criarAula(titulo, materia, duracaoMin, subtopicos, resumo, exercicio) {
  return { titulo, materia, duracaoMin, subtopicos, resumo, exercicio };
}

export const CATALOGO_CURSOS = [
  {
    id: 'enem-completo',
    titulo: 'Preparatório ENEM — Formação Completa',
    vestibular: 'ENEM',
    vestibularId: 'enem',
    instituicao: 'INEP / Nacional',
    categoria: 'ENEM & Geral',
    emoji: '🇧🇷',
    cor: '#6941C6',
    descricao: 'Cobertura completa das 4 áreas do ENEM (Linguagens, Matemática, Natureza e Humanas), estratégia TRI e Redação Nota 1000.',
    nivel: 'Completo',
    horasEstimadas: 140,
    materias: ['Redação', 'Português', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Filosofia', 'Sociologia', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Estratégia ENEM e TRI',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Estrutura da prova e cálculo pela TRI',
            'Estratégia',
            25,
            ['Matriz de Referência (4 áreas + Redação)', 'Como a Teoria de Resposta ao Item valoriza coerência', 'Por que acertar fáceis vale mais que chutar difíceis'],
            'No ENEM, duas pessoas com o mesmo número de acertos podem ter notas diferentes: a TRI analisa a coerência pedagógica dos seus acertos. Priorize garantir todas as questões fáceis e médias antes de gastar tempo nas muito difíceis.',
            {
              enunciado: 'Segundo a lógica da TRI no ENEM, qual atitude maximiza sua pontuação final em Matemática?',
              alternativas: [
                'Fazer primeiro as questões difíceis para garantir os pontos maiores.',
                'Garantir alta precisão nas questões fáceis e médias mantendo coerência.',
                'Deixar questões difíceis em branco para não perder pontos negativos.',
                'Resolver a prova estritamente da questão 136 até a 180 sem pular.'
              ],
              correta: 1,
              explicacao: 'A TRI não desconta pontos por erro, mas penaliza incoerência (errar fáceis e acertar difíceis por chute). Priorizar fáceis e médias eleva a proficiência estimada.'
            }
          ),
          criarAula(
            'Gestão de tempo nos 2 dias de exame',
            'Estratégia',
            20,
            ['Dia 1: 5h30 para 90 questões + Redação', 'Dia 2: 5h00 para 90 questões de CN e MT', 'Passagem de gabarito em blocos'],
            'No Dia 1, reserve de 60 a 75 minutos no início ou após o rascunho da tese para estruturar a Redação sem fadiga. Use técnica de duas passagens: resolva direto as rápidas e marque com círculo as longas para a segunda leitura.',
            {
              enunciado: 'Qual o tempo total disponível no 2º dia de aplicação regular do ENEM (Ciências da Natureza e Matemática)?',
              alternativas: ['4h30', '5h00', '5h30', '6h00'],
              correta: 1,
              explicacao: 'O 1º dia tem 5h30 por causa da Redação; o 2º dia tem 5h00 para 90 questões objetivas.'
            }
          ),
          criarAula(
            'Leitura estratégica de comando e texto-base',
            'Estratégia',
            22,
            ['Ler o comando antes do texto', 'Identificação de distratores típicos', 'Palavras restritivas (sempre, nunca, apenas)'],
            'Em provas extensas como o ENEM, ler primeiro a pergunta (comando) direciona seu olhar ao trecho útil do texto-base e evita releituras desnecessárias.',
            {
              enunciado: 'Ao analisar alternativas de Linguagens no ENEM, um distrator muito frequente consiste em:',
              alternativas: [
                'Apresentar dados corretos do mundo real, mas que extrapolam o texto-base.',
                'Responder exatamente ao comando usando paráfrase fiel.',
                'Citar o gênero textual solicitado no enunciado.',
                'Manter coerência com a intenção comunicativa do autor.'
              ],
              correta: 0,
              explicacao: 'Distratores de extrapolação trazem afirmações verdadeiras fora do texto, mas não sustentadas pelo enunciado.'
            }
          ),
          criarAula(
            'Plano de revisão final e semana da prova',
            'Estratégia',
            18,
            ['Revisão ativa de fórmulas essenciais', 'Regulação de sono e energia', 'Checklist de documentos e caneta'],
            'Na última semana, reduza conteúdo inédito pesado e foque em revisão espaçada de erros recorrentes, flashcards e repertório sociocultural coringa para a redação.',
            {
              enunciado: 'Na semana anterior ao ENEM, a estratégia mais eficiente para consolidar desempenho é:',
              alternativas: [
                'Virar noites estudando matérias nunca vistas antes.',
                'Revisar erros de simulados anteriores e manter sono regular.',
                'Fazer 3 simulados completos por dia até a véspera.',
                'Parar totalmente de ler qualquer texto por 15 dias.'
              ],
              correta: 1,
              explicacao: 'Revisar lacunas já mapeadas e estabilizar o ritmo circadiano preserva velocidade de leitura e atenção.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Redação Nota 1000',
        materia: 'Redação',
        aulas: [
          criarAula(
            'As 5 Competências da banca INEP',
            'Redação',
            30,
            ['C1: Norma padrão', 'C2: Tema e repertório produtivo', 'C3: Projeto de texto', 'C4: Coesão inter/intraparagrafal', 'C5: 5 elementos da intervenção'],
            'Cada competência vale até 200 pontos. Para chegar a 960–1000, é obrigatório ter repertório legitimado e produtivo (C2), projeto de texto planejado (C3), conectivos variados (C4) e proposta com Agente, Ação, Meio/Modo, Efeito e Detalhamento (C5).',
            {
              enunciado: 'Quais são os 5 elementos obrigatórios na Proposta de Intervenção para obter 200 pontos na Competência 5?',
              alternativas: [
                'Título, Tese, Argumento, Citação e Conclusão.',
                'Agente, Ação, Meio/Modo, Finalidade/Efeito e Detalhamento.',
                'Estado, Escola, Mídia, Família e ONG.',
                'Causa, Consequência, Repertório, Conectivo e Metáfora.'
              ],
              correta: 1,
              explicacao: 'A grade oficial do INEP exige Agente, Ação, Meio/Modo, Efeito (finalidade) e Detalhamento de ao menos um desses elementos.'
            }
          ),
          criarAula('Introdução, contextualização e tese clara', 'Redação', 25, ['Alusão histórica ou conceitual', 'Recorte temático exato', 'Tese com dois eixos argumentativos'], 'Apresente um repertório breve ligado ao tema, conecte-o à problemática brasileira e finalize o 1º parágrafo explicitando os dois argumentos (D1 e D2) que serão defendidos.', null),
          criarAula('Desenvolvimento D1 e D2 com repertório produtivo', 'Redação', 35, ['Tópico frasal opinativo', 'Fundamentação com autor/dado/constituição', 'Fechamento crítico sem tangenciar'], 'Evite citar autores de forma solta: relacione o conceito diretamente à tese do parágrafo e analise suas consequências sociais.', null),
          criarAula('Proposta de intervenção completa (C5)', 'Redação', 25, ['Articulação direta com D1 e D2', 'Respeito aos Direitos Humanos', 'Detalhamento explícito do meio ou efeito'], 'Garanta que a proposta resolva as causas apontadas nos desenvolvimentos e inclua detalhamento concreto (ex.: "por meio de oficinas semanais nas escolas públicas...").', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Linguagens e Códigos',
        materia: 'Português',
        aulas: [
          criarAula('Funções da linguagem e interpretação textual', 'Português', 30, ['Referencial, emotiva, conativa, fática, metalinguística, poética', 'Análise de campanhas publicitárias'], 'Campanhas de utilidade pública no ENEM costumam combinar função conativa (convencer o leitor) e referencial (informar dados).', null),
          criarAula('Variação linguística e preconceito linguístico', 'Português', 25, ['Variações regional, histórica, social e situacional', 'Adequação ao contexto comunicativo'], 'O ENEM cobra o reconhecimento de que toda variedade linguística tem lógica própria, diferenciando adequação contextual de erro absoluto.', null),
          criarAula('Literatura brasileira contextualizada e vanguardas', 'Português', 35, ['Modernismo 1ª, 2ª e 3ª fases', 'Realismo e denúncia social', 'Diálogo com artes visuais'], 'Observe como poemas e quadros dialogam com o contexto histórico brasileiro.', null),
          criarAula('Inglês e interpretação intercultural', 'Inglês', 25, ['Cognatos e falsos cognatos', 'Cartuns, letras de música e notícias'], 'Identifique o assunto principal no título e na fonte antes de traduzir palavras isoladas.', null),
        ],
      },
      {
        titulo: 'Módulo 4 — Matemática e suas Tecnologias',
        materia: 'Matemática',
        aulas: [
          criarAula('Razão, proporção, porcentagem e matemática financeira', 'Matemática', 35, ['Regra de três simples e composta', 'Aumentos e descontos sucessivos', 'Juros simples vs compostos'], 'Mais de 30% da prova de Matemática do ENEM envolve proporcionalidade, escalas e porcentagens aplicadas a situações cotidianas.', null),
          criarAula('Funções do 1º e 2º grau e leitura de gráficos', 'Matemática', 35, ['Coeficiente angular como taxa de variação', 'Vértice da parábola (máximo e mínimo)', 'Modelagem de lucro e custo'], 'Identifique rapidamente as variáveis dos eixos x e y e verifique as unidades de medida antes de calcular.', null),
          criarAula('Geometria plana, espacial e projeções ortogonais', 'Matemática', 40, ['Áreas e semelhança de triângulos', 'Volumes de cilindro, cone, prisma e pirâmide', 'Visão espacial em trajetórias'], 'Desenhe sempre a planificação ou destaque o corte transversal em questões de embalagens e reservatórios.', null),
          criarAula('Estatística, análise combinatória e probabilidade', 'Matemática', 35, ['Média, moda, mediana e desvio padrão', 'Princípio multiplicativo', 'Probabilidade condicional'], 'Lembre que em dados em tabela de frequência, a mediana exige observar a frequência acumulada até 50% do total.', null),
        ],
      },
      {
        titulo: 'Módulo 5 — Ciências da Natureza',
        materia: 'Ciências da Natureza',
        aulas: [
          criarAula('Física: cinemática, energia e eletrodinâmica residencial', 'Física', 40, ['Gráficos v×t e conservação de energia', 'Leis de Ohm, potência elétrica e consumo em kWh'], 'No ENEM, eletrodinâmica aparece ligada a contas de luz, fusíveis, chuveiros e associação em paralelo em residências.', null),
          criarAula('Física: ondulatória, acústica e óptica aplicada', 'Física', 30, ['v = λ·f e fenômenos ondulatórios', 'Refração, lentes corretivas e efeito Doppler'], 'Diferencie fenômenos como difração (contornar obstáculos), interferência e ressonância.', null),
          criarAula('Química: estequiometria, soluções e termoquímica', 'Química', 40, ['Cálculo molar e pureza/rendimento', 'Concentração comum/molar e diluição', 'Entalpia de combustão'], 'Escreva sempre a equação balanceada e alinhe massa molar/mols abaixo das substâncias envolvidas.', null),
          criarAula('Química orgânica: funções e polímeros ambientais', 'Química', 35, ['Identificação de álcool, ácido, éster, amina, amida', 'Isomeria e biodiesel/plásticos'], 'Treine reconhecer funções oxigenadas e nitrogenadas em estruturas de fármacos e biocombustíveis.', null),
          criarAula('Biologia: ecologia, impactos ambientais e genética', 'Biologia', 40, ['Ciclos biogeoquímicos e cadeias alimentares', 'Eutrofização e efeito estufa', 'Biotecnologia (PCR, transgênicos, CRISPR)'], 'Ecologia e biotecnologia concentram a maior fatia das questões de Biologia no ENEM.', null),
        ],
      },
      {
        titulo: 'Módulo 6 — Ciências Humanas',
        materia: 'Ciências Humanas',
        aulas: [
          criarAula('História do Brasil: Colônia, Império e Era Vargas', 'História', 35, ['Economia açucareira e mineradora', 'Segundo Reinado e abolicionismo', 'Trabalhismo e Estado Novo'], 'Analise documentos históricos observando quem produziu a fonte e em qual contexto político.', null),
          criarAula('Geografia agrária, urbana e geopolítica contemporânea', 'Geografia', 35, ['Agronegócio vs agricultura familiar', 'Gentrificação e ilhas de calor', 'Globalização e blocos econômicos'], 'Relacione mapas e climogramas às dinâmicas sociais e econômicas do território.', null),
          criarAula('Filosofia e Sociologia: ética, Estado e movimentos sociais', 'Filosofia', 30, ['Contratualistas e iluminismo', 'Ética aristotélica e kantiana', 'Indústria cultural e cidadania'], 'Identifique o conceito central do pensador citado no trecho sem tentar decorar biografias.', null),
        ],
      },
    ],
  },
  {
    id: 'fuvest-usp',
    titulo: 'Preparatório FUVEST / USP',
    vestibular: 'FUVEST / USP',
    vestibularId: 'fuvest',
    instituicao: 'USP',
    categoria: 'Vestibular Público',
    emoji: '🏛️',
    cor: '#1687E8',
    descricao: 'Preparação aprofundada para 1ª e 2ª fase da FUVEST, com rigor conceitual, obras literárias obrigatórias e questões discursivas.',
    nivel: 'Avançado',
    horasEstimadas: 150,
    materias: ['Português', 'Redação', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Engenharia da FUVEST (1ª e 2ª Fase)',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Formato da 1ª e 2ª fases e pesos por carreira',
            'Estratégia',
            25,
            ['90 questões objetivas em 5h na 1ª fase', 'Dia 1 da 2ª fase: 10 questões de PT + Redação', 'Dia 2 da 2ª fase: 12 questões específicas em 2–4 disciplinas'],
            'Na FUVEST, a nota de corte da 1ª fase seleciona os habilitados, mas todas as etapas compõem a média final. Dominar as discursivas do Dia 2 faz enorme diferença nas carreiras concorridas.',
            {
              enunciado: 'Qual a composição da 1ª fase da FUVEST?',
              alternativas: [
                '90 questões objetivas + Redação em 5h30.',
                '90 questões objetivas de conhecimentos gerais em 5h00.',
                '60 questões objetivas + 12 discursivas.',
                '180 questões em dois dias consecutivos.'
              ],
              correta: 1,
              explicacao: 'A 1ª fase da FUVEST conta com 90 questões objetivas de múltipla escolha (5 alternativas) aplicadas em 5 horas.'
            }
          ),
          criarAula('Como redigir respostas discursivas completas (itens a, b, c)', 'Estratégia', 28, ['Separação explícita de itens a) e b)', 'Objetividade com justificativa científica/histórica', 'Uso correto de unidades e notação'], 'Na correção da 2ª fase, cada subitem (a, b, c) tem pontuação isolada. Seja direto, apresente as etapas de cálculo ou relação causal e destaque a resposta final.', null),
          criarAula('Redação FUVEST: dissertação filosófico-argumentativa', 'Redação', 35, ['Coletânea densa e abstrata', 'Diferenças em relação ao ENEM (não exige proposta de intervenção)', 'Progressão conceitual autoral'], 'A FUVEST avalia profundidade reflexiva, leitura atenta da coletânea e articulação coesa — nunca force proposta de intervenção estilo ENEM se o tema não pedir.', null),
        ],
      },
      {
        titulo: 'Módulo 2 — Obras Obrigatórias e Português Avançado',
        materia: 'Português',
        aulas: [
          criarAula('Análise literária e intertextualidade nas obras da lista USP', 'Português', 40, ['Foco narrativo, contexto histórico e crítica social', 'Comparação entre obras de épocas distintas'], 'A FUVEST costuma cruzar duas obras da lista na mesma questão discursiva, pedindo comparação de personagens ou recursos estilísticos.', null),
          criarAula('Sintaxe avançada, semântica e coesão', 'Português', 35, ['Valores semânticos de conjunções', 'Regência, crase e paralelismo sintático', 'Efeitos de sentido de tempos verbais'], 'Domine reescrita de períodos mantendo o sentido original — tema clássico tanto na 1ª quanto na 2ª fase.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Matemática FUVEST',
        materia: 'Matemática',
        aulas: [
          criarAula('Geometria analítica, circunferências e áreas', 'Matemática', 45, ['Distância ponto-reta e posições relativas', 'Equação da circunferência e tangência'], 'Sempre esboce o plano cartesiano para enxergar simetrias e triângulos retângulos ocultos.', null),
          criarAula('Logaritmos, exponenciais, polinômios e combinatória', 'Matemática', 45, ['Propriedades de logaritmos e mudança de base', 'Relações de Girard em polinômios', 'Contagem com restrições'], 'Verifique sempre as condições de existência antes de concluir soluções em equações logarítmicas.', null),
        ],
      },
      {
        titulo: 'Módulo 4 — Física, Química e Biologia FUVEST',
        materia: 'Ciências da Natureza',
        aulas: [
          criarAula('Mecânica analítica e eletromagnetismo avançado', 'Física', 45, ['Dinâmica em plano inclinado e sistemas de blocos', 'Força magnética e indução eletromagnética'], 'Demonstre claramente as forças no diagrama de corpo livre na 2ª fase.', null),
          criarAula('Equilíbrio químico, pH, cinética e estequiometria de misturas', 'Química', 45, ['Constantes Kc, Kp, Ka e Kb', 'Análise de gráficos cinéticos e deslocamento'], 'A FUVEST valoriza interpretação de tabelas experimentais em Química.', null),
          criarAula('Fisiologia comparada, genética e evolução', 'Biologia', 40, ['Integração hormonal e sistema nervoso', 'Heredogramas e ligação gênica', 'Especiação'], 'Explique sempre mecanismos biológicos usando termos precisos (ex.: enzima, substrato, seleção direcional).', null),
        ],
      },
      {
        titulo: 'Módulo 5 — História e Geografia FUVEST',
        materia: 'Humanas',
        aulas: [
          criarAula('História do Brasil, América Latina e Contemporânea', 'História', 40, ['Análise de fontes primárias', 'Crises do século XX e redemocratização'], 'Contextualize sempre o documento analisado e evite anacronismos.', null),
          criarAula('Geopolítica, cartografia e meio ambiente no Brasil', 'Geografia', 35, ['Matriz energética brasileira', 'Bacias hidrográficas e biomas', 'Conflitos territoriais'], 'Interprete legendas e escalas de mapas temáticos com rigor.', null),
        ],
      },
    ],
  },
  {
    id: 'unicamp',
    titulo: 'Preparatório UNICAMP',
    vestibular: 'UNICAMP',
    vestibularId: 'unicamp',
    instituicao: 'UNICAMP',
    categoria: 'Vestibular Público',
    emoji: '🔬',
    cor: '#20A477',
    descricao: 'Foco nas questões interdisciplinares e contextualizadas da Comvest/UNICAMP e nos múltiplos gêneros textuais da redação.',
    nivel: 'Avançado',
    horasEstimadas: 135,
    materias: ['Redação', 'Português', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Estilo Comvest e Gêneros de Redação',
        materia: 'Redação',
        aulas: [
          criarAula(
            'Redação UNICAMP: múltiplos gêneros (carta, discurso, crônica, manifesto)',
            'Redação',
            35,
            ['Atendimento estrito ao gênero e interlocutor pedidos', 'Duas propostas à escolha do candidato', 'Adequação de registro e assinatura fictícia quando exigida'],
            'Diferente do ENEM e da FUVEST, a UNICAMP exige que você assuma um papel social e escreva em gêneros específicos (carta aberta, podcast, relato, texto de divulgação científica) seguindo rigorosamente a situação comunicativa.',
            {
              enunciado: 'Na prova de Redação da UNICAMP, o candidato encontra:',
              alternativas: [
                'Apenas uma proposta fixa de dissertação argumentativa com 5 competências do INEP.',
                'Duas propostas com gêneros discursivos variados, devendo escolher e desenvolver uma delas.',
                'Três temas literários obrigatórios sobre obras portuguesas.',
                'Apenas um resumo de artigo científico em inglês.'
              ],
              correta: 1,
              explicacao: 'A Comvest apresenta duas propostas de gêneros diversos e avalia cumprimento do projeto de texto, gênero, interlocução e norma.'
            }
          ),
          criarAula('Leitura de charges, gráficos e interdisciplinaridade na 1ª fase', 'Estratégia', 25, ['72 questões objetivas em 4 alternativas', 'Cruzar duas áreas no mesmo enunciado'], 'A 1ª fase tem 4 alternativas por questão e valoriza leitura rápida de gráficos reais de pesquisas científicas.', null),
        ],
      },
      {
        titulo: 'Módulo 2 — Linguagens, Leituras e Humanas UNICAMP',
        materia: 'Português',
        aulas: [
          criarAula('Obras literárias UNICAMP e música popular brasileira', 'Português', 35, ['Canções e poemas na lista obrigatória', 'Análise social e linguística'], 'A lista da UNICAMP inclui letras musicais e obras contemporâneas — analise voz poética e contexto social.', null),
          criarAula('História, Sociologia e Geografia em questões integradas', 'História', 35, ['Povos indígenas, diáspora africana e contemporaneidade', 'Dinâmicas urbanas e ambientais'], 'Muitas questões combinam análise de imagens artísticas com processos históricos brasileiros.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Matemática e Natureza UNICAMP',
        materia: 'Matemática',
        aulas: [
          criarAula('Matemática aplicada, matrizes e geometria no cotidiano', 'Matemática', 40, ['Modelagem algébrica rápida', 'Sistemas lineares e geometria'], 'Em provas da Comvest, valores costumam simplificar bem quando você arma a equação corretamente.', null),
          criarAula('Física, Química e Biologia experimentais', 'Ciências da Natureza', 40, ['Leitura de experimentos de laboratório', 'Bioquímica, saúde pública e sustentabilidade'], 'Preste atenção às variáveis independentes e dependentes dos gráficos experimentais.', null),
        ],
      },
      {
        titulo: 'Módulo 4 — 2ª Fase Discursiva e Simulados Comvest',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Redação de respostas discursivas na 2ª fase UNICAMP',
            'Estratégia',
            35,
            ['Estrutura em itens a) e b) com resposta objetiva logo no início', 'Como evitar perda de pontos por omissão de etapas', 'Provas específicas por área (Biológicas, Exatas, Humanas)'],
            'Na 2ª fase da UNICAMP, o corretor procura palavras-chave e justificativas causais diretas nos itens a) e b). Responda exatamente ao verbo de comando (calcule, explique, compare) sem rodeios.',
            {
              enunciado: 'Ao responder uma questão discursiva da 2ª fase da UNICAMP dividida em itens (a) e (b), qual prática garante a pontuação integral?',
              alternativas: [
                'Escrever um texto único sem separar os itens (a) e (b).',
                'Responder claramente cada item no seu respectivo espaço, justificando com base no comando da questão.',
                'Colocar apenas o resultado numérico final sem cálculos ou justificativa.',
                'Copiar o enunciado inteiro antes de responder.'
              ],
              correta: 1,
              explicacao: 'A Comvest corrige item a item seguindo uma grade específica; separar e fundamentar (a) e (b) facilita a atribuição integral da nota.'
            }
          ),
          criarAula('Inglês técnico e interpretação multimodal UNICAMP', 'Inglês', 30, ['Tirinhas, infográficos e artigos científicos', 'Inferência contextual e ironia'], 'Na UNICAMP, textos em inglês costumam dialogar com ciência, tecnologia e cultura jovem — atenção a charges e ironias.', null),
        ],
      },
    ],
  },
  {
    id: 'unesp',
    titulo: 'Preparatório UNESP',
    vestibular: 'UNESP',
    vestibularId: 'unesp',
    instituicao: 'UNESP / Vunesp',
    categoria: 'Vestibular Público',
    emoji: '📐',
    cor: '#D97732',
    descricao: 'Preparação completa para o vestibular Vunesp/UNESP, equilibrando objetividade na 1ª fase e clareza na 2ª fase discursiva.',
    nivel: 'Intermediário / Avançado',
    horasEstimadas: 120,
    materias: ['Português', 'Redação', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Filosofia', 'Sociologia', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Padrão Vunesp e Redação UNESP',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Estrutura da 1ª e 2ª fases Vunesp/UNESP',
            'Estratégia',
            25,
            ['90 questões objetivas divididas igualmente (30 Linguagens, 30 Humanas, 30 Natureza+Mat)', '2ª fase com 36 questões discursivas + Redação em 2 dias'],
            'Na UNESP, todas as áreas têm peso equilibrado na 1ª fase, tornando indispensável ir bem tanto em Humanas quanto em Exatas e Biológicas.',
            {
              enunciado: 'Como estão distribuídas as 90 questões da 1ª fase da UNESP?',
              alternativas: [
                '45 de Linguagens e 45 de Matemática.',
                '30 de Linguagens e Códigos, 30 de Ciências Humanas e 30 de Ciências da Natureza e Matemática.',
                '60 de Específicas e 30 de Gerais.',
                '80 objetivas e 10 discursivas no mesmo caderno.'
              ],
              correta: 1,
              explicacao: 'A Vunesp divide a 1ª fase da UNESP em 3 blocos iguais de 30 questões cada.'
            }
          ),
          criarAula('Redação Vunesp: dissertação clara e objetiva', 'Redação', 30, ['Temas éticos, sociais e comportamentais', 'Articulação firme com a coletânea sem copiar trechos'], 'A banca Vunesp premia clareza expositiva, vocabulário preciso e posicionamento explícito logo na introdução.', null),
        ],
      },
      {
        titulo: 'Módulo 2 — Linguagens, Humanas e Filosofia Vunesp',
        materia: 'Humanas',
        aulas: [
          criarAula('Interpretação textual, literatura e língua inglesa', 'Português', 35, ['Não há lista obrigatória fechada como FUVEST', 'Análise de gêneros jornalísticos e literários'], 'Foque em figuras de linguagem, intertextualidade e interpretação direta de excertos.', null),
          criarAula('Filosofia, Sociologia e História contemporânea', 'Filosofia', 35, ['Trechos clássicos comentados', 'Relações de trabalho, democracia e ética'], 'A UNESP cobra diretamente conceitos filosóficos e sociológicos ligados a dilemas atuais.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Matemática e Natureza Vunesp',
        materia: 'Matemática',
        aulas: [
          criarAula('Funções, geometria analítica e trigonometria Vunesp', 'Matemática', 40, ['Enunciados diretos e cálculos limpos', 'Aplicações em área, volume e porcentagem'], 'Treine velocidade na 1ª fase e organização passo a passo para a 2ª fase.', null),
          criarAula('Física, Química e Biologia no padrão Vunesp', 'Ciências da Natureza', 40, ['Leis da termodinâmica e circuitos', 'Reações inorgânicas e orgânicas', 'Fisiologia e ecologia'], 'Revisar fórmulas fundamentais resolve boa parte das questões diretas da Vunesp.', null),
        ],
      },
      {
        titulo: 'Módulo 4 — 2ª Fase Vunesp e Atualidades Geopolíticas',
        materia: 'Geografia',
        aulas: [
          criarAula(
            'Geografia, Atualidades e Cartografia na UNESP',
            'Geografia',
            35,
            ['Urbanização brasileira e questões agrárias', 'Geopolítica contemporânea e crises climáticas', 'Leitura de mapas temáticos e projeções'],
            'A UNESP valoriza leitura de mapas, gráficos climáticos e conexões entre economia global e impactos socioambientais no Brasil.',
            {
              enunciado: 'Qual tema aparece com maior recorrência integrada entre Geografia e Biologia/Química nas provas da UNESP?',
              alternativas: [
                'Astronomia extragaláctica e fissão nuclear estelar.',
                'Dinâmicas climáticas, matriz energética, desmatamento e ciclos biogeoquímicos.',
                'História medieval da Península Ibérica.',
                'Sintaxe histórica do latim vulgar.'
              ],
              correta: 1,
              explicacao: 'Questões socioambientais integrando clima, energia, biomas e ciclos químicos são marca registrada da Vunesp/UNESP.'
            }
          ),
          criarAula('Treino dirigido para os 2 dias da 2ª fase UNESP', 'Estratégia', 35, ['Gestão de tempo nas 36 questões discursivas', 'Redação nos limites exatos da folha pautada Vunesp'], 'Treine responder discursivas em 6–8 linhas objetivas, destacando fórmulas e conclusões para facilitar a correção Vunesp.', null),
        ],
      },
    ],
  },
  {
    id: 'unifesp',
    titulo: 'Preparatório UNIFESP — Sistema Misto',
    vestibular: 'UNIFESP',
    vestibularId: 'unifesp',
    instituicao: 'UNIFESP',
    categoria: 'Vestibular Público',
    emoji: '💊',
    cor: '#20A477',
    descricao: 'Foco nas provas específicas da UNIFESP: Língua Portuguesa, Língua Inglesa, Redação e 20 questões analítico-expositivas de Biologia, Química, Física e Matemática.',
    nivel: 'Avançado',
    horasEstimadas: 110,
    materias: ['Biologia', 'Química', 'Física', 'Matemática', 'Português', 'Inglês', 'Redação'],
    modulos: [
      {
        titulo: 'Módulo 1 — Sistema Misto (ENEM + Provas Específicas)',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Integração ENEM + Dias 1 e 2 da UNIFESP',
            'Estratégia',
            25,
            ['Nota do ENEM compõe parte da média', 'Dia 1 específico: 30 PT + 15 EN + Redação', 'Dia 2 específico: 20 discursivas (5 Bio, 5 Qui, 5 Fis, 5 Mat)'],
            'Para passar em Medicina e cursos de saúde na UNIFESP, é essencial combinar alta pontuação no ENEM com excelência nas 20 questões discursivas do 2º dia.',
            {
              enunciado: 'Quais disciplinas compõem o 2º dia da prova específica (analítico-expositiva) da UNIFESP?',
              alternativas: [
                'História, Geografia, Filosofia e Sociologia.',
                'Biologia, Química, Física e Matemática (5 questões de cada).',
                'Apenas Biologia e Química (10 questões cada).',
                'Redação e Literatura Brasileira.'
              ],
              correta: 1,
              explicacao: 'O 2º dia específico da UNIFESP possui 20 questões discursivas: 5 de Biologia, 5 de Química, 5 de Física e 5 de Matemática.'
            }
          ),
          criarAula('Redação e interpretação em Português/Inglês (Dia 1)', 'Redação', 30, ['Banca Vunesp na correção', 'Texto dissertativo-argumentativo crítico'], 'Mantenha coesão impecável e leitura cuidadosa dos textos em inglês técnico/jornalístico.', null),
        ],
      },
      {
        titulo: 'Módulo 2 — Discursivas de Biologia e Química (Foco Saúde)',
        materia: 'Biologia',
        aulas: [
          criarAula('Citologia, metabolismo energético e fisiologia discursiva', 'Biologia', 40, ['Respiração celular, fotossíntese e enzimas', 'Imunologia e fisiologia renal/cardíaca'], 'Justifique processos fisiológicos indicando estruturas, hormônios e mecanismos de feedback.', null),
          criarAula('Estequiometria, soluções, equilíbrio e bioquímica', 'Química', 40, ['Cálculos de titulação e pH sanguíneo', 'Funções orgânicas e isomeria óptica'], 'Mostre claramente todas as conversões de mol e unidades nas discursivas.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Discursivas de Física e Matemática',
        materia: 'Física',
        aulas: [
          criarAula('Física aplicada e leitura experimental', 'Física', 35, ['Mecânica, calorimetria e óptica', 'Circuitos e ondas'], 'Use gráficos com atenção a inclinações e áreas sob a curva.', null),
          criarAula('Matemática analítico-expositiva UNIFESP', 'Matemática', 35, ['Funções, geometria espacial e probabilidade'], 'Declare claramente incógnitas e condições de resolução.', null),
        ],
      },
    ],
  },
  {
    id: 'ita',
    titulo: 'Preparatório ITA — Alta Performance',
    vestibular: 'ITA',
    vestibularId: 'ita',
    instituicao: 'Instituto Tecnológico de Aeronáutica',
    categoria: 'Engenharia & Exatas',
    emoji: '✈️',
    cor: '#E04F91',
    descricao: 'Treinamento rigoroso para a 1ª e 2ª fase do ITA em Matemática, Física, Química, Português e Inglês de nível olímpico.',
    nivel: 'Avançado — Alta Dificuldade',
    horasEstimadas: 180,
    materias: ['Matemática', 'Física', 'Química', 'Português', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Estrutura do Concurso e Estratégia ITA',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            '1ª Fase objetiva vs 2ª Fase discursiva no ITA',
            'Estratégia',
            25,
            ['1ª fase: Mat, Fis, Qui, PT e Inglês', '2ª fase: 3 dias discursivos (Mat, Fis, Qui + Redação)', 'Importância da nota mínima em cada disciplina'],
            'No ITA, zerar ou ficar abaixo do corte mínimo em uma matéria elimina mesmo com nota alta nas outras. Equilíbrio entre Matemática, Física, Química, Português e Inglês é vital.',
            {
              enunciado: 'Por que negligenciar Inglês ou Português na 1ª fase do ITA é um erro estratégico grave?',
              alternativas: [
                'Porque valem 90% da nota final da 2ª fase.',
                'Porque o edital exige pontuação mínima classificatória e as questões ajudam a garantir a vaga na 2ª fase.',
                'Porque substituem a prova de Química.',
                'Porque eliminam a necessidade de redação.'
              ],
              correta: 1,
              explicacao: 'Inglês e Português têm peso decisivo na habilitação da 1ª fase e exigem leitura técnica precisa.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Matemática ITA (Álgebra, Complexos e Analítica)',
        materia: 'Matemática',
        aulas: [
          criarAula('Números complexos, polinômios e desigualdades', 'Matemática', 50, ['Forma trigonométrica e raízes da unidade', 'Polinômios recíprocos e raízes complexas', 'Desigualdade das médias'], 'Treine demonstrações rigorosas e verificação de todos os casos de contorno na 2ª fase.', null),
          criarAula('Geometria analítica, matrizes, determinantes e probabilidade', 'Matemática', 50, ['Cônicas e lugares geométricos', 'Sistemas com parâmetros e discussão'], 'Use interpretação geométrica sempre que possível para simplificar contas pesadas.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Física e Química ITA',
        materia: 'Física',
        aulas: [
          criarAula('Mecânica avançada, referenciais não inerciais e rotações', 'Física', 50, ['Momento angular e colisões', 'Movimento harmônico e gravitação'], 'Expresse resultados literais antes de substituir números e verifique análise dimensional.', null),
          criarAula('Físico-química, termodinâmica, eletroquímica e orgânica ITA', 'Química', 50, ['Equação de Nernst e pilhas', 'Cinética com etapas elementares e mecanismos orgânicos'], 'Atenção a enunciados com múltiplas afirmações verdadeiras/falsas (I, II, III).', null),
        ],
      },
      {
        titulo: 'Módulo 4 — Português, Inglês Técnico e Redação ITA',
        materia: 'Português',
        aulas: [
          criarAula(
            'Inglês técnico e interpretação crítica de nível ITA',
            'Inglês',
            40,
            ['Textos científicos, literários e filosóficos densos', 'Nuances semânticas, falsos cognatos e conectivos adversativos', 'Questões de inferência rigorosa sem extrapolação'],
            'No ITA, a prova de Inglês testa domínio fino de leitura acadêmica e vocabulário sofisticado — uma única conjunção ou advérbio altera o sentido da alternativa correta.',
            {
              enunciado: 'Em questões de Inglês do ITA sobre textos técnico-científicos, qual fator mais diferencia a alternativa correta dos distratores?',
              alternativas: [
                'A presença de palavras idênticas ao português (falsos cognatos).',
                'Fidelidade às restrições lógicas, quantificadores (hardly, unless, albeit) e escopo das afirmações do autor.',
                'Extensão maior da frase na alternativa.',
                'Uso exclusivo de tempos verbais no futuro.'
              ],
              correta: 1,
              explicacao: 'Conectivos concessivos, negativos parciais e quantificadores definem o valor-verdade das proposições na leitura do ITA.'
            }
          ),
          criarAula('Português, obras e Redação dissertativa ITA', 'Redação', 40, ['Análise sintático-estilística avançada', 'Redação objetiva com precisão conceitual'], 'Na Redação do ITA, clareza lógica, domínio impecável da norma culta e coerência argumentativa garantem pontuação competitiva.', null),
        ],
      },
    ],
  },
  {
    id: 'santa-casa',
    titulo: 'Preparatório Santa Casa SP — Medicina',
    vestibular: 'Santa Casa SP',
    vestibularId: 'santa-casa',
    instituicao: 'FCMSCSP',
    categoria: 'Medicina',
    emoji: '🏥',
    cor: '#1687E8',
    descricao: 'Preparação intensiva para o vestibular de Medicina da Santa Casa de São Paulo (banca Vunesp), com foco em Biologia, Química e Redação.',
    nivel: 'Avançado — Medicina',
    horasEstimadas: 115,
    materias: ['Biologia', 'Química', 'Física', 'Matemática', 'Português', 'Inglês', 'Redação'],
    modulos: [
      {
        titulo: 'Módulo 1 — Perfil Medicina Santa Casa SP (Vunesp)',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Estrutura dos 2 dias e pesos específicos de Medicina',
            'Estratégia',
            25,
            ['Dia 1: 80 questões de conhecimentos gerais', 'Dia 2: 20 discursivas (Bio, Qui, Fis, Mat/PT) + Redação', 'Peso elevado das discursivas de Biologia e Química'],
            'Organizada pela Vunesp, a prova da Santa Casa exige domínio sólido da base comum no 1º dia e respostas discursivas técnicas e exatas no 2º dia.',
            {
              enunciado: 'Qual banca elabora tradicionalmente o vestibular de Medicina da Santa Casa de São Paulo?',
              alternativas: ['INEP', 'Comvest', 'Fundação Vunesp', 'FGV Conhecimento'],
              correta: 2,
              explicacao: 'A Fundação Vunesp aplica o vestibular da FCMSCSP, seguindo padrão objetivo claro no Dia 1 e discursivo no Dia 2.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Biologia Médica e Química Aplicada',
        materia: 'Biologia',
        aulas: [
          criarAula('Fisiologia humana, imunologia e genética médica', 'Biologia', 45, ['Homeostase, sistema endócrino e renal', 'Herança ligada ao sexo e biotecnologia'], 'Conecte cada alteração fisiológica à causa celular ou enzimática.', null),
          criarAula('Química orgânica, bioquímica e soluções fisiológicas', 'Química', 40, ['Isomeria em fármacos e aminoácidos', 'Cálculos de osmolaridade, pH e tampões'], 'Treine resolução limpa de contas sem calculadora.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Física, Matemática e Redação Santa Casa',
        materia: 'Física',
        aulas: [
          criarAula('Física e Matemática para o 2º dia discursivo', 'Física', 35, ['Óptica da visão, hidrostática e eletricidade', 'Probabilidade e logaritmos'], 'Inclua unidades de medida do SI em todas as respostas numéricas.', null),
          criarAula('Redação com temática bioética e social', 'Redação', 30, ['Saúde pública, ciência e ética social'], 'Sustente sua tese com argumentos objetivos e boa progressão.', null),
        ],
      },
    ],
  },
  {
    id: 'fmabc',
    titulo: 'Preparatório FMABC — Medicina',
    vestibular: 'FMABC',
    vestibularId: 'fmabc',
    instituicao: 'FMABC / Vunesp',
    categoria: 'Medicina',
    emoji: '🩺',
    cor: '#E04F91',
    descricao: 'Treinamento específico para Medicina da Faculdade de Medicina do ABC (banca Vunesp), focado em nota de corte alta e 2ª fase discursiva.',
    nivel: 'Avançado — Medicina',
    horasEstimadas: 105,
    materias: ['Biologia', 'Química', 'Física', 'Matemática', 'Português', 'Inglês', 'Redação'],
    modulos: [
      {
        titulo: 'Módulo 1 — Banca Vunesp Medicina FMABC',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Como gabaritar Biologia/Química e evitar erros bobos na objetiva',
            'Estratégia',
            25,
            ['Provas em fase única (manhã discursiva + redação, tarde objetiva) conforme edital Vunesp', 'Importância da consistência em todas as áreas'],
            'Nos vestibulares de Medicina Vunesp com alta concorrência, detalhes conceituais em Biologia, Química e Redação definem quem fica dentro das vagas.',
            {
              enunciado: 'Em provas de Medicina de alta concorrência da Vunesp (como FMABC), o diferencial decisivo está em:',
              alternativas: [
                'Chutar questões difíceis de Física sem ler.',
                'Unir precisão nas objetivas com respostas completas e justificadas nas discursivas de Biologia e Química.',
                'Ignorar a Redação se for bem em Matemática.',
                'Estudar apenas matérias de Humanas.'
              ],
              correta: 1,
              explicacao: 'As discursivas de Biologia e Química somadas à Redação concentram peso crítico na classificação final.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Discursivas de Saúde e Simulados FMABC',
        materia: 'Biologia',
        aulas: [
          criarAula('Bioquímica, fisiologia e parasitologia Vunesp', 'Biologia', 40, ['Ciclos de parasitas endêmicos', 'Fisiologia cardiorrespiratória'], 'Estude doenças tropicais e ciclos de vetores — tema recorrente em vestibulares médicos paulistas.', null),
          criarAula('Química geral, estequiometria e funções orgânicas', 'Química', 40, ['Reações redox e eletroquímica', 'Reconhecimento de biomoléculas'], 'Revise nomenclatura IUPAC e balanceamento redox.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Física, Matemática e Redação FMABC',
        materia: 'Física',
        aulas: [
          criarAula(
            'Física clínica: óptica, termodinâmica e eletricidade',
            'Física',
            35,
            ['Óptica geométrica — refração e lentes corretivas', 'Calor e troca de temperatura corporal', 'Circuitos resistivos e segurança hospitalar'],
            'Questões de Física em vestibulares médicos costumam contextualizar fenômenos em equipamentos hospitalares (raio-X, tomógrafo, desfibrilador). Compreenda o princípio físico por trás de cada aparelho.',
            {
              enunciado: 'Um desfibrilador armazena carga num capacitor e a libera ao coração em milissegundos. Qual grandeza física é essencial para calcular a energia entregue ao paciente?',
              alternativas: [
                'Resistência interna da fonte de tensão contínua.',
                'Capacitância do capacitor e a tensão aplicada (E = ½CV²).',
                'Comprimento dos fios metálicos do aparelho.',
                'Apenas a corrente de pico, sem considerar a tensão.'
              ],
              correta: 1,
              explicacao: 'A energia armazenada num capacitor é E = ½CV², onde C é a capacitância (farads) e V a tensão de carga.'
            }
          ),
          criarAula('Matemática e estatística médica', 'Matemática', 30, ['Probabilidade em diagnósticos (sensibilidade/especificidade)', 'Logaritmos e progressões em dosagens'], 'Sensibilidade e especificidade de exames são temas favoritos em vestibulares de Medicina.', null),
          criarAula('Redação bioética: saúde, ciência e sociedade', 'Redação', 30, ['Acesso à saúde pública no Brasil', 'Dilemas éticos em pesquisas clínicas'], 'Fundamente propostas com agente e ação concretos (SUS, MS, Conselhos de Medicina).', null),
        ],
      },
    ],
  },
  {
    id: 'fgv',
    titulo: 'Preparatório FGV — Economia, Adm e Direito',
    vestibular: 'FGV',
    vestibularId: 'fgv',
    instituicao: 'FGV',
    categoria: 'Negócios & Direito',
    emoji: '📊',
    cor: '#E0B83E',
    descricao: 'Foco no estilo próprio da FGV (SP e RJ): Matemática avançada/financeira, Interpretação densa, Inglês corporativo e Atualidades econômicas.',
    nivel: 'Avançado',
    horasEstimadas: 100,
    materias: ['Matemática', 'Português', 'Atualidades', 'Inglês', 'História', 'Geografia', 'Redação'],
    modulos: [
      {
        titulo: 'Módulo 1 — Perfil FGV e Interpretação Crítica',
        materia: 'Português',
        aulas: [
          criarAula(
            'Como funciona a prova da FGV (1ª e 2ª fases)',
            'Estratégia',
            25,
            ['Questões objetivas densas e alternativas muito próximas', 'Redação argumentativa de alto nível', 'Diferenças entre Adm, Economia e Direito'],
            'A FGV elabora alternativas sutis que testam leitura rigorosa de texto e raciocínio lógico-matemático acima da média.',
            {
              enunciado: 'Qual característica marca tradicionalmente as questões de Matemática e Português da FGV?',
              alternativas: [
                'Textos curtos e alternativas óbvias por eliminação rápida.',
                'Enunciados contextualizados com alta exigência de precisão conceitual e lógica.',
                'Proibição de gráficos e tabelas financeiras.',
                'Ausência total de prova de Língua Inglesa.'
              ],
              correta: 1,
              explicacao: 'A FGV é reconhecida pela exigência de rigor lógico, interpretação minuciosa e matemática aplicada.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Matemática Financeira, Estatística e Economia',
        materia: 'Matemática',
        aulas: [
          criarAula('Juros compostos, taxas, probabilidade e funções FGV', 'Matemática', 45, ['Equivalência de capitais e séries de pagamento', 'Combinatória e funções'], 'Treine problemas extensos de Matemática sem errar passagens algébricas.', null),
          criarAula('Atualidades econômicas, geopolítica e ética empresarial', 'Atualidades', 35, ['Política monetária, câmbio, ESG e blocos econômicos'], 'Conecte fatos atuais a conceitos de Geografia Econômica e História Contemporânea.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Inglês, Redação Executiva e Raciocínio Lógico FGV',
        materia: 'Inglês',
        aulas: [
          criarAula(
            'Inglês corporativo na FGV: compreensão de textos técnicos',
            'Inglês',
            35,
            ['Leitura de artigos de The Economist e Harvard Business Review', 'Vocabulário de negócios, finanças e tecnologia', 'Inferência e paráfrase em contexto formal'],
            'A FGV inclui textos em inglês com temas de economia, gestão e tecnologia. Treine vocabulário de alta frequência em publicações de negócios para identificar ideias centrais mesmo sem entender cada palavra.',
            {
              enunciado: 'Qual estratégia de leitura é mais eficiente para textos técnicos em inglês na FGV?',
              alternativas: [
                'Traduzir palavra por palavra, interrompendo o fluxo de leitura.',
                'Ler títulos, tópicos e primeiro parágrafo para antecipar contexto, depois confirmar detalhes pelo texto.',
                'Ignorar o texto e responder pelas alternativas por eliminação.',
                'Ler o texto de trás para frente, começando pela última frase.'
              ],
              correta: 1,
              explicacao: 'A leitura por tópicos (skimming) localiza o contexto; a leitura seletiva (scanning) confirma detalhes específicos pedidos pela questão.'
            }
          ),
          criarAula('Redação FGV: dissertação de alto impacto', 'Redação', 35, ['Tese clara e consistente na abertura', 'Dois argumentos bem desenvolvidos com dados', 'Conclusão propositiva sem repetir a tese'], 'Avaliadores da FGV valorizam coerência lógica, vocabulário preciso e posicionamento bem sustentado por dados econômicos ou históricos.', null),
          criarAula('Raciocínio lógico e Análise Combinatória FGV', 'Matemática', 30, ['Proposições, tabelas-verdade e silogismos', 'Princípio fundamental da contagem'], 'Questões de lógica proposicional da FGV pedem atenção às negações e conectivos (se...então, e, ou).', null),
        ],
      },
    ],
  },
  {
    id: 'insper',
    titulo: 'Preparatório Insper',
    vestibular: 'Insper',
    vestibularId: 'insper',
    instituicao: 'Insper',
    categoria: 'Negócios & Direito',
    emoji: '💼',
    cor: '#6941C6',
    descricao: 'Preparação para o processo seletivo do Insper (Administração, Economia, Direito e Engenharias): raciocínio quantitativo, verbal, inglês e etapa oral/comportamental.',
    nivel: 'Avançado',
    horasEstimadas: 90,
    materias: ['Matemática', 'Português', 'Inglês', 'Raciocínio Lógico', 'Redação'],
    modulos: [
      {
        titulo: 'Módulo 1 — Raciocínio Quantitativo e Verbal Insper',
        materia: 'Matemática',
        aulas: [
          criarAula(
            'Estrutura das fases e perfil do processo seletivo Insper',
            'Estratégia',
            25,
            ['1ª fase: Linguagens/Códigos + Matemática + Redação', '2ª fase: Dinâmica de grupo / Arguição oral', 'Habilidades analíticas e liderança'],
            'Além da excelência em Matemática e interpretação, a 2ª fase do Insper avalia argumentação oral, escuta ativa e resolução colaborativa de problemas.',
            {
              enunciado: 'Além das provas escritas da 1ª fase, o processo seletivo tradicional do Insper inclui na 2ª fase:',
              alternativas: [
                'Prova prática de laboratório de Biologia.',
                'Dinâmica de resolução de problemas / arguição oral avaliando comunicação e raciocínio.',
                'Apenas envio da nota do ENEM sem entrevista.',
                'Prova de desenho geométrico arquitetônico.'
              ],
              correta: 1,
              explicacao: 'A 2ª fase do Insper envolve avaliação comportamental/oral e trabalho em grupo ou arguição.'
            }
          ),
          criarAula('Matemática contextualizada e análise de dados Insper', 'Matemática', 40, ['Gráficos, funções, probabilidade e lógica'], 'Leia com atenção condições implícitas em gráficos de negócios.', null),
        ],
      },
      {
        titulo: 'Módulo 2 — Inglês Acadêmico, Redação e Dinâmica',
        materia: 'Inglês',
        aulas: [
          criarAula('Leitura analítica em Inglês e Redação persuasiva', 'Inglês', 35, ['Artigos de economia, tecnologia e direito', 'Redação estruturada com clareza executiva'], 'Pratique sintetizar argumentos pró e contra em poucos minutos.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Preparação para a Etapa Oral e Simulados Integrados Insper',
        materia: 'Raciocínio Lógico',
        aulas: [
          criarAula(
            'Como se sair bem na dinâmica de grupo e arguição oral',
            'Estratégia',
            30,
            ['Regras de ouro para dinâmicas: ouvir antes de falar', 'Estruturar argumento oral em 3 partes (contexto → posição → evidência)', 'Erros que eliminam na arguição (interrupção agressiva, resposta vaga)'],
            'Na 2ª fase do Insper, avaliadores observam capacidade de escuta ativa, raciocínio estruturado em tempo limitado e postura colaborativa — não apenas quem fala mais alto.',
            {
              enunciado: 'Durante uma dinâmica de grupo no Insper, qual comportamento demonstra maior maturidade intelectual?',
              alternativas: [
                'Falar o máximo possível sem deixar os outros participarem.',
                'Escutar os colegas ativamente, construir sobre as ideias deles e apresentar posição fundamentada com evidências.',
                'Concordar com tudo para evitar conflitos.',
                'Mudar de posição a cada comentário do avaliador.'
              ],
              correta: 1,
              explicacao: 'O Insper avalia liderança colaborativa: quem escuta, sintetiza e contribui com argumento próprio se destaca mais do que quem domina o tempo de fala.'
            }
          ),
          criarAula('Simulado integrado: Matemática, Português e Inglês Insper', 'Matemática', 50, ['Questões de provas anteriores comentadas', 'Gestão de tempo no bloco único'], 'Alterne entre tipos de questão para simular a fadiga real da prova e treinar foco.', null),
        ],
      },
    ],
  },
  {
    id: 'puc-sp',
    titulo: 'Preparatório PUC-SP',
    vestibular: 'PUC-SP',
    vestibularId: 'puc-sp',
    instituicao: 'PUC-SP',
    categoria: 'Privadas SP',
    emoji: '🎓',
    cor: '#A78BFA',
    descricao: 'Preparação completa para o vestibular tradicional da PUC-SP com foco em leitura crítica, humanidades, atualidades e redação dissertativa.',
    nivel: 'Intermediário',
    horasEstimadas: 85,
    materias: ['Português', 'Redação', 'História', 'Geografia', 'Matemática', 'Biologia', 'Química', 'Física', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Perfil PUC-SP e Redação',
        materia: 'Redação',
        aulas: [
          criarAula(
            'Estrutura da prova e critérios de Redação da PUC-SP',
            'Redação',
            25,
            ['Foco humanístico e interpretação crítica', 'Leitura integrada dos textos motivadores'],
            'A PUC-SP valoriza postura crítica bem fundamentada em História, Sociologia e Literatura, evitando clichês rasos.',
            {
              enunciado: 'Qual abordagem torna uma redação da PUC-SP mais competitiva?',
              alternativas: [
                'Uso exclusivo de fórmulas decoradas sem dialogar com os textos da prova.',
                'Articulação crítica do tema com contexto histórico, cultural e social bem fundamentado.',
                'Escrever em formato de poema livre.',
                'Copiar o primeiro texto da coletânea.'
              ],
              correta: 1,
              explicacao: 'A PUC-SP prioriza reflexão crítica autoral apoiada em repertório consistente.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Humanas, Linguagens e Exatas PUC-SP',
        materia: 'Humanas',
        aulas: [
          criarAula('História contemporânea, geografia social e literatura', 'História', 35, ['Movimentos sociais no Brasil', 'Literatura e contexto histórico'], 'Relacione obras literárias às transformações políticas brasileiras.', null),
          criarAula('Matemática e Ciências da Natureza essenciais', 'Matemática', 35, ['Funções, porcentagem, ecologia e química básica'], 'Garanta os pontos das questões diretas de Matemática e Natureza para abrir vantagem.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Inglês, Filosofia e Simulado Final PUC-SP',
        materia: 'Inglês',
        aulas: [
          criarAula(
            'Inglês e Filosofia na PUC-SP: leitura densa e argumentação',
            'Inglês',
            30,
            ['Interpretação de textos em inglês com tema social', 'Filosofia contemporânea: ética, epistemologia e política', 'Conexão entre texto filosófico e realidade brasileira'],
            'A PUC-SP cobra Inglês com textos de teor filosófico ou social. Leia com calma a questão em inglês, identifique a ideia central e elimine alternativas que extrapolam o texto.',
            {
              enunciado: 'Ao responder questões de Inglês com textos de teor filosófico na PUC-SP, qual é a armadilha mais comum?',
              alternativas: [
                'Usar o contexto do texto para inferir o significado de palavras desconhecidas.',
                'Escolher alternativas que fazem sentido fora do texto mas contradizem o que o autor afirma.',
                'Verificar se a alternativa parafraseia fielmente a ideia do parágrafo referenciado.',
                'Ler primeiro o comando da questão para direcionar a leitura.'
              ],
              correta: 1,
              explicacao: 'Distratores de extrapolação apresentam afirmações verdadeiras no mundo real mas não sustentadas pelo texto — a PUC-SP usa esse padrão frequentemente.'
            }
          ),
          criarAula('Simulado integrado PUC-SP com gabarito comentado', 'Estratégia', 45, ['Gestão do tempo na prova única', 'Revisão das principais pegadinhas por área'], 'Pratique a prova completa sem pausas para diagnosticar resistência de concentração ao longo do exame.', null),
        ],
      },
    ],
  },
  {
    id: 'puc-campinas',
    titulo: 'Preparatório PUC-Campinas',
    vestibular: 'PUC-Campinas',
    vestibularId: 'puc-campinas',
    instituicao: 'PUC-Campinas',
    categoria: 'Privadas SP',
    emoji: '📘',
    cor: '#56B4FF',
    descricao: 'Curso direcionado para o vestibular da PUC-Campinas (incluindo Medicina, Direito e Engenharias), focado em interpretação, conhecimentos gerais e redação.',
    nivel: 'Intermediário / Avançado',
    horasEstimadas: 85,
    materias: ['Português', 'Redação', 'Biologia', 'Química', 'Matemática', 'Física', 'História', 'Geografia', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Formato PUC-Campinas e Prova Específica de Medicina',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Prova Geral vs Prova Específica (Medicina e Direito)',
            'Estratégia',
            25,
            ['Estrutura da prova de conhecimentos gerais e redação', 'Exigências extras para candidatos de Medicina'],
            'Candidatos à Medicina na PUC-Campinas precisam equilibrar excelência em Biologia/Química na etapa específica com uma redação sólida e bom desempenho geral.',
            {
              enunciado: 'Para o curso de Medicina na PUC-Campinas, qual cuidado o candidato deve ter na preparação?',
              alternativas: [
                'Focar apenas em História e ignorar Biologia.',
                'Unir bom desempenho na prova geral e redação com aprofundamento em Biologia e Química para a etapa específica.',
                'Resolver apenas questões de Inglês.',
                'Fazer prova apenas de Matemática financeira.'
              ],
              correta: 1,
              explicacao: 'Medicina na PUC-Campinas possui etapa específica exigindo alto rendimento em Ciências da Natureza e Redação.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Revisão Integrada PUC-Campinas',
        materia: 'Biologia',
        aulas: [
          criarAula('Biologia celular, fisiologia e química aplicada', 'Biologia', 35, ['Fisiologia humana e ecologia', 'Soluções e química orgânica'], 'Domine conceitos básicos com clareza para evitar pegadinhas em afirmações.', null),
          criarAula('Português, Redação e Humanas PUC-Campinas', 'Português', 30, ['Interpretação e dissertação argumentativa'], 'Mantenha paragrafação equilibrada e tese objetiva.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Matemática, Física e Simulado PUC-Campinas',
        materia: 'Matemática',
        aulas: [
          criarAula(
            'Matemática e Física aplicadas na PUC-Campinas',
            'Matemática',
            40,
            ['Funções, progressões e trigonometria', 'Mecânica, óptica e eletromagnetismo básico', 'Gestão de tempo: 72 questões em 4 horas'],
            'O vestibular da PUC-Campinas exige domínio equilibrado de Exatas. Aloque tempo proporcional por área: Matemática e Física costumam ter maior peso de acerto para candidatos de Exatas.',
            {
              enunciado: 'No vestibular da PUC-Campinas, qual abordagem de gestão de tempo é mais indicada para candidatos de Exatas?',
              alternativas: [
                'Começar pela redação, depois Humanas e deixar Exatas por último.',
                'Passar pelo caderno inteiro rapidamente, resolver as fáceis e marcar as que exigem mais tempo para segunda passagem.',
                'Responder todas as questões de Matemática antes mesmo de ler as de Português.',
                'Dividir o tempo igualmente por número de questões sem considerar a dificuldade.'
              ],
              correta: 1,
              explicacao: 'A técnica de duas passagens garante que questões fáceis sejam respondidas sem risco de falta de tempo no final.'
            }
          ),
          criarAula('Inglês e conhecimentos gerais PUC-Campinas', 'Inglês', 25, ['Vocabulary e gramática em contexto', 'Atualidades nacionais e internacionais'], 'Questões de Inglês na PUC-Campinas são intermediárias — foque em vocabulário de alta frequência e gramática essencial.', null),
        ],
      },
    ],
  },
  {
    id: 'mackenzie',
    titulo: 'Preparatório Mackenzie',
    vestibular: 'Mackenzie',
    vestibularId: 'mackenzie',
    instituicao: 'Universidade Presbiteriana Mackenzie',
    categoria: 'Privadas SP',
    emoji: '🏛️',
    cor: '#D97732',
    descricao: 'Preparação direcionada para o vestibular do Mackenzie (Direito, Arquitetura, Engenharias e Adm), equilibrando exatas, interpretação e redação.',
    nivel: 'Intermediário',
    horasEstimadas: 80,
    materias: ['Português', 'Redação', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Inglês'],
    modulos: [
      {
        titulo: 'Módulo 1 — Estrutura Mackenzie e Redação',
        materia: 'Estratégia',
        aulas: [
          criarAula(
            'Guia da prova Mackenzie e gestão de tempo',
            'Estratégia',
            22,
            ['Distribuição das questões objetivas por área', 'Critérios de correção da Redação Mackenzie'],
            'O vestibular do Mackenzie apresenta enunciados objetivos e cobra domínio equilibrado da grade do Ensino Médio, com peso estratégico conforme o curso escolhido.',
            {
              enunciado: 'Na preparação para o vestibular do Mackenzie, qual estratégia gera maior retorno?',
              alternativas: [
                'Estudar apenas uma matéria ignorando as demais.',
                'Consolidar a base das disciplinas de maior peso do curso escolhido sem zerar as demais áreas e caprichar na Redação.',
                'Decorar apenas fórmulas da faculdade.',
                'Deixar a redação com menos de 10 linhas.'
              ],
              correta: 1,
              explicacao: 'A nota de redação somada às matérias-peso do curso desejado define a classificação no Mackenzie.'
            }
          ),
        ],
      },
      {
        titulo: 'Módulo 2 — Exatas, Linguagens e Humanas Mackenzie',
        materia: 'Matemática',
        aulas: [
          criarAula('Funções, geometria e física básica Mackenzie', 'Matemática', 35, ['Geometria plana/espacial para Engenharias e Arquitetura', 'Mecânica e eletricidade'], 'Para Arquitetura e Engenharias, priorize geometria espacial, trigonometria e mecânica.', null),
          criarAula('Gramática, interpretação e História/Atualidades', 'Português', 30, ['Classes gramaticais e coesão', 'Brasil República e atualidades'], 'Para Direito e Comunicação, capriche em gramática aplicada e repertório histórico.', null),
        ],
      },
      {
        titulo: 'Módulo 3 — Química, Biologia, Inglês e Simulado Final Mackenzie',
        materia: 'Química',
        aulas: [
          criarAula(
            'Química e Biologia no vestibular Mackenzie',
            'Química',
            35,
            ['Reações inorgânicas, soluções e pH', 'Genética e ecologia — temas mais frequentes', 'Questões interdisciplinares Química–Biologia'],
            'O vestibular do Mackenzie costuma testar Química e Biologia com questões diretas e enunciados curtos. Priorize os temas de maior recorrência histórica: termoquímica, funções orgânicas, genética mendeliana e ecologia.',
            {
              enunciado: 'Qual tema de Química tem maior recorrência nos vestibulares do Mackenzie ao longo dos últimos anos?',
              alternativas: [
                'Química Quântica e modelos atômicos avançados.',
                'Funções inorgânicas, estequiometria, termoquímica e funções orgânicas básicas.',
                'Síntese industrial de polímeros e petroquímica avançada.',
                'Física-Química: pilhas de combustível e células de hidrogênio.'
              ],
              correta: 1,
              explicacao: 'Funções inorgânicas, estequiometria, termoquímica e introdução à orgânica aparecem com alta frequência no Mackenzie, sendo base sólida para maximizar a nota.'
            }
          ),
          criarAula('Inglês intermediário e redação discursiva Mackenzie', 'Inglês', 30, ['Compreensão de textos com temas de comportamento e sociedade', 'Redação com proposta de solução clara'], 'Treine redação com introdução impactante e dois argumentos bem desenvolvidos com exemplos reais.', null),
          criarAula('Simulado integrado Mackenzie + análise de erros', 'Estratégia', 45, ['Prova completa cronometrada', 'Mapeamento das matérias com maior taxa de erro'], 'Use o simulado para identificar lacunas remanescentes e distribuir o tempo de estudo restante de forma eficiente.', null),
        ],
      },
    ],
  },
];

// ─────────────────────────────────────────────
// PERSISTÊNCIA & ESTATÍSTICAS COMPARTILHADAS
// ─────────────────────────────────────────────
export function carregarProgressoCursos() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_PROGRESSO_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function salvarProgressoCursos(progresso) {
  try {
    localStorage.setItem(LS_PROGRESSO_KEY, JSON.stringify(progresso));
  } catch {}
}

export function encontrarProximaAula(curso, cpAulas = {}) {
  for (let mi = 0; mi < curso.modulos.length; mi++) {
    const mod = curso.modulos[mi];
    for (let ai = 0; ai < mod.aulas.length; ai++) {
      if (!cpAulas[`${mi}_${ai}`]) {
        return {
          moduloIdx: mi,
          aulaIdx: ai,
          moduloTitulo: mod.titulo,
          aula: mod.aulas[ai],
        };
      }
    }
  }
  return null;
}

export function calcularEstatisticasCurso(curso, progressoObj = null) {
  const p = progressoObj || carregarProgressoCursos();
  const cp = p[curso.id] || {};
  const aulasMap = cp.aulas || {};
  const totalAulas = curso.modulos.reduce((acc, m) => acc + m.aulas.length, 0);
  const concluidas = Object.keys(aulasMap).filter(k => aulasMap[k]).length;
  const pendentes = Math.max(0, totalAulas - concluidas);
  const pct = totalAulas > 0 ? Math.round((concluidas / totalAulas) * 100) : 0;
  const naMinhaLista = Boolean(cp.naLista) || concluidas > 0;
  const favorito = Boolean(cp.favorito);
  const iniciado = concluidas > 0 || Boolean(cp.ultimaAula);
  const concluido = totalAulas > 0 && concluidas >= totalAulas;
  const tempoMinutos = Number(cp.tempoMinutos || 0);
  const ultimaAula = cp.ultimaAula || null;
  const proximaAula = encontrarProximaAula(curso, aulasMap);

  return {
    totalAulas,
    concluidas,
    pendentes,
    pct,
    naMinhaLista,
    favorito,
    iniciado,
    concluido,
    tempoMinutos,
    ultimaAula,
    proximaAula,
    ultimoAcesso: Number(cp.ultimoAcesso || 0),
  };
}

const BANCO_EXERCICIOS_MATERIA = {
  redacao: {
    enunciado: 'Em um texto dissertativo-argumentativo, o que garante progressão textual sólida entre D1 e D2?',
    alternativas: [
      'Repetir os mesmos exemplos da introdução sem conectivos.',
      'Apresentar tópicos frasais distintos, fundamentação produtiva e conectivos interparágrafos adequados.',
      'Inserir citações desconexas do tema apenas para ocupar linhas.',
      'Substituir argumentos por perguntas retóricas sem resposta.'
    ],
    correta: 1,
    explicacao: 'A progressão depende de novos argumentos em cada parágrafo, articulados por conectivos coesivos e repertório pertinente.'
  },
  portugues: {
    enunciado: 'Na análise sintático-semântica de períodos compostos, qual conectivo introduz ideia de concessão?',
    alternativas: ['Portanto', 'Embora', 'Porque', 'Logo'],
    correta: 1,
    explicacao: '"Embora" é conjunção subordinativa concessiva (indica ressalva/quebra de expectativa mantendo o fato principal).'
  },
  matematica: {
    enunciado: 'Uma função quadrática f(x) = -x² + 6x - 5 atinge seu valor máximo em qual ordenada y_v?',
    alternativas: ['y_v = 2', 'y_v = 4', 'y_v = 6', 'y_v = 9'],
    correta: 1,
    explicacao: 'O vértice ocorre em x_v = -b/(2a) = -6/(-2) = 3; logo f(3) = -(9) + 18 - 5 = 4.'
  },
  fisica: {
    enunciado: 'Dois resistores ôhmicos idênticos de 12 Ω são associados em paralelo. Qual a resistência equivalente?',
    alternativas: ['24 Ω', '12 Ω', '6 Ω', '4 Ω'],
    correta: 2,
    explicacao: 'Para N resistores iguais em paralelo, R_eq = R / N = 12 / 2 = 6 Ω.'
  },
  quimica: {
    enunciado: 'Em uma reação exotérmica reversível em equilíbrio, o aumento da temperatura desloca o equilíbrio:',
    alternativas: [
      'No sentido da reação direta (exotérmica).',
      'No sentido da reação inversa (endotérmica), absorvendo calor.',
      'Sem alterar a constante Kp ou Kc.',
      'Aumentando apenas a velocidade sem mudar concentrações.'
    ],
    correta: 1,
    explicacao: 'Pelo princípio de Le Chatelier, aumentar a temperatura favorece sempre o sentido endotérmico.'
  },
  biologia: {
    enunciado: 'Qual organela celular é diretamente responsável pela síntese de ATP via fosforilação oxidativa em eucariontes?',
    alternativas: ['Lisossomo', 'Complexo golgiense', 'Mitocôndria', 'Peroxissomo'],
    correta: 2,
    explicacao: 'O ciclo de Krebs e a cadeia respiratória ocorrem nas mitocôndrias, gerando a maior parte do ATP celular.'
  },
  historia: {
    enunciado: 'A Constituição Brasileira de 1934 inovou na história política do país ao consagrar:',
    alternativas: [
      'O voto feminino e a criação da Justiça Eleitoral e do Trabalho.',
      'O AI-5 e a eleição indireta para presidente.',
      'O Poder Moderador exclusivo do imperador.',
      'O fim imediato de todos os direitos trabalhistas.'
    ],
    correta: 0,
    explicacao: 'Promulgada na Era Vargas, a Constituição de 1934 institucionalizou o voto feminino, o voto secreto e direitos trabalhistas.'
  },
  geografia: {
    enunciado: 'O fenômeno urbano das "ilhas de calor" decorre principalmente:',
    alternativas: [
      'Do excesso de áreas verdes e córregos preservados nos centros.',
      'Da impermeabilização do solo, concentração de asfalto/concreto e baixa arborização urbana.',
      'Da redução da frota de veículos em áreas metropolitanas.',
      'Da altitude elevada das planícies litorâneas.'
    ],
    correta: 1,
    explicacao: 'Superfícies escuras e impermeáveis absorvem e irradiam mais calor, elevando a temperatura dos centros urbanos.'
  },
  filosofia: {
    enunciado: 'Para Immanuel Kant, o imperativo categórico exige que uma ação moral seja guiada por:',
    alternativas: [
      'Conveniência pessoal momentânea.',
      'Uma máxima que possa ser desejada como lei universal.',
      'Obediência cega ao medo de punição.',
      'Busca exclusiva de prazer imediato.'
    ],
    correta: 1,
    explicacao: 'A ética deontológica kantiana fundamenta o dever moral na universalizabilidade da máxima da ação.'
  },
  ingles: {
    enunciado: 'Em leitura acadêmica em inglês, qual conectivo introduz contraste entre duas ideias ("contudo / entretanto")?',
    alternativas: ['Therefore', 'Moreover', 'However', 'Because'],
    correta: 2,
    explicacao: '"However" equivale a "entretanto/contudo" (adversativo); "Therefore" indica conclusão e "Moreover" adição.'
  },
};

export function obterExercicioAula(curso, aula) {
  if (aula?.exercicio) return aula.exercicio;
  const mat = (aula?.materia || '').toLowerCase();
  if (mat.includes('redaç')) return BANCO_EXERCICIOS_MATERIA.redacao;
  if (mat.includes('portugu')) return BANCO_EXERCICIOS_MATERIA.portugues;
  if (mat.includes('matem')) return BANCO_EXERCICIOS_MATERIA.matematica;
  if (mat.includes('fís') || mat.includes('fis')) return BANCO_EXERCICIOS_MATERIA.fisica;
  if (mat.includes('quím') || mat.includes('quim')) return BANCO_EXERCICIOS_MATERIA.quimica;
  if (mat.includes('biolog') || mat.includes('natureza')) return BANCO_EXERCICIOS_MATERIA.biologia;
  if (mat.includes('hist')) return BANCO_EXERCICIOS_MATERIA.historia;
  if (mat.includes('geog') || mat.includes('atual')) return BANCO_EXERCICIOS_MATERIA.geografia;
  if (mat.includes('filos') || mat.includes('human')) return BANCO_EXERCICIOS_MATERIA.filosofia;
  if (mat.includes('ingl')) return BANCO_EXERCICIOS_MATERIA.ingles;
  return BANCO_EXERCICIOS_MATERIA.matematica;
}

let syncTimeout = null;
export function sincronizarCursosNuvem(progresso) {
  clearTimeout(syncTimeout);
  syncTimeout = setTimeout(async () => {
    try {
      const { supabase } = await import('../lib/supabaseClient.js');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      await supabase.auth.updateUser({
        data: { cursos_progresso: progresso },
      });
    } catch (_) {}
  }, 800);
}

export async function carregarCursosNuvem() {
  try {
    const { supabase } = await import('../lib/supabaseClient.js');
    const { data: { session } } = await supabase.auth.getSession();
    const cloud = session?.user?.user_metadata?.cursos_progresso;
    if (!cloud || typeof cloud !== 'object') return carregarProgressoCursos();

    const local = carregarProgressoCursos();
    const merged = { ...cloud };
    for (const [k, v] of Object.entries(local)) {
      if (k === '__ultimoCursoId') {
        if (!merged[k]) merged[k] = v;
        continue;
      }
      if (!merged[k] || Number(v?.ultimoAcesso || 0) >= Number(merged[k]?.ultimoAcesso || 0)) {
        merged[k] = {
          ...(merged[k] || {}),
          ...v,
          aulas: { ...(merged[k]?.aulas || {}), ...(v?.aulas || {}) },
          tempoMinutos: Math.max(Number(merged[k]?.tempoMinutos || 0), Number(v?.tempoMinutos || 0)),
        };
      }
    }
    salvarProgressoCursos(merged);
    return merged;
  } catch {
    return carregarProgressoCursos();
  }
}

export async function registrarConclusaoAulaSupabase(duracaoMinutos = 15) {
  try {
    const { supabase } = await import('../lib/supabaseClient.js');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    await supabase.from('sessoes_estudo').insert({
      user_id: session.user.id,
      materia_id: null,
      duracao_minutos: Math.max(5, Math.min(120, Math.round(duracaoMinutos || 15))),
      tipo: 'curso',
    });
    await supabase.rpc('conceder_xp', { p_tipo: 'resumo_lido' }).catch(() => {});
  } catch (_) {}
}

