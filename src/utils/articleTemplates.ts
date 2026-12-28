export interface ArticleStarterTemplate {
  id: string;
  label: string;
  category: 'geral' | 'pessoa' | 'conhecimento' | 'referencia';
  description: string;
  defaultSummary: string;
  buildWikitext: (title: string) => string;
}

export const ARTICLE_STARTER_TEMPLATES: ArticleStarterTemplate[] = [
  {
    id: 'geral',
    label: 'Artigo Enciclopédico Geral',
    category: 'geral',
    description: 'Estrutura equilibrada com introdução, desenvolvimento, notas, referências e ver também.',
    defaultSummary: 'Criação de artigo com modelo enciclopédico geral',
    buildWikitext: title =>
      `'''${title}''' é [definição concisa e objetiva do tema].<ref>{{Citar_web|título=Fonte principal|url=https://exemplo.org|acessodata=${todayPtBr()}}}</ref>

== Contexto e história ==
Descreva a origem, evolução e relevância histórica do assunto.

== Características principais ==
* Ponto principal 1.
* Ponto principal 2.
* Ponto principal 3.

== Notas ==
{{Lista_de_notas}}

== Referências ==
{{Referências}}

== Ver também ==
* [[Página_principal]]

[[Categoria:Geral]]`,
  },
  {
    id: 'biografia',
    label: 'Biografia',
    category: 'pessoa',
    description: 'Modelo para pessoas notáveis com Infobox, vida, obra, prêmios e referências.',
    defaultSummary: 'Criação de biografia usando modelo padrão',
    buildWikitext: title =>
      `{{Infobox pessoa
| nome = ${title}
| nascimento = Data e local de nascimento
| nacionalidade = Nacionalidade
| ocupacao = Ocupação principal
| obras_notaveis = Principais obras ou realizações
}}

'''${title}''' (nascimento — ) é [nacionalidade e ocupação principal], reconhecido(a) por [principais contribuições].<ref>{{Citar_web|título=Perfil biográfico|url=https://exemplo.org|acessodata=${todayPtBr()}}}</ref>

== Biografia ==
=== Primeiros anos e formação ===
Descreva infância, família e formação acadêmica ou profissional.

=== Carreira e realizações ===
Detalhe os marcos principais, projetos e impacto na área de atuação.

== Obras e legado ==
* Obra ou projeto relevante (ano)

== Notas ==
{{Lista_de_notas}}

== Referências ==
{{Referências}}

[[Categoria:Biografias]]`,
  },
  {
    id: 'evento',
    label: 'Evento Histórico',
    category: 'conhecimento',
    description: 'Antecedentes, cronologia, consequências e memória histórica.',
    defaultSummary: 'Criação de artigo sobre evento histórico',
    buildWikitext: title =>
      `{{Infobox evento
| nome = ${title}
| data = Data ou período
| local = Localização
| participantes = Envolvidos
| resultado = Desfecho principal
}}

'''${title}''' foi um evento ocorrido em [data] em [local], marcado por [síntese histórica].

== Antecedentes ==
Explique o contexto político, social, científico ou cultural que levou ao acontecimento.

== Desenvolvimento ==
=== Cronologia ===
* '''Data 1:''' Marco inicial.
* '''Data 2:''' Ponto de inflexão.
* '''Data 3:''' Encerramento.

== Consequências e legado ==
Descreva os efeitos de curto e longo prazo.

== Referências ==
{{Referências}}

[[Categoria:História]]`,
  },
  {
    id: 'software',
    label: 'Tecnologia / Software',
    category: 'conhecimento',
    description: 'Ideal para programas, linguagens, protocolos, sistemas e projetos digitais.',
    defaultSummary: 'Criação de artigo de tecnologia/software',
    buildWikitext: title =>
      `{{Infobox software
| nome = ${title}
| subtítulo = Breve descrição
| desenvolvedor = Autor ou organização
| versao_estavel = 1.0
| lancamento = ${new Date().getFullYear()}
| linguagem = TypeScript
| plataforma = Web / Multiplataforma
| licenca = Licença de código aberto ou proprietária
| status = Ativo
}}

'''${title}''' é [tipo de tecnologia ou software] desenvolvido para [finalidade principal].

== Visão geral ==
Descreva a arquitetura, objetivos e casos de uso principais.

== Recursos principais ==
* Recurso 1
* Recurso 2

== Histórico de versões ==
{| class="wikitable"
! Versão !! Data !! Destaques
|-
| 1.0 || ${new Date().getFullYear()} || Lançamento inicial
|}

== Referências ==
{{Referências}}

[[Categoria:Tecnologia]]
[[Categoria:Software]]`,
  },
  {
    id: 'localidade',
    label: 'Localidade / Geografia',
    category: 'conhecimento',
    description: 'Modelo para cidades, regiões, países, rios ou marcos geográficos.',
    defaultSummary: 'Criação de artigo geográfico',
    buildWikitext: title =>
      `{{Infobox lugar
| nome = ${title}
| pais = País
| regiao = Região / Estado
| area = Área aproximada
| populacao = População estimada
}}

'''${title}''' é [tipo de localidade] situada em [país/região].

== História ==
Resumo histórico da fundação e desenvolvimento do local.

== Geografia ==
=== Localização e relevo ===
Descrição do território, altitude, fronteiras ou hidrografia.

=== Clima ===
Características climáticas predominantes.

== Demografia e cultura ==
Principais aspectos populacionais, culturais e econômicos.

== Infraestrutura e pontos de interesse ==
* Local ou serviço de destaque 1
* Local ou serviço de destaque 2

== Referências ==
{{Referências}}

[[Categoria:Geografia]]`,
  },
  {
    id: 'organizacao',
    label: 'Organização / Instituição',
    category: 'geral',
    description: 'Para empresas, universidades, associações, órgãos e comunidades.',
    defaultSummary: 'Criação de artigo sobre organização',
    buildWikitext: title =>
      `{{Infobox organização
| nome = ${title}
| tipo = Tipo de instituição
| fundacao = Ano de fundação
| sede = Cidade, País
| site = https://exemplo.org
}}

'''${title}''' é uma [natureza da organização] fundada em [ano] com sede em [local].

== História ==
Trajetória desde a criação até o momento atual.

== Estrutura e atuação ==
Descreva departamentos, áreas de atuação ou principais projetos.

== Referências ==
{{Referências}}

[[Categoria:Organizações]]`,
  },
  {
    id: 'obra',
    label: 'Obra / Mídia (Livro, Filme, Jogo)',
    category: 'conhecimento',
    description: 'Sinopse, produção, recepção crítica e legado cultural.',
    defaultSummary: 'Criação de artigo sobre obra ou mídia',
    buildWikitext: title =>
      `{{Infobox obra
| nome = ${title}
| autor = Criador / Autor
| lancamento = Ano
| genero = Gênero
| idioma = Idioma original
}}

'''''${title}''''' é [livro/filme/jogo/álbum] lançado em [ano], criado por [autor].

== Sinopse ==
Apresente a premissa ou tema central de forma neutra e objetiva.

== Produção e desenvolvimento ==
Explique como a obra foi concebida, produzida e publicada.

== Recepção e impacto ==
Reúna avaliações de crítica, prêmios ou relevância cultural com fontes verificáveis.

== Referências ==
{{Referências}}

[[Categoria:Cultura]]`,
  },
  {
    id: 'guia',
    label: 'Tutorial / Guia Técnico',
    category: 'referencia',
    description: 'Documentação passo a passo com pré-requisitos, exemplos e soluções de problemas.',
    defaultSummary: 'Criação de guia/tutorial técnico',
    buildWikitext: title =>
      `{{Aviso|título=Guia Prático|texto=Este documento apresenta um roteiro objetivo para ${title}.}}

== Objetivo ==
Descreva em poucas linhas o que o leitor aprenderá ou configurará.

== Pré-requisitos ==
* Requisito 1
* Requisito 2

== Passo a passo ==
# '''Etapa 1:''' Prepare o ambiente necessário.
# '''Etapa 2:''' Execute a configuração principal.
# '''Etapa 3:''' Valide o resultado.

== Exemplo ==
<syntaxhighlight lang="typescript">
// Insira aqui um exemplo ilustrativo
</syntaxhighlight>

== Notas ==
{{Lista_de_notas}}

== Ver também ==
* [[Ajuda:Wikitexto]]

[[Categoria:Tutoriais]]`,
  },
];

export interface EditorialNoticeDefinition {
  id: string;
  label: string;
  group: 'qualidade' | 'fontes' | 'edicao' | 'navegacao';
  tone: 'amber' | 'red' | 'blue' | 'slate';
  summary: string;
  supportsReason?: boolean;
  supportsSection?: boolean;
  supportsTargetPage?: boolean;
  buildWikitext: (opts: { reason?: string; section?: string; targetPage?: string }) => string;
}

function currentMonthYearPtBr(): string {
  try {
    return new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  } catch {
    return '2026';
  }
}

function todayPtBr(): string {
  try {
    return new Date().toLocaleDateString('pt-BR');
  } catch {
    return '2026-12-28';
  }
}

export const EDITORIAL_NOTICES: EditorialNoticeDefinition[] = [
  {
    id: 'esboco',
    label: 'Esboço',
    group: 'edicao',
    tone: 'blue',
    summary: 'Indica um artigo curto que ainda precisa ser expandido.',
    supportsReason: true,
    buildWikitext: ({ reason }) => `{{Esboço|${reason?.trim() || 'tema do artigo'}}}\n`,
  },
  {
    id: 'em_construcao',
    label: 'Em construção',
    group: 'edicao',
    tone: 'amber',
    summary: 'Sinaliza edição ativa para evitar conflitos simultâneos.',
    supportsReason: true,
    buildWikitext: ({ reason }) =>
      `{{Aviso|título=Artigo em construção|texto=${reason?.trim() || 'Esta página está passando por uma edição estrutural. Por favor, aguarde ou coordene mudanças na página de discussão.'}}}\n`,
  },
  {
    id: 'carece_de_fontes',
    label: 'Carece de fontes',
    group: 'fontes',
    tone: 'amber',
    summary: 'Solicita referências verificáveis para apoiar o conteúdo.',
    supportsReason: true,
    buildWikitext: ({ reason }) =>
      `{{Carece_de_fontes|data=${currentMonthYearPtBr()}${reason?.trim() ? `|motivo=${reason.trim()}` : ''}}}\n`,
  },
  {
    id: 'sem_fonte_inline',
    label: 'Sem fonte (inline)',
    group: 'fontes',
    tone: 'amber',
    summary: 'Marca uma afirmação específica que precisa de citação.',
    buildWikitext: () => `{{Sem_fonte|data=${currentMonthYearPtBr()}}}`,
  },
  {
    id: 'poucas_referencias',
    label: 'Poucas referências',
    group: 'fontes',
    tone: 'amber',
    summary: 'O artigo possui fontes, mas precisa de cobertura mais ampla.',
    buildWikitext: () => `{{Poucas_referências|data=${currentMonthYearPtBr()}}}\n`,
  },
  {
    id: 'revisao',
    label: 'Revisão editorial',
    group: 'qualidade',
    tone: 'amber',
    summary: 'Pede revisão de clareza, ortografia, estrutura ou rigor factual.',
    supportsReason: true,
    buildWikitext: ({ reason }) =>
      `{{Ambox|tipo=aviso|título=Revisão necessária|texto=${reason?.trim() || 'Este artigo necessita de revisão ortográfica, estrutural ou de verificabilidade.'}|data=${currentMonthYearPtBr()}}}\n`,
  },
  {
    id: 'wikificar',
    label: 'Wikificar',
    group: 'qualidade',
    tone: 'blue',
    summary: 'Requer formatação com seções, links internos e padrão enciclopédico.',
    buildWikitext: () => `{{Wikificar|data=${currentMonthYearPtBr()}}}\n`,
  },
  {
    id: 'desatualizado',
    label: 'Desatualizado',
    group: 'qualidade',
    tone: 'amber',
    summary: 'Avisa que dados ou eventos precisam ser atualizados.',
    supportsReason: true,
    buildWikitext: ({ reason }) =>
      `{{Desatualizado|data=${currentMonthYearPtBr()}${reason?.trim() ? `|motivo=${reason.trim()}` : ''}}}\n`,
  },
  {
    id: 'expandir',
    label: 'Expandir seção',
    group: 'edicao',
    tone: 'blue',
    summary: 'Convida outros editores a ampliar uma seção específica.',
    supportsSection: true,
    buildWikitext: ({ section }) =>
      `{{Expandir|seção=${section?.trim() || ''}|data=${currentMonthYearPtBr()}}}\n`,
  },
  {
    id: 'parcialidade',
    label: 'Parcialidade',
    group: 'qualidade',
    tone: 'red',
    summary: 'Alerta que o ponto de vista precisa ser mais neutro e equilibrado.',
    supportsReason: true,
    buildWikitext: ({ reason }) =>
      `{{Parcialidade|motivo=${reason?.trim() || 'Revisar neutralidade do texto.'}|data=${currentMonthYearPtBr()}}}\n`,
  },
  {
    id: 'fusao',
    label: 'Proposta de fusão',
    group: 'qualidade',
    tone: 'red',
    summary: 'Sugere unir este verbete com outro artigo semelhante.',
    supportsTargetPage: true,
    buildWikitext: ({ targetPage }) =>
      `{{Fusão|${targetPage?.trim() || 'Outro_Artigo'}|data=${currentMonthYearPtBr()}}}\n`,
  },
  {
    id: 'desambiguacao',
    label: 'Desambiguação',
    group: 'navegacao',
    tone: 'slate',
    summary: 'Esclarece outros significados ou artigos homônimos.',
    supportsTargetPage: true,
    supportsReason: true,
    buildWikitext: ({ targetPage, reason }) =>
      `{{Sobre|${reason?.trim() || 'este tema'}|outros significados|${targetPage?.trim() || 'Outro_Artigo'}}}\n`,
  },
  {
    id: 'nao_confundir',
    label: 'Não confundir',
    group: 'navegacao',
    tone: 'slate',
    summary: 'Evita confusão entre títulos ou termos parecidos.',
    supportsTargetPage: true,
    buildWikitext: ({ targetPage }) =>
      `{{Não_confundir|${targetPage?.trim() || 'Outro_Artigo'}}}\n`,
  },
  {
    id: 'artigo_principal',
    label: 'Artigo principal',
    group: 'navegacao',
    tone: 'blue',
    summary: 'Aponta para o artigo detalhado de uma seção resumida.',
    supportsTargetPage: true,
    buildWikitext: ({ targetPage }) =>
      `{{Artigo_principal|${targetPage?.trim() || 'Nome_do_Artigo'}}}\n`,
  },
  {
    id: 'atencao',
    label: 'Alerta técnico',
    group: 'qualidade',
    tone: 'red',
    summary: 'Destaca um aviso importante de precisão ou compatibilidade.',
    supportsReason: true,
    buildWikitext: ({ reason }) =>
      `{{Atenção|título=Atenção|texto=${reason?.trim() || 'Verifique cuidadosamente as informações antes de aplicar.'}}}\n`,
  },
];
