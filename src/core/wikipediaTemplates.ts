import { WikiPage } from '../types/wiki';

interface WikipediaTemplateSeed {
  slug: string;
  title: string;
  revId: string;
  summary: string;
  content: string;
  extraCategories?: string[];
}

function makeTemplatePage(seed: WikipediaTemplateSeed): WikiPage {
  return {
    slug: seed.slug,
    title: seed.title,
    namespace: 'Template',
    author: 'Sistema MediaWiki TS',
    authorId: 'system_admin',
    revisionCount: 1,
    latestRevisionId: seed.revId,
    categories: ['Predefinições do WikiWazzimaGiygg', ...(seed.extraCategories || [])],
    createdAt: '2026-11-27T00:00:00.000Z',
    updatedAt: '2026-11-27T00:00:00.000Z',
    summary: seed.summary,
    content: seed.content,
  };
}

const TEMPLATE_SEEDS: WikipediaTemplateSeed[] = [
  // =========================================================================
  // 1. CITAÇÕES E REFERÊNCIAS INLINE (Os mais usados da Wikipédia)
  // =========================================================================
  {
    slug: 'Predefinição:Citar_web',
    title: 'Predefinição:Citar web',
    revId: 'rev_wp_tpl_citar_web',
    summary: 'Formata referências a páginas e artigos da web no padrão bibliográfico da Wikipédia (compatível com <ref>)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|{{{titulo|Página web}}}}}}]''|''{{{título|{{{titulo|Página web}}}}}}''}}{{#if:{{{obra|{{{site|}}}}}}|. {{{obra|{{{site}}}}}}|}}{{#if:{{{publicado|{{{editora|}}}}}}|. {{{publicado|{{{editora}}}}}}|}}{{#if:{{{data|{{{ano|}}}}}}| ({{{data|{{{ano}}}}}})|}}{{#if:{{{língua|{{{idioma|}}}}}}| (em {{{língua|{{{idioma}}}}}})|}}{{#if:{{{acessodata|}}}|. Consultado em {{{acessodata}}}|}}.</span></includeonly><noinclude>
Predefinição padrão da Wikipédia para citar fontes publicadas na internet dentro de tags \`<ref>...</ref>\` ou seções de ligações externas.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar web|url=https://wikiwazzimagiygg.wazzimagiygg.com|título=Portal WikiWazzimaGiygg|autor=Equipe Editorial|obra=WikiWazzimaGiygg|data=2026|acessodata=27 de novembro de 2026|língua=pt}}</ref>
</syntaxhighlight>

== Parâmetros ==
* \`url\`: Endereço completo (https://...) da página citada.
* \`título\`: Título da página ou matéria.
* \`autor\`, \`obra\` (ou \`site\`), \`publicado\`, \`data\`, \`acessodata\`, \`língua\`.

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_livro',
    title: 'Predefinição:Citar livro',
    revId: 'rev_wp_tpl_citar_livro',
    summary: 'Formata referências bibliográficas de livros impressos ou digitais com suporte a ISBN, editora e páginas',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}''{{{título|{{{titulo|Título do livro}}}}}}''{{#if:{{{edição|}}}| ({{{edição}}} ed.)|}}{{#if:{{{local|}}}|. {{{local}}}:|}}{{#if:{{{editora|}}}| {{{editora}}}|}}{{#if:{{{ano|{{{data|}}}}}}|, {{{ano|{{{data}}}}}}|}}{{#if:{{{páginas|}}}|. p. {{{páginas}}}|}}{{#if:{{{isbn|}}}|. ISBN {{{isbn}}}|}}.</span></includeonly><noinclude>
Formata citações de livros em notas de rodapé e listas de bibliografia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar livro|autor=SILVA, Maria|título=Arquitetura de Wikis Modernas|editora=Editora Aberta|local=São Paulo|ano=2026|edição=2ª|páginas=42-48|isbn=978-85-00000-00-0}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_jornal',
    title: 'Predefinição:Citar jornal',
    revId: 'rev_wp_tpl_citar_jornal',
    summary: 'Formata citações de reportagens e artigos publicados em jornais ou portais de notícias',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Reportagem}}}}}}]»|«{{{título|{{{titulo|Reportagem}}}}}}»}}{{#if:{{{jornal|{{{agência|}}}}}}|. ''{{{jornal|{{{agência}}}}}}''|}}{{#if:{{{local|}}}| ({{{local}}})|}}{{#if:{{{data|}}}|, {{{data}}}|}}{{#if:{{{páginas|}}}|, p. {{{páginas}}}|}}{{#if:{{{acessodata|}}}|. Consultado em {{{acessodata}}}|}}.</span></includeonly><noinclude>
Padroniza referências de matérias jornalísticas e periódicos de notícias.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar jornal|autor=Redação|título=Enciclopédias digitais adotam TypeScript|jornal=Jornal da Tecnologia|data=15 de novembro de 2026|url=https://exemplo.com/materia|acessodata=27 de novembro de 2026}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_periódico',
    title: 'Predefinição:Citar periódico',
    revId: 'rev_wp_tpl_citar_periodico',
    summary: 'Formata citações de artigos científicos e revistas acadêmicas com volume, número, páginas e DOI',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Artigo científico}}}}}}]»|«{{{título|{{{titulo|Artigo científico}}}}}}»}}{{#if:{{{periódico|{{{revista|}}}}}}|. ''{{{periódico|{{{revista}}}}}}''|}}{{#if:{{{volume|}}}|, v. {{{volume}}}|}}{{#if:{{{número|}}}|, n. {{{número}}}|}}{{#if:{{{páginas|}}}|, p. {{{páginas}}}|}}{{#if:{{{ano|{{{data|}}}}}}|, {{{ano|{{{data}}}}}}|}}{{#if:{{{doi|}}}|. [https://doi.org/{{{doi}}} doi:{{{doi}}}]|}}.</span></includeonly><noinclude>
Equivalente à \`{{Cite journal}}\` / \`{{Citar periódico}}\` da Wikipédia para artigos científicos revisados por pares.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar periódico|autor=PERES, P. H.|título=Conformidade e Privacidade em Sistemas Colaborativos|periódico=Revista Brasileira de Sistemas|volume=12|número=3|páginas=101-125|ano=2026|doi=10.1000/182}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_vídeo',
    title: 'Predefinição:Citar vídeo',
    revId: 'rev_wp_tpl_citar_video',
    summary: 'Formata citações de vídeos, documentários, palestras e transmissões audiovisuais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|{{{titulo|Vídeo}}}}}}]''|''{{{título|{{{titulo|Vídeo}}}}}}''}} (vídeo){{#if:{{{plataforma|{{{publicado|}}}}}}|. {{{plataforma|{{{publicado}}}}}}|}}{{#if:{{{data|{{{ano|}}}}}}|, {{{data|{{{ano}}}}}}|}}{{#if:{{{duração|}}}|. Duração: {{{duração}}}|}}.</span></includeonly><noinclude>
Padroniza referências a vídeos, documentários e palestras gravadas.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar vídeo|autor=Conferência Web|título=Introdução ao Wikitexto|plataforma=YouTube|url=https://exemplo.com/video|data=2026|duração=14m30s}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_fonte',
    title: 'Predefinição:Sem fonte',
    revId: 'rev_wp_tpl_sem_fonte',
    summary: 'Marcação sobrescrita inline [carece de fontes] ao lado de uma afirmação específica sem referência',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><sup class="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] italic select-none" title="Esta afirmação precisa de uma referência fiável{{#if:{{{data|{{{1|}}}}}}| ({{{data|{{{1}}}}}})|}}">[<span class="underline decoration-dotted">carece de fontes</span>]</sup>[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Insere a clássica marcação sobrescrita \`[carece de fontes]\` da Wikipédia exatamente após uma frase ou dado numérico que necessita de comprovação.

== Uso ==
<syntaxhighlight lang="text">
O projeto atingiu um milhão de leitores no primeiro mês.{{Sem_fonte|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Carece_de_esclarecimento',
    title: 'Predefinição:Carece de esclarecimento',
    revId: 'rev_wp_tpl_esclarecer',
    summary: 'Marcação inline [esclarecer] para trechos ambíguos, vagos ou difíceis de compreender',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="{{{motivo|{{{1|Este trecho necessita de maior clareza ou explicação}}}}}}">[<span class="underline decoration-dotted">esclarecer</span>]</sup>[[Categoria:Artigos que carecem de esclarecimento]]</includeonly><noinclude>
Sinaliza uma passagem ambígua ou pouco clara diretamente no texto.

== Uso ==
<syntaxhighlight lang="text">
O protocolo foi alterado posteriormente.{{Carece_de_esclarecimento|motivo=Indicar qual versão específica do protocolo foi alterada}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Quando',
    title: 'Predefinição:Quando',
    revId: 'rev_wp_tpl_quando',
    summary: 'Marcação inline [quando?] para afirmações vagas temporalmente ("recentemente", "atualmente")',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="Especifique a data ou o período exato desta afirmação">[<span class="underline decoration-dotted">quando?</span>]</sup>[[Categoria:Artigos com afirmações vagas]]</includeonly><noinclude>
Marca expressões temporais vagas (como "recentemente", "hoje em dia", "no ano passado") para que sejam substituídas por datas precisas.

== Uso ==
<syntaxhighlight lang="text">
Recentemente{{Quando}}, o sistema recebeu suporte a notificações em tempo real.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Quem',
    title: 'Predefinição:Quem',
    revId: 'rev_wp_tpl_quem',
    summary: 'Marcação inline [quem?] para atribuições vagas ("alguns especialistas", "críticos afirmam")',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="Identifique quem sustenta esta afirmação ou opinião">[<span class="underline decoration-dotted">quem?</span>]</sup>[[Categoria:Artigos com afirmações vagas]]</includeonly><noinclude>
Usada ao lado de sujeitos indeterminados ("especialistas dizem", "muitos acreditam") para solicitar atribuição nominal de fontes.

== Uso ==
<syntaxhighlight lang="text">
Muitos estudiosos{{Quem}} consideram este método o mais eficiente.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Onde',
    title: 'Predefinição:Onde',
    revId: 'rev_wp_tpl_onde',
    summary: 'Marcação inline [onde?] para afirmações sem localização geográfica definida',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="Especifique o país, região ou local ao qual esta afirmação se aplica">[<span class="underline decoration-dotted">onde?</span>]</sup>[[Categoria:Artigos com afirmações vagas]]</includeonly><noinclude>
Sinaliza passagens que omitem o país, estado ou localidade de aplicação de uma regra ou fenômeno.

== Uso ==
<syntaxhighlight lang="text">
A legislação exige retenção mínima de seis meses{{Onde}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Verificar_credibilidade',
    title: 'Predefinição:Verificar credibilidade',
    revId: 'rev_wp_tpl_credibilidade',
    summary: 'Marcação inline [verificar credibilidade] para fontes cuja confiabilidade ou imparcialidade é questionável',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><sup class="text-[11px] text-red-700 dark:text-red-400 italic select-none" title="{{{motivo|A fiabilidade da fonte citada aqui precisa ser verificada}}}">[<span class="underline decoration-dotted">verificar credibilidade</span>]</sup>[[Categoria:Artigos com fontes não fiáveis]]</includeonly><noinclude>
Equivalente à \`{{Fonte fiável?}}\` / \`{{Reliable source?}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Segundo um blog pessoal...{{Verificar_credibilidade}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ligação_inativa',
    title: 'Predefinição:Ligação inativa',
    revId: 'rev_wp_tpl_ligacao_inativa',
    summary: 'Marcação inline [ligação inativa] para URLs externas quebradas ou fora do ar (link rot)',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><sup class="text-[11px] text-red-700 dark:text-red-400 italic select-none" title="Link externo inacessível{{#if:{{{data|{{{1|}}}}}}| desde {{{data|{{{1}}}}}}|}}">[<span class="underline decoration-dotted">ligação inativa</span>]</sup>[[Categoria:Artigos com ligações externas inativas]]</includeonly><noinclude>
Sinaliza ligações externas que retornam erro 404 ou deixaram de existir, preservando o registro histórico para arquivamento.

== Uso ==
<syntaxhighlight lang="text">
[https://exemplo-antigo.org Documento original]{{Ligação_inativa|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 2. NOTAS DE TOPO / HATNOTES (Navegação entre artigos homônimos)
  // =========================================================================
  {
    slug: 'Predefinição:Não_confundir',
    title: 'Predefinição:Não confundir',
    revId: 'rev_wp_tpl_nao_confundir',
    summary: 'Nota de topo (hatnote) clássica da Wikipédia: "Não confundir com [[Outro artigo]]."',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ Não confundir com [[{{{1|Página_principal}}}]]{{#if:{{{2|}}}| ou [[{{{2}}}]]|}}.</div></includeonly><noinclude>
Nota de topo clássica usada quando dois assuntos possuem nomes muito semelhantes.

== Uso ==
<syntaxhighlight lang="text">
{{Não_confundir|JavaScript|Java}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Redirecionamento',
    title: 'Predefinição:Redirecionamento',
    revId: 'rev_wp_tpl_redirecionamento',
    summary: 'Nota de topo indicando que um termo redireciona para o artigo atual e apontando outros significados',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ "{{{1|Termo}}}" redireciona para este artigo. {{#if:{{{2|}}}|Para {{{3|outros significados}}}, veja [[{{{2}}}]].|}}</div></includeonly><noinclude>
Usada no topo de artigos que recebem redirecionamentos de termos que também possuem outros sentidos.

== Uso ==
<syntaxhighlight lang="text">
{{Redirecionamento|MW|MediaWiki (desambiguação)|outros significados}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mais_detalhes',
    title: 'Predefinição:Mais detalhes',
    revId: 'rev_wp_tpl_mais_detalhes',
    summary: 'Nota de topo de seção apontando para um subartigo aprofundado sobre o tópico',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ Para mais detalhes sobre {{{2|este tópico}}}, consulte [[{{{1|Página_principal}}}]]{{#if:{{{3|}}}| e [[{{{3}}}]]|}}.</div></includeonly><noinclude>
Indica um artigo específico para aprofundamento logo abaixo de um cabeçalho de seção.

== Uso ==
<syntaxhighlight lang="text">
{{Mais_detalhes|Arquitetura_WikiWazzimaGiygg|a arquitetura no Firestore}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sobre',
    title: 'Predefinição:Sobre',
    revId: 'rev_wp_tpl_sobre',
    summary: 'Nota de topo "Este artigo é sobre X. Para Y, veja Z." (uma das mais usadas da Wikipédia)',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ Este artigo é sobre {{{1|este tema}}}. Para {{{2|outros significados}}}, veja [[{{{3|Página_principal}}}]].</div></includeonly><noinclude>
Uma das notas de topo mais utilizadas da Wikipédia para orientar leitores entre temas homônimos.

== Uso ==
<syntaxhighlight lang="text">
{{Sobre|a plataforma WikiWazzimaGiygg|o protocolo homônimo|Página_principal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Minidesambiguação',
    title: 'Predefinição:Minidesambiguação',
    revId: 'rev_wp_tpl_minidesambig',
    summary: 'Nota de topo compacta para desambiguação rápida entre dois artigos relacionados',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ Se procura por {{{1|outro significado}}}, consulte [[{{{2|Página_principal}}}]].</div></includeonly><noinclude>
Versão resumida para desambiguação direta entre dois artigos.

== Uso ==
<syntaxhighlight lang="text">
{{Minidesambiguação|a política de privacidade|Wiki:Política_de_Privacidade}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },

  // =========================================================================
  // 3. MANUTENÇÃO, QUALIDADE EDITORIAL E AVISOS (Ambox Wikipédia)
  // =========================================================================
  {
    slug: 'Predefinição:Parcialidade',
    title: 'Predefinição:Parcialidade',
    revId: 'rev_wp_tpl_parcialidade',
    summary: 'Sinaliza que a neutralidade (ponto de vista imparcial / NPOV) do artigo foi questionada',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-orange-300 dark:border-orange-800 border-l-[6px] border-l-orange-600 bg-orange-50/80 dark:bg-orange-950/30 text-xs text-orange-950 dark:text-orange-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">⚖️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">A neutralidade deste artigo ou seção foi questionada{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">(desde {{{data}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Motivo apontado:''' {{{motivo|{{{1}}}}}}. |}}O texto pode não apresentar todos os pontos de vista de maneira equilibrada e imparcial. Participe do debate na aba '''Discussão''' antes de remover esta marcação.</div></div></div>[[Categoria:Artigos parciais]]</includeonly><noinclude>
Equivalente à predefinição \`{{Parcial}}\` / \`{{POV}}\` da Wikipédia quando o artigo viola o princípio do ponto de vista neutro.

== Uso ==
<syntaxhighlight lang="text">
{{Parcialidade|motivo=Apresenta apenas uma corrente historiográfica|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Contraditório',
    title: 'Predefinição:Contraditório',
    revId: 'rev_wp_tpl_contraditorio',
    summary: 'Indica inconsistências ou contradições internas entre informações do próprio artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">⚡</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo ou seção parece se contradizer{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">({{{data}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">{{#if:{{{detalhe|{{{1|}}}}}}|{{{detalhe|{{{1}}}}}}|Por favor, consulte a página de discussão e ajuste as passagens conflitantes com base em fontes fiáveis.}}</div></div></div>[[Categoria:Artigos contraditórios]]</includeonly><noinclude>
Marca artigos com informações conflitantes entre seções (ex: datas ou valores numéricos divergentes).

== Uso ==
<syntaxhighlight lang="text">
{{Contraditório|detalhe=A introdução cita 2024 como lançamento, mas o Infobox indica 2026.|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fusão',
    title: 'Predefinição:Fusão',
    revId: 'rev_wp_tpl_fusao',
    summary: 'Propõe a fusão (incorporação) deste artigo com outra página semelhante da wiki',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-purple-300 dark:border-purple-800 border-l-[6px] border-l-purple-600 bg-purple-50/80 dark:bg-purple-950/30 text-xs text-purple-950 dark:text-purple-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🔗</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Proposta de fusão com [[{{{1|Artigo_relacionado}}}]]{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">(desde {{{data}}})</span>|}}</div><div class="mt-0.5 leading-relaxed">Sugere-se que o conteúdo deste artigo seja fundido com [[{{{1|Artigo_relacionado}}}]] por tratarem do mesmo assunto ou de tópicos fortemente sobrepostos. Opine na aba '''Discussão'''.</div></div></div>[[Categoria:Artigos com proposta de fusão]]</includeonly><noinclude>
Banner clássico da Wikipédia usado para propor a unificação de dois artigos redundantes.

== Uso ==
<syntaxhighlight lang="text">
{{Fusão|Arquitetura_WikiWazzimaGiygg|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Reciclagem',
    title: 'Predefinição:Reciclagem',
    revId: 'rev_wp_tpl_reciclagem',
    summary: 'Indica que o artigo necessita de reformulação estrutural de acordo com o livro de estilo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-400 bg-amber-50/70 dark:bg-amber-950/25 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">♻️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo precisa ser reciclado{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">({{{data}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Observação:''' {{{motivo|{{{1}}}}}}. |}}O texto necessita de reorganização em seções, wikificação de links e adequação ao estilo enciclopédico. Consulte [[Ajuda:Wikitexto]].</div></div></div>[[Categoria:Artigos que precisam de reciclagem]]</includeonly><noinclude>
Equivalente à \`{{Reciclagem}}\` / \`{{Cleanup}}\` da Wikipédia para artigos mal formatados.

== Uso ==
<syntaxhighlight lang="text">
{{Reciclagem|motivo=Falta divisão em seções e links internos|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Contextualizar',
    title: 'Predefinição:Contextualizar',
    revId: 'rev_wp_tpl_contextualizar',
    summary: 'Sinaliza que a introdução não explica claramente o que é o assunto do artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🧭</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo carece de contexto{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">(desde {{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Leitores que não conhecem o tema previamente podem ter dificuldade para entender o assunto. Ajude escrevendo uma introdução clara que defina o tópico logo no primeiro parágrafo.</div></div></div>[[Categoria:Artigos sem contexto]]</includeonly><noinclude>
Banner usado quando um artigo começa diretamente em detalhes técnicos sem definir o tema.

== Uso ==
<syntaxhighlight lang="text">
{{Contextualizar|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Globalizar',
    title: 'Predefinição:Globalizar',
    revId: 'rev_wp_tpl_globalizar',
    summary: 'Alerta que o artigo adota uma perspectiva regional restrita em vez de uma visão mundial',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-sky-300 dark:border-sky-800 border-l-[6px] border-l-sky-600 bg-sky-50/80 dark:bg-sky-950/30 text-xs text-sky-950 dark:text-sky-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🌍</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">A perspectiva deste artigo pode não representar uma visão mundial{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">({{{data}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Os exemplos e legislações abordados concentram-se principalmente em '''{{{região|{{{1|uma região específica}}}}}}'''. Ajude a ampliar o escopo internacional do artigo.</div></div></div>[[Categoria:Artigos com foco regional]]</includeonly><noinclude>
Equivalente à \`{{Globalizar}}\` / \`{{Globalize}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Globalizar|região=Brasil e Portugal|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Traduzir',
    title: 'Predefinição:Traduzir',
    revId: 'rev_wp_tpl_traduzir',
    summary: 'Indica que o artigo pode ser expandido traduzindo conteúdo de outro idioma',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-blue-200 dark:border-blue-800 border-l-[6px] border-l-[#3366cc] bg-blue-50/75 dark:bg-blue-950/30 text-xs text-blue-950 dark:text-blue-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🌐</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo pode ser expandido mediante tradução{{#if:{{{idioma|{{{1|}}}}}}| do '''{{{idioma|{{{1}}}}}}'''|}}.</div><div class="mt-0.5 leading-relaxed">{{#if:{{{artigo|{{{2|}}}}}}|Artigo de referência sugerido: '''{{{artigo|{{{2}}}}}}'''. |}}Ao traduzir trechos, lembre-se de importar também as referências verificáveis e atribuir o idioma de origem no resumo da edição{{#if:{{{data|}}}| ({{{data}}})|}}.</div></div></div>[[Categoria:Artigos para traduzir]]</includeonly><noinclude>
Sugere a expansão de um artigo por tradução de outra edição linguística.

== Uso ==
<syntaxhighlight lang="text">
{{Traduzir|idioma=inglês|artigo=MediaWiki|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Revisão_de_tradução',
    title: 'Predefinição:Revisão de tradução',
    revId: 'rev_wp_tpl_rev_traducao',
    summary: 'Sinaliza tradução automática ou literal que precisa de revisão idiomática em português',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">📝</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo necessita de revisão de tradução{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">({{{data}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">O texto aparenta ter sido traduzido literalmente{{#if:{{{idioma|{{{1|}}}}}}| a partir do '''{{{idioma|{{{1}}}}}}'''|}} e requer ajustes gramaticais e terminológicos para o português natural.</div></div></div>[[Categoria:Artigos com tradução por revisar]]</includeonly><noinclude>
Banner para artigos recém-traduzidos que ainda contêm expressões literais ou erros de concordância.

== Uso ==
<syntaxhighlight lang="text">
{{Revisão_de_tradução|idioma=inglês|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Publicidade',
    title: 'Predefinição:Publicidade',
    revId: 'rev_wp_tpl_publicidade',
    summary: 'Alerta que o texto possui tom promocional, panfletário ou publicitário incompatível com uma enciclopédia',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-orange-300 dark:border-orange-800 border-l-[6px] border-l-orange-600 bg-orange-50/85 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">📢</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo parece escrito em estilo publicitário{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Por favor, ajude a reescrevê-lo em tom neutro, removendo adjetivos elogiosos sem fonte e declarações promocionais.</div></div></div>[[Categoria:Artigos com tom publicitário]]</includeonly><noinclude>
Equivalente à \`{{Publicidade}}\` / \`{{Advert}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Publicidade|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Órfão',
    title: 'Predefinição:Órfão',
    revId: 'rev_wp_tpl_orfao',
    summary: 'Indica que o artigo possui poucos ou nenhum link interno apontando para ele a partir de outras páginas',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-400 bg-amber-50/70 dark:bg-amber-950/25 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🕸️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo é órfão{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">(desde {{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Poucos ou nenhum outro artigo da wiki possui ligação interna para esta página. Ajude criando links a partir de temas relacionados para melhorar a navegabilidade.</div></div></div>[[Categoria:Artigos órfãos]]</includeonly><noinclude>
Marca artigos isolados da rede de links internos da enciclopédia.

== Uso ==
<syntaxhighlight lang="text">
{{Órfão|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_categoria',
    title: 'Predefinição:Sem categoria',
    revId: 'rev_wp_tpl_sem_cat',
    summary: 'Sinaliza que a página ainda não foi classificada em nenhuma categoria enciclopédica',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-400 bg-amber-50/70 dark:bg-amber-950/25 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🏷️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo ainda não possui categorias{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Ajude adicionando pelo menos uma categoria temática ao final do wikitexto no formato <code>[[Categoria:Nome]]</code>.</div></div></div>[[Categoria:Artigos sem categorias]]</includeonly><noinclude>
Equivalente à \`{{Sem categoria}}\` / \`{{Uncategorized}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_categoria|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Protegido',
    title: 'Predefinição:Protegido',
    revId: 'rev_wp_tpl_protegido',
    summary: 'Exibe o cadeado clássico da Wikipédia informando que a página está protegida ou semi-protegida',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-slate-300 dark:border-slate-700 border-l-[6px] border-l-slate-500 bg-slate-100 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">{{#switch:{{{nível|semi}}}|total|locked=🔒|#default=🔐}}</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Página {{#switch:{{{nível|semi}}}|total|locked=totalmente protegida|burocrata=protegida para burocratas|#default=semi-protegida}} contra edições</div><div class="mt-0.5 leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Motivo:''' {{{motivo|{{{1}}}}}}. |}}Sugestões de alteração podem ser propostas na aba '''Discussão'''.</div></div></div>[[Categoria:Páginas protegidas]]</includeonly><noinclude>
Informa visualmente aos leitores e editores o nível de proteção da página.

== Uso ==
<syntaxhighlight lang="text">
{{Protegido|nível=semi|motivo=Página de alta visibilidade}}
{{Protegido|nível=total|motivo=Política institucional oficial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Eliminação_rápida',
    title: 'Predefinição:Eliminação rápida',
    revId: 'rev_wp_tpl_er',
    summary: 'Banner vermelho de Eliminação Rápida (ER) da Wikipédia indicando regra de exclusão imediata',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-red-400 dark:border-red-800 border-l-[6px] border-l-red-600 bg-red-50/90 dark:bg-red-950/40 text-xs text-red-950 dark:text-red-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🗑️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Esta página foi marcada para Eliminação Rápida (ER)</div><div class="mt-0.5 leading-relaxed">'''Regra / Justificativa:''' {{{regra|{{{1|Conteúdo de teste ou sem sentido enciclopédico}}}}}}{{#if:{{{proponente|}}}| — proposto por '''{{{proponente}}}'''|}}. Se você criou esta página e discorda, apresente argumentos na aba '''Discussão'''.</div></div></div>[[Categoria:Páginas para eliminação rápida]]</includeonly><noinclude>
Equivalente à clássica predefinição \`{{ER}}\` da Wikipédia em Português.

== Uso ==
<syntaxhighlight lang="text">
{{Eliminação_rápida|regra=A1 - Página de teste sem conteúdo enciclopédico|proponente=Administrador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Páginas_para_eliminar',
    title: 'Predefinição:Páginas para eliminar',
    revId: 'rev_wp_tpl_pe',
    summary: 'Banner de Páginas para Eliminar (PE) abrindo discussão comunitária sobre a permanência do artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-red-300 dark:border-red-800 border-l-[6px] border-l-red-500 bg-red-50/80 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🗳️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo está em discussão para eliminação{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">(iniciada em {{{data}}})</span>|}}</div><div class="mt-0.5 leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Justificativa:''' {{{motivo|{{{1}}}}}}. |}}A comunidade está avaliando se este conteúdo atende aos critérios de notoriedade. Participe na aba '''Discussão''' sem remover este aviso durante a votação.</div></div></div>[[Categoria:Páginas para eliminar]]</includeonly><noinclude>
Equivalente à predefinição \`{{PE}}\` / \`{{AfD}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Páginas_para_eliminar|motivo=Tema sem cobertura em fontes secundárias independentes|data=27/11/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Spoiler',
    title: 'Predefinição:Spoiler',
    revId: 'rev_wp_tpl_spoiler',
    summary: 'Aviso clássico de revelação de enredo (spoilers) de filmes, livros, séries ou jogos',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-2.5 rounded border border-slate-300 dark:border-slate-700 border-l-4 border-l-slate-600 bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2.5 shadow-2xs"><span class="text-base leading-none shrink-0">🎬</span><div>'''Aviso de enredo:''' As informações a seguir revelam detalhes importantes da trama{{#if:{{{obra|{{{1|}}}}}}| de ''{{{obra|{{{1}}}}}}''|}}.</div></div></includeonly><noinclude>
Alerta os leitores antes de seções que descrevem o desfecho ou reviravoltas de uma obra de ficção.

== Uso ==
<syntaxhighlight lang="text">
{{Spoiler|obra=Nome da Obra}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Médico',
    title: 'Predefinição:Médico',
    revId: 'rev_wp_tpl_medico',
    summary: 'Aviso padrão da Wikipédia para artigos sobre saúde, doenças, sintomas e medicamentos',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-teal-300 dark:border-teal-800 border-l-[6px] border-l-teal-600 bg-teal-50/80 dark:bg-teal-950/30 text-xs text-teal-950 dark:text-teal-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">⚕️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Aviso Médico e de Saúde</div><div class="mt-0.5 leading-relaxed">O conteúdo deste artigo tem finalidade exclusivamente informativa e enciclopédica, não substituindo diagnóstico, prescrição ou acompanhamento por profissional de saúde habilitado.</div></div></div></includeonly><noinclude>
Equivalente ao tradicional aviso médico da Wikipédia para verbetes da área de saúde.

== Uso ==
<syntaxhighlight lang="text">
{{Médico}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_legal',
    title: 'Predefinição:Aviso legal',
    revId: 'rev_wp_tpl_aviso_legal',
    summary: 'Aviso padrão da Wikipédia para artigos que tratam de leis, processos e temas jurídicos',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-slate-300 dark:border-slate-700 border-l-[6px] border-l-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">📜</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Aviso Jurídico</div><div class="mt-0.5 leading-relaxed">Este artigo possui caráter estritamente informativo e acadêmico. O {{SITENAME}} não presta consultoria jurídica nem garante a aplicabilidade das normas descritas a casos concretos sem assistência de advogado.</div></div></div></includeonly><noinclude>
Aviso utilizado em artigos sobre legislação, direitos e normas jurídicas.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_legal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 4. FORMATAÇÃO, IDIOMAS, TIPOGRAFIA E LAYOUT
  // =========================================================================
  {
    slug: 'Predefinição:Lang',
    title: 'Predefinição:Lang',
    revId: 'rev_wp_tpl_lang',
    summary: 'Identifica termos e expressões em língua estrangeira com código ISO e itálico padronizado',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span lang="{{{idioma|{{{1|en}}}}}}" class="italic" title="Termo em idioma: {{{idioma|{{{1|en}}}}}}"><span class="not-italic text-[10px] font-mono text-gray-500 dark:text-gray-400 mr-0.5">[{{{idioma|{{{1|en}}}}}}]</span>{{{texto|{{{2|texto}}}}}}</span></includeonly><noinclude>
Marca palavras ou expressões estrangeiras com seu respectivo código de idioma ISO (ex: \`en\`, \`fr\`, \`la\`, \`ja\`).

== Uso ==
<syntaxhighlight lang="text">
{{Lang|en|Open source}}
{{Lang|idioma=la|texto=Cogito, ergo sum}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pronúncia',
    title: 'Predefinição:Pronúncia',
    revId: 'rev_wp_tpl_pronuncia',
    summary: 'Exibe a transcrição fonética AFI/IPA padronizada no estilo da Wikipédia',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs text-gray-700 dark:text-gray-300">{{#if:{{{idioma|}}}|<span>pronúncia em {{{idioma}}}:</span> |}}<span class="font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100" title="Alfabeto Fonético Internacional (AFI)">{{{afi|{{{1|/ˈwɪki/}}}}}}</span></span></includeonly><noinclude>
Exibe notação fonética no Alfabeto Fonético Internacional (AFI/IPA).

== Uso ==
<syntaxhighlight lang="text">
{{Pronúncia|afi=/ˈwɪki/|idioma=inglês}}
{{Pronúncia|/wi.kiˈpɛ.dʒɐ/}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Etimologia',
    title: 'Predefinição:Etimologia',
    revId: 'rev_wp_tpl_etimologia',
    summary: 'Formata a origem etimológica de um termo com idioma, étimo original, transliteração e significado',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-gray-800 dark:text-gray-200">(do {{{idioma|{{{1|grego antigo}}}}}} ''{{{termo|{{{2|termo}}}}}}''{{#if:{{{translit|{{{3|}}}}}}|, transl. ''{{{translit|{{{3}}}}}}''|}}{{#if:{{{significado|{{{4|}}}}}}|, «{{{significado|{{{4}}}}}}»|}})</span></includeonly><noinclude>
Padroniza a apresentação da origem etimológica logo na introdução dos verbetes.

== Uso ==
<syntaxhighlight lang="text">
{{Etimologia|grego antigo|ἐγκύκλιος παιδεία|enkýklios paideía|instrução circular}}
{{Etimologia|idioma=havaiano|termo=wiki wiki|significado=muito rápido}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Epígrafe',
    title: 'Predefinição:Epígrafe',
    revId: 'rev_wp_tpl_epigrafe',
    summary: 'Exibe uma epígrafe ou citação compacta alinhada à direita no início de artigos ou capítulos',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="md:float-right md:ml-4 my-2 max-w-xs p-3 rounded border border-gray-200 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800/75 text-xs text-gray-800 dark:text-gray-200 shadow-2xs"><div class="font-serif italic leading-relaxed text-right">«{{{texto|{{{1|Epígrafe}}}}}}»</div>{{#if:{{{autor|{{{2|}}}}}}|<div class="mt-1.5 text-[11px] text-right text-gray-600 dark:text-gray-400">— '''{{{autor|{{{2}}}}}}'''{{#if:{{{obra|{{{3|}}}}}}|, ''{{{obra|{{{3}}}}}}''|}}</div>|}}</div></includeonly><noinclude>
Equivalente à \`{{Epígrafe}}\` / \`{{Quote box}}\` flutuante à direita da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Epígrafe|A simplicidade é o último grau de sofisticação.|Leonardo da Vinci}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Destaque',
    title: 'Predefinição:Destaque',
    revId: 'rev_wp_tpl_destaque',
    summary: 'Caixa de destaque tipográfico personalizável por cor (azul, verde, roxo, cinza)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border shadow-2xs text-xs {{#switch:{{{cor|azul}}}|verde=bg-emerald-50/75 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100|roxo=bg-purple-50/75 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800 text-purple-950 dark:text-purple-100|cinza=bg-[#f8f9fa] dark:bg-gray-800/80 border-[#a2a9b1] dark:border-gray-700 text-gray-800 dark:text-gray-200|#default=bg-blue-50/75 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 text-blue-950 dark:text-blue-100}}">{{#if:{{{título|}}}|<div class="font-serif font-bold text-sm mb-1">{{{título}}}</div>|}}<div class="leading-relaxed">{{{texto|{{{1|Conteúdo em destaque.}}}}}}</div></div></includeonly><noinclude>
Cria uma caixa emoldurada de destaque com opção de título e paleta de cor.

== Uso ==
<syntaxhighlight lang="text">
{{Destaque|cor=azul|título=Resumo Técnico|texto=Os dados são replicados em tempo real.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tecla',
    title: 'Predefinição:Tecla',
    revId: 'rev_wp_tpl_tecla',
    summary: 'Formata nomes de teclas e atalhos de teclado no visual clássico <kbd> da Wikipédia',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><kbd class="inline-block px-1.5 py-0.5 mx-0.5 text-[11px] font-mono font-semibold leading-none text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded shadow-[0_1px_0_rgba(0,0,0,0.2)]">{{{1|Enter}}}</kbd>{{#if:{{{2|}}}|+<kbd class="inline-block px-1.5 py-0.5 mx-0.5 text-[11px] font-mono font-semibold leading-none text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded shadow-[0_1px_0_rgba(0,0,0,0.2)]">{{{2}}}</kbd>|}}{{#if:{{{3|}}}|+<kbd class="inline-block px-1.5 py-0.5 mx-0.5 text-[11px] font-mono font-semibold leading-none text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded shadow-[0_1px_0_rgba(0,0,0,0.2)]">{{{3}}}</kbd>|}}</includeonly><noinclude>
Equivalente à \`{{Tecla}}\` / \`{{Key press}}\` da Wikipédia, aceitando de 1 a 3 teclas combinadas.

== Uso ==
<syntaxhighlight lang="text">
Pressione {{Tecla|Ctrl|Shift|P}} ou {{Tecla|Enter}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Código',
    title: 'Predefinição:Código',
    revId: 'rev_wp_tpl_codigo',
    summary: 'Formata comandos, identificadores ou trechos curtos de código inline no estilo MediaWiki',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><code class="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-pink-700 dark:text-pink-300 font-mono text-xs">{{{1|código}}}</code></includeonly><noinclude>
Equivalente à \`{{Código}}\` / \`{{Code}}\` da Wikipédia para comandos e trechos de sintaxe inline.

== Uso ==
<syntaxhighlight lang="text">
Use o comando {{Código|npm run build}} para compilar.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Cor',
    title: 'Predefinição:Cor',
    revId: 'rev_wp_tpl_cor',
    summary: 'Exibe um quadrado de amostra visual de cor acompanhado do rótulo ou código hexadecimal',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1.5 text-xs align-middle"><span class="inline-block w-3.5 h-3.5 rounded-xs border border-gray-400 dark:border-gray-500 shrink-0" style="background-color: {{{1|#3366cc}}};" title="{{{1|#3366cc}}}"></span><span class="font-medium">{{{2|{{{1|#3366cc}}}}}}</span></span></includeonly><noinclude>
Equivalente à \`{{Cor}}\` / \`{{Color sample}}\` usada em artigos sobre bandeiras, design, heráldica e artes visuais.

== Uso ==
<syntaxhighlight lang="text">
{{Cor|#3366cc|Azul MediaWiki}} • {{Cor|#009c3b|Verde Bandeira}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Idade',
    title: 'Predefinição:Idade',
    revId: 'rev_wp_tpl_idade',
    summary: 'Calcula dinamicamente a idade ou diferença de anos usando ParserFunctions ({{#expr:...}})',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="font-medium" title="Calculado automaticamente com base no ano atual ({{CURRENTYEAR}})">{{#expr: {{{ano_atual|{{{2|{{CURRENTYEAR}}}}}}}} - {{{ano_nascimento|{{{1|2000}}}}}} }} anos</span></includeonly><noinclude>
Calcula automaticamente a idade (ou tempo decorrido) subtraindo o ano inicial do ano atual (\`{{CURRENTYEAR}}\`) ou de um ano final informado.

== Uso ==
<syntaxhighlight lang="text">
* Nascido em 1995 ({{Idade|1995}})
* Duração entre 1989 e 2026: {{Idade|ano_nascimento=1989|ano_atual=2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_horizontal',
    title: 'Predefinição:Lista horizontal',
    revId: 'rev_wp_tpl_hlist',
    summary: 'Exibe itens alinhados horizontalmente com separadores (estilo hlist clássico da Wikipédia)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"><span>{{{1|Item 1}}}</span>{{#if:{{{2|}}}|<span class="text-gray-400 select-none">•</span><span>{{{2}}}</span>|}}{{#if:{{{3|}}}|<span class="text-gray-400 select-none">•</span><span>{{{3}}}</span>|}}{{#if:{{{4|}}}|<span class="text-gray-400 select-none">•</span><span>{{{4}}}</span>|}}{{#if:{{{5|}}}|<span class="text-gray-400 select-none">•</span><span>{{{5}}}</span>|}}{{#if:{{{6|}}}|<span class="text-gray-400 select-none">•</span><span>{{{6}}}</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Hlist}}\` / \`{{Lista horizontal}}\` da Wikipédia, ideal dentro de Navboxes e Infoboxes.

== Uso ==
<syntaxhighlight lang="text">
{{Lista_horizontal|[[Página_principal|Início]]|[[Ajuda:Wikitexto|Wikitexto]]|[[Ajuda:Predefinições|Predefinições]]}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ocultar',
    title: 'Predefinição:Ocultar',
    revId: 'rev_wp_tpl_ocultar',
    summary: 'Caixa colapsável expansível ao clicar (equivalente a {{Collapse}} / {{Ocultar}} da Wikipédia)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800/80 text-xs overflow-hidden shadow-2xs"><details class="group"><summary class="px-3 py-2 font-semibold text-gray-900 dark:text-gray-100 bg-[#eaecf0] dark:bg-gray-800 cursor-pointer select-none flex items-center justify-between list-none"><span>{{{título|{{{1|Clique para expandir ou ocultar}}}}}</span><span class="text-[11px] font-normal text-[#0645ad] dark:text-[#6ba4ff]">[mostrar/ocultar]</span></summary><div class="p-3 bg-white dark:bg-gray-900/60 text-gray-800 dark:text-gray-200 border-t border-[#a2a9b1] dark:border-gray-700 leading-relaxed">{{{conteúdo|{{{conteudo|{{{2|Conteúdo recolhido.}}}}}}}}}</div></details></div></includeonly><noinclude>
Permite recolher listas extensas, transcrições ou dados técnicos dentro de um bloco expansível nativo.

== Uso ==
<syntaxhighlight lang="text">
{{Ocultar|título=Lista completa de versões|conteúdo=Versão 1.0, Versão 1.1 e Versão 2.0.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Limpar',
    title: 'Predefinição:Limpar',
    revId: 'rev_wp_tpl_limpar',
    summary: 'Interrompe a flutuação lateral de imagens e Infoboxes (equivalente a {{-}} e {{Clear}} da Wikipédia)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="clear-both h-0 overflow-hidden" aria-hidden="true"></div></includeonly><noinclude>
Equivalente às famosas predefinições \`{{Clear}}\` e \`{{-}}\` da Wikipédia. Impede que o texto ou seções seguintes invadam o espaço ao lado de uma Infobox ou imagem flutuante.

== Uso ==
<syntaxhighlight lang="text">
{{Limpar}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },

  // =========================================================================
  // 5. NAVEGAÇÃO, CRONOLOGIA, METADADOS E DISCUSSÕES DA COMUNIDADE
  // =========================================================================
  {
    slug: 'Predefinição:Navbox',
    title: 'Predefinição:Navbox',
    revId: 'rev_wp_tpl_navbox',
    summary: 'Caixa de navegação temática horizontal clássica colocada ao rodapé dos artigos da Wikipédia',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#fdfdfd] dark:bg-gray-900 overflow-hidden text-xs shadow-2xs"><div class="px-3 py-1.5 bg-[#ccccff] dark:bg-indigo-950/80 text-gray-900 dark:text-indigo-100 font-bold text-center border-b border-[#a2a9b1] dark:border-gray-700">{{{título|{{{titulo|Navegação Temática}}}}}}</div><div class="divide-y divide-gray-200 dark:divide-gray-800">{{#if:{{{lista1|{{{1|}}}}}}|<div class="grid grid-cols-1 sm:grid-cols-4"><div class="px-3 py-1.5 bg-[#ddddff] dark:bg-indigo-950/40 font-semibold text-gray-800 dark:text-indigo-200 sm:text-right border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-gray-800">{{{grupo1|Tópicos}}}</div><div class="sm:col-span-3 px-3 py-1.5 text-gray-800 dark:text-gray-200">{{{lista1|{{{1}}}}}}</div></div>|}}{{#if:{{{lista2|}}}|<div class="grid grid-cols-1 sm:grid-cols-4"><div class="px-3 py-1.5 bg-[#ddddff] dark:bg-indigo-950/40 font-semibold text-gray-800 dark:text-indigo-200 sm:text-right border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-gray-800">{{{grupo2|Relacionados}}}</div><div class="sm:col-span-3 px-3 py-1.5 text-gray-800 dark:text-gray-200">{{{lista2}}}</div></div>|}}{{#if:{{{lista3|}}}|<div class="grid grid-cols-1 sm:grid-cols-4"><div class="px-3 py-1.5 bg-[#ddddff] dark:bg-indigo-950/40 font-semibold text-gray-800 dark:text-indigo-200 sm:text-right border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-gray-800">{{{grupo3|Documentação}}}</div><div class="sm:col-span-3 px-3 py-1.5 text-gray-800 dark:text-gray-200">{{{lista3}}}</div></div>|}}</div>{{#if:{{{rodapé|}}}|<div class="px-3 py-1 bg-[#ddddff]/70 dark:bg-indigo-950/50 text-center text-[11px] text-gray-700 dark:text-indigo-200 border-t border-gray-200 dark:border-gray-800">{{{rodapé}}}</div>|}}</div></includeonly><noinclude>
A '''Predefinição:Navbox''' cria caixas de navegação agrupadas ao final dos artigos para conectar verbetes de uma mesma série ou tema.

== Uso ==
<syntaxhighlight lang="text">
{{Navbox
| título = Ecossistema WikiWazzimaGiygg
| grupo1 = Páginas Base
| lista1 = [[Página_principal]] • [[Arquitetura_WikiWazzimaGiygg]] • [[Manual:LocalSettings.ts]]
| grupo2 = Guias
| lista2 = [[Ajuda:Wikitexto]] • [[Ajuda:Predefinições]] • [[Ajuda:Infobox]]
| rodapé = [[Especial:Todas_as_páginas|Explorar índice completo]]
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sucessão',
    title: 'Predefinição:Sucessão',
    revId: 'rev_wp_tpl_sucessao',
    summary: 'Caixa de sucessão cronológica (Antecessor / Cargo e Período / Sucessor) muito usada em biografias',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 overflow-hidden text-xs text-center shadow-2xs"><div class="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-300 dark:divide-gray-700"><div class="p-2.5 flex flex-col justify-center"><span class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Precedido por</span><span class="font-semibold text-gray-900 dark:text-gray-100 mt-0.5">{{{antes|—}}}</span></div><div class="p-2.5 bg-[#eaecf0] dark:bg-gray-800 flex flex-col justify-center"><span class="font-bold text-gray-900 dark:text-gray-100">{{{título|{{{titulo|Cargo ou Título}}}}}}</span>{{#if:{{{período|}}}|<span class="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5">{{{período}}}</span>|}}</div><div class="p-2.5 flex flex-col justify-center"><span class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Sucedido por</span><span class="font-semibold text-gray-900 dark:text-gray-100 mt-0.5">{{{depois|—}}}</span></div></div></div></includeonly><noinclude>
Caixa clássica de linha sucessória para cargos públicos, prêmios, lideranças e versões históricas.

== Uso ==
<syntaxhighlight lang="text">
{{Sucessão
| título = Presidência da Entidade
| antes = Antecessor Exemplo
| período = 2022–2026
| depois = Sucessor Exemplo
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Projetos_irmãos',
    title: 'Predefinição:Projetos irmãos',
    revId: 'rev_wp_tpl_projetos_irmaos',
    summary: 'Caixa lateral exibindo links para recursos e projetos irmãos relacionados ao artigo',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="md:float-right md:ml-4 my-3 w-full md:w-64 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800/90 p-2.5 text-xs shadow-2xs"><div class="font-bold text-center text-gray-900 dark:text-gray-100 pb-1.5 mb-1.5 border-b border-gray-200 dark:border-gray-700">📚 Projetos e Acervos Relacionados</div><div class="space-y-1 text-[11px] text-gray-700 dark:text-gray-300">{{#if:{{{commons|}}}|<div>🖼️ '''Multimídia:''' {{{commons}}}</div>|}}{{#if:{{{wikisource|}}}|<div>📜 '''Documentos:''' {{{wikisource}}}</div>|}}{{#if:{{{wikiquote|}}}|<div>💬 '''Citações:''' {{{wikiquote}}}</div>|}}{{#if:{{{wiktionary|}}}|<div>📖 '''Dicionário:''' {{{wiktionary}}}</div>|}}{{#if:{{{wikibooks|}}}|<div>📘 '''Manuais:''' {{{wikibooks}}}</div>|}}{{#if:{{{repositório|}}}|<div>💻 '''Código-fonte:''' {{{repositório}}}</div>|}}</div></div></includeonly><noinclude>
Caixa lateral inspirada na predefinição \`{{Correlações}}\` / \`{{Sister project links}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Projetos_irmãos
| commons = Galeria de Imagens
| wikisource = Textos Originais
| wikibooks = [[Ajuda:Wikitexto|Manual Wikitexto]]
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Controle_de_autoridade',
    title: 'Predefinição:Controle de autoridade',
    revId: 'rev_wp_tpl_autoridade',
    summary: 'Barra clássica de identificadores bibliográficos internacionais (VIAF, LCCN, GND, ORCID, ISBN, BNF)',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-4 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800/80 text-[11px] text-gray-800 dark:text-gray-200 flex flex-wrap items-center gap-x-3 gap-y-1 shadow-2xs"><span class="font-bold text-gray-900 dark:text-gray-100 px-2 py-0.5 rounded bg-[#eaecf0] dark:bg-gray-700">Controle de autoridade</span>{{#if:{{{VIAF|}}}|<span>'''VIAF:''' <code>{{{VIAF}}}</code></span>|}}{{#if:{{{LCCN|}}}|<span>'''LCCN:''' <code>{{{LCCN}}}</code></span>|}}{{#if:{{{GND|}}}|<span>'''GND:''' <code>{{{GND}}}</code></span>|}}{{#if:{{{ORCID|}}}|<span>'''ORCID:''' <code>{{{ORCID}}}</code></span>|}}{{#if:{{{BNF|}}}|<span>'''BNF:''' <code>{{{BNF}}}</code></span>|}}{{#if:{{{ISBN|}}}|<span>'''ISBN:''' <code>{{{ISBN}}}</code></span>|}}</div>[[Categoria:Artigos com controle de autoridade]]</includeonly><noinclude>
Exibe identificadores de catalogação bibliotecária e acadêmica no rodapé dos artigos, igual à \`{{Controle de autoridade}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Controle_de_autoridade|VIAF=123456789|ORCID=0000-0002-1825-0097|ISBN=978-85-00000-00-0}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Artigo_destacado',
    title: 'Predefinição:Artigo destacado',
    revId: 'rev_wp_tpl_destacado',
    summary: 'Selo dourado de Artigo Destacado reconhecendo excelência editorial, imparcialidade e fontes completas',
    extraCategories: ['Predefinições de qualidade'],
    content: `<includeonly><div class="my-3 p-2.5 rounded border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-100 flex items-center gap-2.5 shadow-2xs"><span class="text-lg leading-none text-amber-500 shrink-0" aria-hidden="true">★</span><div>'''Artigo destacado:''' Este verbete foi avaliado como um dos melhores conteúdos do {{SITENAME}}{{#if:{{{data|{{{1|}}}}}}| (eleito em {{{data|{{{1}}}}}})|}}, atendendo a altos padrões de rigor, clareza e verificabilidade.</div></div>[[Categoria:Artigos destacados]]</includeonly><noinclude>
Selo equivalente à estrela dourada de \`{{Artigo destacado}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Artigo_destacado|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Artigo_bom',
    title: 'Predefinição:Artigo bom',
    revId: 'rev_wp_tpl_artigo_bom',
    summary: 'Selo verde/azul de Artigo Bom reconhecendo qualidade editorial consistente',
    extraCategories: ['Predefinições de qualidade'],
    content: `<includeonly><div class="my-3 p-2.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-100 flex items-center gap-2.5 shadow-2xs"><span class="text-base leading-none text-emerald-600 dark:text-emerald-400 font-bold shrink-0" aria-hidden="true">✚</span><div>'''Artigo bom:''' Este artigo cumpre os critérios de qualidade editorial, imparcialidade e cobertura bibliográfica do {{SITENAME}}{{#if:{{{data|{{{1|}}}}}}| ({{{data|{{{1}}}}}})|}}.</div></div>[[Categoria:Artigos bons]]</includeonly><noinclude>
Selo equivalente à predefinição \`{{Artigo bom}}\` (\`Good article\`) da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Artigo_bom|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Coordenadas',
    title: 'Predefinição:Coordenadas',
    revId: 'rev_wp_tpl_coordenadas',
    summary: 'Exibe coordenadas geográficas formatadas com ligação direta para visualização em mapa',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200"><span>📍</span><span>{{#if:{{{local|}}}|'''{{{local}}}''': |}}{{#if:{{{lat|}}}|[https://www.openstreetmap.org/?mlat={{{lat}}}&mlon={{{lon|0}}}&zoom=12 {{{coordenadas|{{{1|{{{lat}}}, {{{lon|0}}}}}}}}}]|{{{coordenadas|{{{1|23° 33′ S, 46° 38′ O}}}}}}}}{{#if:{{{escala|}}}| ({{{escala}}})|}}</span></span></includeonly><noinclude>
Equivalente à \`{{Coord}}\` / \`{{Coordenadas}}\` da Wikipédia, muito utilizada em artigos de cidades, monumentos, rios e países.

== Uso ==
<syntaxhighlight lang="text">
{{Coordenadas|coordenadas=23° 33′ S, 46° 38′ O|local=São Paulo|lat=-23.5505|lon=-46.6333}}
{{Coordenadas|15° 47′ S, 47° 52′ O}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Boas-vindas',
    title: 'Predefinição:Boas-vindas',
    revId: 'rev_wp_tpl_boas_vindas',
    summary: 'Mensagem clássica de boas-vindas para inserir em páginas de discussão de novos colaboradores',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-3 p-4 rounded border border-blue-300 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/35 text-xs text-blue-950 dark:text-blue-100 space-y-2 shadow-2xs"><div class="font-serif font-bold text-base text-[#0645ad] dark:text-[#6ba4ff]">👋 Seja bem-vindo(a) ao {{SITENAME}}{{#if:{{{usuário|{{{1|}}}}}}|, {{{usuário|{{{1}}}}}}|}}!</div><p class="leading-relaxed">Agradecemos seu interesse em colaborar com a enciclopédia livre. Aqui estão alguns guias rápidos para começar:</p><ul class="list-disc pl-5 space-y-0.5"><li>'''[[Ajuda:Wikitexto]]''' — Aprenda a formatar textos, tabelas, citações e imagens.</li><li>'''[[Ajuda:Predefinições]]''' — Conheça modelos e caixas reutilizáveis prontas.</li><li>'''[[Wiki:Código_Universal_de_Conduta]]''' — Regras de convivência respeitosa na comunidade.</li><li>'''[[Especial:Aplicativo]]''' — Ative alertas push de alterações nas páginas que você vigiar.</li></ul>{{#if:{{{mentor|}}}|<div class="text-[11px] text-gray-600 dark:text-gray-300">Mensagem enviada por '''{{{mentor}}}'''.</div>|}}</div></includeonly><noinclude>
Predefinição tradicional de recepção usada por editores experientes em páginas de discussão de novatos.

== Uso ==
<syntaxhighlight lang="text">
{{Boas-vindas|usuário=NovoEditor|mentor=Equipe Editorial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Concordo',
    title: 'Predefinição:Concordo',
    revId: 'rev_wp_tpl_concordo',
    summary: 'Selo verde "Concordo" para votações, consensos e páginas de discussão da Wikipédia',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">✓ Concordo</span>{{#if:{{{observação|{{{1|}}}}}}| — {{{observação|{{{1}}}}}}|}}</includeonly><noinclude>
Selo clássico utilizado em votações comunitárias e discussões de consenso.

== Uso ==
<syntaxhighlight lang="text">
* {{Concordo|Proposta clara e bem fundamentada.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Discordo',
    title: 'Predefinição:Discordo',
    revId: 'rev_wp_tpl_discordo',
    summary: 'Selo vermelho "Discordo" para votações, consensos e páginas de discussão da Wikipédia',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800 font-bold text-[11px]">✗ Discordo</span>{{#if:{{{observação|{{{1|}}}}}}| — {{{observação|{{{1}}}}}}|}}</includeonly><noinclude>
Selo clássico utilizado para registrar voto contrário em deliberações comunitárias.

== Uso ==
<syntaxhighlight lang="text">
* {{Discordo|Faltam fontes independentes que comprovem a notoriedade.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Comentário',
    title: 'Predefinição:Comentário',
    revId: 'rev_wp_tpl_comentario',
    summary: 'Selo azul "Comentário" para intervenções informativas em debates e votações',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800 font-bold text-[11px]">💬 Comentário</span>{{#if:{{{texto|{{{1|}}}}}}| — {{{texto|{{{1}}}}}}|}}</includeonly><noinclude>
Destaca uma observação neutra em meio a uma seção de discussão ou votação.

== Uso ==
<syntaxhighlight lang="text">
* {{Comentário|Verifiquei o histórico e o trecho já foi corrigido.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Feito',
    title: 'Predefinição:Feito',
    revId: 'rev_wp_tpl_feito',
    summary: 'Selo verde "Feito" indicando conclusão de pedido administrativo ou tarefa editorial',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">✔ Feito</span>{{#if:{{{detalhe|{{{1|}}}}}}| — {{{detalhe|{{{1}}}}}}|}}</includeonly><noinclude>
Equivalente à \`{{Feito}}\` / \`{{Done}}\` usada por administradores e editores ao responder pedidos.

== Uso ==
<syntaxhighlight lang="text">
{{Feito|Links quebrados substituídos e referências atualizadas.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_andamento',
    title: 'Predefinição:Em andamento',
    revId: 'rev_wp_tpl_em_andamento',
    summary: 'Selo azul/âmbar "Em andamento" indicando tarefa ou análise técnica em execução',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800 font-bold text-[11px]">⏳ Em andamento</span>{{#if:{{{detalhe|{{{1|}}}}}}| — {{{detalhe|{{{1}}}}}}|}}</includeonly><noinclude>
Indica que uma solicitação ou revisão está sendo tratada no momento.

== Uso ==
<syntaxhighlight lang="text">
{{Em_andamento|Revisando a tabela comparativa da seção 3.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Versão_estável',
    title: 'Predefinição:Versão estável',
    revId: 'rev_wp_tpl_versao_estavel',
    summary: 'Exibe a versão estável de um software com data de lançamento e notas de release',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex flex-wrap items-center gap-1.5 text-xs"><span class="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-mono font-semibold">{{{versão|{{{1|1.0.0}}}}}}</span>{{#if:{{{software|}}}|<span>({{{software}}})</span>|}}{{#if:{{{data|{{{2|}}}}}}|<span class="text-gray-600 dark:text-gray-400">— lançada em {{{data|{{{2}}}}}}</span>|}}{{#if:{{{notas|}}}|<span class="text-gray-600 dark:text-gray-400">([[{{{notas}}}|notas de lançamento]])</span>|}}</span></includeonly><noinclude>
Muito usada em artigos sobre softwares, sistemas operacionais e linguagens de programação.

== Uso ==
<syntaxhighlight lang="text">
{{Versão_estável|software=WikiWazzimaGiygg|versão={{VERSÃO}}|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Traduzido_de',
    title: 'Predefinição:Traduzido de',
    revId: 'rev_wp_tpl_traduzido_de',
    summary: 'Registra a atribuição de tradução de outro idioma conforme exigido pela licença CC BY-SA 4.0',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/25 text-xs text-blue-950 dark:text-blue-200 flex items-start gap-2.5 shadow-2xs"><span class="text-base leading-none shrink-0 mt-0.5">🔄</span><div>Este artigo foi total ou parcialmente traduzido do verbete '''{{{artigo|{{{2|Artigo Original}}}}}}''' na edição em '''{{{idioma|{{{1|inglês}}}}}}'''{{#if:{{{versão|}}}| (revisão <code>{{{versão}}}</code>)|}}, preservando a atribuição de autoria sob CC BY-SA 4.0.</div></div>[[Categoria:Artigos traduzidos]]</includeonly><noinclude>
Predefinição clássica colocada em páginas de discussão para documentar traduções entre wikis.

== Uso ==
<syntaxhighlight lang="text">
{{Traduzido_de|idioma=inglês|artigo=MediaWiki|versão=2026-11-27}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Arquivo_de_discussão',
    title: 'Predefinição:Arquivo de discussão',
    revId: 'rev_wp_tpl_arquivo_disc',
    summary: 'Sinaliza que a página contém tópicos antigos arquivados apenas para consulta histórica',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-[#a2a9b1] dark:border-gray-700 border-l-4 border-l-slate-500 bg-[#f8f9fa] dark:bg-gray-800/80 text-xs text-gray-800 dark:text-gray-200 flex items-start gap-2.5 shadow-2xs"><span class="text-base leading-none shrink-0 mt-0.5">🗄️</span><div>'''Arquivo de Discussão{{#if:{{{número|{{{1|}}}}}}| nº {{{número|{{{1}}}}}}|}}:''' Esta página preserva discussões encerradas{{#if:{{{período|}}}| referentes ao período '''{{{período}}}'''|}}. Por favor, não edite tópicos arquivados; abra uma nova seção na página de discussão principal.</div></div>[[Categoria:Arquivos de discussão]]</includeonly><noinclude>
Indica que uma página contém histórico arquivado de debates anteriores.

== Uso ==
<syntaxhighlight lang="text">
{{Arquivo_de_discussão|número=1|período=2025–2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikificar',
    title: 'Predefinição:Wikificar',
    revId: 'rev_wp_tpl_wikificar',
    summary: 'Sinaliza que o artigo precisa ser formatado no padrão wikitexto (ligações internas, negrito, seções)',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-400 bg-amber-50/75 dark:bg-amber-950/25 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🧩</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo precisa ser wikificado{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">(desde {{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Ajude adicionando ligações internas para outros artigos, cabeçalhos de seção (<code>== Título ==</code>), categorias e um parágrafo introdutório claro seguindo o [[Ajuda:Wikitexto|guia de wikitexto]].</div></div></div>[[Categoria:Artigos que precisam ser wikificados]]</includeonly><noinclude>
Uma das predefinições de manutenção mais tradicionais da Wikipédia em Português.

== Uso ==
<syntaxhighlight lang="text">
{{Wikificar|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Formatar_referências',
    title: 'Predefinição:Formatar referências',
    revId: 'rev_wp_tpl_formatar_refs',
    summary: 'Indica que as referências do artigo estão apenas como URLs soltas e precisam ser formatadas',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">📑</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">As referências deste artigo necessitam de formatação{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">(desde {{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Substitua ligações nuas por predefinições bibliográficas completas como {{Código|&#123;&#123;Citar web&#125;&#125;}} ou {{Código|&#123;&#123;Citar livro&#125;&#125;}} dentro de notas <code>&lt;ref&gt;...&lt;/ref&gt;</code>.</div></div></div>[[Categoria:Artigos com referências por formatar]]</includeonly><noinclude>
Solicita a conversão de URLs simples em citações bibliográficas padronizadas.

== Uso ==
<syntaxhighlight lang="text">
{{Formatar_referências|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Expandir',
    title: 'Predefinição:Expandir',
    revId: 'rev_wp_tpl_expandir',
    summary: 'Banner indicando que uma seção específica ainda está incompleta e pode ser expandida',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-sky-300 dark:border-sky-800 border-l-[6px] border-l-sky-500 bg-sky-50/75 dark:bg-sky-950/25 text-xs text-sky-950 dark:text-sky-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">➕</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">{{#if:{{{seção|{{{1|}}}}}}|A seção "{{{seção|{{{1}}}}}}"|Esta seção}} pode ser expandida{{#if:{{{data|}}}| <span class="font-normal text-[11px] opacity-80">({{{data}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Você pode colaborar acrescentando informações relevantes e referências fiáveis.</div></div></div>[[Categoria:Seções para expandir]]</includeonly><noinclude>
Equivalente à \`{{Expandir seção}}\` / \`{{Expand section}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Expandir|seção=História Recente|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Falta_de_notoriedade',
    title: 'Predefinição:Falta de notoriedade',
    revId: 'rev_wp_tpl_notoriedade',
    summary: 'Sinaliza que a relevância enciclopédica (notoriedade) do assunto ainda não foi comprovada por fontes',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-orange-300 dark:border-orange-800 border-l-[6px] border-l-orange-600 bg-orange-50/85 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🔎</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">A notoriedade enciclopédica deste tema não está claramente demonstrada{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Adicione cobertura significativa proveniente de fontes secundárias independentes e fiáveis; caso contrário, o artigo poderá ser proposto para eliminação ou fusão.</div></div></div>[[Categoria:Artigos com notoriedade questionada]]</includeonly><noinclude>
Equivalente à \`{{Notoriedade}}\` / \`{{Notability}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Falta_de_notoriedade|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Conflito_de_interesses',
    title: 'Predefinição:Conflito de interesses',
    revId: 'rev_wp_tpl_coi',
    summary: 'Alerta que um contribuidor com vínculo pessoal ou institucional pode ter editado o artigo (COI)',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-orange-300 dark:border-orange-800 border-l-[6px] border-l-orange-500 bg-orange-50/80 dark:bg-orange-950/30 text-xs text-orange-950 dark:text-orange-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🤝</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Possível conflito de interesses{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}</div><div class="mt-0.5 leading-relaxed">Um dos principais contribuidores deste artigo pode possuir vínculo próximo com o tema abordado. Revise o texto para assegurar neutralidade e fontes independentes.</div></div></div>[[Categoria:Artigos com possível conflito de interesses]]</includeonly><noinclude>
Equivalente à \`{{COI}}\` / \`{{Conflito de interesses}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Conflito_de_interesses|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Direitos_autorais',
    title: 'Predefinição:Direitos autorais',
    revId: 'rev_wp_tpl_vda',
    summary: 'Banner vermelho de suspeita de violação de direitos autorais (VDA / copyvio)',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-red-400 dark:border-red-800 border-l-[6px] border-l-red-600 bg-red-50/90 dark:bg-red-950/40 text-xs text-red-950 dark:text-red-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">©️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Suspeita de violação de direitos autorais (VDA)</div><div class="mt-0.5 leading-relaxed">Trechos desta página aparentam ter sido copiados de fonte protegida{{#if:{{{fonte|{{{1|}}}}}}|: '''{{{fonte|{{{1}}}}}}'''|}}. Reescreva o conteúdo com suas próprias palavras sob licença CC BY-SA 4.0{{#if:{{{data|}}}| (marcado em {{{data}}})|}}.</div></div></div>[[Categoria:Suspeitas de violação de direitos autorais]]</includeonly><noinclude>
Equivalente à \`{{VDA}}\` / \`{{Copyright violation}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Direitos_autorais|fonte=https://exemplo.com/texto-original|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_imagem',
    title: 'Predefinição:Sem imagem',
    revId: 'rev_wp_tpl_sem_imagem',
    summary: 'Solicita fotografias, diagramas ou ilustrações livres para enriquecer o artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-sky-200 dark:border-sky-800 border-l-4 border-l-sky-500 bg-sky-50/70 dark:bg-sky-950/25 text-xs text-sky-950 dark:text-sky-200 flex items-center gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0">📷</span><div>Este artigo{{#if:{{{tema|{{{1|}}}}}}| sobre '''{{{tema|{{{1}}}}}}'''|}} beneficiar-se-ia de uma '''fotografia ou diagrama ilustrativo'''. Você pode enviar mídia compatível em [[Especial:Carregar_ficheiro]].</div></div>[[Categoria:Artigos sem imagens]]</includeonly><noinclude>
Equivalente à \`{{Sem imagem}}\` / \`{{Image requested}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_imagem|tema=arquitetura de software}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ver_desambiguação',
    title: 'Predefinição:Ver desambiguação',
    revId: 'rev_wp_tpl_ver_desambig',
    summary: 'Nota de topo apontando para a página de desambiguação de termos homônimos',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ Para outros significados, veja [[{{{1|{{PAGENAME}}_(desambiguação)}}}]].</div></includeonly><noinclude>
Equivalente à \`{{Ver desambiguação}}\` / \`{{Other uses}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ver_desambiguação|Python (desambiguação)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ping',
    title: 'Predefinição:Ping',
    revId: 'rev_wp_tpl_ping',
    summary: 'Menciona outro colaborador em páginas de discussão com link para sua página de usuário (@Usuário)',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="font-medium">[[Usuário:{{{1|Usuário}}}|@{{{1|Usuário}}}]]</span>{{#if:{{{2|}}}|, <span class="font-medium">[[Usuário:{{{2}}}|@{{{2}}}]]</span>|}}{{#if:{{{3|}}}|, <span class="font-medium">[[Usuário:{{{3}}}|@{{{3}}}]]</span>|}}:</includeonly><noinclude>
Equivalente à \`{{Ping}}\` / \`{{Responder}}\` usada nas discussões da Wikipédia para notificar ou citar até 3 editores.

== Uso ==
<syntaxhighlight lang="text">
{{Ping|Maria_Silva}} Concordo com a alteração sugerida!
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Resposta',
    title: 'Predefinição:Resposta',
    revId: 'rev_wp_tpl_resposta',
    summary: 'Formata resposta direta a um editor em páginas de discussão ("↳ Em resposta a Usuário:")',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="text-xs text-gray-600 dark:text-gray-400 italic">↳ Em resposta a [[Usuário:{{{1|Usuário}}}|{{{1|Usuário}}}]]:</span></includeonly><noinclude>
Indica claramente a quem uma mensagem de discussão está respondendo em tópicos longos.

== Uso ==
<syntaxhighlight lang="text">
{{Resposta|João_Santos}} Atualizei a seção conforme combinado.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Assinado',
    title: 'Predefinição:Assinado',
    revId: 'rev_wp_tpl_assinado',
    summary: 'Atribui autoria retroativa a comentários deixados sem assinatura em páginas de discussão',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="text-xs text-gray-600 dark:text-gray-400">— ''O comentário precedente foi deixado por'' [[Usuário:{{{1|Usuário}}}|{{{1|Usuário}}}]] ([[Discussão_Usuário:{{{1|Usuário}}}|discussão]]){{#if:{{{data|{{{2|}}}}}}| em {{{data|{{{2}}}}}}|}}, ''que não o assinou''.</span></includeonly><noinclude>
Equivalente à \`{{Não assinou}}\` / \`{{Unsigned}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Assinado|Colaborador_Exemplo|27 de novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Neutro',
    title: 'Predefinição:Neutro',
    revId: 'rev_wp_tpl_neutro',
    summary: 'Selo cinza "Neutro" para abstenções ou posições intermediárias em votações comunitárias',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-600 font-bold text-[11px]">⚪ Neutro</span>{{#if:{{{observação|{{{1|}}}}}}| — {{{observação|{{{1}}}}}}|}}</includeonly><noinclude>
Registra posição neutra ou abstenção fundamentada em votações e consultas.

== Uso ==
<syntaxhighlight lang="text">
* {{Neutro|Ambas as alternativas têm méritos equivalentes.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Não_feito',
    title: 'Predefinição:Não feito',
    revId: 'rev_wp_tpl_nao_feito',
    summary: 'Selo vermelho "Não feito" para pedidos administrativos ou solicitações recusadas',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800 font-bold text-[11px]">✘ Não feito</span>{{#if:{{{motivo|{{{1|}}}}}}| — {{{motivo|{{{1}}}}}}|}}</includeonly><noinclude>
Equivalente à \`{{Não feito}}\` / \`{{Not done}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Não_feito|Não há consenso na página de discussão para mover o título.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fórmula',
    title: 'Predefinição:Fórmula',
    revId: 'rev_wp_tpl_formula',
    summary: 'Exibe equações matemáticas ou químicas centralizadas com numeração opcional à direita',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-3 px-4 py-2.5 rounded border border-gray-200 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800/70 flex items-center justify-between gap-4"><span class="flex-1 text-center font-serif text-base tracking-wide text-gray-900 dark:text-gray-100">{{{1|E = mc²}}}</span>{{#if:{{{número|{{{2|}}}}}}|<span class="text-xs font-mono text-gray-500 dark:text-gray-400 shrink-0">({{{número|{{{2}}}}}})</span>|}}</div></includeonly><noinclude>
Equivalente à \`{{Equação}}\` / \`{{Math}}\` para destacar expressões matemáticas em artigos científicos.

== Uso ==
<syntaxhighlight lang="text">
{{Fórmula|E = mc²|número=1}}
{{Fórmula|a² + b² = c²}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Unidade',
    title: 'Predefinição:Unidade',
    revId: 'rev_wp_tpl_unidade',
    summary: 'Formata grandezas numéricas acompanhadas de unidade de medida sem quebra de linha',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="whitespace-nowrap font-normal">{{{1|100}}}&nbsp;{{{2|km}}}{{#if:{{{por|}}}|/{{{por}}}|}}</span></includeonly><noinclude>
Equivalente à \`{{Unidade}}\` / \`{{Val}}\` da Wikipédia, evitando que o número e sua unidade se separem em quebras de linha.

== Uso ==
<syntaxhighlight lang="text">
A distância é de {{Unidade|384 400|km}} e a velocidade chega a {{Unidade|299 792|km|por=s}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_tese',
    title: 'Predefinição:Citar tese',
    revId: 'rev_wp_tpl_citar_tese',
    summary: 'Formata citações acadêmicas de dissertações de mestrado e teses de doutorado',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|{{{titulo|Título da tese}}}}}}]''|''{{{título|{{{titulo|Título da tese}}}}}}''}}{{#if:{{{ano|}}}| ({{{ano}}})|}}. {{{tipo|Tese de doutorado}}}{{#if:{{{instituição|}}}| — {{{instituição}}}|}}{{#if:{{{local|}}}|, {{{local}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar tese}}\` / \`{{Cite thesis}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar tese|autor=SOUZA, A.|título=Estruturas Hipertextuais Colaborativas|tipo=Dissertação de mestrado|instituição=USP|local=São Paulo|ano=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_enciclopédia',
    title: 'Predefinição:Citar enciclopédia',
    revId: 'rev_wp_tpl_citar_enciclopedia',
    summary: 'Formata citações de verbetes publicados em enciclopédias, dicionários ou obras de referência',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{verbete|Verbete}}}}}}]»|«{{{título|{{{verbete|Verbete}}}}}}»}}. In: ''{{{enciclopédia|Enciclopédia}}}''{{#if:{{{volume|}}}|, v. {{{volume}}}|}}{{#if:{{{editora|}}}|. {{{editora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{páginas|}}}|. p. {{{páginas}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar enciclopédia}}\` / \`{{Cite encyclopedia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar enciclopédia|título=Hipertexto|enciclopédia=Enciclopédia da Computação|editora=Ed. Acadêmica|ano=2025|páginas=210-214}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },

  // =========================================================================
  // 6. CAIXAS DE INFORMAÇÃO TEMÁTICAS DA WIKIPÉDIA (Info/...)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Biografia',
    title: 'Predefinição:Info/Biografia',
    revId: 'rev_wp_tpl_info_biografia',
    summary: 'Caixa de informação padrão da Wikipédia para biografias de personalidades históricas ou contemporâneas',
    extraCategories: ['Predefinições de infobox', 'Biografias'],
    content: `<includeonly>{{Infobox biografia
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Biografia}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nascimento = {{{nascimento|}}}
| local_nascimento = {{{local_nascimento|}}}
| falecimento = {{{falecimento|}}}
| local_falecimento = {{{local_falecimento|}}}
| nacionalidade = {{{nacionalidade|}}}
| ocupação = {{{ocupação|}}}
| cônjuge = {{{cônjuge|}}}
| filhos = {{{filhos|}}}
| prêmios = {{{prêmios|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Caixa lateral padronizada para artigos biográficos (equivalente à \`{{Info/Biografia}}\`).

== Uso ==
<syntaxhighlight lang="text">
{{Info/Biografia
| nome = Ada Lovelace
| subtítulo = Matemática e escritora britânica
| nascimento = 10 de dezembro de 1815
| local_nascimento = Londres, Reino Unido
| falecimento = 27 de novembro de 1852
| nacionalidade = Britânica
| ocupação = Matemática, programadora pioneira
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/País',
    title: 'Predefinição:Info/País',
    revId: 'rev_wp_tpl_info_pais',
    summary: 'Caixa de informação geográfica e política para países e territórios soberanos',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox país
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{lema|País soberano}}}
| imagem = {{{bandeira|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| capital = {{{capital|}}}
| maior_cidade = {{{maior_cidade|}}}
| idioma_oficial = {{{idioma_oficial|}}}
| governo = {{{governo|}}}
| área = {{{área|}}}
| população = {{{população|}}}
| pib = {{{pib|}}}
| moeda = {{{moeda|}}}
| fuso_horário = {{{fuso_horário|}}}
| código_iso = {{{código_iso|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/País}}\` da Wikipédia para fichas geográficas nacionais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/País
| nome = Brasil
| lema = Ordem e Progresso
| capital = Brasília
| maior_cidade = São Paulo
| idioma_oficial = Português
| governo = República federativa presidencialista
| área = 8 510 417 km²
| moeda = Real (BRL)
| código_iso = BRA
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Município',
    title: 'Predefinição:Info/Município',
    revId: 'rev_wp_tpl_info_municipio',
    summary: 'Caixa de informação geográfica para cidades, municípios e divisões administrativas locais',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox município
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{estado|Município}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| estado = {{{estado|}}}
| fundação = {{{fundação|}}}
| área = {{{área|}}}
| população = {{{população|}}}
| densidade = {{{densidade|}}}
| gentílico = {{{gentílico|}}}
| prefeito = {{{prefeito|}}}
| fuso_horário = {{{fuso_horário|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Município}}\` / \`{{Info/Cidade}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Município
| nome = São Paulo
| país = Brasil
| estado = São Paulo
| fundação = 25 de janeiro de 1554
| população = 11 451 999 hab.
| gentílico = Paulistano
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Empresa',
    title: 'Predefinição:Info/Empresa',
    revId: 'rev_wp_tpl_info_empresa',
    summary: 'Ficha técnica institucional para empresas, corporações e startups',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox empresa
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Empresa}}}
| logotipo = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| indústria = {{{indústria|}}}
| fundação = {{{fundação|}}}
| fundadores = {{{fundadores|}}}
| sede = {{{sede|}}}
| produtos = {{{produtos|}}}
| receita = {{{receita|}}}
| funcionários = {{{funcionários|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Empresa}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Empresa
| nome = Empresa Exemplo S.A.
| tipo = Sociedade anônima
| indústria = Tecnologia da informação
| fundação = 2020
| sede = São Paulo, Brasil
| site = https://exemplo.com
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Organização',
    title: 'Predefinição:Info/Organização',
    revId: 'rev_wp_tpl_info_organizacao',
    summary: 'Ficha institucional para ONGs, fundações, associações e organismos internacionais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox organização
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{sigla|Organização}}}
| logotipo = {{{logotipo|{{{imagem|}}}}}}
| sigla = {{{sigla|}}}
| tipo = {{{tipo|}}}
| fundação = {{{fundação|}}}
| sede = {{{sede|}}}
| propósito = {{{propósito|}}}
| membros = {{{membros|}}}
| idioma_oficial = {{{idioma_oficial|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Organização}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Organização
| nome = Fundação Conhecimento Livre
| sigla = FCL
| tipo = Organização sem fins lucrativos
| fundação = 2024
| sede = Brasil
| propósito = Educação e software livre
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Livro',
    title: 'Predefinição:Info/Livro',
    revId: 'rev_wp_tpl_info_livro',
    summary: 'Caixa de ficha bibliográfica para livros, romances, ensaios e obras literárias',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox livro
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Obra literária}}}
| imagem = {{{capa|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| autor = {{{autor|}}}
| tradutor = {{{tradutor|}}}
| ilustrador = {{{ilustrador|}}}
| gênero = {{{gênero|}}}
| idioma = {{{idioma|}}}
| editora = {{{editora|}}}
| lançamento = {{{lançamento|}}}
| páginas = {{{páginas|}}}
| isbn = {{{isbn|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Livro}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Livro
| nome = Dom Casmurro
| autor = Machado de Assis
| gênero = Romance realista
| idioma = Português
| lançamento = 1899
| páginas = 256
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Filme',
    title: 'Predefinição:Info/Filme',
    revId: 'rev_wp_tpl_info_filme',
    summary: 'Caixa de ficha técnica cinematográfica para filmes e documentários',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox filme
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Filme}}}
| imagem = {{{pôster|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| direção = {{{direção|}}}
| roteiro = {{{roteiro|}}}
| elenco = {{{elenco|}}}
| gênero = {{{gênero|}}}
| país = {{{país|}}}
| idioma = {{{idioma|}}}
| duração = {{{duração|}}}
| lançamento = {{{lançamento|}}}
| distribuidora = {{{distribuidora|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Filme}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Filme
| nome = O Auto da Compadecida
| direção = Guel Arraes
| gênero = Comédia dramática
| país = Brasil
| idioma = Português
| duração = 104 min
| lançamento = 2000
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Álbum',
    title: 'Predefinição:Info/Álbum',
    revId: 'rev_wp_tpl_info_album',
    summary: 'Ficha discográfica para álbuns musicais, EPs e coletâneas',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox álbum
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Álbum de estúdio}}}
| imagem = {{{capa|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| artista = {{{artista|}}}
| tipo = {{{tipo|}}}
| lançamento = {{{lançamento|}}}
| gênero = {{{gênero|}}}
| duração = {{{duração|}}}
| gravadora = {{{gravadora|}}}
| produtor = {{{produtor|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Álbum}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Álbum
| nome = Clube da Esquina
| artista = Milton Nascimento & Lô Borges
| tipo = Álbum de estúdio
| lançamento = 1972
| gênero = MPB, rock progressivo
| gravadora = Odeon
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Jogo',
    title: 'Predefinição:Info/Jogo',
    revId: 'rev_wp_tpl_info_jogo',
    summary: 'Ficha técnica para jogos eletrônicos e videogames',
    extraCategories: ['Predefinições de infobox', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox jogo
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{série|Jogo eletrônico}}}
| imagem = {{{capa|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| publicadora = {{{publicadora|}}}
| diretor = {{{diretor|}}}
| série = {{{série|}}}
| plataforma = {{{plataforma|}}}
| lançamento = {{{lançamento|}}}
| gênero = {{{gênero|}}}
| modos = {{{modos|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Jogo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Jogo
| nome = Jogo Exemplo
| desenvolvedor = Estúdio Independente
| plataforma = PC, Web
| lançamento = 2026
| gênero = Aventura / Estratégia
| modos = Um jogador
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Taxonomia',
    title: 'Predefinição:Info/Taxonomia',
    revId: 'rev_wp_tpl_info_taxonomia',
    summary: 'Caixa de classificação biológica (Reino, Filo, Classe, Ordem, Família, Gênero, Espécie)',
    extraCategories: ['Predefinições de infobox', 'Ciências Biológicas'],
    content: `<includeonly>{{Infobox taxonomia
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{nome_binomial|Classificação científica}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| reino = {{{reino|}}}
| filo = {{{filo|}}}
| classe = {{{classe|}}}
| ordem = {{{ordem|}}}
| família = {{{família|}}}
| gênero = {{{gênero|}}}
| espécie = {{{espécie|}}}
| nome_binomial = {{{nome_binomial|}}}
| estado_conservação = {{{estado_conservação|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Taxonomia}}\` / \`{{Taxocaixa}}\` da Wikipédia para artigos de zoologia e botânica.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Taxonomia
| nome = Onça-pintada
| reino = Animalia
| filo = Chordata
| classe = Mammalia
| ordem = Carnivora
| família = Felidae
| gênero = Panthera
| espécie = P. onca
| nome_binomial = Panthera onca
| estado_conservação = Quase ameaçada (NT)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Evento',
    title: 'Predefinição:Info/Evento',
    revId: 'rev_wp_tpl_info_evento',
    summary: 'Ficha resumida para acontecimentos históricos, conferências e eventos públicos',
    extraCategories: ['Predefinições de infobox', 'História'],
    content: `<includeonly>{{Infobox evento
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Evento}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| data = {{{data|}}}
| local = {{{local|}}}
| tipo = {{{tipo|}}}
| participantes = {{{participantes|}}}
| resultado = {{{resultado|}}}
| consequências = {{{consequências|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Evento}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Evento
| nome = Conferência de Software Livre
| data = 2026
| local = São Paulo, Brasil
| tipo = Congresso técnico
| participantes = Comunidade aberta
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Elemento_químico',
    title: 'Predefinição:Info/Elemento químico',
    revId: 'rev_wp_tpl_info_elemento',
    summary: 'Ficha técnica da tabela periódica para elementos químicos',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox elemento químico
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{símbolo|Elemento químico}}}
| símbolo = {{{símbolo|}}}
| número_atômico = {{{número_atômico|}}}
| massa_atômica = {{{massa_atômica|}}}
| série_química = {{{série_química|}}}
| grupo = {{{grupo|}}}
| período = {{{período|}}}
| estado_matéria = {{{estado_matéria|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Elemento químico}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Elemento_químico
| nome = Carbono
| símbolo = C
| número_atômico = 6
| massa_atômica = 12,011 u
| série_química = Não metal
| grupo = 14
| período = 2
| estado_matéria = Sólido
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },

  // =========================================================================
  // 7. CITAÇÕES E IDENTIFICADORES ADICIONAIS
  // =========================================================================
  {
    slug: 'Predefinição:Referências',
    title: 'Predefinição:Referências',
    revId: 'rev_wp_tpl_referencias',
    summary: 'Insere automaticamente a seção formatada de notas de rodapé (<references />)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><references /></includeonly><noinclude>
Equivalente à \`{{Referências}}\` / \`{{Reflist}}\` da Wikipédia para renderizar todas as notas \`<ref>...</ref>\` do artigo.

== Uso ==
<syntaxhighlight lang="text">
== Referências ==
{{Referências}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_lei',
    title: 'Predefinição:Citar lei',
    revId: 'rev_wp_tpl_citar_lei',
    summary: 'Formata referências jurídicas de leis, decretos, constituições e normas regulatórias',
    extraCategories: ['Predefinições de citação', 'Direito Digital'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{jurisdição|}}}|{{{jurisdição}}}. |}}{{#if:{{{url|}}}|[{{{url}}} '''{{{lei|{{{título|Lei}}}}}}''']|'''{{{lei|{{{título|Lei}}}}}}'''}}{{#if:{{{data|}}}|, de {{{data}}}|}}{{#if:{{{ementa|}}}|. ''{{{ementa}}}''|}}{{#if:{{{diário_oficial|}}}|. {{{diário_oficial}}}|}}{{#if:{{{acessodata|}}}|. Consultado em {{{acessodata}}}|}}.</span></includeonly><noinclude>
Formata citações de normas jurídicas como LGPD, Marco Civil da Internet e resoluções regulatórias.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_lei|jurisdição=Brasil|lei=Lei nº 13.709 (LGPD)|data=14 de agosto de 2018|ementa=Lei Geral de Proteção de Dados Pessoais|url=https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_comunicado',
    title: 'Predefinição:Citar comunicado',
    revId: 'rev_wp_tpl_citar_comunicado',
    summary: 'Formata referências a comunicados oficiais de imprensa e notas públicas',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{publicado|}}}|{{{publicado}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|Comunicado à imprensa}}}]»|«{{{título|Comunicado à imprensa}}}»}} (Nota oficial){{#if:{{{data|}}}|, {{{data}}}|}}{{#if:{{{acessodata|}}}|. Consultado em {{{acessodata}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar comunicado de imprensa}}\` / \`{{Cite press release}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_comunicado|publicado=Assessoria|título=Lançamento da versão estável|data=27 de novembro de 2026|url=https://exemplo.com/nota}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_mapa',
    title: 'Predefinição:Citar mapa',
    revId: 'rev_wp_tpl_citar_mapa',
    summary: 'Formata citações de mapas, cartas topográficas e atlas geográficos',
    extraCategories: ['Predefinições de citação', 'Geografia'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|Mapa}}}]''|''{{{título|Mapa}}}''}} [mapa]{{#if:{{{escala|}}}|, escala {{{escala}}}|}}{{#if:{{{editora|}}}|. {{{editora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar mapa}}\` / \`{{Cite map}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_mapa|autor=IBGE|título=Mapa Político do Brasil|escala=1:5 000 000|ano=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_jogo',
    title: 'Predefinição:Citar jogo',
    revId: 'rev_wp_tpl_citar_jogo',
    summary: 'Formata citações diretas de obras e jogos eletrônicos como fonte primária',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{desenvolvedora|}}}|{{{desenvolvedora}}}. |}}''{{{título|Jogo eletrônico}}}''{{#if:{{{plataforma|}}}| ({{{plataforma}}})|}}{{#if:{{{publicadora|}}}|. {{{publicadora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{cena|}}}|. Cena/nível: {{{cena}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar jogo eletrônico}}\` / \`{{Cite video game}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_jogo|desenvolvedora=Estúdio|título=Título do Jogo|plataforma=PC|ano=2026|cena=Capítulo 1}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:ISBN',
    title: 'Predefinição:ISBN',
    revId: 'rev_wp_tpl_isbn',
    summary: 'Formata identificador bibliográfico padrão ISBN com link de consulta',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">ISBN [https://isbnsearch.org/isbn/{{{1|978-85-00000-00-0}}} {{{1|978-85-00000-00-0}}}]</span></includeonly><noinclude>
Equivalente à \`{{ISBN}}\` da Wikipédia para referências de livros.

== Uso ==
<syntaxhighlight lang="text">
{{ISBN|978-85-359-0277-8}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:DOI',
    title: 'Predefinição:DOI',
    revId: 'rev_wp_tpl_doi',
    summary: 'Formata identificador acadêmico DOI como ligação direta para doi.org',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">doi:[https://doi.org/{{{1|10.1000/182}}} {{{1|10.1000/182}}}]</span></includeonly><noinclude>
Equivalente à \`{{DOI}}\` da Wikipédia para artigos científicos.

== Uso ==
<syntaxhighlight lang="text">
{{DOI|10.1000/182}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wayback',
    title: 'Predefinição:Wayback',
    revId: 'rev_wp_tpl_wayback',
    summary: 'Cria ligação para cópia arquivada no Internet Archive (Wayback Machine)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">[https://web.archive.org/web/{{{data|{{{2|*}}}}}}/{{{url|{{{1|https://exemplo.com}}}}}} Cópia arquivada]{{#if:{{{título|}}}| de ''{{{título}}}''|}} no Wayback Machine</span></includeonly><noinclude>
Equivalente à \`{{Wayback}}\` da Wikipédia para preservar referências contra links quebrados.

== Uso ==
<syntaxhighlight lang="text">
{{Wayback|url=https://exemplo.com/artigo|data=20261127000000|título=Artigo Original}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Carece_de_página',
    title: 'Predefinição:Carece de página',
    revId: 'rev_wp_tpl_carece_pagina',
    summary: 'Marcação sobrescrita [carece de página] solicitando o número da página em citação de livro',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="Especifique o número da página exata desta referência">[<span class="underline decoration-dotted">carece de página</span>]</sup>[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{Carece de página}}\` / \`{{Page needed}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Segundo o autor, o sistema foi publicado em 1995.<ref>{{Citar_livro|autor=Autor|título=Livro|ano=2020}}</ref>{{Carece_de_página}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fonte_primária',
    title: 'Predefinição:Fonte primária',
    revId: 'rev_wp_tpl_fonte_primaria_inline',
    summary: 'Marcação inline [fonte primária] indicando necessidade de fonte secundária independente',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="Esta informação baseia-se em fonte primária e carece de fonte secundária independente">[<span class="underline decoration-dotted">fonte primária</span>]</sup>[[Categoria:Artigos com fontes primárias]]</includeonly><noinclude>
Equivalente à \`{{Fonte primária}}\` / \`{{Primary source inline}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A empresa afirma ser líder de mercado.{{Fonte_primária}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 8. MAIS HATNOTES, AVISOS E MANUTENÇÃO EDITORIAL
  // =========================================================================
  {
    slug: 'Predefinição:Redireciona_aqui',
    title: 'Predefinição:Redireciona aqui',
    revId: 'rev_wp_tpl_redireciona_aqui',
    summary: 'Nota de topo explicando que outro termo redireciona para o artigo atual',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ "{{{1|Termo}}}" redireciona para este artigo. {{#if:{{{2|}}}|Para outros significados, veja [[{{{2}}}]].|Para outros significados, veja [[{{{1|Termo}}}_(desambiguação)]].}}</div></includeonly><noinclude>
Equivalente à \`{{Redireciona aqui}}\` / \`{{Redirect}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Redireciona_aqui|LGPD|LGPD (desambiguação)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Homônimos',
    title: 'Predefinição:Homônimos',
    revId: 'rev_wp_tpl_homonimos',
    summary: 'Nota de topo apontando para outros termos homônimos ou artigos com o mesmo nome',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-700 dark:text-gray-300">↳ '''Nota:''' Se procura por outros significados de '''{{{1|{{PAGENAME}}}}}''', consulte [[{{{2|{{{1|{{PAGENAME}}}}}_(desambiguação)}}}]].</div></includeonly><noinclude>
Equivalente à \`{{Homônimos}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Homônimos|Wiki|Wiki (desambiguação)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Nota_histórica',
    title: 'Predefinição:Nota histórica',
    revId: 'rev_wp_tpl_nota_historica',
    summary: 'Banner discreto contextualizando terminologia ou contexto histórico preservado',
    extraCategories: ['Predefinições de navegação', 'História'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-stone-300 dark:border-stone-700 border-l-4 border-l-stone-500 bg-stone-50/90 dark:bg-stone-900/50 text-xs text-stone-800 dark:text-stone-200 flex items-start gap-2.5"><span class="text-base leading-none shrink-0">🏛️</span><div><span class="font-semibold">Contexto histórico:</span> {{{1|Este artigo descreve conceitos, nomenclaturas ou eventos dentro de seu contexto histórico original.}}}</div></div></includeonly><noinclude>
Útil para artigos históricos com nomes antigos de países, instituições ou leis revogadas.

== Uso ==
<syntaxhighlight lang="text">
{{Nota_histórica|Esta seção descreve a legislação vigente antes de 2018.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Poucas_referências',
    title: 'Predefinição:Poucas referências',
    revId: 'rev_wp_tpl_poucas_refs',
    summary: 'Banner indicando que o artigo já possui algumas fontes, mas precisa de referências adicionais',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">📑</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo precisa de fontes adicionais para verificação{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Embora possua algumas referências, diversas seções ainda carecem de citações fiáveis e independentes.</div></div></div>[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{Mais fontes}}\` / \`{{More citations needed}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Poucas_referências|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fontes_primárias',
    title: 'Predefinição:Fontes primárias',
    revId: 'rev_wp_tpl_fontes_primarias',
    summary: 'Alerta que o artigo depende excessivamente de fontes primárias e precisa de análise independente',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de citação'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">📄</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo depende excessivamente de fontes primárias{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Adicione referências secundárias confiáveis e independentes para consolidar a verificabilidade e imparcialidade do verbete.</div></div></div>[[Categoria:Artigos com fontes primárias]]</includeonly><noinclude>
Equivalente à \`{{Fontes primárias}}\` / \`{{Primary sources}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Fontes_primárias|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Autobiografia',
    title: 'Predefinição:Autobiografia',
    revId: 'rev_wp_tpl_autobiografia',
    summary: 'Aviso para páginas biográficas possivelmente redigidas pelo próprio biografado',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-orange-300 dark:border-orange-800 border-l-[6px] border-l-orange-500 bg-orange-50/80 dark:bg-orange-950/30 text-xs text-orange-950 dark:text-orange-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">🪪</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo parece ser uma autobiografia ou conter autopromoção{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Revise o texto para assegurar ponto de vista neutro, notoriedade enciclopédica e fontes externas independentes.</div></div></div>[[Categoria:Artigos com possível conflito de interesses]]</includeonly><noinclude>
Equivalente à \`{{Autobiografia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Autobiografia|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Estilo_inadequado',
    title: 'Predefinição:Estilo inadequado',
    revId: 'rev_wp_tpl_estilo',
    summary: 'Sinaliza que a redação utiliza tom coloquial, opinativo ou ensaístico fora do padrão enciclopédico',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">✍️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">A redação deste artigo não segue o estilo enciclopédico{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Reescreva trechos coloquiais, opinativos ou em primeira pessoa adotando linguagem objetiva e impessoal.</div></div></div>[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Estilo de texto}}\` / \`{{Tone}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Estilo_inadequado|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Falta_de_contexto',
    title: 'Predefinição:Falta de contexto',
    revId: 'rev_wp_tpl_falta_contexto',
    summary: 'Banner para artigos que iniciam sem definição clara do assunto ou público-alvo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">🧭</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Este artigo carece de contexto introdutório{{#if:{{{data|{{{1|}}}}}}| <span class="font-normal text-[11px] opacity-80">({{{data|{{{1}}}}}})</span>|}}.</div><div class="mt-0.5 leading-relaxed">Adicione um parágrafo inicial que defina claramente o tema, sua área de conhecimento e relevância para leitores não especialistas.</div></div></div>[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Contexto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Falta_de_contexto|data=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_incompleta',
    title: 'Predefinição:Lista incompleta',
    revId: 'rev_wp_tpl_lista_incompleta',
    summary: 'Aviso discreto de que uma lista temática está incompleta e aberta a adições',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-2.5 rounded border border-sky-200 dark:border-sky-800 border-l-4 border-l-sky-500 bg-sky-50/70 dark:bg-sky-950/25 text-xs text-sky-950 dark:text-sky-200 flex items-center gap-2.5"><span class="text-base leading-none shrink-0">📋</span><div>Esta é uma '''lista incompleta'''{{#if:{{{tema|{{{1|}}}}}}| sobre '''{{{tema|{{{1}}}}}}'''|}}. Você pode ajudar ampliando-a com itens referenciados.</div></div>[[Categoria:Seções para expandir]]</includeonly><noinclude>
Equivalente à \`{{Lista incompleta}}\` / \`{{Incomplete list}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Lista_incompleta|tema=ferramentas compatíveis}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desatualizado',
    title: 'Predefinição:Desatualizado',
    revId: 'rev_wp_tpl_desatualizado_inline',
    summary: 'Marcação inline [desatualizado] ao lado de estatísticas ou dados antigos',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[11px] text-amber-700 dark:text-amber-400 italic select-none" title="Informação possivelmente desatualizada{{#if:{{{desde|{{{1|}}}}}}| (dados de {{{desde|{{{1}}}}}})|}}">[<span class="underline decoration-dotted">desatualizado</span>]</sup>[[Categoria:Artigos desatualizados]]</includeonly><noinclude>
Marcação inline discreta para dados específicos que mudaram ao longo do tempo.

== Uso ==
<syntaxhighlight lang="text">
A população estimada era de 10 milhões de habitantes.{{Desatualizado|desde=2010}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Futuro',
    title: 'Predefinição:Futuro',
    revId: 'rev_wp_tpl_futuro',
    summary: 'Banner para projetos, obras ou eventos planejados para o futuro sujeitos a alterações',
    extraCategories: ['Predefinições de manutenção', 'Eventos atuais'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-sky-300 dark:border-sky-800 border-l-[6px] border-l-sky-600 bg-sky-50/80 dark:bg-sky-950/30 text-xs text-sky-950 dark:text-sky-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">🗓️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Evento ou lançamento futuro</div><div class="mt-0.5 leading-relaxed">Este artigo aborda {{#if:{{{assunto|{{{1|}}}}}}|'''{{{assunto|{{{1}}}}}}'''|um projeto ou evento previsto para o futuro}}. Datas e especificações podem ser alteradas até sua concretização.</div></div></div>[[Categoria:Eventos atuais]]</includeonly><noinclude>
Equivalente à \`{{Evento futuro}}\` / \`{{Future}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Futuro|assunto=Missão espacial programada}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ficção',
    title: 'Predefinição:Ficção',
    revId: 'rev_wp_tpl_ficcao',
    summary: 'Alerta que o artigo descreve obra de ficção como se fosse realidade (perspectiva intra-universo)',
    extraCategories: ['Predefinições de manutenção', 'Cultura e Artes'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">🎭</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Perspectiva ficcional</div><div class="mt-0.5 leading-relaxed">Este artigo descreve um elemento de ficção como se fosse um fato real. Reescreva a partir da perspectiva do mundo real (autoria, publicação e recepção crítica).</div></div></div>[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Ficção}}\` / \`{{In-universe}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ficção}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Prosa',
    title: 'Predefinição:Prosa',
    revId: 'rev_wp_tpl_prosa',
    summary: 'Sugere converter uma seção em tópicos ou lista longa para texto dissertativo em prosa',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">📝</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Converter lista em prosa{{#if:{{{seção|{{{1|}}}}}}| ({{{seção|{{{1}}}}}})|}}</div><div class="mt-0.5 leading-relaxed">Esta seção contém uma lista extensa de tópicos que seria mais bem compreendida como texto enciclopédico contínuo.</div></div></div>[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Prosa}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Prosa|seção=Curiosidades}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Dividir',
    title: 'Predefinição:Dividir',
    revId: 'rev_wp_tpl_dividir',
    summary: 'Propõe dividir um artigo muito extenso em subartigos especializados',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-purple-300 dark:border-purple-800 border-l-[6px] border-l-purple-600 bg-purple-50/75 dark:bg-purple-950/30 text-xs text-purple-950 dark:text-purple-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">✂️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Proposta de divisão de artigo</div><div class="mt-0.5 leading-relaxed">Sugere-se dividir este artigo{{#if:{{{1|}}}| separando conteúdo para [[{{{1}}}]]| em artigos menores e especializados}}. Participe do consenso na página de discussão.</div></div></div>[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Dividir}}\` / \`{{Split}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Dividir|História_do_Projeto}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Dicionário',
    title: 'Predefinição:Dicionário',
    revId: 'rev_wp_tpl_dicionario',
    summary: 'Sinaliza que o conteúdo atual se limita a uma definição dicionarizada e precisa de expansão enciclopédica',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">📖</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Conteúdo em formato de dicionário</div><div class="mt-0.5 leading-relaxed">Uma enciclopédia vai além da definição lexical de um termo. Amplie com história, contexto, aplicações e fontes secundárias.</div></div></div>[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Dicionário}}\` / \`{{Mover para o Wikcionário}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Dicionário}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 9. FORMATAÇÃO, DATAS, MOEDAS E TIPOGRAFIA EXTRA
  // =========================================================================
  {
    slug: 'Predefinição:Pequeno',
    title: 'Predefinição:Pequeno',
    revId: 'rev_wp_tpl_pequeno',
    summary: 'Exibe trecho de texto em tamanho reduzido para notas e legendas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs">{{{1|Texto em tamanho reduzido}}}</span></includeonly><noinclude>
Equivalente à \`{{Pequeno}}\` / \`{{Small}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Pequeno|Nota explicativa compacta}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Grande',
    title: 'Predefinição:Grande',
    revId: 'rev_wp_tpl_grande',
    summary: 'Exibe trecho de texto em tamanho ligeiramente ampliado',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-base font-medium">{{{1|Texto ampliado}}}</span></includeonly><noinclude>
Equivalente à \`{{Grande}}\` / \`{{Large}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Grande|Destaque tipográfico}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sublinhado',
    title: 'Predefinição:Sublinhado',
    revId: 'rev_wp_tpl_sublinhado',
    summary: 'Sublinha um trecho de texto de forma legível',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="underline decoration-gray-500 dark:decoration-gray-400 underline-offset-2">{{{1|Texto sublinhado}}}</span></includeonly><noinclude>
Equivalente à \`{{Sublinhado}}\` / \`{{Underline}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sublinhado|Termo destacado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_quebra',
    title: 'Predefinição:Sem quebra',
    revId: 'rev_wp_tpl_nowrap',
    summary: 'Impede que palavras, datas ou fórmulas curtas quebrem entre duas linhas (Nowrap)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="whitespace-nowrap">{{{1|texto sem quebra}}}</span></includeonly><noinclude>
Equivalente à \`{{Nowrap}}\` / \`{{Sem quebra}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_quebra|Art. 15 da Lei nº 12.965/2014}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Data',
    title: 'Predefinição:Data',
    revId: 'rev_wp_tpl_data',
    summary: 'Formata datas enciclopédicas no padrão lusófono (dia de mês de ano)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="whitespace-nowrap">{{{1|27}}} de {{#switch:{{{2|11}}}|1|01|jan|janeiro=janeiro|2|02|fev|fevereiro=fevereiro|3|03|mar|março=março|4|04|abr|abril=abril|5|05|mai|maio=maio|6|06|jun|junho=junho|7|07|jul|julho=julho|8|08|ago|agosto=agosto|9|09|set|setembro=setembro|10|out|outubro=outubro|11|nov|novembro=novembro|12|dez|dezembro=dezembro|#default={{{2|novembro}}}}} de {{{3|2026}}}</span></includeonly><noinclude>
Equivalente à \`{{Data}}\` / \`{{Dt}}\` da Wikipédia lusófona para datas consistentes.

== Uso ==
<syntaxhighlight lang="text">
{{Data|27|11|2026}}
{{Data|14|agosto|2018}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Data_de_nascimento',
    title: 'Predefinição:Data de nascimento',
    revId: 'rev_wp_tpl_data_nascimento',
    summary: 'Exibe data de nascimento formatada acompanhada da idade calculada',
    extraCategories: ['Predefinições de formatação', 'Biografias'],
    content: `<includeonly><span class="whitespace-nowrap">{{{3|10}}} de {{#switch:{{{2|12}}}|1|01=janeiro|2|02=fevereiro|3|03=março|4|04=abril|5|05=maio|6|06=junho|7|07=julho|8|08=agosto|9|09=setembro|10=outubro|11=novembro|12=dezembro|#default={{{2|dezembro}}}}} de {{{1|1990}}} ({{#expr:{{CURRENTYEAR}}-{{{1|1990}}}}}&nbsp;anos)</span></includeonly><noinclude>
Equivalente à \`{{Dni}}\` / \`{{Data de nascimento}}\` da Wikipédia (ordem: ano | mês | dia).

== Uso ==
<syntaxhighlight lang="text">
{{Data_de_nascimento|1995|05|18}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Moeda',
    title: 'Predefinição:Moeda',
    revId: 'rev_wp_tpl_moeda',
    summary: 'Formata valores monetários acompanhados de símbolo ou código ISO (BRL, USD, EUR)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="whitespace-nowrap font-normal">{{#switch:{{{2|BRL}}}|BRL|R$=R$&nbsp;|USD|US$=US$&nbsp;|EUR|€=€&nbsp;|GBP|£=£&nbsp;|JPY|¥=¥&nbsp;|#default={{{2|BRL}}}&nbsp;}}{{{1|1.000,00}}}</span></includeonly><noinclude>
Equivalente à \`{{Moeda}}\` / \`{{Currency}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Moeda|1.500,00|BRL}}
{{Moeda|250 milhões|USD}}
{{Moeda|99,90|EUR}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bandeira',
    title: 'Predefinição:Bandeira',
    revId: 'rev_wp_tpl_bandeira',
    summary: 'Exibe ícone de bandeira acompanhado do nome do país ou região com link wiki',
    extraCategories: ['Predefinições de formatação', 'Geografia'],
    content: `<includeonly><span class="inline-flex items-center gap-1 whitespace-nowrap">{{#switch:{{{1|Brasil}}}|BR|BRA|Brasil=🇧🇷 [[Brasil]]|PT|PRT|Portugal=🇵🇹 [[Portugal]]|US|USA|EUA|Estados Unidos=🇺🇸 [[Estados Unidos]]|AR|ARG|Argentina=🇦🇷 [[Argentina]]|DE|DEU|Alemanha=🇩🇪 [[Alemanha]]|FR|FRA|França=🇫🇷 [[França]]|GB|GBR|UK|Reino Unido=🇬🇧 [[Reino Unido]]|JP|JPN|Japão=🇯🇵 [[Japão]]|ES|ESP|Espanha=🇪🇸 [[Espanha]]|IT|ITA|Itália=🇮🇹 [[Itália]]|CA|CAN|Canadá=🇨🇦 [[Canadá]]|AO|AGO|Angola=🇦🇴 [[Angola]]|MZ|MOZ|Moçambique=🇲🇿 [[Moçambique]]|#default=🏳️ [[{{{1|País}}}]]}}</span></includeonly><noinclude>
Equivalente à \`{{Bandeira}}\` / \`{{BRA}}\` / \`{{Flag}}\` da Wikipédia para tabelas esportivas, geográficas e listas.

== Uso ==
<syntaxhighlight lang="text">
{{Bandeira|Brasil}} · {{Bandeira|Portugal}} · {{Bandeira|Japão}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tooltip',
    title: 'Predefinição:Tooltip',
    revId: 'rev_wp_tpl_tooltip',
    summary: 'Adiciona explicação flutuante ao passar o cursor sobre um termo técnico',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><abbr class="underline decoration-dotted cursor-help" title="{{{2|Explicação adicional}}}">{{{1|Termo}}}</abbr></includeonly><noinclude>
Equivalente à \`{{Tooltip}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tooltip|LGPD|Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Abreviatura',
    title: 'Predefinição:Abreviatura',
    revId: 'rev_wp_tpl_abreviatura',
    summary: 'Formata siglas e abreviações com significado completo no atributo title (<abbr>)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><abbr class="underline decoration-dotted cursor-help font-medium" title="{{{2|Significado completo}}}">{{{1|SIGLA}}}</abbr></includeonly><noinclude>
Equivalente à \`{{Abreviatura}}\` / \`{{Abbr}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Abreviatura|API|Application Programming Interface}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Âncora',
    title: 'Predefinição:Âncora',
    revId: 'rev_wp_tpl_ancora',
    summary: 'Cria uma âncora HTML invisível para links internos diretos (#identificador)',
    extraCategories: ['Predefinições de formatação', 'Predefinições de navegação'],
    content: `<includeonly><span id="{{{1|ancora}}}" class="sr-only"></span></includeonly><noinclude>
Equivalente à \`{{Âncora}}\` / \`{{Anchor}}\` da Wikipédia para apontar links para parágrafos ou linhas de tabela específicas.

== Uso ==
<syntaxhighlight lang="text">
{{Âncora|tabela-comparativa}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Centrar',
    title: 'Predefinição:Centrar',
    revId: 'rev_wp_tpl_centrar',
    summary: 'Centraliza horizontalmente blocos de texto, fórmulas ou legendas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-2 text-center">{{{1|Texto centralizado}}}</div></includeonly><noinclude>
Equivalente à \`{{Centrar}}\` / \`{{Center}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Centrar|'''Texto centralizado na página'''}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },

  // =========================================================================
  // 10. COMUNIDADE, VOTAÇÃO E RECONHECIMENTO
  // =========================================================================
  {
    slug: 'Predefinição:Apoio',
    title: 'Predefinição:Apoio',
    revId: 'rev_wp_tpl_apoio',
    summary: 'Selo verde "Apoio" para votações, consultas comunitárias e pedidos de estatuto',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">👍 Apoio</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Apoio}}\` / \`{{Support}}\` das votações da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Apoio|Proposta bem fundamentada e alinhada às políticas.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Contra',
    title: 'Predefinição:Contra',
    revId: 'rev_wp_tpl_contra',
    summary: 'Selo vermelho "Contra" para votações e deliberações comunitárias',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800 font-bold text-[11px]">👎 Contra</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Contra}}\` / \`{{Oppose}}\` das votações da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Contra|Carece de maior discussão prévia.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Abstenção',
    title: 'Predefinição:Abstenção',
    revId: 'rev_wp_tpl_abstencao',
    summary: 'Selo neutro "Abstenção" para votações e decisões colegiadas',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 font-bold text-[11px]">➖ Abstenção</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Abstenção}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Abstenção|Sem posição formada no momento.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pergunta',
    title: 'Predefinição:Pergunta',
    revId: 'rev_wp_tpl_pergunta',
    summary: 'Destaca uma pergunta direta ao proponente em páginas de discussão e consultas',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800 font-bold text-[11px]">❓ Pergunta</span>{{#if:{{{1|}}}|: {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Pergunta}}\` / \`{{Question}}\` usada em debates da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Pergunta|Como esta regra interage com páginas semi-protegidas?}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sugestão',
    title: 'Predefinição:Sugestão',
    revId: 'rev_wp_tpl_sugestao',
    summary: 'Sinaliza uma sugestão construtiva em páginas de discussão e revisões',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 font-bold text-[11px]">💡 Sugestão</span>{{#if:{{{1|}}}|: {{{1}}}|}}</includeonly><noinclude>
Destaca propostas alternativas em discussões colaborativas.

== Uso ==
<syntaxhighlight lang="text">
* {{Sugestão|Poderíamos unificar as duas tabelas na seção de comparação.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Resolvido',
    title: 'Predefinição:Resolvido',
    revId: 'rev_wp_tpl_resolvido',
    summary: 'Banner compacto indicando que uma discussão ou pedido foi concluído com sucesso',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 px-3 py-2 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200 flex items-center gap-2"><span class="font-bold">✔ Resolvido:</span><span>{{{1|Esta solicitação foi atendida e encerrada.}}}</span></div></includeonly><noinclude>
Equivalente à \`{{Resolvido}}\` / \`{{Resolved}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Resolvido|As referências solicitadas foram adicionadas ao artigo.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_análise',
    title: 'Predefinição:Em análise',
    revId: 'rev_wp_tpl_em_analise',
    summary: 'Selo âmbar "Em análise" para pedidos administrativos ou revisões pendentes',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold text-[11px]">🔎 Em análise</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Indica que um pedido ou denúncia está sendo avaliado pela equipe administrativa ou ArbCom.

== Uso ==
<syntaxhighlight lang="text">
{{Em_análise|Verificação de evidências em curso.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Estrela',
    title: 'Predefinição:Estrela',
    revId: 'rev_wp_tpl_estrela',
    summary: 'WikiPrêmio / Barnstar concedido a colaboradores em suas páginas de discussão ou usuário',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-3"><span class="text-2xl leading-none shrink-0">🏅</span><div class="min-w-0 flex-1"><div class="font-serif font-bold text-sm text-amber-900 dark:text-amber-200">{{{título|WikiPrêmio de Contribuição}}}</div><div class="mt-1 leading-relaxed">{{{mensagem|{{{1|Em reconhecimento às valiosas contribuições e dedicação à qualidade da enciclopédia!}}}}}}</div>{{#if:{{{de|{{{2|}}}}}}|<div class="mt-1.5 text-[11px] opacity-80">— Concedido por '''{{{de|{{{2}}}}}}'''</div>|}}</div></div></includeonly><noinclude>
Equivalente ao clássico \`{{WikiPrêmio}}\` / \`{{Barnstar}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Estrela|título=WikiPrêmio de Documentação|mensagem=Obrigado por ampliar os manuais e referências!|de=Equipe Editorial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },

  // =========================================================================
  // 8. DIFFS, PROJETOS IRMÃOS E NAVEGAÇÃO AVANÇADA
  // =========================================================================
  {
    slug: 'Predefinição:Diff',
    title: 'Predefinição:Diff',
    revId: 'rev_wp_tpl_diff',
    summary: 'Cria um link direto para a comparação (diff) entre revisões de uma página via Especial:Diff',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly>{{#if:{{{oldid|}}}|[[Especial:Diff/{{{1|Página_principal}}}/{{{oldid}}}/{{{2|}}}|{{{3|{{{rótulo|ver diferença}}}}}}]]|[[Especial:Diff/{{{1|Página_principal}}}/{{{2|}}}|{{{3|{{{rótulo|ver diferença}}}}}}]]}}</includeonly><noinclude>
Equivalente à \`{{Diff}}\` da Wikipédia: gera uma ligação direta para a comparação de revisões de qualquer artigo no WikiWazzimaGiygg.

== Uso ==
<syntaxhighlight lang="text">
{{Diff|CPTM|rev_cptm_1|ver edição inicial da CPTM}}
{{Diff|CPTM|rev_cptm_2|oldid=rev_cptm_1|comparar duas revisões}}
</syntaxhighlight>

== Parâmetros ==
* \`1\`: Nome ou slug do artigo.
* \`2\`: ID da revisão mais recente (diff).
* \`oldid\` *(opcional)*: ID da revisão anterior para comparação exata entre duas versões.
* \`3\` ou \`rótulo\` *(opcional)*: Texto visível do link.

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikiquote',
    title: 'Predefinição:Wikiquote',
    revId: 'rev_wp_tpl_wikiquote',
    summary: 'Caixa lateral com ligação para citações relacionadas no Wikiquote',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">💬</span><div>O '''[[Wikiquote]]''' possui citações relacionadas a '''[https://pt.wikiquote.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikiquote}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikiquote|Machado de Assis}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Commons',
    title: 'Predefinição:Commons',
    revId: 'rev_wp_tpl_commons',
    summary: 'Caixa informativa com ligação para galeria multimídia no Wikimedia Commons',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">🖼️</span><div>O '''Wikimedia Commons''' possui imagens e mídias sobre '''[https://commons.wikimedia.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Commons}}\` / \`{{Commonscat}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Commons|Category:CPTM|CPTM no Wikimedia Commons}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikcionário',
    title: 'Predefinição:Wikcionário',
    revId: 'rev_wp_tpl_wikcionario',
    summary: 'Caixa lateral com ligação para verbetes lexicais no Wikcionário',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">📖</span><div>Procure por '''[https://pt.wiktionary.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]''' no '''Wikcionário''', o dicionário livre.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikcionário}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikcionário|ferrovia}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Índice_de_categorias',
    title: 'Predefinição:Índice de categorias',
    revId: 'rev_wp_tpl_indice_categorias',
    summary: 'Barra de atalho para navegar para o explorador de categorias do wiki',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-3 px-3 py-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex flex-wrap items-center justify-between gap-2"><span class="font-semibold text-gray-800 dark:text-gray-200">📚 Índice temático: {{{1|Explore as categorias enciclopédicas}}}</span><span>[[Especial:Categorias|Abrir explorador completo de categorias]] · [[Especial:Todas_as_páginas|Todas as páginas]]</span></div></includeonly><noinclude>
Equivalente ao \`{{Índice de categorias}}\` / \`{{CatTOC}}\` da Wikipédia para páginas de índice e categorias.

== Uso ==
<syntaxhighlight lang="text">
{{Índice_de_categorias|Artigos de Infraestrutura e Transportes}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },

  // =========================================================================
  // 9. INFOBOXES TEMÁTICAS ADICIONAIS (Padrão Info/*)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Transporte_público',
    title: 'Predefinição:Info/Transporte público',
    revId: 'rev_wp_tpl_info_transporte_publico',
    summary: 'Infobox para sistemas metroferroviários, redes de trens urbanos, VLT e corredores de ônibus',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox transporte público
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Sistema de transporte público}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| localidade = {{{localidade|}}}
| operador = {{{operador|}}}
| tipo = {{{tipo|}}}
| inauguração = {{{inauguração|}}}
| extensão = {{{extensão|}}}
| linhas = {{{linhas|}}}
| estações = {{{estações|}}}
| bitola = {{{bitola|}}}
| eletrificação = {{{eletrificação|}}}
| passageiros = {{{passageiros|}}}
| frota = {{{frota|}}}
| tarifa = {{{tarifa|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Transporte público}}\` da Wikipédia lusófona para sistemas de metrô, trem metropolitano e BRT.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Transporte_público
| nome = CPTM
| localidade = Região Metropolitana de São Paulo
| operador = Governo do Estado de São Paulo
| inauguração = 28 de maio de 1992
| linhas = 7
| estações = 96
| bitola = 1 600 mm
| eletrificação = 3 000 V CC
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Estação',
    title: 'Predefinição:Info/Estação',
    revId: 'rev_wp_tpl_info_estacao',
    summary: 'Ficha técnica para estações ferroviárias, metroviárias e terminais rodoviários',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox estação
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Estação de transporte}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localidade = {{{localidade|}}}
| operador = {{{operador|}}}
| linha = {{{linha|}}}
| conexões = {{{conexões|}}}
| inauguração = {{{inauguração|}}}
| tipo = {{{tipo|}}}
| coordenadas = {{{coordenadas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Estação}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Estação
| nome = Estação da Luz
| localidade = [[São Paulo]], SP
| operador = CPTM / Metrô de São Paulo
| linha = Linhas 1, 4, 7, 10, 11 e 13
| inauguração = 16 de fevereiro de 1867
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Rodovia',
    title: 'Predefinição:Info/Rodovia',
    revId: 'rev_wp_tpl_info_rodovia',
    summary: 'Caixa de ficha técnica para rodovias federais, estaduais e autoestradas',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox rodovia
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Rodovia}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| extensão = {{{extensão|}}}
| inauguração = {{{inauguração|}}}
| início = {{{início|}}}
| fim = {{{fim|}}}
| cidades = {{{cidades|}}}
| operador = {{{concessionária|{{{operador|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Rodovia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Rodovia
| nome = Rodovia Presidente Dutra (BR-116)
| país = Brasil
| extensão = 402 km
| início = Rio de Janeiro
| fim = São Paulo
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Software',
    title: 'Predefinição:Info/Software',
    revId: 'rev_wp_tpl_info_software',
    summary: 'Ficha técnica para programas de computador, aplicativos, frameworks e sistemas operacionais',
    extraCategories: ['Predefinições de infobox', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox software
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Software}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| lançamento = {{{lançamento|}}}
| versão = {{{versão|}}}
| linguagem = {{{linguagem|}}}
| plataforma = {{{plataforma|}}}
| gênero = {{{gênero|}}}
| licença = {{{licença|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Software}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Software
| nome = MediaWiki
| desenvolvedor = Fundação Wikimedia
| lançamento = 25 de janeiro de 2002
| linguagem = PHP
| licença = GPLv2+
| site = https://www.mediawiki.org
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Universidade',
    title: 'Predefinição:Info/Universidade',
    revId: 'rev_wp_tpl_info_universidade',
    summary: 'Ficha institucional para universidades, faculdades e institutos de ensino superior',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox universidade
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{lema|Instituição de ensino superior}}}
| imagem = {{{brasão|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| fundação = {{{fundação|}}}
| reitor = {{{reitor|}}}
| localização = {{{localização|}}}
| estudantes = {{{estudantes|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Universidade}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Universidade
| nome = Universidade de São Paulo
| tipo = Pública estadual
| fundação = 25 de janeiro de 1934
| localização = São Paulo, Brasil
| estudantes = 98 000
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Série',
    title: 'Predefinição:Info/Série',
    revId: 'rev_wp_tpl_info_serie',
    summary: 'Ficha técnica para séries de televisão, animações e produções de streaming',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox série
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Série de televisão}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| gênero = {{{gênero|}}}
| criador = {{{criador|}}}
| elenco = {{{elenco|}}}
| país = {{{país|}}}
| idioma = {{{idioma|}}}
| temporadas = {{{temporadas|}}}
| episódios = {{{episódios|}}}
| emissora = {{{emissora|}}}
| duração = {{{duração|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Televisão}}\` / \`{{Info/Série}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Série
| nome = Série Exemplo
| gênero = Drama / Ficção científica
| temporadas = 3
| episódios = 30
| emissora = Emissora Nacional
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Clube_de_futebol',
    title: 'Predefinição:Info/Clube de futebol',
    revId: 'rev_wp_tpl_info_clube_futebol',
    summary: 'Ficha esportiva para clubes e associações de futebol',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox clube de futebol
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{alcunha|Clube de futebol}}}
| imagem = {{{escudo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| alcunha = {{{alcunha|}}}
| fundação = {{{fundação|}}}
| estádio = {{{estádio|}}}
| capacidade = {{{capacidade|}}}
| localização = {{{localização|}}}
| treinador = {{{treinador|}}}
| liga = {{{liga|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Clube de futebol}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Clube_de_futebol
| nome = Clube Atlético Exemplo
| alcunha = Tricolor
| fundação = 1910
| estádio = Estádio Municipal
| liga = Campeonato Nacional
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Montanha',
    title: 'Predefinição:Info/Montanha',
    revId: 'rev_wp_tpl_info_montanha',
    summary: 'Ficha geográfica para montanhas, picos, serras e vulcões',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox montanha
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{cordilheira|Montanha}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| altitude = {{{altitude|}}}
| país = {{{país|}}}
| localização = {{{localização|}}}
| cordilheira = {{{cordilheira|}}}
| coordenadas = {{{coordenadas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Montanha}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Montanha
| nome = Pico da Neblina
| altitude = 2 995,3 m
| país = Brasil
| localização = Amazonas
| cordilheira = Serra do Imeri
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Rio',
    title: 'Predefinição:Info/Rio',
    revId: 'rev_wp_tpl_info_rio',
    summary: 'Ficha hidrográfica para rios, bacias e cursos de água',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox rio
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{bacia|Curso de água}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| comprimento = {{{comprimento|}}}
| bacia = {{{bacia|}}}
| nascente = {{{nascente|}}}
| foz = {{{foz|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Rio}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Rio
| nome = Rio Tietê
| país = Brasil
| comprimento = 1 100 km
| nascente = Salesópolis (SP)
| foz = Rio Paraná
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },

  // =========================================================================
  // 10. CITAÇÕES E IDENTIFICADORES BIBLIOGRÁFICOS EXTRAS
  // =========================================================================
  {
    slug: 'Predefinição:Citar_podcast',
    title: 'Predefinição:Citar podcast',
    revId: 'rev_wp_tpl_citar_podcast',
    summary: 'Formata referências a episódios de podcasts e programas de áudio digital',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{anfitrião|{{{autor|}}}}}}|{{{anfitrião|{{{autor}}}}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Episódio de podcast}}}}}}]»|«{{{título|{{{titulo|Episódio de podcast}}}}}}»}}{{#if:{{{podcast|{{{obra|}}}}}}| (Podcast). ''{{{podcast|{{{obra}}}}}}''| (Podcast)}}{{#if:{{{publicado|}}}|. {{{publicado}}}|}}{{#if:{{{data|}}}|, {{{data}}}|}}{{#if:{{{acessodata|}}}|. Consultado em {{{acessodata}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar podcast}}\` / \`{{Cite podcast}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_podcast|anfitrião=Ana Silva|título=História das Ferrovias|podcast=Ciência em Movimento|data=2026|url=https://exemplo.com/ep1}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_relatório',
    title: 'Predefinição:Citar relatório',
    revId: 'rev_wp_tpl_citar_relatorio',
    summary: 'Formata referências de relatórios técnicos, institucionais e balanços anuais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|{{{titulo|Relatório técnico}}}}}}]''|''{{{título|{{{titulo|Relatório técnico}}}}}}''}}{{#if:{{{publicado|{{{instituição|}}}}}}| (Relatório). {{{publicado|{{{instituição}}}}}}| (Relatório)}}{{#if:{{{data|{{{ano|}}}}}}|, {{{data|{{{ano}}}}}}|}}{{#if:{{{páginas|}}}|, p. {{{páginas}}}|}}{{#if:{{{acessodata|}}}|. Consultado em {{{acessodata}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar relatório}}\` / \`{{Cite report}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_relatório|autor=CPTM|título=Relatório Integrado da Administração 2024|publicado=Governo do Estado de São Paulo|ano=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_conferência',
    title: 'Predefinição:Citar conferência',
    revId: 'rev_wp_tpl_citar_conferencia',
    summary: 'Formata citações de anais de congressos, simpósios e palestras acadêmicas',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Artigo em conferência}}}}}}]»|«{{{título|{{{titulo|Artigo em conferência}}}}}}»}}{{#if:{{{conferência|{{{evento|}}}}}}|. In: ''{{{conferência|{{{evento}}}}}}''|}}{{#if:{{{local|}}}|, {{{local}}}|}}{{#if:{{{ano|{{{data|}}}}}}|, {{{ano|{{{data}}}}}}|}}{{#if:{{{páginas|}}}|, p. {{{páginas}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar conferência}}\` / \`{{Cite conference}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_conferência|autor=Souza, L.|título=Sinalização Ferroviária Moderna|conferência=Simpósio Brasileiro de Transportes|local=São Paulo|ano=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:ISSN',
    title: 'Predefinição:ISSN',
    revId: 'rev_wp_tpl_issn',
    summary: 'Cria ligação padronizada para consulta de periódicos pelo código ISSN no Portal ISSN',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">[[ISSN]] [https://portal.issn.org/resource/ISSN/{{{1|0000-0000}}} {{{1|0000-0000}}}]</span></includeonly><noinclude>
Equivalente à \`{{ISSN}}\` da Wikipédia para publicações seriadas.

== Uso ==
<syntaxhighlight lang="text">
{{ISSN|0028-0836}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:ArXiv',
    title: 'Predefinição:ArXiv',
    revId: 'rev_wp_tpl_arxiv',
    summary: 'Formata identificadores de pré-impressões científicas no repositório arXiv',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">[[arXiv]]:[https://arxiv.org/abs/{{{1|2401.00001}}} {{{1|2401.00001}}}]</span></includeonly><noinclude>
Equivalente à \`{{arXiv}}\` da Wikipédia para preprints de física, matemática e ciência da computação.

== Uso ==
<syntaxhighlight lang="text">
{{ArXiv|1706.03762}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:OCLC',
    title: 'Predefinição:OCLC',
    revId: 'rev_wp_tpl_oclc',
    summary: 'Cria ligação padronizada para registros bibliográficos no catálogo WorldCat (OCLC)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">[[OCLC]] [https://www.worldcat.org/oclc/{{{1|1}}} {{{1|1}}}]</span></includeonly><noinclude>
Equivalente à \`{{OCLC}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{OCLC|12345678}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:LCCN',
    title: 'Predefinição:LCCN',
    revId: 'rev_wp_tpl_lccn',
    summary: 'Cria ligação para o número de controle da Biblioteca do Congresso dos EUA (LCCN)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">[[LCCN]] [https://lccn.loc.gov/{{{1|}}} {{{1|}}}]</span></includeonly><noinclude>
Equivalente à \`{{LCCN}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{LCCN|2001023456}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },

  // =========================================================================
  // 11. MANUTENÇÃO E AVISOS EDITORIAIS ADICIONAIS
  // =========================================================================
  {
    slug: 'Predefinição:Sem_notas',
    title: 'Predefinição:Sem notas',
    revId: 'rev_wp_tpl_sem_notas',
    summary: 'Aviso editorial para artigos que possuem bibliografia geral mas não usam notas de rodapé inline',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Este artigo possui fontes, mas não utiliza [[Ajuda:Predefinições|notas de rodapé]] inline.
| texto = Ajude a melhorar a verificabilidade associando cada afirmação à respectiva referência usando \`<ref>...</ref>\`.{{#if:{{{data|}}}| ''({{{data}}})''|}}
}}</includeonly><noinclude>
Equivalente à \`{{Sem notas}}\` / \`{{No footnotes}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_notas|data=novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mais_notas',
    title: 'Predefinição:Mais notas',
    revId: 'rev_wp_tpl_mais_notas',
    summary: 'Aviso para artigos ou seções que precisam de citações adicionais para verificação',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = conteudo
| título = Este artigo ou seção necessita de fontes adicionais para verificação.
| texto = Por favor, contribua acrescentando referências confiáveis às passagens sem citação.{{#if:{{{1|}}}| Seção indicada: '''{{{1}}}'''.|}}
}}</includeonly><noinclude>
Equivalente à \`{{Mais notas}}\` / \`{{Refimprove}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Mais_notas|História recente}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Revisão',
    title: 'Predefinição:Revisão',
    revId: 'rev_wp_tpl_revisao',
    summary: 'Aviso de revisão ortográfica, gramatical e de precisão técnica',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Este artigo precisa passar por uma revisão editorial e ortográfica.
| texto = Verifique a concordância, a formatação wikitexto e a precisão das informações apresentadas.{{#if:{{{1|}}}| Motivo: ''{{{1}}}''.|}}
}}</includeonly><noinclude>
Equivalente à \`{{Revisão}}\` / \`{{Copy edit}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Revisão|Ajustar tempos verbais e ligações internas.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_tradução',
    title: 'Predefinição:Em tradução',
    revId: 'rev_wp_tpl_em_traducao',
    summary: 'Banner indicando que o artigo encontra-se em processo ativo de tradução de outro idioma',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = aviso
| título = Este artigo está atualmente '''em tradução'''{{#if:{{{idioma|{{{1|}}}}}}| a partir do idioma {{{idioma|{{{1}}}}}}|}}.
| texto = A estrutura e o texto podem estar temporariamente incompletos enquanto o colaborador conclui a tradução.
}}</includeonly><noinclude>
Equivalente à \`{{Em tradução}}\` / \`{{Under construction/translation}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Em_tradução|inglês}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Evento_futuro',
    title: 'Predefinição:Evento futuro',
    revId: 'rev_wp_tpl_evento_futuro',
    summary: 'Banner para eventos, lançamentos ou obras agendadas cujo cronograma pode ser alterado',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = noticia
| título = Este artigo aborda um '''evento futuro''' ou projeto planejado.
| texto = Datas, características e especificações podem sofrer alterações conforme novas informações forem divulgadas.{{#if:{{{1|}}}| Previsão: {{{1}}}.|}}
}}</includeonly><noinclude>
Equivalente à \`{{Evento futuro}}\` / \`{{Future event}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Evento_futuro|Previsão de entrega em 2028}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Corrigir',
    title: 'Predefinição:Corrigir',
    revId: 'rev_wp_tpl_corrigir',
    summary: 'Sinaliza que o texto contém erros factuais ou incongruências que exigem correção',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = grave
| título = O texto desta página pode conter imprecisões que necessitam de correção.
| texto = {{#if:{{{1|}}}|Problema apontado: {{{1}}}|Compare as declarações com fontes independentes e corrija os dados inconsistentes.}}
}}</includeonly><noinclude>
Equivalente à \`{{Corrigir}}\` / \`{{Disputed}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Corrigir|Verificar os números de extensão da linha no trecho sul.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:VDA',
    title: 'Predefinição:VDA',
    revId: 'rev_wp_tpl_vda',
    summary: 'Aviso urgente de suspeita de Violação de Direitos Autorais (VDA)',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = grave
| título = Suspeita de '''Violação de Direitos Autorais (VDA)'''
| texto = Partes deste conteúdo podem ter sido copiadas sem licença compatível (CC BY-SA 4.0).{{#if:{{{url|{{{1|}}}}}}| Fonte apontada: {{{url|{{{1}}}}}}|}} Utilize a página de discussão ou reescreva com suas próprias palavras.
}}</includeonly><noinclude>
Equivalente à \`{{VDA}}\` / \`{{Copyvio}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{VDA|url=https://exemplo.com/texto-original}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Spam',
    title: 'Predefinição:Spam',
    revId: 'rev_wp_tpl_spam',
    summary: 'Sinaliza uso excessivo de ligações promocionais ou propaganda comercial',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = grave
| título = Este artigo aparenta conter ligações ou linguagem de natureza promocional (spam).
| texto = Remova links externos comerciais desnecessários e mantenha apenas referências enciclopédicas neutras.
}}</includeonly><noinclude>
Equivalente à \`{{Spam}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Spam}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_saída',
    title: 'Predefinição:Sem saída',
    revId: 'rev_wp_tpl_sem_saida',
    summary: 'Indica artigos sem ligações internas (wikilinks) para outras páginas do wiki',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Esta página possui poucos ou nenhum link interno para outros artigos.
| texto = Ajude a integrar este conteúdo à rede de conhecimento do WikiWazzimaGiygg adicionando wikilinks \`[[Termo]]\` relevantes.
}}</includeonly><noinclude>
Equivalente à \`{{Sem saída}}\` / \`{{Dead end}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_saída}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Múltiplos_problemas',
    title: 'Predefinição:Múltiplos problemas',
    revId: 'rev_wp_tpl_multiplos_problemas',
    summary: 'Agrupa múltiplos avisos editoriais em uma única caixa compacta no topo do artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = conteudo
| título = Esta página apresenta múltiplos pontos de melhoria editorial:
| texto = {{#if:{{{1|}}}|{{{1}}}|Verifique a presença de fontes verificáveis, formatação wiki, categorização e imparcialidade do texto.}}
}}</includeonly><noinclude>
Equivalente à \`{{Múltiplos problemas}}\` / \`{{Multiple issues}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Múltiplos_problemas|Falta de citações inline e seções desatualizadas desde 2024.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 12. FORMATAÇÃO, DADOS INLINE, UNIDADES E LAYOUT
  // =========================================================================
  {
    slug: 'Predefinição:Converter',
    title: 'Predefinição:Converter',
    revId: 'rev_wp_tpl_converter',
    summary: 'Exibe valores numéricos com suas unidades originais e equivalência convertida entre parênteses',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>{{{1|0}}} {{{2|km}}}{{#if:{{{3|}}}| ({{#switch:{{lc:{{{2}}}}}|km={{#expr:{{{1|0}}}*0.621371}} mi|mi={{#expr:{{{1|0}}}*1.60934}} km|m={{#expr:{{{1|0}}}*3.28084}} ft|ft={{#expr:{{{1|0}}}*0.3048}} m|kg={{#expr:{{{1|0}}}*2.20462}} lb|lb={{#expr:{{{1|0}}}*0.453592}} kg|#default={{{3}}}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Converter}}\` / \`{{Convert}}\` da Wikipédia para exibir medidas em unidades métricas e imperiais.

== Uso ==
<syntaxhighlight lang="text">
{{Converter|100|km|mi}}
{{Converter|250|m|ft}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Porcentagem',
    title: 'Predefinição:Porcentagem',
    revId: 'rev_wp_tpl_porcentagem',
    summary: 'Calcula e formata automaticamente a porcentagem entre um valor parcial e o total',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>{{#expr:({{{1|0}}}/{{{2|1}}})*100}}%</span></includeonly><noinclude>
Equivalente à \`{{Porcentagem}}\` / \`{{Percentage}}\` da Wikipédia usando \`{{#expr:...}}\`.

== Uso ==
<syntaxhighlight lang="text">
{{Porcentagem|45|100}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aumento',
    title: 'Predefinição:Aumento',
    revId: 'rev_wp_tpl_aumento',
    summary: 'Seta verde de tendência positiva (aumento / crescimento) para tabelas e estatísticas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-semibold" title="Aumento">▲{{#if:{{{1|}}}| {{{1}}}|}}</span></includeonly><noinclude>
Equivalente à \`{{Aumento}}\` / \`{{Increase}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Aumento|+12,4%}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Diminuição',
    title: 'Predefinição:Diminuição',
    revId: 'rev_wp_tpl_diminuicao',
    summary: 'Seta vermelha de tendência negativa (queda / redução) para tabelas e estatísticas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-red-700 dark:text-red-400 font-semibold" title="Redução">▼{{#if:{{{1|}}}| {{{1}}}|}}</span></includeonly><noinclude>
Equivalente à \`{{Diminuição}}\` / \`{{Decrease}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Diminuição|-4,2%}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Estável',
    title: 'Predefinição:Estável',
    revId: 'rev_wp_tpl_estavel',
    summary: 'Indicador azul de estabilidade (sem variação) para tabelas comparativas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-blue-700 dark:text-blue-400 font-semibold" title="Estável">▬{{#if:{{{1|}}}| {{{1}}}|}}</span></includeonly><noinclude>
Equivalente à \`{{Estável}}\` / \`{{Steady}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Estável|0,0%}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ordinal',
    title: 'Predefinição:Ordinal',
    revId: 'rev_wp_tpl_ordinal',
    summary: 'Formata numerais ordinais em português (1.º, 2.ª) com tipografia adequada',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>{{{1|1}}}.{{#ifeq:{{lc:{{{2|m}}}}}|f|ª|º}}</span></includeonly><noinclude>
Equivalente à \`{{Ordinal}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Ordinal|7}} → 7.º
{{Ordinal|12|f}} → 12.ª
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Duração',
    title: 'Predefinição:Duração',
    revId: 'rev_wp_tpl_duracao',
    summary: 'Formata durações de faixas musicais, filmes e eventos no formato padronizado min:seg ou h:min:seg',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="font-mono text-xs">{{#if:{{{h|}}}|{{{h}}}:|}}{{{m|{{{1|0}}}}}}:{{{s|{{{2|00}}}}}}</span></includeonly><noinclude>
Equivalente à \`{{Duração}}\` / \`{{Duration}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Duração|m=3|s=45}}
{{Duração|h=1|m=42|s=10}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:IPA',
    title: 'Predefinição:IPA',
    revId: 'rev_wp_tpl_ipa',
    summary: 'Formata transcrições fonéticas do Alfabeto Fonético Internacional (AFI/IPA)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="font-sans text-[13px] px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700" title="Transcrição pelo Alfabeto Fonético Internacional (AFI/IPA)">{{{1|/ˈwiki/}}}</span></includeonly><noinclude>
Equivalente à \`{{IPA}}\` / \`{{AFI}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{IPA|[kõpɐˈɲiɐ]}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Nihongo',
    title: 'Predefinição:Nihongo',
    revId: 'rev_wp_tpl_nihongo',
    summary: 'Formata termos em língua japonesa exibindo português, kanji/kana e romanização Hepburn',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>{{{1|Termo}}}{{#if:{{{2|}}}| (<span lang="ja">{{{2}}}</span>{{#if:{{{3|}}}|, ''{{{3}}}''|}}{{#if:{{{4|}}}|, {{{4}}}|}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Nihongo}}\` da Wikipédia para artigos de cultura, tecnologia e geografia japonesa.

== Uso ==
<syntaxhighlight lang="text">
{{Nihongo|Trem-bala|新幹線|Shinkansen}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Química',
    title: 'Predefinição:Química',
    revId: 'rev_wp_tpl_quimica',
    summary: 'Exibe fórmulas químicas com destaque tipográfico limpo em artigos científicos',
    extraCategories: ['Predefinições de formatação', 'Ciência e Tecnologia'],
    content: `<includeonly><span class="font-sans tracking-tight font-medium">{{{1|H₂O}}}</span></includeonly><noinclude>
Equivalente à \`{{Química}}\` / \`{{Chem}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Química|H₂SO₄}}
{{Química|CO₂}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Nota_de_rodapé',
    title: 'Predefinição:Nota de rodapé',
    revId: 'rev_wp_tpl_nota_rodape',
    summary: 'Cria uma nota explicativa estilizada separada das referências bibliográficas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><sup class="text-[#0645ad] dark:text-[#6ba4ff] font-semibold" title="{{{1|Nota explicativa}}}">[nota{{#if:{{{n|}}}| {{{n}}}|}}]</sup></includeonly><noinclude>
Equivalente à \`{{Nota de rodapé}}\` / \`{{Efn}}\` da Wikipédia para notas explicativas rápidas.

== Uso ==
<syntaxhighlight lang="text">
Texto do artigo{{Nota_de_rodapé|Valores referentes ao censo oficial.|n=1}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Caixa_de_texto',
    title: 'Predefinição:Caixa de texto',
    revId: 'rev_wp_tpl_caixa_texto',
    summary: 'Cria uma caixa destacada genérica com título opcional e conteúdo formatado',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs leading-relaxed">{{#if:{{{título|}}}|<div class="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 pb-1.5 mb-2 border-b border-gray-200 dark:border-gray-800">{{{título}}}</div>|}}<div>{{{1|{{{texto|Conteúdo da caixa}}}}}}</div></div></includeonly><noinclude>
Equivalente à \`{{Caixa de texto}}\` / \`{{Quote box}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Caixa_de_texto|título=Resumo Histórico|texto=A ferrovia desempenhou papel central na industrialização paulista.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Galeria',
    title: 'Predefinição:Galeria',
    revId: 'rev_wp_tpl_galeria',
    summary: 'Bloco estruturado para apresentar legendas e arquivos enviados ao wiki em grade visual',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs"><div class="font-bold text-gray-800 dark:text-gray-200 mb-2">🖼️ {{{título|Galeria de imagens}}}</div><div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">{{{1|}}}</div></div></includeonly><noinclude>
Equivalente simplificado à \`{{Galeria}}\` da Wikipédia para organizar arquivos enviados via \`Especial:Carregar_ficheiro\`.

== Uso ==
<syntaxhighlight lang="text">
{{Galeria|título=Estações históricas|[[Ficheiro:Estacao.jpg]]}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_dobrável',
    title: 'Predefinição:Lista dobrável',
    revId: 'rev_wp_tpl_lista_dobravel',
    summary: 'Cria uma lista colapsável com título interativo usando elemento nativo details/summary',
    extraCategories: ['Predefinições de formatação', 'Predefinições de navegação'],
    content: `<includeonly><details class="my-2.5 border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs"><summary class="px-3 py-2 font-semibold text-gray-800 dark:text-gray-200 bg-[#eaecf0] dark:bg-gray-800 cursor-pointer select-none">{{{título|{{{1|Lista expandível}}}}}}</summary><div class="p-3 leading-relaxed">{{{conteúdo|{{{2|Nenhum item informado.}}}}}}</div></details></includeonly><noinclude>
Equivalente à \`{{Lista dobrável}}\` / \`{{Collapsible list}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Lista_dobrável|título=Estações da Linha 7-Rubi|conteúdo=Luz, Barra Funda, Água Branca, Lapa, Piqueri...}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },

  // =========================================================================
  // 13. COMUNIDADE, DISCUSSÕES, ARBITRAGEM E VOTAÇÕES
  // =========================================================================
  {
    slug: 'Predefinição:Observação',
    title: 'Predefinição:Observação',
    revId: 'rev_wp_tpl_observacao',
    summary: 'Marcador inline "Observação" para votações, pedidos de eliminação e páginas de discussão',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-300 dark:border-sky-800 font-bold text-[11px]">📝 Observação</span>{{#if:{{{1|}}}|: {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Observação}}\` / \`{{Note}}\` da Wikipédia em discussões comunitárias.

== Uso ==
<syntaxhighlight lang="text">
{{Observação|Verifique também o histórico de revisões antes de fechar o pedido.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Dúvida',
    title: 'Predefinição:Dúvida',
    revId: 'rev_wp_tpl_duvida',
    summary: 'Selo inline para levantar dúvidas pontuais em discussões editoriais e votações',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-800 font-bold text-[11px]">❔ Dúvida</span>{{#if:{{{1|}}}|: {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Dúvida}}\` / \`{{Question}}\` usada nas esplanadas e páginas de discussão da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Dúvida|Esta categoria deve ser subcategoria de Transportes em São Paulo?}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mantenha',
    title: 'Predefinição:Mantenha',
    revId: 'rev_wp_tpl_mantenha',
    summary: 'Voto/parecer "Manter" para Páginas para eliminar (PE) e debates de notoriedade',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">✔ Manter</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Manter}}\` / \`{{Keep}}\` usada em Páginas para eliminar na Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Mantenha|Notoriedade comprovada por fontes secundárias independentes.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Elimine',
    title: 'Predefinição:Elimine',
    revId: 'rev_wp_tpl_elimine',
    summary: 'Voto/parecer "Eliminar" para debates de Páginas para eliminar (PE)',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-300 dark:border-red-800 font-bold text-[11px]">✖ Eliminar</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Eliminar}}\` / \`{{Delete}}\` usada em Páginas para eliminar na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Elimine|Conteúdo promocional sem fontes independentes.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Arquivado',
    title: 'Predefinição:Arquivado',
    revId: 'rev_wp_tpl_arquivado',
    summary: 'Banner cinza indicando que uma discussão ou votação foi arquivada e não deve ser editada',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-gray-300 dark:border-gray-700 bg-[#eaecf0] dark:bg-gray-800/80 text-xs text-gray-800 dark:text-gray-200"><div class="font-bold">🗄️ Discussão arquivada{{#if:{{{resultado|}}}| — Resultado: {{{resultado}}}|}}</div><div class="mt-1 text-[11px] opacity-85">{{{1|Esta página ou seção contém um debate encerrado. Por favor, não modifique o histórico desta discussão.}}}</div></div></includeonly><noinclude>
Equivalente à \`{{Arquivado}}\` / \`{{Archive top}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Arquivado|resultado=Consenso pela manutenção do artigo|Proposta encerrada após 7 dias de debate.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Votação_encerrada',
    title: 'Predefinição:Votação encerrada',
    revId: 'rev_wp_tpl_votacao_encerrada',
    summary: 'Aviso formal de encerramento de votação, consenso ou deliberação do Conselho de Arbitragem',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-indigo-300 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/30 text-xs text-indigo-950 dark:text-indigo-200"><div class="font-bold">🏛️ Votação / Deliberação encerrada{{#if:{{{resultado|{{{1|}}}}}}| — {{{resultado|{{{1}}}}}}|}}</div>{{#if:{{{2|}}}|<div class="mt-1">{{{2}}}</div>|}}</div></includeonly><noinclude>
Equivalente à \`{{Votação encerrada}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Votação_encerrada|Aprovada por consenso|Implementação imediata pelos administradores.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },

  // =========================================================================
  // 14. AÇÕES ADMINISTRATIVAS E DE BUROCRATAS
  // =========================================================================
  {
    slug: 'Predefinição:Bloqueado',
    title: 'Predefinição:Bloqueado',
    revId: 'rev_wp_tpl_bloqueado',
    summary: 'Aviso oficial exibido em páginas de usuário ou discussão indicando bloqueio administrativo ativo',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-red-400 dark:border-red-800 border-l-[6px] border-l-red-600 bg-red-50/90 dark:bg-red-950/40 text-xs text-red-950 dark:text-red-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">⛔</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Esta conta está bloqueada de editar{{#if:{{{prazo|}}}| ({{{prazo}}})|}}</div><div class="mt-1 leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Motivo:''' {{{motivo|{{{1}}}}}}. |}}Caso deseje contestar ou solicitar revisão administrativa, utilize [[Especial:Pedidos_de_desbloqueio|Pedidos de desbloqueio]] ou adicione <code>{{Pedido_de_desbloqueio}}</code> nesta página de discussão.{{#if:{{{administrador|}}}| <span class="opacity-80">(Aplicado por '''{{{administrador}}}'''{{#if:{{{data|}}}| em {{{data}}}|}})</span>|}}</div></div></div>[[Categoria:Usuários bloqueados]]</includeonly><noinclude>
Predefinição administrativa padrão para notificar bloqueios aplicados por Sysops.

== Uso ==
<syntaxhighlight lang="text">
{{Bloqueado|motivo=Vandalismo recorrente após avisos|prazo=7 dias|administrador=Administrador|data=30/11/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desbloqueado',
    title: 'Predefinição:Desbloqueado',
    revId: 'rev_wp_tpl_desbloqueado',
    summary: 'Registro administrativo informando o levantamento ou revogação de um bloqueio anterior',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-emerald-300 dark:border-emerald-800 border-l-[6px] border-l-emerald-600 bg-emerald-50/85 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🔓</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Conta desbloqueada após revisão administrativa</div><div class="mt-1 leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Parecer:''' {{{motivo|{{{1}}}}}}. |O bloqueio anterior foi revogado e os privilégios regulares de edição foram restabelecidos.}}{{#if:{{{administrador|}}}| <span class="opacity-80">— Analisado por '''{{{administrador}}}'''{{#if:{{{data|}}}| em {{{data}}}|}}.</span>|}}</div></div></div></includeonly><noinclude>
Substitui ou complementa \`{{Bloqueado}}\` após deferimento em [[Especial:Pedidos_de_desbloqueio]].

== Uso ==
<syntaxhighlight lang="text">
{{Desbloqueado|motivo=Esclarecimentos aceitos e compromisso com as políticas editoriais|administrador=Administrador|data=30/11/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_de_desbloqueio',
    title: 'Predefinição:Pedido de desbloqueio',
    revId: 'rev_wp_tpl_pedido_desbloqueio',
    summary: 'Caixa de contestação e pedido formal de desbloqueio em página de discussão do usuário',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-amber-400 dark:border-amber-800 border-l-[6px] border-l-amber-600 bg-amber-50/90 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-100 space-y-1.5 shadow-2xs"><div class="font-bold text-sm flex items-center justify-between gap-2"><span>⚖️ Pedido de revisão de bloqueio</span><span class="px-2 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/70 text-[10px] font-semibold">{{{status|Aguardando administrador}}}</span></div><div class="leading-relaxed">'''Justificativa apresentada:''' {{{justificativa|{{{1|Solicito reavaliação do bloqueio aplicado a esta conta.}}}}}}</div><div class="text-[11px] opacity-85">Acompanhe ou protocole formalmente em [[Especial:Pedidos_de_desbloqueio]].</div></div></includeonly><noinclude>
Equivalente à \`{{Pedido de desbloqueio}}\` / \`{{Unblock}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_de_desbloqueio|justificativa=O bloqueio ocorreu por engano de rede compartilhada.|status=Em análise}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_vandalismo',
    title: 'Predefinição:Aviso de vandalismo',
    revId: 'rev_wp_tpl_aviso_vandalismo',
    summary: 'Notificação graduada de níveis 1 a 4 para edições improdutivas ou vandalismo em páginas de discussão',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-amber-300 dark:border-amber-800 border-l-[6px] border-l-amber-500 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5"><span class="text-base leading-none shrink-0 mt-0.5">{{#switch:{{{nível|1}}}|3|4=🚨|#default=⚠️}}</span><div class="min-w-0 flex-1"><div class="font-bold">Aviso editorial (Nível {{{nível|1}}})</div><div class="mt-0.5 leading-relaxed">{{#switch:{{{nível|1}}}|1=Suas alterações recentes{{#if:{{{página|{{{1|}}}}}}| em '''[[{{{página|{{{1}}}}}}]]'''|}} foram revertidas por não seguirem o formato enciclopédico. Utilize uma página de testes para experimentos.|2=Por favor, interrompa a remoção ou adulteração injustificada de conteúdo{{#if:{{{página|{{{1|}}}}}}| em '''[[{{{página|{{{1}}}}}}]]'''|}}. Novas ocorrências poderão gerar advertência formal.|3=Esta é uma advertência formal contra vandalismo{{#if:{{{página|{{{1|}}}}}}| em '''[[{{{página|{{{1}}}}}}]]'''|}}. A reincidência levará ao bloqueio da conta por um administrador.|4=Este é seu último aviso. Se continuar realizando edições destrutivas{{#if:{{{página|{{{1|}}}}}}| em '''[[{{{página|{{{1}}}}}}]]'''|}}, sua conta será bloqueada sem novos avisos.|Suas edições recentes{{#if:{{{página|{{{1|}}}}}}| em '''[[{{{página|{{{1}}}}}}]]'''|}} foram revertidas pela moderação.}}</div></div></div></includeonly><noinclude>
Equivalente às predefinições \`{{Bv-vandalismo}}\` / \`{{Uw-vandalism1..4}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_vandalismo|nível=1|página=CPTM}}
{{Aviso_de_vandalismo|nível=3|página=Página_principal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Último_aviso',
    title: 'Predefinição:Último aviso',
    revId: 'rev_wp_tpl_ultimo_aviso',
    summary: 'Advertência administrativa final antes da aplicação de bloqueio na conta',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-red-400 dark:border-red-800 border-l-[6px] border-l-red-600 bg-red-50/90 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200 flex items-start gap-2.5"><span class="text-lg leading-none shrink-0 mt-0.5">🛑</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Última advertência antes de bloqueio</div><div class="mt-0.5 leading-relaxed">A próxima edição em desacordo com as políticas editoriais{{#if:{{{página|}}}| em '''[[{{{página}}}]]'''|}} resultará no bloqueio imediato de edição.{{#if:{{{motivo|{{{1|}}}}}}| '''Motivo:''' {{{motivo|{{{1}}}}}}.|}}</div></div></div></includeonly><noinclude>
Equivalente à \`{{Último aviso}}\` / \`{{Uw-vandalism4im}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Último_aviso|página=CPTM|motivo=Remoção reiterada de conteúdo referenciado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Guerra_de_edições',
    title: 'Predefinição:Guerra de edições',
    revId: 'rev_wp_tpl_guerra_edicoes',
    summary: 'Aviso administrativo sobre reversões sucessivas e violação da regra das três reversões (R3R)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-orange-400 dark:border-orange-800 border-l-[6px] border-l-orange-600 bg-orange-50/90 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200 flex items-start gap-2.5"><span class="text-lg leading-none shrink-0 mt-0.5">⚔️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Aviso de Guerra de Edições (R3R)</div><div class="mt-0.5 leading-relaxed">Evite realizar reversões contínuas{{#if:{{{página|{{{1|}}}}}}| na página '''[[{{{página|{{{1}}}}}}]]'''|}}. Busque consenso na página de discussão antes de novas alterações; a continuidade do conflito pode acarretar proteção do artigo ou bloqueio preventivo.</div></div></div></includeonly><noinclude>
Equivalente à \`{{Guerra de edições}}\` / \`{{Uw-3rr}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Guerra_de_edições|página=Artigo_em_Disputa}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fantoche_confirmado',
    title: 'Predefinição:Fantoche confirmado',
    revId: 'rev_wp_tpl_fantoche_confirmado',
    summary: 'Selo oficial de CheckUser atestando conta alternativa (sockpuppet) confirmada por auditoria técnica',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-rose-400 dark:border-rose-800 border-l-[6px] border-l-rose-700 bg-rose-50/90 dark:bg-rose-950/40 text-xs text-rose-950 dark:text-rose-200 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🎭</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Conta fantoche (sockpuppet) confirmada por CheckUser</div><div class="mt-1 leading-relaxed">Verificação técnica em [[Especial:CheckUser|Verificação de Contas]] confirmou vínculo irregular desta conta{{#if:{{{mestre|{{{1|}}}}}}| com a conta principal '''[[Usuário:{{{mestre|{{{1}}}}}}|{{{mestre|{{{1}}}}}}]]'''|}}.{{#if:{{{caso|}}}| Caso registrado: '''{{{caso}}}'''.|}}{{#if:{{{verificador|}}}| Auditado por '''{{{verificador}}}'''.|}}</div></div></div>[[Categoria:Usuários bloqueados]]</includeonly><noinclude>
Equivalente à \`{{Fantoche confirmado}}\` / \`{{Sockpuppet|proven}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Fantoche_confirmado|mestre=ContaPrincipal|caso=SPI-2026-01|verificador=Burocrata Fundador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Investigação_de_fantoche',
    title: 'Predefinição:Investigação de fantoche',
    revId: 'rev_wp_tpl_investigacao_fantoche',
    summary: 'Aviso de investigação de contas múltiplas (SPI / CheckUser) em andamento',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-purple-300 dark:border-purple-800 border-l-[6px] border-l-purple-600 bg-purple-50/85 dark:bg-purple-950/35 text-xs text-purple-950 dark:text-purple-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">🕵️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Investigação técnica de fantoches em curso</div><div class="mt-0.5 leading-relaxed">Esta conta encontra-se em análise no módulo [[Especial:CheckUser|CheckUser]]{{#if:{{{caso|{{{1|}}}}}}| (Caso '''{{{caso|{{{1}}}}}}''')|}}. Status atual: '''{{{status|Sob verificação}}}'''.</div></div></div></includeonly><noinclude>
Equivalente à \`{{Suspeita de fantoche}}\` / \`{{Sockpuppet|investigate}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Investigação_de_fantoche|caso=SPI-2026-04|status=Aguardando evidências técnicas}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Direitos_concedidos',
    title: 'Predefinição:Direitos concedidos',
    revId: 'rev_wp_tpl_direitos_concedidos',
    summary: 'Notificação formal de ação de Burocrata informando atribuição de grupos e privilégios',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-purple-300 dark:border-purple-800 border-l-[6px] border-l-purple-600 bg-purple-50/90 dark:bg-purple-950/35 text-xs text-purple-950 dark:text-purple-100 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">🎖️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Atribuição de estatuto de usuário (Ação de Burocrata)</div><div class="mt-1 leading-relaxed">O usuário '''{{{usuário|{{PAGENAME}}}}}''' recebeu o estatuto de '''{{{grupo|{{{1|administrador}}}}}}'''{{#if:{{{prazo|}}}| (vigência: {{{prazo}}})|}}{{#if:{{{burocrata|}}}| por decisão do burocrata '''{{{burocrata}}}'''|}}.{{#if:{{{motivo|}}}| '''Justificativa:''' {{{motivo}}}.|}} Consulte o registro em [[Especial:Administração]].</div></div></div></includeonly><noinclude>
Notifica na página de discussão do colaborador a concessão de privilégios por um Burocrata.

== Uso ==
<syntaxhighlight lang="text">
{{Direitos_concedidos|usuário=NomeDoEditor|grupo=reversor|burocrata=Burocrata Fundador|prazo=Indefinido|motivo=Atuação exemplar no combate ao vandalismo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Direitos_revogados',
    title: 'Predefinição:Direitos revogados',
    revId: 'rev_wp_tpl_direitos_revogados',
    summary: 'Notificação formal de ação de Burocrata comunicando remoção ou expiração de privilégios',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-slate-400 dark:border-slate-700 border-l-[6px] border-l-slate-600 bg-slate-100/90 dark:bg-slate-800/75 text-xs text-slate-900 dark:text-slate-200 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">📜</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Revogação de estatuto de usuário (Ação de Burocrata)</div><div class="mt-1 leading-relaxed">O estatuto de '''{{{grupo|{{{1|administrador}}}}}}''' atribuído a '''{{{usuário|{{PAGENAME}}}}}''' foi removido{{#if:{{{burocrata|}}}| pelo burocrata '''{{{burocrata}}}'''|}}.{{#if:{{{motivo|}}}| '''Motivo:''' {{{motivo}}}.|}} Registro auditável em [[Especial:Administração]].</div></div></div></includeonly><noinclude>
Documenta a retirada ou expiração de estatutos de usuário pela equipe de Burocratas.

== Uso ==
<syntaxhighlight lang="text">
{{Direitos_revogados|usuário=NomeDoEditor|grupo=eliminador|burocrata=Burocrata Fundador|motivo=A pedido do próprio usuário}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_de_burocrata',
    title: 'Predefinição:Pedido de burocrata',
    revId: 'rev_wp_tpl_pedido_burocrata',
    summary: 'Ficha formal para solicitações dirigidas aos Burocratas (estatutos, bandeira de bot, renomeação)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-purple-300 dark:border-purple-800 bg-purple-50/70 dark:bg-purple-950/30 text-xs text-purple-950 dark:text-purple-100 space-y-1.5"><div class="flex flex-wrap items-center justify-between gap-2 font-bold text-sm"><span>🏛️ Pedido aos Burocratas — {{{tipo|Atribuição de estatuto}}}</span><span class="px-2 py-0.5 rounded bg-purple-200 dark:bg-purple-900 text-[10px] font-semibold">{{{status|Pendente}}}</span></div><div>'''Conta solicitante/alvo:''' {{{usuário|Não informado}}}</div><div>'''Justificativa:''' {{{justificativa|{{{1|Sem justificativa detalhada.}}}}}}</div></div></includeonly><noinclude>
Padroniza pedidos encaminhados aos Burocratas na wiki.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_de_burocrata|tipo=Bandeira de robô (Bot)|usuário=WikiBotBR|status=Em análise|justificativa=Automação de manutenção de categorias e links quebrados.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Conta_renomeada',
    title: 'Predefinição:Conta renomeada',
    revId: 'rev_wp_tpl_conta_renomeada',
    summary: 'Aviso oficial de Burocrata registrando a alteração de nome de usuário',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-indigo-300 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/30 text-xs text-indigo-950 dark:text-indigo-200 flex items-start gap-2.5"><span class="text-base leading-none shrink-0 mt-0.5">🪪</span><div>'''Renomeação de conta (Ação de Burocrata):''' O nome de usuário '''{{{antigo|{{{1|AntigoNome}}}}}}''' foi oficialmente renomeado para '''[[Usuário:{{{novo|{{{2|NovoNome}}}}}}|{{{novo|{{{2|NovoNome}}}}}}]]'''{{#if:{{{burocrata|}}}| por '''{{{burocrata}}}'''|}}{{#if:{{{data|}}}| em {{{data}}}|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Conta renomeada}}\` / \`{{Renamed user}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Conta_renomeada|antigo=Editor123|novo=EditorOficial|burocrata=Burocrata Fundador|data=30/11/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bot',
    title: 'Predefinição:Bot',
    revId: 'rev_wp_tpl_bot',
    summary: 'Caixa identificadora oficial para páginas de usuário de robôs autorizados por Burocratas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-slate-300 dark:border-slate-700 border-l-[6px] border-l-slate-600 bg-[#f8f9fa] dark:bg-gray-900 text-xs text-gray-800 dark:text-gray-200 flex items-start gap-3"><span class="text-2xl leading-none shrink-0">🤖</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Esta é uma conta de Robô (Bot) autorizada</div><div class="mt-1 leading-relaxed">Esta conta executa tarefas automatizadas no WikiWazzimaGiygg sob supervisão de '''[[Usuário:{{{operador|{{{1|Operador}}}}}}|{{{operador|{{{1|Operador}}}}}}]]'''.{{#if:{{{função|}}}| '''Função:''' {{{função}}}.|}}{{#if:{{{aprovado_por|}}}| Bandeira aprovada pelo burocrata '''{{{aprovado_por}}}'''.|}}</div></div></div>[[Categoria:Robôs do WikiWazzimaGiygg]]</includeonly><noinclude>
Equivalente à \`{{Bot}}\` da Wikipédia para identificar contas automatizadas.

== Uso ==
<syntaxhighlight lang="text">
{{Bot|operador=Burocrata Fundador|função=Padronização automática de categorias e referências|aprovado_por=Burocrata Fundador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Administrador',
    title: 'Predefinição:Administrador',
    revId: 'rev_wp_tpl_administrador',
    summary: 'Userbox / selo oficial para páginas de usuário de Administradores (Sysops) ativos',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-blue-300 dark:border-blue-800 bg-blue-50/90 dark:bg-blue-950/35 text-xs text-blue-950 dark:text-blue-100 inline-flex items-center gap-2.5 shadow-2xs"><span class="text-xl leading-none">🛡️</span><div><div class="font-bold">Administrador (Sysop) do WikiWazzimaGiygg</div><div class="text-[11px] opacity-85">{{#if:{{{desde|}}}|Ativo desde {{{desde}}}. |}}Possui acesso às ferramentas de proteção, bloqueio e moderação em [[Especial:Administração]].</div></div></div></includeonly><noinclude>
Selo identificador de Administrador (Sysop) para páginas pessoais de usuário.

== Uso ==
<syntaxhighlight lang="text">
{{Administrador|desde=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Burocrata',
    title: 'Predefinição:Burocrata',
    revId: 'rev_wp_tpl_burocrata',
    summary: 'Userbox / selo oficial para páginas de usuário de Burocratas ativos',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-purple-300 dark:border-purple-800 bg-purple-50/90 dark:bg-purple-950/35 text-xs text-purple-950 dark:text-purple-100 inline-flex items-center gap-2.5 shadow-2xs"><span class="text-xl leading-none">👑</span><div><div class="font-bold">Burocrata do WikiWazzimaGiygg</div><div class="text-[11px] opacity-85">{{#if:{{{desde|}}}|Ativo desde {{{desde}}}. |}}Autorizado a gerir estatutos de usuários, bandeiras de robô e governança técnica.</div></div></div></includeonly><noinclude>
Selo identificador de Burocrata para páginas pessoais de usuário.

== Uso ==
<syntaxhighlight lang="text">
{{Burocrata|desde=Novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Página_restaurada',
    title: 'Predefinição:Página restaurada',
    revId: 'rev_wp_tpl_pagina_restaurada',
    summary: 'Aviso administrativo na página de discussão informando restauração após eliminação anterior',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5"><span class="text-base leading-none shrink-0 mt-0.5">♻️</span><div>'''Página restaurada:''' Este artigo foi restabelecido após pedido de revisão{{#if:{{{administrador|}}}| por '''{{{administrador}}}'''|}}{{#if:{{{data|}}}| em {{{data}}}|}}.{{#if:{{{motivo|{{{1|}}}}}}| '''Justificativa:''' {{{motivo|{{{1}}}}}}.|}}</div></div></includeonly><noinclude>
Registra na página de discussão que o artigo foi restaurado por um Eliminador ou Administrador.

== Uso ==
<syntaxhighlight lang="text">
{{Página_restaurada|motivo=Novas fontes independentes comprovam notoriedade|administrador=Administrador|data=30/11/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Histórico_unido',
    title: 'Predefinição:Histórico unido',
    revId: 'rev_wp_tpl_historico_unido',
    summary: 'Registro administrativo documentando fusão de históricos de revisões entre páginas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-blue-300 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/30 text-xs text-blue-950 dark:text-blue-200 flex items-start gap-2.5"><span class="text-base leading-none shrink-0 mt-0.5">🔀</span><div>'''Fusão de histórico:''' As revisões de '''[[{{{origem|{{{1|Artigo_origem}}}}}}]]''' foram unificadas nesta página para preservação da atribuição CC BY-SA 4.0{{#if:{{{administrador|}}}| pelo administrador '''{{{administrador}}}'''|}}{{#if:{{{data|}}}| em {{{data}}}|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Histórico unido}}\` / \`{{Histmerge}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Histórico_unido|origem=CPTM_antigo|administrador=Administrador|data=30/11/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Revisão_eliminada',
    title: 'Predefinição:Revisão eliminada',
    revId: 'rev_wp_tpl_revisao_eliminada',
    summary: 'Aviso de supressão administrativa de revisão por VDA grave, ataque pessoal ou sigilo LGPD',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30 text-xs text-rose-950 dark:text-rose-200 flex items-start gap-2.5"><span class="text-base leading-none shrink-0 mt-0.5">🕶️</span><div>'''Supressão de revisão (RevDelete):''' Uma ou mais revisões históricas desta página{{#if:{{{revisão|}}}| (<code>{{{revisão}}}</code>)|}} foram ocultadas do histórico público{{#if:{{{motivo|{{{1|}}}}}}| por motivo de: '''{{{motivo|{{{1}}}}}}'''|}}.{{#if:{{{administrador|}}}| Ação registrada por '''{{{administrador}}}'''.|}}</div></div></includeonly><noinclude>
Documenta ações de eliminação/ocultação seletiva de revisões (RevDelete / Oversight).

== Uso ==
<syntaxhighlight lang="text">
{{Revisão_eliminada|revisão=rev_12345|motivo=Remoção de dados pessoais expostos indevidamente (LGPD)|administrador=Burocrata Fundador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ação_LGPD',
    title: 'Predefinição:Ação LGPD',
    revId: 'rev_wp_tpl_acao_lgpd',
    summary: 'Registro administrativo de atendimento de pedido de privacidade, anonimização ou eliminação (LGPD)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-emerald-400 dark:border-emerald-800 border-l-[6px] border-l-emerald-600 bg-emerald-50/85 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200 space-y-1 shadow-2xs"><div class="flex flex-wrap items-center justify-between gap-2 font-bold text-sm"><span>🔐 Registro de Conformidade LGPD{{#if:{{{protocolo|}}}| — Protocolo {{{protocolo}}}|}}</span><span class="px-2 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900 text-[10px]">{{{status|Atendido}}}</span></div><div class="leading-relaxed">'''Tipo de solicitação:''' {{{tipo|Anonimização / Acesso a dados}}}{{#if:{{{encarregado|}}}| · '''Encarregado (DPO) / Responsável:''' {{{encarregado}}}|}}. Consulte [[Especial:Privacidade]] ou [[Wiki:Política_de_Privacidade]].</div></div></includeonly><noinclude>
Selo utilizado por administradores e burocratas ao documentar resoluções do painel Pedidos de LGPD.

== Uso ==
<syntaxhighlight lang="text">
{{Ação_LGPD|protocolo=LGPD-2026-09|tipo=Anonimização de conta|status=Concluído|encarregado=Encarregado DPO}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Decisão_ArbCom',
    title: 'Predefinição:Decisão ArbCom',
    revId: 'rev_wp_tpl_decisao_arbcom',
    summary: 'Caixa oficial de deliberação, mediação ou sanção emitida pelo Conselho de Arbitragem',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-indigo-400 dark:border-indigo-800 border-l-[6px] border-l-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-200 space-y-1 shadow-2xs"><div class="font-bold text-sm">⚖️ Deliberação do Conselho de Arbitragem (ArbCom){{#if:{{{caso|}}}| — Caso {{{caso}}}|}}</div><div class="leading-relaxed">'''Decisão:''' {{{decisão|{{{1|Medida arbitral registrada conforme regulamento vigente.}}}}}}</div><div class="text-[11px] opacity-85">{{#if:{{{relator|}}}|Relatoria: '''{{{relator}}}''' · |}}Consulte [[Especial:ArbCom]] e [[Wiki:Conselho_de_Arbitragem]].</div></div></includeonly><noinclude>
Publica decisões arbitrais oficiais em páginas de discussão, disputas ou contas envolvidas.

== Uso ==
<syntaxhighlight lang="text">
{{Decisão_ArbCom|caso=ARB-2026-03|decisão=Restrição temática de 30 dias aplicada com mediação obrigatória.|relator=Árbitro Principal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Medida_UCoC',
    title: 'Predefinição:Medida UCoC',
    revId: 'rev_wp_tpl_medida_ucoc',
    summary: 'Notificação administrativa de medida aplicada nos termos do Código Universal de Conduta (UCoC)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-violet-400 dark:border-violet-800 border-l-[6px] border-l-violet-600 bg-violet-50/90 dark:bg-violet-950/35 text-xs text-violet-950 dark:text-violet-200 space-y-1"><div class="font-bold text-sm">📜 Medida do Código Universal de Conduta (UCoC)</div><div class="leading-relaxed">{{#if:{{{incidente|}}}|'''Ocorrência:''' {{{incidente}}}. |}}'''Providência:''' {{{medida|{{{1|Advertência formal e registro de conduta.}}}}}}{{#if:{{{responsável|}}}| <span class="opacity-80">(Aplicada por '''{{{responsável}}}''')</span>|}}. Consulte [[Wiki:UCoC]].</div></div></includeonly><noinclude>
Documenta advertências e sanções vinculadas ao Código Universal de Conduta.

== Uso ==
<syntaxhighlight lang="text">
{{Medida_UCoC|incidente=Ataques pessoais em página de discussão|medida=Remoção de comentários ofensivos e advertência formal|responsável=Administrador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Discussão_administrativa',
    title: 'Predefinição:Discussão administrativa',
    revId: 'rev_wp_tpl_discussao_admin',
    summary: 'Cabeçalho estruturado para abertura de pautas na Área de Discussão de Administradores e Burocratas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-slate-400 dark:border-slate-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs text-gray-800 dark:text-gray-200 space-y-1.5 shadow-2xs"><div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-800 pb-1.5"><span class="font-bold text-sm">🗂️ Pauta Administrativa: {{{assunto|{{{1|Deliberação interna}}}}}}</span><span class="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-[10px] font-semibold">{{{status|Em debate}}}</span></div><div class="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600 dark:text-gray-400"><span>'''Proponente:''' {{{proponente|Administração}}}</span><span>'''Urgência:''' {{{urgência|Normal}}}</span><span>'''Local:''' [[Especial:Administração]]</span></div></div></includeonly><noinclude>
Cabeçalho padronizado para organizar pautas internas entre Administradores e Burocratas.

== Uso ==
<syntaxhighlight lang="text">
{{Discussão_administrativa|assunto=Revisão de proteção da Página Principal|proponente=Administrador|urgência=Alta|status=Em votação}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 15. MAIS PREDEFINIÇÕES CLÁSSICAS DA WIKIPÉDIA (Infoboxes, Manutenção, Dados)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Música',
    title: 'Predefinição:Info/Música',
    revId: 'rev_wp_tpl_info_musica',
    summary: 'Ficha técnica musical para canções, singles e composições',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox música
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{subtítulo|Canção}}}
| imagem = {{{capa|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| artista = {{{artista|}}}
| álbum = {{{álbum|}}}
| lançamento = {{{lançamento|}}}
| gênero = {{{gênero|}}}
| duração = {{{duração|}}}
| compositor = {{{compositor|}}}
| gravadora = {{{gravadora|}}}
| produtor = {{{produtor|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Canção}}\` / \`{{Info/Música}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Música
| nome = Águas de Março
| artista = Elis Regina e Tom Jobim
| álbum = Elis & Tom
| lançamento = 1974
| gênero = MPB / Bossa nova
| compositor = Tom Jobim
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Personagem',
    title: 'Predefinição:Info/Personagem',
    revId: 'rev_wp_tpl_info_personagem',
    summary: 'Caixa informativa para personagens fictícios de literatura, cinema, séries e jogos',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox personagem
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{obra|Personagem fictício}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| obra = {{{obra|}}}
| criador = {{{criador|}}}
| intérprete = {{{intérprete|}}}
| espécie = {{{espécie|}}}
| ocupação = {{{ocupação|}}}
| primeira_aparição = {{{primeira_aparição|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Personagem}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Personagem
| nome = Capitu
| obra = Dom Casmurro
| criador = Machado de Assis
| primeira_aparição = 1899
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Político',
    title: 'Predefinição:Info/Político',
    revId: 'rev_wp_tpl_info_politico',
    summary: 'Ficha biográfica institucional para chefes de Estado, governadores, prefeitos e parlamentares',
    extraCategories: ['Predefinições de infobox', 'Biografias', 'Sociedade e Política'],
    content: `<includeonly>{{Infobox político
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{cargo|Autoridade pública}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| cargo = {{{cargo|}}}
| mandato = {{{mandato|}}}
| antecessor = {{{antecessor|}}}
| sucessor = {{{sucessor|}}}
| partido = {{{partido|}}}
| nascimento_data = {{{nascimento_data|}}}
| nascimento_local = {{{nascimento_local|}}}
| nacionalidade = {{{nacionalidade|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Político}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Político
| nome = Exemplo da Silva
| cargo = Governador
| mandato = 2023–2026
| partido = Partido Exemplo
| nacionalidade = Brasileiro
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Banda',
    title: 'Predefinição:Info/Banda',
    revId: 'rev_wp_tpl_info_banda',
    summary: 'Ficha técnica musical para bandas, grupos musicais, corais e duplas',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox banda
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{gênero|Grupo musical}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| origem = {{{origem|}}}
| país = {{{país|}}}
| gênero = {{{gênero|}}}
| período_atividade = {{{período_atividade|}}}
| gravadora = {{{gravadora|}}}
| integrantes = {{{integrantes|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Música/artista}}\` / \`{{Info/Banda}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Banda
| nome = Os Mutantes
| origem = São Paulo, SP
| país = Brasil
| gênero = Rock psicodélico, Tropicália
| período_atividade = 1966–1978, 2006–presente
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Edifício',
    title: 'Predefinição:Info/Edifício',
    revId: 'rev_wp_tpl_info_edificio',
    summary: 'Ficha arquitetônica para edifícios, arranha-céus, palácios, museus e monumentos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox edifício
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Edificação}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| altura = {{{altura|}}}
| andares = {{{andares|}}}
| inauguração = {{{inauguração|}}}
| arquiteto = {{{arquiteto|}}}
| coordenadas = {{{coordenadas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Edifício}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Edifício
| nome = Edifício Martinelli
| localização = São Paulo, SP
| país = Brasil
| altura = 105,65 m
| andares = 30
| inauguração = 1929
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Aeroporto',
    title: 'Predefinição:Info/Aeroporto',
    revId: 'rev_wp_tpl_info_aeroporto',
    summary: 'Ficha aeroportuária para aeroportos internacionais, regionais e bases aéreas',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox aeroporto
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{iata|Aeroporto}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| iata = {{{iata|}}}
| icao = {{{icao|}}}
| tipo = {{{tipo|}}}
| operador = {{{operador|}}}
| localidade = {{{localidade|}}}
| inauguração = {{{inauguração|}}}
| pistas = {{{pistas|}}}
| passageiros = {{{passageiros|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Aeroporto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Aeroporto
| nome = Aeroporto Internacional de São Paulo-Guarulhos
| iata = GRU
| icao = SBGR
| localidade = Guarulhos, SP
| operador = GRU Airport
| pistas = 2
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Linguagem_de_programação',
    title: 'Predefinição:Info/Linguagem de programação',
    revId: 'rev_wp_tpl_info_linguagem',
    summary: 'Ficha técnica para linguagens de programação e especificação',
    extraCategories: ['Predefinições de infobox', 'Computação e Programação'],
    content: `<includeonly>{{Infobox linguagem de programação
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{paradigma|Linguagem de programação}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| paradigma = {{{paradigma|}}}
| criador = {{{criador|}}}
| lançamento = {{{lançamento|}}}
| versão = {{{versão|}}}
| tipagem = {{{tipagem|}}}
| extensão_arquivo = {{{extensão_arquivo|}}}
| licença = {{{licença|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Linguagem de programação}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Linguagem_de_programação
| nome = TypeScript
| paradigma = Multiparadigma (funcional, orientado a objetos)
| criador = Microsoft (Anders Hejlsberg)
| lançamento = 1 de outubro de 2012
| tipagem = Estática, forte, estrutural
| extensão_arquivo = .ts, .tsx
| licença = Apache 2.0
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Carece_de_fontes_biográficas',
    title: 'Predefinição:Carece de fontes biográficas',
    revId: 'rev_wp_tpl_bpv_sem_fontes',
    summary: 'Aviso rigoroso para biografias de pessoas vivas (BPV) sem fontes verificáveis',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = grave
| título = Esta biografia de pessoa viva não cita fontes fiáveis e independentes.
| texto = Afirmações contenciosas sobre pessoas vivas sem referência devem ser removidas imediatamente conforme as diretrizes de verificabilidade.{{#if:{{{data|}}}| ''({{{data}}})''|}}
}}[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{BPV sem fontes}}\` / \`{{BLP unsourced}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Carece_de_fontes_biográficas|data=novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tradução_automática',
    title: 'Predefinição:Tradução automática',
    revId: 'rev_wp_tpl_traducao_automatica',
    summary: 'Alerta para artigos provenientes de tradução literal automática que necessitam de revisão linguística',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Este texto aparenta ter sido traduzido automaticamente e precisa de revisão humana.
| texto = Corrija construções literais, falsos cognatos e concordância em português antes de remover este aviso.{{#if:{{{idioma|{{{1|}}}}}}| Idioma de origem provável: '''{{{idioma|{{{1}}}}}}'''.|}}
}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Tradução automática}}\` / \`{{Rough translation}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tradução_automática|inglês}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Curiosidades',
    title: 'Predefinição:Curiosidades',
    revId: 'rev_wp_tpl_curiosidades',
    summary: 'Aviso editorial recomendando integrar listas soltas de curiosidades ao corpo enciclopédico do texto',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Esta seção contém uma lista de curiosidades ou trivialidades.
| texto = Recomenda-se incorporar os fatos relevantes ao texto corrido das seções principais com apoio de fontes fiáveis.
}}</includeonly><noinclude>
Equivalente à \`{{Curiosidades}}\` / \`{{Trivia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Curiosidades}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Linguagem_informal',
    title: 'Predefinição:Linguagem informal',
    revId: 'rev_wp_tpl_linguagem_informal',
    summary: 'Sinaliza uso de coloquialismos, opiniões pessoais ou tom inadequado para texto enciclopédico',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = A redação deste artigo utiliza tom informal ou pouco enciclopédico.
| texto = Reescreva em norma-padrão objetiva, evitando gírias, adjetivos subjetivos e tratamento direto ao leitor.
}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Linguagem informal}}\` / \`{{Tone}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Linguagem_informal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ordem_cronológica',
    title: 'Predefinição:Ordem cronológica',
    revId: 'rev_wp_tpl_ordem_cronologica',
    summary: 'Aviso solicitando ordenação temporal em listas, filmografias, discografias ou seções históricas',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Esta seção ou lista precisa ser organizada em ordem cronológica.
| texto = Ordene os acontecimentos ou lançamentos do mais antigo para o mais recente (ou conforme o padrão da seção).
}}</includeonly><noinclude>
Equivalente à \`{{Ordem cronológica}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ordem_cronológica}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Falta_de_ligações',
    title: 'Predefinição:Falta de ligações',
    revId: 'rev_wp_tpl_falta_ligacoes',
    summary: 'Indica que o texto necessita de mais wikilinks internos para outros verbetes relacionados',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Este artigo possui poucas ligações internas para outros verbetes.
| texto = Adicione ligações \`[[Nome do Artigo]]\` aos termos centrais mencionados no texto.
}}</includeonly><noinclude>
Equivalente à \`{{Falta de ligações}}\` / \`{{Underlinked}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Falta_de_ligações}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikidata',
    title: 'Predefinição:Wikidata',
    revId: 'rev_wp_tpl_wikidata',
    summary: 'Cria ligação padronizada para o identificador Q-ID correspondente no Wikidata',
    extraCategories: ['Predefinições de citação', 'Predefinições de navegação'],
    content: `<includeonly><span class="text-xs font-mono">Wikidata: [https://www.wikidata.org/wiki/{{{1|Q42}}} {{{1|Q42}}}]</span></includeonly><noinclude>
Equivalente à \`{{Wikidata}}\` da Wikipédia para referenciar itens estruturados no Wikidata.

== Uso ==
<syntaxhighlight lang="text">
{{Wikidata|Q2976054}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:PMID',
    title: 'Predefinição:PMID',
    revId: 'rev_wp_tpl_pmid',
    summary: 'Ligação bibliográfica padronizada para artigos indexados no PubMed (PMID)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">[[PMID]] [https://pubmed.ncbi.nlm.nih.gov/{{{1|12345678}}}/ {{{1|12345678}}}]</span></includeonly><noinclude>
Equivalente à \`{{PMID}}\` da Wikipédia para publicações médicas e biomédicas.

== Uso ==
<syntaxhighlight lang="text">
{{PMID|25410123}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:ORCID',
    title: 'Predefinição:ORCID',
    revId: 'rev_wp_tpl_orcid',
    summary: 'Ligação para identificador acadêmico ORCID de autores e pesquisadores',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">ORCID: [https://orcid.org/{{{1|0000-0000-0000-0000}}} {{{1|0000-0000-0000-0000}}}]</span></includeonly><noinclude>
Equivalente à \`{{ORCID}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{ORCID|0000-0002-1825-0097}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Texto_colorido',
    title: 'Predefinição:Texto colorido',
    revId: 'rev_wp_tpl_texto_colorido',
    summary: 'Destaca trechos curtos de texto com cor semântica predefinida',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="{{#switch:{{lc:{{{1|azul}}}}}|vermelho|red=text-red-700 dark:text-red-400|verde|green=text-emerald-700 dark:text-emerald-400|âmbar|ambar|amarelo|amber=text-amber-700 dark:text-amber-400|roxo|purple=text-purple-700 dark:text-purple-400|cinza|gray=text-gray-500 dark:text-gray-400|#default=text-[#0645ad] dark:text-[#6ba4ff]}} font-medium">{{{2|Texto}}}</span></includeonly><noinclude>
Equivalente segura à \`{{Texto colorido}}\` / \`{{Font color}}\` da Wikipédia usando classes semânticas.

== Uso ==
<syntaxhighlight lang="text">
{{Texto_colorido|verde|Aprovado}}
{{Texto_colorido|vermelho|Rejeitado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Riscado',
    title: 'Predefinição:Riscado',
    revId: 'rev_wp_tpl_riscado',
    summary: 'Aplica tachado tipográfico (strike-through) útil para retratações em discussões e votações',
    extraCategories: ['Predefinições de formatação', 'Predefinições de comunidade'],
    content: `<includeonly><s class="opacity-75" title="{{{motivo|Texto riscado}}}">{{{1|texto}}}</s></includeonly><noinclude>
Equivalente à \`{{Riscado}}\` / \`{{Strike}}\` usada para retirar declarações em páginas de discussão sem apagar o histórico.

== Uso ==
<syntaxhighlight lang="text">
{{Riscado|Proposta anterior superada|motivo=Retirado pelo autor}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar',
    title: 'Predefinição:Citar',
    revId: 'rev_wp_tpl_citar_inline',
    summary: 'Formata citações curtas entre aspas tipográficas com atribuição opcional de autor',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="italic text-gray-800 dark:text-gray-200">«{{{1|Trecho citado}}}»</span>{{#if:{{{2|}}}| <span class="text-xs text-gray-500 dark:text-gray-400">— {{{2}}}</span>|}}</includeonly><noinclude>
Equivalente à \`{{Citar}}\` / \`{{Quote inline}}\` da Wikipédia para citações curtas dentro de parágrafos.

== Uso ==
<syntaxhighlight lang="text">
{{Citar|A imaginação é mais importante que o conhecimento.|Albert Einstein}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fuso_horário',
    title: 'Predefinição:Fuso horário',
    revId: 'rev_wp_tpl_fuso_horario',
    summary: 'Formata indicações de fuso horário padrão (UTC)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="font-mono text-xs px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">[[UTC]]{{{1|−3}}}{{#if:{{{2|}}}| ({{{2}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Fuso horário}}\` / \`{{UTC}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Fuso_horário|−3|Horário de Brasília}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_de_colunas',
    title: 'Predefinição:Lista de colunas',
    revId: 'rev_wp_tpl_lista_colunas',
    summary: 'Organiza itens e listas extensas em 2 ou 3 colunas responsivas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-2 grid grid-cols-1 {{#ifeq:{{{colunas|2}}}|3|sm:grid-cols-2 lg:grid-cols-3|sm:grid-cols-2}} gap-x-6 gap-y-1 text-xs leading-relaxed">{{{1|}}}</div></includeonly><noinclude>
Equivalente à \`{{Lista de colunas}}\` / \`{{Div col}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Lista_de_colunas|colunas=3|* Item A
* Item B
* Item C}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ver_seção',
    title: 'Predefinição:Ver seção',
    revId: 'rev_wp_tpl_ver_secao',
    summary: 'Hatnote direcionando o leitor para uma seção específica de outro artigo',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-4 text-xs italic text-gray-600 dark:text-gray-400">↳ Veja também a seção '''[[{{{1|Página_principal}}}#{{{2|}}}|{{{3|{{{2|seção relacionada}}}}}}]]''' em '''[[{{{1|Página_principal}}}]]'''.</div></includeonly><noinclude>
Equivalente à \`{{Ver seção}}\` / \`{{See also section}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ver_seção|CPTM|Frota|Material rodante da CPTM}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Página_de_usuário',
    title: 'Predefinição:Página de usuário',
    revId: 'rev_wp_tpl_pagina_usuario',
    summary: 'Banner identificador padrão exibido no topo de páginas pessoais de editores',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs text-gray-700 dark:text-gray-300 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">👤</span><div>Esta é a '''página de usuário''' de '''{{{1|{{PAGENAME}}}}}''' no WikiWazzimaGiygg. Para deixar uma mensagem pública, utilize a aba '''Discussão'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Página de usuário}}\` / \`{{Userpage}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Página_de_usuário|NomeDoEditor}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Página_de_testes',
    title: 'Predefinição:Página de testes',
    revId: 'rev_wp_tpl_pagina_testes',
    summary: 'Banner para páginas de rascunho ou caixa de areia (sandbox) de editores',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/75 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">🧪</span><div>'''Página de testes (Sandbox):''' Este espaço destina-se a rascunhos, ensaios de wikitexto e validação de predefinições antes da publicação no domínio principal.</div></div></includeonly><noinclude>
Equivalente à \`{{Página de testes}}\` / \`{{User sandbox}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Página_de_testes}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Arquivos',
    title: 'Predefinição:Arquivos',
    revId: 'rev_wp_tpl_arquivos',
    summary: 'Caixa lateral de navegação para listar arquivos históricos de páginas de discussão',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs space-y-1"><div class="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5"><span>🗄️</span><span>Arquivos de discussão</span></div><div class="text-gray-700 dark:text-gray-300">{{{1|Nenhum arquivo listado.}}}</div></div></includeonly><noinclude>
Equivalente à \`{{Arquivos}}\` / \`{{Archives}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Arquivos|[[Discussão:Página_principal/Arquivo_1|Arquivo 1 (2025)]] · [[Discussão:Página_principal/Arquivo_2|Arquivo 2 (2026)]]}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Voto',
    title: 'Predefinição:Voto',
    revId: 'rev_wp_tpl_voto',
    summary: 'Selo configurável de voto ou parecer (apoio, contra, neutro, abstenção) em deliberações',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold text-[11px] {{#switch:{{lc:{{{1|apoio}}}}}|contra|não|nao=bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800|neutro|abstenção|abstencao=bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-700|#default=bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800}}">{{#switch:{{lc:{{{1|apoio}}}}}|contra|não|nao=✖ Contra|neutro=⚖️ Neutro|abstenção|abstencao=➖ Abstenção|#default=✔ A favor}}</span>{{#if:{{{2|}}}| — {{{2}}}|}}</includeonly><noinclude>
Selo unificado de votação equivalente a \`{{Voto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Voto|apoio|Concordo com a proposta apresentada.}}
{{Voto|contra|Faltam critérios objetivos.}}
{{Voto|neutro}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_votação',
    title: 'Predefinição:Em votação',
    revId: 'rev_wp_tpl_em_votacao',
    summary: 'Banner informativo indicando que uma proposta, reforma ou candidatura está aberta à votação da comunidade',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-blue-400 dark:border-blue-800 border-l-[6px] border-l-blue-600 bg-blue-50/85 dark:bg-blue-950/35 text-xs text-blue-950 dark:text-blue-100 flex items-start gap-3"><span class="text-lg leading-none shrink-0 mt-0.5">🗳️</span><div class="min-w-0 flex-1"><div class="font-bold text-sm">Proposta aberta para votação da comunidade</div><div class="mt-0.5 leading-relaxed">{{#if:{{{1|}}}|'''Tema:''' {{{1}}}. |}}{{#if:{{{prazo|}}}|'''Encerramento previsto:''' {{{prazo}}}. |}}Participe registrando seu parecer com \`{{Voto}}\` ou \`{{Apoio}}\` / \`{{Contra}}\` e assinatura.</div></div></div></includeonly><noinclude>
Equivalente à \`{{Em votação}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Em_votação|Adoção de novo padrão para infoboxes ferroviárias|prazo=10 de dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Não_assinado',
    title: 'Predefinição:Não assinado',
    revId: 'rev_wp_tpl_nao_assinado',
    summary: 'Atribui autoria e data a comentários publicados sem assinatura em páginas de discussão',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="text-xs text-gray-500 dark:text-gray-400 italic">— O comentário precedente foi escrito por '''[[Usuário:{{{1|Anônimo}}}|{{{1|Anônimo}}}]]'''{{#if:{{{2|}}}| ({{{2}}})|}} <span class="not-italic text-[10px]">(não assinou)</span>.</span></includeonly><noinclude>
Equivalente à \`{{Não assinou}}\` / \`{{Unsigned}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Não_assinado|EditorExemplo|30 de novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },

  // =========================================================================
  // 16. INFOBOXES TEMÁTICAS DA WIKIPÉDIA ADICIONAIS (Info/*)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Estado',
    title: 'Predefinição:Info/Estado',
    revId: 'rev_wp_tpl_info_estado',
    summary: 'Ficha geográfica e institucional para estados, províncias e unidades federativas',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox estado
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{lema|Unidade federativa}}}
| imagem = {{{bandeira|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| região = {{{região|}}}
| capital = {{{capital|}}}
| maior_cidade = {{{maior_cidade|}}}
| governador = {{{governador|}}}
| área = {{{área|}}}
| população = {{{população|}}}
| gentílico = {{{gentílico|}}}
| fuso_horário = {{{fuso_horário|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Estado}}\` / \`{{Info/Subdivisão}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Estado
| nome = São Paulo
| país = Brasil
| região = Sudeste
| capital = São Paulo
| área = 248 219 km²
| população = 44 411 238 hab.
| gentílico = Paulista
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Bairro',
    title: 'Predefinição:Info/Bairro',
    revId: 'rev_wp_tpl_info_bairro',
    summary: 'Ficha urbana para bairros, distritos e regiões administrativas municipais',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox bairro
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{município|Bairro}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| estado = {{{estado|}}}
| município = {{{município|}}}
| região = {{{região|}}}
| área = {{{área|}}}
| população = {{{população|}}}
| fundação = {{{fundação|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Bairro}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Bairro
| nome = Bela Vista
| município = São Paulo
| estado = São Paulo
| país = Brasil
| região = Centro
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Museu',
    title: 'Predefinição:Info/Museu',
    revId: 'rev_wp_tpl_info_museu',
    summary: 'Ficha cultural para museus, pinacotecas, memoriais e centros de exposições',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox museu
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Museu}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| fundação = {{{fundação|}}}
| acervo = {{{acervo|}}}
| curador = {{{curador|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Museu}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Museu
| nome = Museu do Ipiranga
| tipo = História do Brasil
| localização = São Paulo, SP
| fundação = 1895
| acervo = Mais de 450 mil peças
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Hospital',
    title: 'Predefinição:Info/Hospital',
    revId: 'rev_wp_tpl_info_hospital',
    summary: 'Ficha institucional para hospitais, clínicas universitárias e centros médicos',
    extraCategories: ['Predefinições de infobox', 'Ciências Biológicas'],
    content: `<includeonly>{{Infobox hospital
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Unidade hospitalar}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| fundação = {{{fundação|}}}
| leitos = {{{leitos|}}}
| especialidade = {{{especialidade|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Hospital}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Hospital
| nome = Hospital das Clínicas da FMUSP
| tipo = Público universitário
| localização = São Paulo, SP
| fundação = 1944
| leitos = 2 400
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Planeta',
    title: 'Predefinição:Info/Planeta',
    revId: 'rev_wp_tpl_info_planeta',
    summary: 'Ficha astronômica para planetas, satélites naturais, planetas anões e exoplanetas',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox planeta
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{categoria|Corpo celeste}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| descoberta = {{{descoberta|}}}
| descobridor = {{{descobridor|}}}
| órbita = {{{órbita|}}}
| período = {{{período|}}}
| raio = {{{raio|}}}
| massa = {{{massa|}}}
| categoria = {{{categoria|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Planeta}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Planeta
| nome = Marte
| categoria = Planeta telúrico
| período = 686,98 dias terrestres
| raio = 3 389,5 km
| massa = 6,417 × 10²³ kg
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Estrela',
    title: 'Predefinição:Info/Estrela',
    revId: 'rev_wp_tpl_info_estrela',
    summary: 'Ficha astronômica para estrelas, sistemas estelares e nebulosas',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox estrela
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{constelação|Estrela}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| constelação = {{{constelação|}}}
| distância = {{{distância|}}}
| magnitude = {{{magnitude|}}}
| massa = {{{massa|}}}
| raio = {{{raio|}}}
| tipo = {{{tipo|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Estrela}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Estrela
| nome = Sirius
| constelação = Canis Major
| distância = 8,6 anos-luz
| magnitude = −1,46
| tipo = Estrela binária
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Doença',
    title: 'Predefinição:Info/Doença',
    revId: 'rev_wp_tpl_info_doenca',
    summary: 'Ficha médica para patologias, síndromes e condições clínicas (com CID-10)',
    extraCategories: ['Predefinições de infobox', 'Ciências Biológicas'],
    content: `<includeonly>{{Infobox doença
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{especialidade|Condição médica}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| cid10 = {{{cid10|}}}
| especialidade = {{{especialidade|}}}
| sintomas = {{{sintomas|}}}
| causas = {{{causas|}}}
| tratamento = {{{tratamento|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Doença}}\` da Wikipédia. Recomenda-se combinar com \`{{Médico}}\`.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Doença
| nome = Hipertensão arterial
| cid10 = I10–I15
| especialidade = Cardiologia
| tratamento = Mudanças de estilo de vida e medicação
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Medicamento',
    title: 'Predefinição:Info/Medicamento',
    revId: 'rev_wp_tpl_info_medicamento',
    summary: 'Ficha farmacológica para fármacos e princípios ativos',
    extraCategories: ['Predefinições de infobox', 'Ciências Biológicas'],
    content: `<includeonly>{{Infobox medicamento
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{classe|Fármaco}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| fórmula_química = {{{fórmula_química|}}}
| massa = {{{massa_molar|{{{massa|}}}}}}
| via_administração = {{{via_administração|}}}
| classe = {{{classe|}}}
| status = {{{status|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Fármaco}}\` / \`{{Info/Medicamento}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Medicamento
| nome = Paracetamol
| fórmula_química = C₈H₉NO₂
| via_administração = Oral, intravenosa
| classe = Analgésico e antipirético
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Idioma',
    title: 'Predefinição:Info/Idioma',
    revId: 'rev_wp_tpl_info_idioma',
    summary: 'Ficha linguística para línguas naturais, construídas e famílias idiomáticas',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox idioma
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{família_linguística|Idioma}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{países|{{{país|}}}}}}
| falantes = {{{falantes|}}}
| família_linguística = {{{família_linguística|}}}
| escrita = {{{escrita|}}}
| iso639 = {{{iso639|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Língua}}\` / \`{{Info/Idioma}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Idioma
| nome = Língua portuguesa
| país = Brasil, Portugal, Angola, Moçambique e outros
| falantes = ~265 milhões
| família_linguística = Indo-europeia (Românica)
| escrita = Alfabeto latino
| iso639 = pt / por
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Prêmio',
    title: 'Predefinição:Info/Prêmio',
    revId: 'rev_wp_tpl_info_premio',
    summary: 'Ficha institucional para prêmios científicos, literários, cinematográficos e condecorações',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox prêmio
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{categoria|Premiação}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| outorgante = {{{outorgante|}}}
| país = {{{país|}}}
| categoria = {{{categoria|}}}
| fundação = {{{fundação|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Prêmio}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Prêmio
| nome = Prêmio Jabuti
| outorgante = Câmara Brasileira do Livro
| país = Brasil
| categoria = Literatura
| fundação = 1959
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Automóvel',
    title: 'Predefinição:Info/Automóvel',
    revId: 'rev_wp_tpl_info_automovel',
    summary: 'Ficha técnica automotiva para modelos de veículos terrestres',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox automóvel
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{fabricante|Automóvel}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| fabricante = {{{fabricante|}}}
| produção = {{{produção|}}}
| categoria = {{{categoria|}}}
| motor = {{{motor|}}}
| comprimento = {{{comprimento|}}}
| país = {{{país|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Automóvel}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Automóvel
| nome = Volkswagen Fusca
| fabricante = Volkswagen
| produção = 1938–2003
| categoria = Compacto
| país = Alemanha
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Aeronave',
    title: 'Predefinição:Info/Aeronave',
    revId: 'rev_wp_tpl_info_aeronave',
    summary: 'Ficha aeronáutica para aviões comerciais, militares, helicópteros e espaçonaves',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox aeronave
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Aeronave}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| fabricante = {{{fabricante|}}}
| país = {{{país|}}}
| lançamento = {{{primeiro_voo|{{{lançamento|}}}}}}
| produção = {{{produção|}}}
| motor = {{{motor|}}}
| comprimento = {{{comprimento|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Aeronave}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Aeronave
| nome = Embraer E195-E2
| tipo = Jato comercial bimotor
| fabricante = Embraer
| país = Brasil
| lançamento = 29 de março de 2017
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Navio',
    title: 'Predefinição:Info/Navio',
    revId: 'rev_wp_tpl_info_navio',
    summary: 'Ficha naval para embarcações civis, transatlânticos e navios históricos',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox navio
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Embarcação}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| operador = {{{operador|}}}
| estaleiro = {{{estaleiro|}}}
| lançamento = {{{lançamento|}}}
| comprimento = {{{comprimento|}}}
| tipo = {{{tipo|}}}
| status = {{{status|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Navio}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Navio
| nome = NVe Cisne Branco
| tipo = Navio-veleiro
| operador = Marinha do Brasil
| lançamento = 4 de agosto de 1999
| comprimento = 76 m
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Seleção_de_futebol',
    title: 'Predefinição:Info/Seleção de futebol',
    revId: 'rev_wp_tpl_info_selecao',
    summary: 'Ficha esportiva para seleções nacionais de futebol',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox seleção de futebol
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{alcunha|Seleção nacional}}}
| imagem = {{{escudo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| confederação = {{{confederação|}}}
| cód_fifa = {{{cód_fifa|}}}
| treinador = {{{treinador|}}}
| alcunha = {{{alcunha|}}}
| estádio = {{{estádio|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Seleção de futebol}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Seleção_de_futebol
| nome = Seleção Brasileira de Futebol
| alcunha = Seleção Canarinho
| confederação = CONMEBOL
| cód_fifa = BRA
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Competição_esportiva',
    title: 'Predefinição:Info/Competição esportiva',
    revId: 'rev_wp_tpl_info_competicao',
    summary: 'Ficha técnica para campeonatos, copas, ligas e eventos multiesportivos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox competição esportiva
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{edição|Competição esportiva}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| edição = {{{edição|}}}
| local = {{{local|}}}
| data = {{{data|}}}
| participantes = {{{participantes|}}}
| campeão = {{{campeão|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Competição esportiva}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Competição_esportiva
| nome = Campeonato Brasileiro de Futebol
| edição = Série A
| local = Brasil
| participantes = 20 clubes
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Empresa_aérea',
    title: 'Predefinição:Info/Empresa aérea',
    revId: 'rev_wp_tpl_info_empresa_aerea',
    summary: 'Ficha técnica para companhias aéreas comerciais e regionais',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox empresa aérea
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{iata|Companhia aérea}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| iata = {{{iata|}}}
| icao = {{{icao|}}}
| fundação = {{{fundação|}}}
| hub = {{{hub|}}}
| frota = {{{frota|}}}
| destinos = {{{destinos|}}}
| sede = {{{sede|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Empresa aérea}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Empresa_aérea
| nome = Companhia Aérea Exemplo
| iata = EX
| icao = EXA
| fundação = 2010
| hub = Aeroporto Internacional de Guarulhos
| sede = São Paulo, Brasil
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Website',
    title: 'Predefinição:Info/Website',
    revId: 'rev_wp_tpl_info_website',
    summary: 'Ficha técnica para sites, portais digitais, plataformas colaborativas e redes sociais',
    extraCategories: ['Predefinições de infobox', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox website
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Site / Plataforma web}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| registro = {{{registro|}}}
| tipo = {{{tipo|}}}
| idioma = {{{idioma|}}}
| proprietário = {{{proprietário|}}}
| lançamento = {{{lançamento|}}}
| status = {{{status|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Sítio}}\` / \`{{Info/Rede social}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Website
| nome = WikiWazzimaGiygg
| tipo = Enciclopédia colaborativa livre
| idioma = Português
| lançamento = 2026
| status = Ativo
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Conflito_militar',
    title: 'Predefinição:Info/Conflito militar',
    revId: 'rev_wp_tpl_info_conflito_militar',
    summary: 'Ficha histórica para batalhas, campanhas e guerras',
    extraCategories: ['Predefinições de infobox', 'História'],
    content: `<includeonly>{{Infobox conflito militar
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{parte_de|Conflito histórico}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| data = {{{data|}}}
| local = {{{local|}}}
| resultado = {{{resultado|}}}
| beligerantes = {{{beligerantes|}}}
| comandantes = {{{comandantes|}}}
| baixas = {{{baixas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Conflito militar}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Conflito_militar
| nome = Revolução Constitucionalista de 1932
| data = 9 de julho – 2 de outubro de 1932
| local = São Paulo, Brasil
| resultado = Vitória militar do Governo Federal
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },

  // =========================================================================
  // 17. MANUTENÇÃO E AVISOS EDITORIAIS DA WIKIPÉDIA ADICIONAIS
  // =========================================================================
  {
    slug: 'Predefinição:Sem_interwiki',
    title: 'Predefinição:Sem interwiki',
    revId: 'rev_wp_tpl_sem_interwiki',
    summary: 'Sinaliza artigos que ainda não possuem ligações interlínguas para outros projetos ou Wikidata',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Esta página ainda não possui ligações interwiki ou associação ao Wikidata.
| texto = Caso exista artigo equivalente em outro idioma, associe o identificador correspondente com \`{{Wikidata|Q...}}\`.
}}</includeonly><noinclude>
Equivalente à \`{{Sem interwiki}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_interwiki}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Renomear_página',
    title: 'Predefinição:Renomear página',
    revId: 'rev_wp_tpl_renomear_pagina',
    summary: 'Banner propondo a movimentação/alteração do título atual do artigo por convenção de nomenclatura',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = aviso
| título = Propõe-se renomear esta página{{#if:{{{1|}}}| para '''[[{{{1}}}]]'''|}}.
| texto = {{#if:{{{motivo|}}}|'''Justificativa:''' {{{motivo}}}. |}}Apresente opiniões na aba '''Discussão''' antes de mover o artigo.
}}</includeonly><noinclude>
Equivalente à \`{{Renomear página}}\` / \`{{Requested move}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Renomear_página|Novo_Título_Proposto|motivo=Título mais comum em fontes em língua portuguesa}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Morte_recente',
    title: 'Predefinição:Morte recente',
    revId: 'rev_wp_tpl_morte_recente',
    summary: 'Banner temporário para biografias de personalidades falecidas recentemente',
    extraCategories: ['Predefinições de manutenção', 'Biografias'],
    content: `<includeonly>{{Ambox
| tipo = noticia
| título = Este artigo biográfico trata de uma personalidade falecida recentemente.
| texto = Informações sobre os acontecimentos recentes podem mudar rapidamente à medida que novas fontes fiáveis forem publicadas.
}}</includeonly><noinclude>
Equivalente à \`{{Morte recente}}\` / \`{{Recent death}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Morte_recente}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Substituir_predefinição',
    title: 'Predefinição:Substituir predefinição',
    revId: 'rev_wp_tpl_substituir_predefinicao',
    summary: 'Aviso técnico na documentação indicando que a predefinição deve ser usada com subst: ou migrada',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = aviso
| título = Esta predefinição é obsoleta ou requer substituição direta (<code>subst:</code>).
| texto = {{#if:{{{1|}}}|Utilize preferencialmente '''[[Predefinição:{{{1}}}]]'''.|Recomenda-se empregar a sintaxe \`{{subst:...}}\` ao inseri-la em discussões.}}
}}</includeonly><noinclude>
Equivalente à \`{{Substituir predefinição}}\` / \`{{Deprecated template}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Substituir_predefinição|Nova_Predefinição}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Parcial_seção',
    title: 'Predefinição:Parcial seção',
    revId: 'rev_wp_tpl_parcial_secao',
    summary: 'Aviso localizado de parcialidade (POV) aplicado apenas a uma seção específica do artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = conteudo
| título = A neutralidade desta seção foi contestada.
| texto = {{#if:{{{motivo|{{{1|}}}}}}|'''Motivo:''' {{{motivo|{{{1}}}}}}. |}}Equilibre os diferentes pontos de vista com apoio de fontes independentes e debata na aba '''Discussão'''.
}}</includeonly><noinclude>
Equivalente à \`{{Parcial seção}}\` / \`{{POV section}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Parcial_seção|motivo=Apresenta apenas a perspectiva institucional sem dados independentes}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_uso',
    title: 'Predefinição:Em uso',
    revId: 'rev_wp_tpl_em_uso',
    summary: 'Aviso temporário indicando que um editor está realizando grande revisão neste momento',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = aviso
| título = Este artigo encontra-se em edição ativa neste momento{{#if:{{{usuário|{{{1|}}}}}}| por '''{{{usuário|{{{1}}}}}}'''|}}.
| texto = Para evitar conflitos de edição, aguarde alguns minutos antes de fazer alterações extensas nesta página.
}}</includeonly><noinclude>
Equivalente à \`{{Em uso}}\` / \`{{In use}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Em_uso|NomeDoEditor}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Texto_em_excesso',
    title: 'Predefinição:Texto em excesso',
    revId: 'rev_wp_tpl_texto_excesso',
    summary: 'Indica que o artigo está excessivamente longo e deve ser sintetizado ou dividido em subartigos',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Este artigo pode estar longo demais para leitura e navegação confortáveis.
| texto = Considere resumir trechos detalhados e transferir subtópicos extensos para artigos específicos usando \`{{Artigo_principal}}\`.
}}</includeonly><noinclude>
Equivalente à \`{{Muito longo}}\` / \`{{Very long}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Texto_em_excesso}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Seção_vazia',
    title: 'Predefinição:Seção vazia',
    revId: 'rev_wp_tpl_secao_vazia',
    summary: 'Sinaliza uma seção criada apenas com cabeçalho que aguarda redação de conteúdo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = estilo
| título = Esta seção está vazia ou contém apenas um esboço preliminar.
| texto = Você pode ajudar expandindo este tópico com informações verificáveis e referências fiáveis.
}}</includeonly><noinclude>
Equivalente à \`{{Seção vazia}}\` / \`{{Empty section}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Seção_vazia}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Carece_de_data',
    title: 'Predefinição:Carece de data',
    revId: 'rev_wp_tpl_carece_data',
    summary: 'Marcação inline solicitando precisão temporal/cronológica em uma afirmação',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-amber-700 dark:text-amber-400 font-semibold" title="Carece de data precisa">[<i>data?</i>]</sup></includeonly><noinclude>
Equivalente inline à \`{{Carece de data}}\` / \`{{When}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A nova linha entrou em operação recentemente{{Carece_de_data}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Verificar_fontes',
    title: 'Predefinição:Verificar fontes',
    revId: 'rev_wp_tpl_verificar_fontes',
    summary: 'Solicita auditoria e conferência da fidelidade entre o texto e as referências citadas',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = conteudo
| título = As referências citadas neste artigo necessitam de verificação.
| texto = Confira se as fontes apresentadas realmente corroboram os dados informados no texto e se atendem aos critérios de confiabilidade.
}}[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{Verificar fontes}}\` / \`{{Verify sources}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Verificar_fontes}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_dinâmica',
    title: 'Predefinição:Lista dinâmica',
    revId: 'rev_wp_tpl_lista_dinamica',
    summary: 'Banner para artigos de listas contínuas que estão sempre em expansão (ex: discografias, estações)',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox
| tipo = nota
| título = Esta é uma lista dinâmica e pode nunca satisfazer padrões particulares de completude.
| texto = Você pode ajudar expandindo-a com entradas verificáveis apoiadas em fontes fiáveis.
}}</includeonly><noinclude>
Equivalente à \`{{Lista dinâmica}}\` / \`{{Dynamic list}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Lista_dinâmica}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 18. CITAÇÕES EXTRAS, PROJETOS IRMÃOS E IDENTIFICADORES
  // =========================================================================
  {
    slug: 'Predefinição:Citar_discurso',
    title: 'Predefinição:Citar discurso',
    revId: 'rev_wp_tpl_citar_discurso',
    summary: 'Formata referências a discursos, palestras e pronunciamentos públicos',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Discurso}}}}}}]»|«{{{título|{{{titulo|Discurso}}}}}}»}}{{#if:{{{evento|}}}|. {{{evento}}}|}}{{#if:{{{local|}}}|, {{{local}}}|}}{{#if:{{{data|}}}|, {{{data}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar discurso}}\` / \`{{Cite speech}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_discurso|autor=Silva, M.|título=Abertura do Congresso de Mobilidade|evento=Fórum Nacional|local=São Paulo|data=2026}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_entrevista',
    title: 'Predefinição:Citar entrevista',
    revId: 'rev_wp_tpl_citar_entrevista',
    summary: 'Formata referências a entrevistas publicadas em imprensa, rádio, TV ou portais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{entrevistado|{{{autor|}}}}}}|{{{entrevistado|{{{autor}}}}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Entrevista}}}}}}]»|«{{{título|{{{titulo|Entrevista}}}}}}»}} (Entrevista){{#if:{{{entrevistador|}}}| concedida a {{{entrevistador}}}|}}{{#if:{{{obra|}}}|. ''{{{obra}}}''|}}{{#if:{{{data|}}}|, {{{data}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar entrevista}}\` / \`{{Cite interview}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_entrevista|entrevistado=João Souza|entrevistador=Revista Ferroviária|título=Modernização das linhas metropolitanas|obra=Revista Ferroviária|data=2026}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_episódio',
    title: 'Predefinição:Citar episódio',
    revId: 'rev_wp_tpl_citar_episodio',
    summary: 'Formata citações de episódios de séries de televisão, documentários seriados ou programas de rádio',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">«{{{título|{{{titulo|Episódio}}}}}}»{{#if:{{{série|}}}|. ''{{{série}}}''|}}{{#if:{{{temporada|}}}|, temporada {{{temporada}}}|}}{{#if:{{{número|}}}|, episódio {{{número}}}|}}{{#if:{{{emissora|}}}|. {{{emissora}}}|}}{{#if:{{{data|}}}|, {{{data}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar episódio}}\` / \`{{Cite episode}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_episódio|título=Piloto|série=Série Exemplo|temporada=1|número=1|emissora=TV Cultura|data=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_patente',
    title: 'Predefinição:Citar patente',
    revId: 'rev_wp_tpl_citar_patente',
    summary: 'Formata citações de documentos e registros oficiais de patentes industriais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{inventor|{{{autor|}}}}}}|{{{inventor|{{{autor}}}}}}. |}}''{{{título|{{{titulo|Patente}}}}}}''{{#if:{{{país|}}}|. {{{país}}}|}}{{#if:{{{número|}}}| Patente nº {{{número}}}|}}{{#if:{{{data|}}}|, {{{data}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar patente}}\` / \`{{Cite patent}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_patente|inventor=Santos, A.|título=Sistema de acoplamento eletromagnético|país=Brasil|número=BR1020250001|data=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_lista_de_discussão',
    title: 'Predefinição:Citar lista de discussão',
    revId: 'rev_wp_tpl_citar_lista',
    summary: 'Formata citações de mensagens arquivadas em listas de discussão técnicas e RFCs',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Mensagem em lista}}}}}}]»|«{{{título|{{{titulo|Mensagem em lista}}}}}}»}}{{#if:{{{lista|}}}|. Lista de discussão ''{{{lista}}}''|}}{{#if:{{{data|}}}|, {{{data}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Cite mailing list}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_lista_de_discussão|autor=Torvalds, L.|título=Linux 0.01 release|lista=comp.os.minix|data=1991}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikisource',
    title: 'Predefinição:Wikisource',
    revId: 'rev_wp_tpl_wikisource',
    summary: 'Caixa de projeto irmão para textos originais e documentos em domínio público no Wikisource',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">📜</span><div>O '''Wikisource''' possui textos originais relacionados a '''[https://pt.wikisource.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikisource}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikisource|Dom Casmurro}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikivoyage',
    title: 'Predefinição:Wikivoyage',
    revId: 'rev_wp_tpl_wikivoyage',
    summary: 'Caixa de projeto irmão com ligação para guias turísticos no Wikivoyage',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">🧭</span><div>O guia de viagens '''Wikivoyage''' possui informações sobre '''[https://pt.wikivoyage.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikivoyage}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikivoyage|São Paulo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikinotícias',
    title: 'Predefinição:Wikinotícias',
    revId: 'rev_wp_tpl_wikinoticias',
    summary: 'Caixa de projeto irmão para reportagens jornalísticas livres no Wikinotícias',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">📰</span><div>O '''Wikinotícias''' possui notícias relacionadas a '''[https://pt.wikinews.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikinotícias}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikinotícias|Transporte ferroviário em São Paulo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikilivros',
    title: 'Predefinição:Wikilivros',
    revId: 'rev_wp_tpl_wikilivros',
    summary: 'Caixa de projeto irmão com ligação para manuais didáticos abertos no Wikilivros',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">📚</span><div>O '''Wikilivros''' possui um livro ou manual aberto sobre '''[https://pt.wikibooks.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikilivros}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikilivros|Programação em TypeScript}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Wikiversidade',
    title: 'Predefinição:Wikiversidade',
    revId: 'rev_wp_tpl_wikiversidade',
    summary: 'Caixa de projeto irmão para cursos e recursos educacionais abertos na Wikiversidade',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">🎓</span><div>A '''Wikiversidade''' possui materiais de aprendizagem sobre '''[https://pt.wikiversity.org/wiki/{{{1|{{PAGENAME}}}}} {{{2|{{{1|{{PAGENAME}}}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Wikiversidade}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Wikiversidade|Engenharia de Software}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:VIAF',
    title: 'Predefinição:VIAF',
    revId: 'rev_wp_tpl_viaf',
    summary: 'Ligação para registro de autoridade internacional no VIAF (Virtual International Authority File)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">VIAF: [https://viaf.org/viaf/{{{1|1}}} {{{1|1}}}]</span></includeonly><noinclude>
Equivalente à \`{{VIAF}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{VIAF|95151633}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:ISNI',
    title: 'Predefinição:ISNI',
    revId: 'rev_wp_tpl_isni',
    summary: 'Ligação padronizada para o Identificador Internacional Normalizado de Nomes (ISNI)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">ISNI: [https://isni.org/isni/{{{1|0000000121032683}}} {{{1|0000000121032683}}}]</span></includeonly><noinclude>
Equivalente à \`{{ISNI}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{ISNI|0000000121032683}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },

  // =========================================================================
  // 19. FORMATAÇÃO, TABELAS, GENEALOGIA, ESPORTES E COMUNIDADE
  // =========================================================================
  {
    slug: 'Predefinição:Árvore_genealógica',
    title: 'Predefinição:Árvore genealógica',
    revId: 'rev_wp_tpl_arvore_genealogica',
    summary: 'Estrutura visual em três gerações para representar linhagens familiares ou sucessões históricas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-3 p-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs text-center space-y-2"><div class="font-serif font-bold text-gray-800 dark:text-gray-200">{{{título|Árvore Genealógica}}}</div><div class="flex justify-center items-center gap-3 flex-wrap"><span class="px-2.5 py-1 rounded bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700">{{{pai|Ascendente 1}}}</span><span class="text-gray-400">+</span><span class="px-2.5 py-1 rounded bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700">{{{mãe|Ascendente 2}}}</span></div><div class="text-gray-400 leading-none">↓</div><div class="flex justify-center"><span class="px-3 py-1.5 rounded bg-blue-50 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-800 font-semibold">{{{filho|{{{1|Descendente}}}}}}</span></div>{{#if:{{{netos|}}}|<div class="text-gray-400 leading-none">↓</div><div class="text-[11px] text-gray-600 dark:text-gray-300">{{{netos}}}</div>|}}</div></includeonly><noinclude>
Equivalente simplificada à \`{{Árvore genealógica}}\` / \`{{Chart}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Árvore_genealógica|título=Linhagem Imperial|pai=D. Pedro I|mãe=D. Leopoldina|filho=D. Pedro II|netos=Princesa Isabel · Leopoldina}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Data_de_falecimento',
    title: 'Predefinição:Data de falecimento',
    revId: 'rev_wp_tpl_data_falecimento',
    summary: 'Formata data de falecimento exibindo opcionalmente a idade calculada em biografias',
    extraCategories: ['Predefinições de formatação', 'Biografias'],
    content: `<includeonly><span>{{{3|{{{dia|01}}}}}} de {{{2|{{{mês|janeiro}}}}}} de {{{1|{{{ano|2000}}}}}}{{#if:{{{4|}}}| ({{#expr:{{{1|2000}}}-{{{4|1950}}}}} anos)|}}</span></includeonly><noinclude>
Equivalente à \`{{Morte}}\` / \`{{Data de falecimento}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Data_de_falecimento|1908|setembro|29|1839}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Idade_em_anos_e_dias',
    title: 'Predefinição:Idade em anos e dias',
    revId: 'rev_wp_tpl_idade_anos_dias',
    summary: 'Calcula e exibe a diferença temporal em anos entre duas datas para mandatos e biografias',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>{{#expr:{{{2|2026}}}-{{{1|2000}}}}} anos{{#if:{{{dias|}}}| e {{{dias}}} dias|}}</span></includeonly><noinclude>
Equivalente à \`{{Idade em anos e dias}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Idade_em_anos_e_dias|1992|2026|dias=187}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Legenda',
    title: 'Predefinição:Legenda',
    revId: 'rev_wp_tpl_legenda',
    summary: 'Exibe quadrado colorido com rótulo explicativo para legendas de mapas, gráficos e linhas de transporte',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1.5 text-xs"><span class="inline-block w-3 h-3 rounded-xs border border-black/20 dark:border-white/20 shrink-0" style="background-color:{{{1|#3366cc}}};"></span><span>{{{2|Item da legenda}}}</span></span></includeonly><noinclude>
Equivalente à clássica \`{{Legenda}}\` / \`{{Legend}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Legenda|#9e1c40|Linha 7-Rubi (CPTM)}}
{{Legenda|#007b5f|Linha 11-Coral (CPTM)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Subtítulo',
    title: 'Predefinição:Subtítulo',
    revId: 'rev_wp_tpl_subtitulo',
    summary: 'Renderiza subtítulo editorial discreto e elegante abaixo de títulos ou seções',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="text-sm text-gray-600 dark:text-gray-400 italic -mt-1 mb-2">{{{1|Subtítulo explicativo}}}</div></includeonly><noinclude>
Equivalente à \`{{Subtítulo}}\` / \`{{Subhead}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Subtítulo|Evolução histórica da malha ferroviária metropolitana}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_ligação',
    title: 'Predefinição:Sem ligação',
    revId: 'rev_wp_tpl_sem_ligacao',
    summary: 'Exibe um termo de forma limpa sem gerar wikilink vermelho ou azul',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span title="Termo mantido sem ligação interna intencionalmente">{{{1|termo}}}</span></includeonly><noinclude>
Equivalente à \`{{Sem ligação}}\` / \`{{Nolink}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_ligação|Termo Técnico}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Código_fonte',
    title: 'Predefinição:Código fonte',
    revId: 'rev_wp_tpl_codigo_fonte',
    summary: 'Exibe trecho curto de código inline com etiqueta opcional de linguagem',
    extraCategories: ['Predefinições de formatação', 'Computação e Programação'],
    content: `<includeonly><span class="inline-flex items-center gap-1">{{#if:{{{lang|}}}|<span class="text-[10px] font-sans px-1 py-0.2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200">{{{lang}}}</span>|}}<code class="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 font-mono text-[11px]">{{{1|código}}}</code></span></includeonly><noinclude>
Equivalente à \`{{Código}}\` / \`{{Sxhl}}\` inline para artigos de computação.

== Uso ==
<syntaxhighlight lang="text">
{{Código_fonte|lang=ts|const wiki = 'WikiWazzimaGiygg';}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Célula_sim',
    title: 'Predefinição:Célula sim',
    revId: 'rev_wp_tpl_celula_sim',
    summary: 'Selo verde estilizado "Sim" para uso em células de tabelas comparativas da Wikipédia',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-block px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 font-semibold text-xs border border-emerald-300 dark:border-emerald-800">{{{1|Sim}}}</span></includeonly><noinclude>
Equivalente à \`{{Sim2}}\` / \`{{Yes}}\` usada em tabelas comparativas de recursos na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Célula_sim|Suportado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Célula_não',
    title: 'Predefinição:Célula não',
    revId: 'rev_wp_tpl_celula_nao',
    summary: 'Selo vermelho estilizado "Não" para uso em células de tabelas comparativas da Wikipédia',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-block px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/70 text-red-900 dark:text-red-200 font-semibold text-xs border border-red-300 dark:border-red-800">{{{1|Não}}}</span></includeonly><noinclude>
Equivalente à \`{{Não2}}\` / \`{{No}}\` usada em tabelas comparativas de recursos na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Célula_não|Indisponível}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Célula_neutro',
    title: 'Predefinição:Célula neutro',
    revId: 'rev_wp_tpl_celula_neutro',
    summary: 'Selo cinza/âmbar "N/A" ou "Parcial" para uso em células de tabelas comparativas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-block px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-medium text-xs border border-gray-300 dark:border-gray-700">{{{1|N/A}}}</span></includeonly><noinclude>
Equivalente à \`{{N/A}}\` / \`{{Maybe}}\` usada em tabelas comparativas na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Célula_neutro|Opcional}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_numerada',
    title: 'Predefinição:Lista numerada',
    revId: 'rev_wp_tpl_lista_numerada',
    summary: 'Renderiza bloco estruturado de lista ordenada com título opcional',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-gray-900 text-xs">{{#if:{{{título|}}}|<div class="font-bold mb-1">{{{título}}}</div>|}}<div class="pl-2">{{{1|}}}</div></div></includeonly><noinclude>
Equivalente à \`{{Lista numerada}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Lista_numerada|título=Etapas principais|# Primeiro passo
# Segundo passo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Placar',
    title: 'Predefinição:Placar',
    revId: 'rev_wp_tpl_placar',
    summary: 'Exibe placa compacta com resultado de partidas esportivas entre duas equipes',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-2 inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs font-medium"><span class="font-semibold">{{{1|Mandante}}}</span><span class="px-2 py-0.5 rounded bg-[#eaecf0] dark:bg-gray-800 font-mono font-bold">{{{2|0}}} – {{{3|0}}}</span><span class="font-semibold">{{{4|Visitante}}}</span></div></includeonly><noinclude>
Equivalente à \`{{FutebolResultado}}\` / \`{{Score}}\` da Wikipédia para registrar placares esportivos.

== Uso ==
<syntaxhighlight lang="text">
{{Placar|Brasil|4|1|Coreia do Sul}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Medalha',
    title: 'Predefinição:Medalha',
    revId: 'rev_wp_tpl_medalha',
    summary: 'Exibe medalha olímpica ou esportiva (ouro, prata, bronze) com competição opcional',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold {{#switch:{{lc:{{{1|ouro}}}}}|prata|silver=bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600|bronze=bg-orange-100 dark:bg-orange-950/60 text-orange-900 dark:text-orange-200 border-orange-300 dark:border-orange-800|#default=bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700}}">{{#switch:{{lc:{{{1|ouro}}}}}|prata|silver=🥈 Prata|bronze=🥉 Bronze|#default=🥇 Ouro}}{{#if:{{{2|}}}| · {{{2}}}|}}</span></includeonly><noinclude>
Equivalente à \`{{Medalha}}\` / \`{{MedalGold}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Medalha|ouro|Jogos Olímpicos de 2024}}
{{Medalha|prata|Campeonato Mundial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Nota_de_tradução',
    title: 'Predefinição:Nota de tradução',
    revId: 'rev_wp_tpl_nota_traducao',
    summary: 'Aviso discreto de rodapé atribuindo crédito pela tradução parcial ou integral de outra edição da Wikipédia',
    extraCategories: ['Predefinições de citação', 'Predefinições de manutenção'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-gray-900 text-[11px] text-gray-600 dark:text-gray-300">🌐 ''Este artigo foi inicialmente traduzido, total ou parcialmente, do artigo da Wikipédia em {{{idioma|{{{1|inglês}}}}}} cujo título é «'''{{{artigo|{{{2|{{PAGENAME}}}}}}'''»''.</div></includeonly><noinclude>
Equivalente à \`{{Nota de tradução}}\` / \`{{Translated page}}\` usada na seção Notas e Referências.

== Uso ==
<syntaxhighlight lang="text">
{{Nota_de_tradução|inglês|Companhia Paulista de Trens Metropolitanos}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Esplanada',
    title: 'Predefinição:Esplanada',
    revId: 'rev_wp_tpl_esplanada',
    summary: 'Caixa de convite direcionando discussões amplas para a Esplanada ou fórum comunitário',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de navegação'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-blue-300 dark:border-blue-800 bg-blue-50/75 dark:bg-blue-950/30 text-xs text-blue-950 dark:text-blue-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">🏛️</span><div>'''Debate comunitário:''' Propostas gerais e políticas editoriais são debatidas na Esplanada e no [[Especial:Conselho_de_Arbitragem|Conselho de Arbitragem]].{{#if:{{{1|}}}| Tópico: '''{{{1}}}'''.|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Esplanada}}\` / \`{{Village pump}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Esplanada|Padronização de categorias ferroviárias}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Consenso',
    title: 'Predefinição:Consenso',
    revId: 'rev_wp_tpl_consenso',
    summary: 'Selo verde oficial indicando que uma discussão foi encerrada por consenso comunitário',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">🤝 Consenso alcançado</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Consenso}}\` da Wikipédia para fechamento de debates e propostas.

== Uso ==
<syntaxhighlight lang="text">
{{Consenso|Aprovada a unificação das predefinições de transporte.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_consenso',
    title: 'Predefinição:Sem consenso',
    revId: 'rev_wp_tpl_sem_consenso',
    summary: 'Selo indicando que uma proposta ou discussão foi encerrada sem obtenção de consenso',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 font-bold text-[11px]">⚖️ Sem consenso</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Sem consenso}}\` / \`{{No consensus}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_consenso|Mantido o estado anterior da página por ausência de maioria clara.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Cancelado',
    title: 'Predefinição:Cancelado',
    revId: 'rev_wp_tpl_cancelado',
    summary: 'Selo indicando que um pedido, proposta ou votação foi cancelado ou retirado pelo proponente',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 font-bold text-[11px]">🚫 Cancelado</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Cancelado}}\` / \`{{Withdrawn}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Cancelado|Pedido retirado pelo autor antes do encerramento.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },

  // =========================================================================
  // 20. INFOBOXES TEMÁTICAS COMPLEMENTARES DA WIKIPÉDIA (Info/*)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Ator',
    title: 'Predefinição:Info/Ator',
    revId: 'rev_wp_tpl_info_ator',
    summary: 'Caixa informativa biográfica para atores, atrizes e profissionais de cinema, teatro e televisão',
    extraCategories: ['Predefinições de infobox', 'Biografias', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox ator
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{ocupação|Ator / Atriz}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| ocupação = {{{ocupação|}}}
| nascimento = {{{nascimento|}}}
| nacionalidade = {{{nacionalidade|}}}
| cônjuge = {{{cônjuge|}}}
| período_atividade = {{{atividade|{{{período_atividade|}}}}}}
| prêmios = {{{prêmios|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Ator}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Ator
| nome = Fernanda Montenegro
| ocupação = Atriz
| nascimento = 16 de outubro de 1929
| nacionalidade = Brasileira
| atividade = 1945–presente
| prêmios = Urso de Prata, Emmy Internacional
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Futebolista',
    title: 'Predefinição:Info/Futebolista',
    revId: 'rev_wp_tpl_info_futebolista',
    summary: 'Ficha esportiva para jogadores, ex-jogadores e técnicos de futebol',
    extraCategories: ['Predefinições de infobox', 'Biografias'],
    content: `<includeonly>{{Infobox futebolista
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{posição|Futebolista}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nascimento = {{{nascimento|}}}
| nacionalidade = {{{nacionalidade|}}}
| altura = {{{altura|}}}
| posição = {{{posição|}}}
| clube_atual = {{{clube_atual|}}}
| camisa = {{{camisa|}}}
| seleção = {{{seleção|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Futebolista}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Futebolista
| nome = Marta Vieira da Silva
| nacionalidade = Brasileira
| posição = Atacante / Meia
| altura = 1,62 m
| clube_atual = Orlando Pride
| camisa = 10
| seleção = Seleção Brasileira
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Cientista',
    title: 'Predefinição:Info/Cientista',
    revId: 'rev_wp_tpl_info_cientista',
    summary: 'Caixa biográfica para pesquisadores, físicos, matemáticos, biólogos e inventores',
    extraCategories: ['Predefinições de infobox', 'Biografias', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox cientista
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{campo|Cientista}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nascimento = {{{nascimento|}}}
| falecimento = {{{falecimento|}}}
| nacionalidade = {{{nacionalidade|}}}
| campo = {{{campo|}}}
| instituição = {{{instituição|}}}
| alma_mater = {{{alma_mater|}}}
| descobertas = {{{descobertas|}}}
| prêmios = {{{prêmios|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Cientista}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Cientista
| nome = César Lattes
| nascimento = 11 de julho de 1924
| falecimento = 8 de março de 2005
| nacionalidade = Brasileiro
| campo = Física nuclear e partículas
| instituição = USP / Unicamp / CBPF
| descobertas = Méson pi (píon)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Escritor',
    title: 'Predefinição:Info/Escritor',
    revId: 'rev_wp_tpl_info_escritor',
    summary: 'Ficha literária para romancistas, poetas, dramaturgos, jornalistas e ensaístas',
    extraCategories: ['Predefinições de infobox', 'Biografias', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox escritor
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{ocupação|Escritor(a)}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nascimento = {{{nascimento|}}}
| falecimento = {{{falecimento|}}}
| nacionalidade = {{{nacionalidade|}}}
| ocupação = {{{ocupação|}}}
| gênero = {{{gênero|}}}
| movimento = {{{movimento|}}}
| obras_notáveis = {{{obras_notáveis|}}}
| prêmios = {{{prêmios|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Escritor}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Escritor
| nome = Machado de Assis
| nascimento = 21 de junho de 1839
| falecimento = 29 de setembro de 1908
| nacionalidade = Brasileiro
| gênero = Romance, conto, crônica
| movimento = Realismo
| obras_notáveis = Dom Casmurro, Memórias Póstumas de Brás Cubas
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Monarca',
    title: 'Predefinição:Info/Monarca',
    revId: 'rev_wp_tpl_info_monarca',
    summary: 'Ficha histórica para imperadores, reis, príncipes regentes e soberanos',
    extraCategories: ['Predefinições de infobox', 'História', 'Biografias'],
    content: `<includeonly>{{Infobox monarca
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{título|Monarca}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| título = {{{título|}}}
| reinado = {{{reinado|}}}
| coroação = {{{coroação|}}}
| predecessor = {{{predecessor|}}}
| sucessor = {{{sucessor|}}}
| dinastia = {{{dinastia|}}}
| nascimento = {{{nascimento|}}}
| falecimento = {{{falecimento|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Monarca}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Monarca
| nome = Pedro II do Brasil
| título = Imperador do Brasil
| reinado = 1831–1889
| coroação = 18 de julho de 1841
| predecessor = Pedro I do Brasil
| dinastia = Casa de Bragança
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Santo',
    title: 'Predefinição:Info/Santo',
    revId: 'rev_wp_tpl_info_santo',
    summary: 'Caixa hagiográfica para santos, beatos e mártires reconhecidos por tradições religiosas',
    extraCategories: ['Predefinições de infobox', 'História', 'Biografias'],
    content: `<includeonly>{{Infobox santo
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{título|Santo}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| título = {{{título|}}}
| nascimento = {{{nascimento|}}}
| falecimento = {{{falecimento|}}}
| venerado_em = {{{venerado_em|}}}
| canonização = {{{canonização|}}}
| dia_festivo = {{{dia_festivo|}}}
| padroado = {{{padroado|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Santo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Santo
| nome = Irmã Dulce
| título = Santa Dulce dos Pobres
| venerado_em = Igreja Católica
| canonização = 13 de outubro de 2019
| dia_festivo = 13 de agosto
| padroado = Pobres e enfermos
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Partido_político',
    title: 'Predefinição:Info/Partido político',
    revId: 'rev_wp_tpl_info_partido_politico',
    summary: 'Ficha institucional para partidos políticos, frentes parlamentares e agremiações',
    extraCategories: ['Predefinições de infobox', 'Sociedade e Política'],
    content: `<includeonly>{{Infobox partido político
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{sigla|Partido político}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| sigla = {{{sigla|}}}
| presidente = {{{presidente|}}}
| fundação = {{{fundação|}}}
| sede = {{{sede|}}}
| ideologia = {{{ideologia|}}}
| espectro = {{{espectro|}}}
| cores = {{{cores|}}}
| país = {{{país|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Partido político}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Partido_político
| nome = Partido Exemplo
| sigla = PE
| fundação = 1988
| ideologia = Social-democracia
| espectro = Centro
| país = Brasil
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Ilha',
    title: 'Predefinição:Info/Ilha',
    revId: 'rev_wp_tpl_info_ilha',
    summary: 'Ficha geográfica para ilhas, atóis e arquipélagos',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox ilha
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{arquipélago|Ilha}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| arquipélago = {{{arquipélago|}}}
| país = {{{país|}}}
| área = {{{área|}}}
| altitude = {{{altitude|}}}
| população = {{{população|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Ilha}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Ilha
| nome = Fernando de Noronha
| localização = Oceano Atlântico Sul
| arquipélago = Fernando de Noronha
| país = Brasil
| área = 18,6 km²
| altitude = 323 m (Morro do Pico)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Ponte',
    title: 'Predefinição:Info/Ponte',
    revId: 'rev_wp_tpl_info_ponte',
    summary: 'Ficha técnica de engenharia para pontes, viadutos e passarelas',
    extraCategories: ['Predefinições de infobox', 'Transportes'],
    content: `<includeonly>{{Infobox ponte
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Ponte / Viaduto}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| travessia = {{{travessia|}}}
| tipo = {{{tipo|}}}
| comprimento = {{{comprimento|}}}
| altura = {{{altura|}}}
| vão_principal = {{{vão_principal|}}}
| inauguração = {{{inauguração|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Ponte}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Ponte
| nome = Ponte Rio–Niterói
| localização = Rio de Janeiro / Niterói
| travessia = Baía de Guanabara
| tipo = Ponte em viga caixão
| comprimento = 13,29 km
| vão_principal = 300 m
| inauguração = 4 de março de 1974
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Galáxia',
    title: 'Predefinição:Info/Galáxia',
    revId: 'rev_wp_tpl_info_galaxia',
    summary: 'Ficha astronômica para galáxias, aglomerados estelares e nebulosas',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox galáxia
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Galáxia}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| constelação = {{{constelação|}}}
| ascensão_reta = {{{ascensão_reta|}}}
| declinação = {{{declinação|}}}
| distância = {{{distância|}}}
| magnitude = {{{magnitude|}}}
| descoberta = {{{descoberta|}}}
| descobridor = {{{descobridor|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Galáxia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Galáxia
| nome = Galáxia de Andrômeda (M31)
| tipo = Espiral (SA(s)b)
| constelação = Andrômeda
| distância = 2,54 milhões de anos-luz
| magnitude = +3,44
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Constelação',
    title: 'Predefinição:Info/Constelação',
    revId: 'rev_wp_tpl_info_constelacao',
    summary: 'Ficha astronômica para as 88 constelações oficiais da União Astronômica Internacional',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox constelação
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Constelação da UAI
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| genitivo = {{{genitivo|}}}
| abreviatura = {{{abreviatura|}}}
| área = {{{área|}}}
| estrela_brilhante = {{{estrela_brilhante|}}}
| vizinhas = {{{vizinhas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Constelação}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Constelação
| nome = Cruzeiro do Sul
| genitivo = Crucis
| abreviatura = Cru
| área = 68 graus quadrados
| estrela_brilhante = Acrux (α Crucis)
| vizinhas = Centaurus, Musca
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Anime',
    title: 'Predefinição:Info/Anime',
    revId: 'rev_wp_tpl_info_anime',
    summary: 'Ficha cultural para séries de anime, mangás, light novels e OVAs',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox animangá
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{gênero|Anime / Mangá}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| criador = {{{criador|}}}
| gênero = {{{gênero|}}}
| estúdio = {{{estúdio|}}}
| emissora = {{{emissora|}}}
| episódios = {{{episódios|}}}
| volumes = {{{volumes|}}}
| ano = {{{ano|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Animangá}}\` / \`{{Info/Anime}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Anime
| nome = A Viagem de Chihiro
| criador = Hayao Miyazaki
| gênero = Fantasia, Aventura
| estúdio = Studio Ghibli
| ano = 2001
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Podcast',
    title: 'Predefinição:Info/Podcast',
    revId: 'rev_wp_tpl_info_podcast',
    summary: 'Caixa informativa para programas em áudio digital, videocasts e web-séries em podcast',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox podcast
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{gênero|Podcast}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| apresentador = {{{apresentador|}}}
| gênero = {{{gênero|}}}
| idioma = {{{idioma|}}}
| episódios = {{{episódios|}}}
| duração = {{{duração|}}}
| plataforma = {{{plataforma|}}}
| início = {{{início|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Podcast}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Podcast
| nome = Ciência Aberta Cast
| apresentador = Equipe Editorial
| gênero = Divulgação científica
| idioma = Português
| episódios = 120
| duração = 45 min
| início = 2023
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Console',
    title: 'Predefinição:Info/Console',
    revId: 'rev_wp_tpl_info_console',
    summary: 'Ficha técnica de hardware para consoles de videogame de mesa e portáteis',
    extraCategories: ['Predefinições de infobox', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox console
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{geração|Console de videogame}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| fabricante = {{{fabricante|}}}
| geração = {{{geração|}}}
| lançamento = {{{lançamento|}}}
| descontinuado = {{{descontinuado|}}}
| mídia = {{{mídia|}}}
| cpu = {{{cpu|}}}
| vendas = {{{vendas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Console}}\` / \`{{Info/Videogame}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Console
| nome = Super Nintendo Entertainment System
| fabricante = Nintendo
| geração = Quarta geração (16-bit)
| lançamento = 21 de novembro de 1990
| mídia = Cartucho
| vendas = 49,1 milhões de unidades
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Instrumento_musical',
    title: 'Predefinição:Info/Instrumento musical',
    revId: 'rev_wp_tpl_info_instrumento_musical',
    summary: 'Ficha organológica para instrumentos musicais acústicos e eletrônicos',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox instrumento musical
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{classificação|Instrumento musical}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| classificação = {{{classificação|}}}
| extensão_sonora = {{{extensão_sonora|}}}
| origem = {{{origem|}}}
| materiais = {{{materiais|}}}
| músicos = {{{músicos|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Instrumento musical}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Instrumento_musical
| nome = Violão
| classificação = Cordofone beliscado
| origem = Península Ibérica
| materiais = Madeira (jacarandá, abeto), cordas de náilon ou aço
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },

  // =========================================================================
  // 21. MANUTENÇÃO, QUALIDADE E MARCAÇÕES INLINE DA WIKIPÉDIA
  // =========================================================================
  {
    slug: 'Predefinição:Anexo_destacado',
    title: 'Predefinição:Anexo destacado',
    revId: 'rev_wp_tpl_anexo_destacado',
    summary: 'Selo superior indicando que a lista ou anexo foi eleito conteúdo destacado pela comunidade',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-semibold"><span>⭐</span><span>Anexo / Lista Destacada</span>{{#if:{{{1|}}}|<span class="font-normal opacity-80">({{{1}}})</span>|}}</div></includeonly><noinclude>
Equivalente à \`{{Anexo destacado}}\` da Wikipédia em português para listas e anexos que atingiram excelência editorial.

== Uso ==
<syntaxhighlight lang="text">
{{Anexo_destacado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Portal_destacado',
    title: 'Predefinição:Portal destacado',
    revId: 'rev_wp_tpl_portal_destacado',
    summary: 'Selo indicando que um portal temático foi reconhecido como destaque editorial',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-indigo-400 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 text-xs font-semibold"><span>🌐</span><span>Portal Destacado</span>{{#if:{{{1|}}}|<span class="font-normal opacity-80">— {{{1}}}</span>|}}</div></includeonly><noinclude>
Equivalente à \`{{Portal destacado}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Portal_destacado|Transporte ferroviário}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Não_enciclopédico',
    title: 'Predefinição:Não enciclopédico',
    revId: 'rev_wp_tpl_nao_enciclopedico',
    summary: 'Aviso de manutenção indicando que o texto apresenta tom ensaístico, opinativo ou não enciclopédico',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Texto não enciclopédico|texto=Esta página ou seção parece conter linguagem opinativa, ensaio pessoal ou formato incompatível com o estilo enciclopédico neutro.{{#if:{{{motivo|}}}| Motivo: {{{motivo}}}.|}}|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Não enciclopédico}}\` / \`{{Tom opinativo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Não_enciclopédico|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sinopse_longa',
    title: 'Predefinição:Sinopse longa',
    revId: 'rev_wp_tpl_sinopse_longa',
    summary: 'Aviso para seções de enredo ou sinopse de filmes, livros e jogos excessivamente detalhadas',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Resumo de enredo muito longo|texto=O resumo da trama desta obra está excessivamente detalhado. Recomenda-se condensar a sinopse mantendo foco nos acontecimentos principais e na análise crítica.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Sinopse longa}}\` / \`{{Plot}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sinopse_longa|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Trivialidade',
    title: 'Predefinição:Trivialidade',
    revId: 'rev_wp_tpl_trivialidade',
    summary: 'Sinaliza seção com curiosidades soltas que devem ser integradas ao corpo do artigo ou removidas',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Seção de trivialidades|texto=Esta seção contém uma lista de fatos triviais ou desconexos. Informações relevantes e verificáveis devem ser integradas de forma orgânica ao texto principal.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Trivialidade}}\` / \`{{Trivia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Trivialidade|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Atualizar_seção',
    title: 'Predefinição:Atualizar seção',
    revId: 'rev_wp_tpl_atualizar_secao',
    summary: 'Banner específico de manutenção sinalizando que uma seção do artigo está desatualizada',
    extraCategories: ['Predefinições de manutenção', 'Artigos desatualizados'],
    content: `<includeonly>{{Ambox|tipo=aviso|título=Seção desatualizada|texto=Esta seção específica necessita de atualização para incorporar dados, normas ou acontecimentos recentes.{{#if:{{{1|}}}| Detalhe: {{{1}}}.|}}|data={{{data|}}}}}[[Categoria:Artigos desatualizados]]</includeonly><noinclude>
Equivalente à \`{{Atualizar seção}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Atualizar_seção|Frota operacional de 2026|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Revisão_ortográfica',
    title: 'Predefinição:Revisão ortográfica',
    revId: 'rev_wp_tpl_revisao_ortografica',
    summary: 'Marcação editorial solicitando revisão gramatical, ortográfica e de concordância',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Revisão ortográfica e gramatical|texto=Este texto apresenta desvios ortográficos, problemas de pontuação ou concordância e requer revisão linguística para adequação à norma culta.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Revisão ortográfica}}\` / \`{{Copy edit}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Revisão_ortográfica|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Formatar_artigo',
    title: 'Predefinição:Formatar artigo',
    revId: 'rev_wp_tpl_formatar_artigo',
    summary: 'Aviso solicitando organização de seções, negrito inicial, infobox e formatação ao livro de estilo',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Formatar conforme o livro de estilo|texto=Este artigo precisa de padronização estrutural (títulos de seção, introdução objetiva, ligações internas e formatação de referências).|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Formatar artigo}}\` / \`{{Cleanup}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Formatar_artigo|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Controvérsia',
    title: 'Predefinição:Controvérsia',
    revId: 'rev_wp_tpl_controversia',
    summary: 'Aviso indicando que o artigo aborda tema controverso e exige equilíbrio rigoroso de fontes',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox|tipo=aviso|título=Tema controverso — mantenha a neutralidade|texto=Este artigo trata de um assunto objeto de debate ou controvérsia pública. Edições devem apresentar todos os pontos de vista relevantes com peso proporcional e fontes independentes.|data={{{data|}}}}}</includeonly><noinclude>
Equivalente à \`{{Controvérsia}}\` / \`{{Controversial}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Controvérsia|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_revisão',
    title: 'Predefinição:Em revisão',
    revId: 'rev_wp_tpl_em_revisao',
    summary: 'Banner indicando que o artigo passa por avaliação por pares ou candidatura a destaque',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de comunidade'],
    content: `<includeonly>{{Ambox|tipo=nota|título=Artigo em processo de revisão|texto=Este verbete está sob revisão editorial ou candidatura a artigo bom/destacado. Sugestões de melhoria podem ser deixadas na página de discussão.{{#if:{{{revisor|}}}| Revisor: {{{revisor}}}.|}}|data={{{data|}}}}}</includeonly><noinclude>
Equivalente à \`{{Em revisão}}\` / \`{{Peer review}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Em_revisão|revisor=EditorExemplo|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Carece_de_verificação',
    title: 'Predefinição:Carece de verificação',
    revId: 'rev_wp_tpl_carece_verificacao',
    summary: 'Marcação inline [verificar] alertando que uma informação específica precisa ser conferida na fonte',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] text-amber-700 dark:text-amber-400 font-semibold" title="Esta afirmação carece de verificação direta na fonte citada">[verificar{{#if:{{{data|}}}| ({{{data}}})|}}]</sup></includeonly><noinclude>
Equivalente à \`{{Verificar}}\` / \`{{Verify source}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A linha atingiu 120 km de extensão em 2025.{{Carece_de_verificação}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Exemplo_necessário',
    title: 'Predefinição:Exemplo necessário',
    revId: 'rev_wp_tpl_exemplo_necessario',
    summary: 'Marcação inline [exemplo necessário] solicitando caso ilustrativo ou evidência concreta',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] text-blue-700 dark:text-blue-400 font-semibold" title="Esta afirmação genérica se beneficiaria de um exemplo concreto com fonte">[exemplo necessário]</sup></includeonly><noinclude>
Equivalente à \`{{Exemplo necessário}}\` / \`{{Example needed}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Vários municípios adotaram o modelo posteriormente.{{Exemplo_necessário}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Segundo_quem',
    title: 'Predefinição:Segundo quem',
    revId: 'rev_wp_tpl_segundo_quem',
    summary: 'Marcação inline [segundo quem?] sinalizando opiniões ou avaliações atribuídas de forma vaga',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] text-amber-700 dark:text-amber-400 font-semibold" title="Especifique qual autor, entidade ou crítico sustenta esta afirmação">[segundo quem?]</sup></includeonly><noinclude>
Equivalente à \`{{Segundo quem}}\` / \`{{According to whom}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A obra é considerada um marco arquitetônico.{{Segundo_quem}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Paywall',
    title: 'Predefinição:Paywall',
    revId: 'rev_wp_tpl_paywall',
    summary: 'Etiqueta inline avisando que a fonte externa citada exige assinatura ou registro pago',
    extraCategories: ['Predefinições de citação', 'Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-medium" title="O acesso integral a esta fonte pode exigir assinatura paga">🔒 subscrição necessária</span></includeonly><noinclude>
Equivalente à \`{{Paywall}}\` / \`{{Subscrição}}\` da Wikipédia em referências jornalísticas e periódicos.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_jornal|título=Matéria especial|jornal=Diário|url=https://exemplo.com}} {{Paywall}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },

  // =========================================================================
  // 22. CITAÇÕES, IDENTIFICADORES ACADÊMICOS E CULTURAIS
  // =========================================================================
  {
    slug: 'Predefinição:Citar_álbum',
    title: 'Predefinição:Citar álbum',
    revId: 'rev_wp_tpl_citar_album',
    summary: 'Formata referências extraídas de encartes e notas técnicas de álbuns musicais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{artista|}}}|{{{artista}}} |}}({{{ano|{{{data|s.d.}}}}}}). ''{{{título|{{{titulo|Álbum}}}}}}'' (encarte de álbum){{#if:{{{gravadora|}}}|. {{{gravadora}}}|}}{{#if:{{{catálogo|}}}| ({{{catálogo}}})|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar álbum}}\` / \`{{Cite album notes}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_álbum|artista=Elis Regina & Tom Jobim|título=Elis & Tom|gravadora=Philips Records|ano=1974}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_revista',
    title: 'Predefinição:Citar revista',
    revId: 'rev_wp_tpl_citar_revista',
    summary: 'Formata citações de reportagens e entrevistas publicadas em revistas impressas ou digitais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|«[{{{url}}} {{{título|{{{titulo|Artigo de revista}}}}}}]»|«{{{título|{{{titulo|Artigo de revista}}}}}}»}}{{#if:{{{revista|}}}|. ''{{{revista}}}''|}}{{#if:{{{edição|}}}| (n.º {{{edição}}})|}}{{#if:{{{data|}}}|, {{{data}}}|}}{{#if:{{{páginas|}}}|, pp. {{{páginas}}}|}}{{#if:{{{issn|}}}|. ISSN {{{issn}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar revista}}\` / \`{{Cite magazine}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_revista|autor=Oliveira, Ana|título=O futuro dos trilhos urbanos|revista=Revista Engenharia|edição=645|data=2026|páginas=22–29}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_filme',
    title: 'Predefinição:Citar filme',
    revId: 'rev_wp_tpl_citar_filme',
    summary: 'Formata referências a filmes, longas-metragens e documentários audiovisuais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{diretor|}}}|{{{diretor}}} (direção). |}}''{{{título|{{{titulo|Obra audiovisual}}}}}}'' (filme/documentário){{#if:{{{país|}}}|. {{{país}}}|}}{{#if:{{{distribuidora|}}}|: {{{distribuidora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{duração|}}}| ({{{duração}}})|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar filme}}\` / \`{{Cite AV media}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_filme|título=Central do Brasil|diretor=Walter Salles|país=Brasil|ano=1998|duração=110 min}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bibcode',
    title: 'Predefinição:Bibcode',
    revId: 'rev_wp_tpl_bibcode',
    summary: 'Cria ligação externa formatada para identificadores astronômicos NASA ADS Bibcode',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">[[Bibcode]]: [https://ui.adsabs.harvard.edu/abs/{{{1|}}} {{{1|2026ApJ...000..000A}}}]</span></includeonly><noinclude>
Equivalente à \`{{Bibcode}}\` da Wikipédia para artigos de astronomia e astrofísica.

== Uso ==
<syntaxhighlight lang="text">
{{Bibcode|1998AJ....116.1009R}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:JSTOR',
    title: 'Predefinição:JSTOR',
    revId: 'rev_wp_tpl_jstor',
    summary: 'Cria ligação externa formatada para identificadores de artigos científicos no JSTOR',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">JSTOR: [https://www.jstor.org/stable/{{{1|}}} {{{1|000000}}}]</span></includeonly><noinclude>
Equivalente à \`{{JSTOR}}\` da Wikipédia para citações acadêmicas.

== Uso ==
<syntaxhighlight lang="text">
{{JSTOR|2303923}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:S2CID',
    title: 'Predefinição:S2CID',
    revId: 'rev_wp_tpl_s2cid',
    summary: 'Cria ligação externa para identificadores de artigos no Semantic Scholar (S2CID)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">S2CID: [https://api.semanticscholar.org/CorpusID:{{{1|}}} {{{1|000000}}}]</span></includeonly><noinclude>
Equivalente à \`{{S2CID}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{S2CID|14892145}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:IMDb',
    title: 'Predefinição:IMDb',
    revId: 'rev_wp_tpl_imdb',
    summary: 'Link padronizado de ligações externas para fichas de filmes, séries ou artistas no IMDb',
    extraCategories: ['Predefinições de citação', 'Predefinições de navegação'],
    content: `<includeonly><span class="text-xs">🎬 [https://www.imdb.com/{{#switch:{{lc:{{{tipo|title}}}}}|name|pessoa|ator=name|title}}/{{{id|{{{1|tt0000000}}}}}}/ '''{{{nome|{{{2|{{PAGENAME}}}}}}''' no IMDb]</span></includeonly><noinclude>
Equivalente à \`{{IMDb}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
* {{IMDb|id=tt0140888|nome=Central do Brasil|tipo=title}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:MusicBrainz',
    title: 'Predefinição:MusicBrainz',
    revId: 'rev_wp_tpl_musicbrainz',
    summary: 'Link padronizado para registros de artistas, álbuns e obras musicais no MusicBrainz',
    extraCategories: ['Predefinições de citação', 'Predefinições de navegação'],
    content: `<includeonly><span class="text-xs">🎵 [https://musicbrainz.org/{{{tipo|artist}}}/{{{1|}}} {{{nome|{{{2|{{PAGENAME}}}}}}}} no MusicBrainz]</span></includeonly><noinclude>
Equivalente à \`{{MusicBrainz}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{MusicBrainz|00000000-0000-0000-0000-000000000000|tipo=artist|nome=Artista Exemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:OpenLibrary',
    title: 'Predefinição:OpenLibrary',
    revId: 'rev_wp_tpl_openlibrary',
    summary: 'Link formatado para edições, obras ou autores catalogados na Open Library',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">📚 [https://openlibrary.org/works/{{{1|}}} {{{título|{{{2|Obra na Open Library}}}}}}] (Open Library: {{{1|OL1W}}})</span></includeonly><noinclude>
Equivalente à \`{{Open Library}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{OpenLibrary|OL26320A|Dom Casmurro}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lattes',
    title: 'Predefinição:Lattes',
    revId: 'rev_wp_tpl_lattes',
    summary: 'Link oficial para o Currículo Lattes (CNPq) de pesquisadores e docentes brasileiros',
    extraCategories: ['Predefinições de citação', 'Predefinições de navegação'],
    content: `<includeonly><span class="text-xs">🎓 [http://lattes.cnpq.br/{{{1|}}} Currículo Lattes de {{{2|{{PAGENAME}}}}}] (CNPq)</span></includeonly><noinclude>
Equivalente à \`{{Lattes}}\` amplamente usada na Wikipédia em português em biografias de cientistas e professores.

== Uso ==
<syntaxhighlight lang="text">
* {{Lattes|1234567890123456|Nome do Pesquisador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:IBGE',
    title: 'Predefinição:IBGE',
    revId: 'rev_wp_tpl_ibge',
    summary: 'Link oficial padronizado para o portal Cidades@ e estatísticas municipais do IBGE',
    extraCategories: ['Predefinições de citação', 'Geografia'],
    content: `<includeonly><span class="text-xs">🗺️ [https://cidades.ibge.gov.br/brasil/{{{uf|sp}}}/{{{1|sao-paulo}}}/panorama Dados oficiais no portal IBGE Cidades@]{{#if:{{{código|}}}| (Código IBGE: \`{{{código}}}\`)|}}</span></includeonly><noinclude>
Equivalente à \`{{IBGE}}\` da Wikipédia em português para municípios e estados brasileiros.

== Uso ==
<syntaxhighlight lang="text">
* {{IBGE|sao-paulo|uf=sp|código=3550308}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Domínio_público',
    title: 'Predefinição:Domínio público',
    revId: 'rev_wp_tpl_dominio_publico',
    summary: 'Caixa de atribuição indicando que parte do texto foi adaptada de obra em domínio público',
    extraCategories: ['Predefinições de citação', 'Predefinições de manutenção'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-[11px] text-gray-700 dark:text-gray-300">⚖️ ''Este artigo incorpora texto de uma publicação atualmente em '''[[Direitos autorais|domínio público]]''': {{{1|Fonte original não especificada}}}.''</div></includeonly><noinclude>
Equivalente à \`{{Domínio público}}\` / \`{{IncorporaTextoPD}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Domínio_público|Encyclopædia Britannica (11.ª edição, 1911)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Q',
    title: 'Predefinição:Q',
    revId: 'rev_wp_tpl_q',
    summary: 'Cria link direto formatado para itens semânticos (Q-IDs) no repositório Wikidata',
    extraCategories: ['Predefinições de citação', 'Predefinições de navegação'],
    content: `<includeonly><span class="text-xs font-mono">[https://www.wikidata.org/wiki/{{{1|Q42}}} {{#if:{{{2|}}}|{{{2}}} ({{{1|Q42}}})|{{{1|Q42}}}}}]</span></includeonly><noinclude>
Equivalente à \`{{Q}}\` da Wikipédia para referenciar identificadores semânticos do Wikidata em discussões e documentações.

== Uso ==
<syntaxhighlight lang="text">
{{Q|Q174|São Paulo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },

  // =========================================================================
  // 23. NAVEGAÇÃO, FORMATAÇÃO, LISTAS E ESPORTES
  // =========================================================================
  {
    slug: 'Predefinição:Outros_significados',
    title: 'Predefinição:Outros significados',
    revId: 'rev_wp_tpl_outros_significados',
    summary: 'Nota de desambiguação no topo do artigo direcionando para outros sentidos do mesmo termo',
    extraCategories: ['Predefinições de navegação', 'Desambiguação'],
    content: `<includeonly><div class="my-1.5 pl-6 text-xs italic text-gray-600 dark:text-gray-400">↳ Nota: Para outros significados, veja [[{{{1|{{PAGENAME}} (desambiguação)}}}]].</div></includeonly><noinclude>
Equivalente à \`{{Outros significados}}\` / \`{{Other uses}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Outros_significados|São Paulo (desambiguação)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ver_lista',
    title: 'Predefinição:Ver lista',
    revId: 'rev_wp_tpl_ver_lista',
    summary: 'Hatnote direcionando o leitor de uma seção para o anexo ou lista completa correspondente',
    extraCategories: ['Predefinições de navegação'],
    content: `<includeonly><div class="my-1.5 pl-6 text-xs italic text-gray-600 dark:text-gray-400">↳ Ver lista completa: '''[[{{{1|Lista}}}]]'''</div></includeonly><noinclude>
Equivalente à \`{{Ver lista}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ver_lista|Lista_de_estações_da_CPTM}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Topo',
    title: 'Predefinição:Topo',
    revId: 'rev_wp_tpl_topo',
    summary: 'Link discreto para retornar rapidamente ao início de páginas extensas',
    extraCategories: ['Predefinições de navegação', 'Predefinições de formatação'],
    content: `<includeonly><div class="my-1 text-right text-[11px]"><a href="#top" class="text-[#3366cc] dark:text-[#729fcf] hover:underline">↑ {{{1|Voltar ao topo}}}</a></div></includeonly><noinclude>
Equivalente à \`{{Topo}}\` / \`{{Back to top}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Topo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Hlist',
    title: 'Predefinição:Hlist',
    revId: 'rev_wp_tpl_hlist_wiki',
    summary: 'Renderiza itens em lista horizontal separada por pontos médios (equivalente à {{hlist}})',
    extraCategories: ['Predefinições de formatação', 'Predefinições de navegação'],
    content: `<includeonly><span class="inline-flex flex-wrap items-center gap-x-1.5 text-xs"><span>{{{1|}}}</span>{{#if:{{{2|}}}|<span class="opacity-50">·</span><span>{{{2}}}</span>|}}{{#if:{{{3|}}}|<span class="opacity-50">·</span><span>{{{3}}}</span>|}}{{#if:{{{4|}}}|<span class="opacity-50">·</span><span>{{{4}}}</span>|}}{{#if:{{{5|}}}|<span class="opacity-50">·</span><span>{{{5}}}</span>|}}{{#if:{{{6|}}}|<span class="opacity-50">·</span><span>{{{6}}}</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{hlist}}\` da Wikipédia para listas horizontais dentro de infoboxes e caixas de navegação (Navbox).

== Uso ==
<syntaxhighlight lang="text">
{{Hlist|São Paulo|Rio de Janeiro|Belo Horizonte|Curitiba}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ubl',
    title: 'Predefinição:Ubl',
    revId: 'rev_wp_tpl_ubl',
    summary: 'Lista vertical limpa sem marcadores (equivalente à {{ubl}} / {{unbulleted list}})',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="space-y-0.5 text-xs leading-snug"><div>{{{1|}}}</div>{{#if:{{{2|}}}|<div>{{{2}}}</div>|}}{{#if:{{{3|}}}|<div>{{{3}}}</div>|}}{{#if:{{{4|}}}|<div>{{{4}}}</div>|}}{{#if:{{{5|}}}|<div>{{{5}}}</div>|}}{{#if:{{{6|}}}|<div>{{{6}}}</div>|}}</div></includeonly><noinclude>
Equivalente à \`{{ubl}}\` (\`{{unbulleted list}}\`) da Wikipédia para empilhar valores sem marcadores dentro de infoboxes e tabelas.

== Uso ==
<syntaxhighlight lang="text">
{{Ubl|Linha 7–Rubi|Linha 10–Turquesa|Linha 11–Coral|Linha 12–Safira|Linha 13–Jade}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sigla',
    title: 'Predefinição:Sigla',
    revId: 'rev_wp_tpl_sigla',
    summary: 'Exibe sigla em destaque tipográfico com significado completo em dica suspensa (<abbr>)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><abbr class="cursor-help border-b border-dotted border-gray-400 dark:border-gray-600 no-underline font-medium" title="{{{2|Significado da sigla}}}">{{{1|SIGLA}}}</abbr></includeonly><noinclude>
Equivalente à \`{{Sigla}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A {{Sigla|CPTM|Companhia Paulista de Trens Metropolitanos}} opera na Região Metropolitana de São Paulo.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bloco_de_citação',
    title: 'Predefinição:Bloco de citação',
    revId: 'rev_wp_tpl_bloco_citacao',
    summary: 'Caixa de citação extensa recuada com borda lateral, autor e referência da obra',
    extraCategories: ['Predefinições de formatação', 'Predefinições de citação'],
    content: `<includeonly><blockquote class="my-3 pl-4 pr-3 py-2 border-l-4 border-[#3366cc] dark:border-[#729fcf] bg-[#f8f9fa] dark:bg-gray-900/70 rounded-r text-xs leading-relaxed text-gray-800 dark:text-gray-200"><div class="italic">{{{1|Texto da citação.}}}</div>{{#if:{{{autor|{{{2|}}}}}}|<footer class="mt-1.5 not-italic text-[11px] font-semibold text-gray-600 dark:text-gray-400">— {{{autor|{{{2}}}}}}{{#if:{{{fonte|{{{3|}}}}}}|, em ''{{{fonte|{{{3}}}}}}''|}}</footer>|}}</blockquote></includeonly><noinclude>
Equivalente à \`{{Bloco de citação}}\` / \`{{Quote}}\` da Wikipédia para citações literais longas.

== Uso ==
<syntaxhighlight lang="text">
{{Bloco_de_citação|A informação livre fortalece a ciência e a educação.|autor=Autor Exemplo|fonte=Manual Aberto}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Estrelas',
    title: 'Predefinição:Estrelas',
    revId: 'rev_wp_tpl_estrelas',
    summary: 'Exibe avaliação visual de 1 a 5 estrelas para recepção crítica de filmes, álbuns e jogos',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs font-medium" title="Avaliação: {{{1|5}}} de 5"><span class="text-amber-500 tracking-tight">{{#switch:{{{1|5}}}|1=★☆☆☆☆|2=★★☆☆☆|3=★★★☆☆|4=★★★★☆|5=★★★★★|#default={{{1|★★★★★}}}}}</span>{{#if:{{{2|}}}|<span class="text-[11px] text-gray-600 dark:text-gray-400">({{{2}}})</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Classificação}}\` / \`{{Rating}}\` da Wikipédia em tabelas de recepção crítica.

== Uso ==
<syntaxhighlight lang="text">
{{Estrelas|4|4/5 estrelas}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Inflação',
    title: 'Predefinição:Inflação',
    revId: 'rev_wp_tpl_inflacao',
    summary: 'Nota explicativa para contextualizar valores monetários históricos ajustados pela inflação',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs">{{{1|valor}}} <span class="text-[11px] text-gray-600 dark:text-gray-400" title="Valor referente ao ano-base indicado">(em valores de {{{ano|{{{2|época}}}}}}{{#if:{{{atualizado|}}}|; equivalente a {{{atualizado}}} em {{{ano_atual|2026}}}|}})</span></span></includeonly><noinclude>
Equivalente à \`{{Inflação}}\` da Wikipédia para contextualização histórica de orçamentos, preços e PIB.

== Uso ==
<syntaxhighlight lang="text">
{{Inflação|US$ 10 milhões|ano=1970|atualizado=US$ 81 milhões|ano_atual=2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Matemática',
    title: 'Predefinição:Matemática',
    revId: 'rev_wp_tpl_matematica',
    summary: 'Caixa destacada para enunciados formais de teoremas, lemas, axiomas e demonstrações',
    extraCategories: ['Predefinições de formatação', 'Ciências Exatas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/25 text-xs"><div class="font-bold text-indigo-950 dark:text-indigo-200 mb-1">∑ {{{tipo|Teorema}}}{{#if:{{{nome|}}}| ({{{nome}}})|}}</div><div class="text-gray-800 dark:text-gray-200 leading-relaxed">{{{1|Enunciado formal aqui.}}}</div></div></includeonly><noinclude>
Equivalente à \`{{Teorema}}\` / \`{{Caixa matemática}}\` da Wikipédia para artigos de ciências exatas.

== Uso ==
<syntaxhighlight lang="text">
{{Matemática|tipo=Teorema|nome=Pitágoras|Em qualquer triângulo retângulo, o quadrado da hipotenusa é igual à soma dos quadrados dos catetos: a² + b² = c².}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Gol',
    title: 'Predefinição:Gol',
    revId: 'rev_wp_tpl_gol',
    summary: 'Ícone esportivo de gol marcado com minuto opcional para súmulas e fichas de partidas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-[11px] font-medium" title="Gol marcado">⚽{{#if:{{{1|}}}| <span class="font-mono text-gray-700 dark:text-gray-300">{{{1}}}'</span>|}}{{#if:{{{tipo|}}}| <span class="text-[10px] text-gray-500">({{{tipo}}})</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Gol}}\` / \`{{Goal}}\` da Wikipédia em fichas de jogos de futebol.

== Uso ==
<syntaxhighlight lang="text">
Jogador Exemplo {{Gol|23}} {{Gol|87|tipo=pên.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Cartão_amarelo',
    title: 'Predefinição:Cartão amarelo',
    revId: 'rev_wp_tpl_cartao_amarelo',
    summary: 'Ícone esportivo de advertência disciplinar por cartão amarelo com minuto opcional',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-[11px] font-medium" title="Cartão amarelo"><span class="inline-block w-2.5 h-3.5 rounded-[1px] bg-amber-400 border border-amber-600 align-middle"></span>{{#if:{{{1|}}}| <span class="font-mono text-gray-700 dark:text-gray-300">{{{1}}}'</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Cartão amarelo}}\` / \`{{Yel}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Atleta Exemplo {{Cartão_amarelo|41}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Cartão_vermelho',
    title: 'Predefinição:Cartão vermelho',
    revId: 'rev_wp_tpl_cartao_vermelho',
    summary: 'Ícone esportivo de expulsão por cartão vermelho com minuto opcional',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-[11px] font-medium" title="Cartão vermelho"><span class="inline-block w-2.5 h-3.5 rounded-[1px] bg-red-600 border border-red-800 align-middle"></span>{{#if:{{{1|}}}| <span class="font-mono text-gray-700 dark:text-gray-300">{{{1}}}'</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Cartão vermelho}}\` / \`{{Sent off}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Atleta Exemplo {{Cartão_vermelho|78}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Substituição',
    title: 'Predefinição:Substituição',
    revId: 'rev_wp_tpl_substituicao',
    summary: 'Indica substituição (entrada ou saída) de atleta em súmulas de competições esportivas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-[11px] font-medium" title="{{#switch:{{lc:{{{1|sai}}}}}|entra|in=Entrou em campo|#default=Saiu de campo}}">{{#switch:{{lc:{{{1|sai}}}}}|entra|in=<span class="text-emerald-600 dark:text-emerald-400 font-bold">▲</span>|#default=<span class="text-red-600 dark:text-red-400 font-bold">▼</span>}}{{#if:{{{2|}}}| <span class="font-mono text-gray-700 dark:text-gray-300">{{{2}}}'</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Subon}}\` / \`{{Suboff}}\` da Wikipédia em fichas técnicas de partidas.

== Uso ==
<syntaxhighlight lang="text">
Jogador Titular {{Substituição|sai|64}} / Jogador Reserva {{Substituição|entra|64}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },

  // =========================================================================
  // 24. VOTAÇÕES EM PE, ESTATUTOS E AVISOS DA WIKIPÉDIA EM PORTUGUÊS
  // =========================================================================
  {
    slug: 'Predefinição:Manter',
    title: 'Predefinição:Manter',
    revId: 'rev_wp_tpl_manter',
    summary: 'Selo oficial de parecer/voto pela manutenção da página em Páginas para Eliminar (PE)',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">✔ Manter</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Manter}}\` / \`{{Keep}}\` usada nas deliberações de [[Wiki:Política_de_eliminação|Páginas para Eliminar]].

== Uso ==
<syntaxhighlight lang="text">
* {{Manter}} Notoriedade comprovada por múltiplas fontes independentes.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Eliminar',
    title: 'Predefinição:Eliminar',
    revId: 'rev_wp_tpl_eliminar',
    summary: 'Selo oficial de parecer/voto pela eliminação da página em Páginas para Eliminar (PE)',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-300 dark:border-red-800 font-bold text-[11px]">✖ Eliminar</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Eliminar}}\` / \`{{Delete}}\` usada em Páginas para Eliminar.

== Uso ==
<syntaxhighlight lang="text">
* {{Eliminar}} Tema não atende aos critérios de notoriedade enciclopédica.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fundir',
    title: 'Predefinição:Fundir',
    revId: 'rev_wp_tpl_fundir',
    summary: 'Selo oficial de parecer pela fusão do conteúdo com outro artigo existente',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-800 font-bold text-[11px]">🔀 Fundir</span>{{#if:{{{1|}}}| com [[{{{1}}}]]|}}</includeonly><noinclude>
Equivalente à \`{{Fundir}}\` / \`{{Merge}}\` em debates editoriais.

== Uso ==
<syntaxhighlight lang="text">
* {{Fundir|Artigo_Principal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mover',
    title: 'Predefinição:Mover',
    revId: 'rev_wp_tpl_mover',
    summary: 'Selo oficial de parecer pela movimentação ou redirecionamento do título em discussão',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-300 dark:border-sky-800 font-bold text-[11px]">➡️ Mover</span>{{#if:{{{1|}}}| para [[{{{1}}}]]|}}</includeonly><noinclude>
Equivalente à \`{{Mover}}\` / \`{{Move}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
* {{Mover|Título_Padronizado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Eliminador',
    title: 'Predefinição:Eliminador',
    revId: 'rev_wp_tpl_eliminador',
    summary: 'Caixa de usuário identificando editores com estatuto de Eliminador de páginas',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-rose-300 dark:border-rose-800 bg-rose-50/75 dark:bg-rose-950/30 text-xs text-rose-950 dark:text-rose-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">🗑️</span><div>'''Eliminador(a):''' Esta conta possui o estatuto técnico de '''Eliminador''' para avaliar pedidos de eliminação rápida e encerrar consensos em Páginas para Eliminar.</div></div></includeonly><noinclude>
Equivalente à \`{{User eliminador}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Eliminador}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Reversor',
    title: 'Predefinição:Reversor',
    revId: 'rev_wp_tpl_reversor',
    summary: 'Caixa de usuário identificando editores com permissão de Reversor no combate ao vandalismo',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-sky-300 dark:border-sky-800 bg-sky-50/75 dark:bg-sky-950/30 text-xs text-sky-950 dark:text-sky-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">↩️</span><div>'''Reversor(a):''' Este usuário possui ferramentas de '''Reversor''' para patrulhamento das [[Especial:Mudanças_recentes|mudanças recentes]] e reversão rápida de vandalismos.</div></div></includeonly><noinclude>
Equivalente à \`{{User reversor}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
{{Reversor}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Autorrevisor',
    title: 'Predefinição:Autorrevisor',
    revId: 'rev_wp_tpl_autorrevisor',
    summary: 'Caixa de usuário identificando editores experientes com estatuto de Autorrevisor',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-teal-300 dark:border-teal-800 bg-teal-50/75 dark:bg-teal-950/30 text-xs text-teal-950 dark:text-teal-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">☑️</span><div>'''Autorrevisor(a):''' As edições desta conta são marcadas automaticamente como patrulhadas devido ao histórico de conformidade com as políticas editoriais.</div></div></includeonly><noinclude>
Equivalente à \`{{User autorrevisor}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
{{Autorrevisor}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tutoria',
    title: 'Predefinição:Tutoria',
    revId: 'rev_wp_tpl_tutoria',
    summary: 'Caixa indicando participação no programa comunitário de tutoria a novos editores',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">🧭</span><div>'''Programa de Tutoria:''' Este editor participa da orientação colaborativa de novos usuários sobre sintaxe wikitexto, fontes fiáveis e boas práticas.{{#if:{{{tutor|}}}| Tutor(a): [[Usuário:{{{tutor}}}]].|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Tutoria}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tutoria|tutor=EditorExperiente}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_guerra_de_edições',
    title: 'Predefinição:Aviso de guerra de edições',
    revId: 'rev_wp_tpl_aviso_guerra_edicoes',
    summary: 'Notificação formal em página de discussão alertando sobre reversões repetidas e a regra das três reversões',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold mb-1">⚠️ Aviso sobre guerra de edições{{#if:{{{página|}}}| em [[{{{página}}}]]|}}</div><div>Reversões sucessivas sem busca de consenso violam as políticas de convivência editorial e podem resultar em bloqueio preventivo. Utilize a página de discussão para resolver divergências.</div></div></includeonly><noinclude>
Equivalente à \`{{Aviso-R3R}}\` / \`{{Uw-3rr}}\` enviada a editores envolvidos em disputas de reversão.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_guerra_de_edições|página=Artigo_Exemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Conta_comprometida',
    title: 'Predefinição:Conta comprometida',
    revId: 'rev_wp_tpl_conta_comprometida',
    summary: 'Selo administrativo indicando bloqueio preventivo por suspeita de invasão ou comprometimento de conta',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-600 bg-red-50 dark:bg-red-950/40 text-xs text-red-950 dark:text-red-200"><div class="font-bold mb-1">🔐 Conta preventivamente bloqueada por comprometimento</div><div>Esta conta foi suspensa pela administração por indícios de acesso não autorizado. A reativação depende de comprovação de identidade junto aos [[Especial:Burocratas|burocratas]].{{#if:{{{protocolo|}}}| Protocolo: \`{{{protocolo}}}\`.|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Conta comprometida}}\` / \`{{Compromised account}}\` usada pela administração para proteger contas invadidas.

== Uso ==
<syntaxhighlight lang="text">
{{Conta_comprometida|protocolo=SEC-2026-04}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 25. INFOBOXES TEMÁTICAS ADICIONAIS DA WIKIPÉDIA (Info/*)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Vulcão',
    title: 'Predefinição:Info/Vulcão',
    revId: 'rev_wp_tpl_info_vulcao',
    summary: 'Ficha geológica para vulcões ativos, dormentes, extintos e caldeiras vulcânicas',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox vulcão
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Vulcão}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| altitude = {{{altitude|}}}
| localização = {{{localização|}}}
| cordilheira = {{{cordilheira|}}}
| país = {{{país|}}}
| tipo = {{{tipo|}}}
| última_erupção = {{{última_erupção|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Vulcão}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Vulcão
| nome = Monte Fuji
| altitude = 3 776 m
| país = Japão
| tipo = Estratovulcão
| última_erupção = 1707–1708
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Lago',
    title: 'Predefinição:Info/Lago',
    revId: 'rev_wp_tpl_info_lago',
    summary: 'Ficha hidrográfica para lagos, lagoas, reservatórios e mares interiores',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox lago
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Lago / Lagoa
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| área = {{{área|}}}
| profundidade = {{{profundidade|}}}
| altitude = {{{altitude|}}}
| afluentes = {{{afluentes|}}}
| efluentes = {{{efluentes|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Lago}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Lago
| nome = Lago Titicaca
| localização = Cordilheira dos Andes
| país = Bolívia / Peru
| área = 8 372 km²
| profundidade = 281 m
| altitude = 3 812 m
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Deserto',
    title: 'Predefinição:Info/Deserto',
    revId: 'rev_wp_tpl_info_deserto',
    summary: 'Ficha geográfica e climática para regiões desérticas e semiáridas',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox deserto
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Deserto / Bioma árido
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| área = {{{área|}}}
| comprimento = {{{comprimento|}}}
| clima = {{{clima|}}}
| temperatura = {{{temperatura|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Deserto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Deserto
| nome = Deserto do Atacama
| localização = América do Sul
| país = Chile
| área = 105 000 km²
| clima = Hiperárido frio/temperado
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Parque',
    title: 'Predefinição:Info/Parque',
    revId: 'rev_wp_tpl_info_parque',
    summary: 'Ficha para parques urbanos, reservas ecológicas, parques nacionais e jardins botânicos',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox parque
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Parque}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| área = {{{área|}}}
| fundação = {{{fundação|}}}
| visitantes = {{{visitantes|}}}
| administrador = {{{administrador|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Parque}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Parque
| nome = Parque Ibirapuera
| localização = São Paulo, SP
| país = Brasil
| área = 1,584 km²
| fundação = 21 de agosto de 1954
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Teatro',
    title: 'Predefinição:Info/Teatro',
    revId: 'rev_wp_tpl_info_teatro',
    summary: 'Ficha arquitetônica e cultural para teatros, casas de ópera e salas de concerto',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox teatro
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Teatro / Casa de espetáculos
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| inauguração = {{{inauguração|}}}
| arquiteto = {{{arquiteto|}}}
| capacidade = {{{capacidade|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Teatro}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Teatro
| nome = Theatro Municipal de São Paulo
| localização = Praça Ramos de Azevedo, São Paulo
| inauguração = 12 de setembro de 1911
| arquiteto = Ramos de Azevedo
| capacidade = 1 523 lugares
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Estádio',
    title: 'Predefinição:Info/Estádio',
    revId: 'rev_wp_tpl_info_estadio',
    summary: 'Ficha esportiva e de engenharia para estádios, arenas multiuso e ginásios',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox estádio
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{nome_oficial|Estádio / Arena}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nome_oficial = {{{nome_oficial|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| inauguração = {{{inauguração|}}}
| capacidade = {{{capacidade|}}}
| gramado = {{{gramado|}}}
| mandante = {{{mandante|}}}
| proprietário = {{{proprietário|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Estádio}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Estádio
| nome = Maracanã
| nome_oficial = Estádio Jornalista Mário Filho
| localização = Rio de Janeiro, RJ
| inauguração = 16 de junho de 1950
| capacidade = 78 838 espectadores
| mandante = Flamengo e Fluminense
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Zoológico',
    title: 'Predefinição:Info/Zoológico',
    revId: 'rev_wp_tpl_info_zoologico',
    summary: 'Ficha institucional para jardins zoológicos, aquários públicos e bioparques',
    extraCategories: ['Predefinições de infobox', 'Ciências Biológicas'],
    content: `<includeonly>{{Infobox zoológico
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Jardim zoológico / Bioparque
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| abertura = {{{abertura|}}}
| área = {{{área|}}}
| espécies = {{{espécies|}}}
| animais = {{{animais|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Zoológico}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Zoológico
| nome = Parque Zoológico de São Paulo
| localização = São Paulo, SP
| abertura = 16 de março de 1958
| área = 824 529 m²
| animais = Mais de 3 000 espécimes
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Fóssil',
    title: 'Predefinição:Info/Fóssil',
    revId: 'rev_wp_tpl_info_fossil',
    summary: 'Ficha paleontológica para táxons extintos, dinossauros e registros fósseis',
    extraCategories: ['Predefinições de infobox', 'Ciências Biológicas'],
    content: `<includeonly>{{Infobox fóssil
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{era_geológica|Registro fóssil}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| era_geológica = {{{era_geológica|}}}
| período = {{{período|}}}
| reino = {{{reino|}}}
| família = {{{família|}}}
| espécie = {{{espécie|}}}
| localização = {{{localização|}}}
| descobridor = {{{descobridor|}}}
| descoberta = {{{descoberta|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Fóssil}}\` / \`{{Taxocaixa fóssil}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Fóssil
| nome = Luzia (fóssil)
| era_geológica = Holoceno inicial
| período = Cerca de 11 mil anos AP
| localização = Lapa Vermelha, Lagoa Santa (MG)
| descoberta = 1974–1975
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Mineral',
    title: 'Predefinição:Info/Mineral',
    revId: 'rev_wp_tpl_info_mineral',
    summary: 'Ficha mineralógica com fórmula química, dureza Mohs, sistema cristalino e clivagem',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox mineral
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{fórmula_química|Mineral}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| categoria = {{{categoria|}}}
| fórmula_química = {{{fórmula_química|}}}
| sistema_cristalino = {{{sistema_cristalino|}}}
| cor = {{{cor|}}}
| dureza_mohs = {{{dureza_mohs|}}}
| brilho = {{{brilho|}}}
| clivagem = {{{clivagem|}}}
| densidade = {{{densidade|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Mineral}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Mineral
| nome = Quartzo
| categoria = Tectossilicatos
| fórmula_química = SiO₂
| sistema_cristalino = Trigonal
| dureza_mohs = 7
| brilho = Vítreo
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Sistema_operacional',
    title: 'Predefinição:Info/Sistema operacional',
    revId: 'rev_wp_tpl_info_sistema_operacional',
    summary: 'Ficha técnica de computação para sistemas operacionais, distribuições Linux e kernels',
    extraCategories: ['Predefinições de infobox', 'Computação e Programação'],
    content: `<includeonly>{{Infobox sistema operacional
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{família|Sistema operacional}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| família = {{{família|}}}
| lançamento = {{{lançamento|}}}
| versão_estável = {{{versão|}}}
| núcleo = {{{núcleo|}}}
| interface = {{{interface|}}}
| licença = {{{licença|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Sistema operacional}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Sistema_operacional
| nome = Debian
| desenvolvedor = Projeto Debian
| família = Tipo Unix (GNU/Linux)
| lançamento = 16 de agosto de 1993
| núcleo = Linux / Hurd
| licença = Software livre (DFSG)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Rede_social',
    title: 'Predefinição:Info/Rede social',
    revId: 'rev_wp_tpl_info_rede_social',
    summary: 'Ficha técnica para redes sociais, fóruns e plataformas digitais colaborativas',
    extraCategories: ['Predefinições de infobox', 'Computação e Programação'],
    content: `<includeonly>{{Infobox rede social
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Rede social}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| proprietário = {{{proprietário|}}}
| lançamento = {{{lançamento|}}}
| tipo = {{{tipo|}}}
| usuários = {{{usuários|}}}
| idiomas = {{{idiomas|}}}
| registro = {{{registro|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Rede social}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Rede_social
| nome = Mastodon
| desenvolvedor = Mastodon gGmbH
| lançamento = 5 de outubro de 2016
| tipo = Microblogging descentralizado (ActivityPub)
| registro = Gratuito (por instância)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Prato',
    title: 'Predefinição:Info/Prato',
    revId: 'rev_wp_tpl_info_prato',
    summary: 'Ficha gastronômica para pratos típicos, sobremesas e preparações culinárias regionais',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox prato
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{culinária|Gastronomia}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| culinária = {{{culinária|}}}
| região = {{{região|}}}
| tipo = {{{tipo|}}}
| ingredientes = {{{ingredientes|}}}
| servido = {{{servido|}}}
| temperatura = {{{temperatura|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Alimento}}\` / \`{{Info/Prato}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Prato
| nome = Feijoada brasileira
| culinária = Brasileira
| tipo = Prato principal
| ingredientes = Feijão-preto, carnes suínas e bovinas salgadas, arroz, couve
| servido = Quente
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Bebida',
    title: 'Predefinição:Info/Bebida',
    revId: 'rev_wp_tpl_info_bebida',
    summary: 'Ficha informativa para bebidas tradicionais, cafés, chás, sucos, vinhos e destilados',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox bebida
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Bebida}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| origem = {{{origem|}}}
| fabricante = {{{fabricante|}}}
| teor_alcoólico = {{{teor_alcoólico|}}}
| ingredientes = {{{ingredientes|}}}
| cor = {{{cor|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Bebida}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Bebida
| nome = Chimarrão
| tipo = Infusão
| origem = Bacia do Prata (povos guaranis)
| teor_alcoólico = 0% (não alcoólica)
| ingredientes = Erva-mate e água quente
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Eleição',
    title: 'Predefinição:Info/Eleição',
    revId: 'rev_wp_tpl_info_eleicao',
    summary: 'Ficha institucional para pleitos eleitorais, referendos e votações parlamentares',
    extraCategories: ['Predefinições de infobox', 'Sociedade e Política', 'História'],
    content: `<includeonly>{{Infobox eleição
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{data|Processo eleitoral}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| data = {{{data|}}}
| tipo = {{{tipo|}}}
| eleitorado = {{{eleitorado|}}}
| comparecimento = {{{comparecimento|}}}
| vencedor = {{{vencedor|}}}
| antecessor = {{{antecessor|}}}
| sucessor = {{{sucessor|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Eleição}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Eleição
| nome = Eleição presidencial no Brasil em 2022
| país = Brasil
| data = 2 e 30 de outubro de 2022
| tipo = Direta em dois turnos
| comparecimento = 79,42% (2.º turno)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },

  // =========================================================================
  // 26. MANUTENÇÃO, VERIFICABILIDADE & MARCAÇÕES INLINE
  // =========================================================================
  {
    slug: 'Predefinição:Sem_dados',
    title: 'Predefinição:Sem dados',
    revId: 'rev_wp_tpl_sem_dados',
    summary: 'Marca célula de tabela indicando ausência de dado estatístico ou registro conhecido (s/d)',
    extraCategories: ['Predefinições de formatação', 'Predefinições de manutenção'],
    content: `<includeonly><span class="text-xs text-gray-500 dark:text-gray-400 italic" title="Dados não disponíveis ou não publicados">— ({{{1|s/d}}})</span></includeonly><noinclude>
Equivalente à \`{{SD}}\` / \`{{N/D}}\` da Wikipédia para tabelas estatísticas sem dado oficial divulgado.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_dados}} ou {{Sem_dados|não divulgado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mais_imagens',
    title: 'Predefinição:Mais imagens',
    revId: 'rev_wp_tpl_mais_imagens',
    summary: 'Aviso discreto solicitando diagramas, mapas ou fotografias adicionais para ilustrar o tema',
    extraCategories: ['Predefinições de manutenção', 'Artigos sem imagens'],
    content: `<includeonly>{{Ambox|tipo=nota|título=Necessita de mais imagens ou diagramas|texto=Este artigo beneficiar-se-ia de fotografias, mapas ou esquemas visuais adicionais que auxiliem na compreensão do conteúdo.{{#if:{{{1|}}}| Sugestão: {{{1}}}.|}}|data={{{data|}}}}}[[Categoria:Artigos sem imagens]]</includeonly><noinclude>
Equivalente à \`{{Mais imagens}}\` / \`{{Reqphoto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Mais_imagens|Mapa esquemático das estações|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ligação_externa_excessiva',
    title: 'Predefinição:Ligação externa excessiva',
    revId: 'rev_wp_tpl_ligacao_externa_excessiva',
    summary: 'Aviso de manutenção alertando para excesso de links externos fora da seção apropriada',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Excesso de ligações externas|texto=As ligações externas deste artigo podem não seguir o livro de estilo: evite diretórios de links no corpo do texto e mantenha apenas referências estritamente relevantes ao assunto.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Ligações externas}}\` / \`{{External links}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ligação_externa_excessiva|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tradução_em_curso',
    title: 'Predefinição:Tradução em curso',
    revId: 'rev_wp_tpl_traducao_em_curso',
    summary: 'Aviso de edição ativa sinalizando que o artigo está sendo traduzido de outro idioma',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox|tipo=nota|título=Tradução em andamento|texto=Esta página encontra-se em processo ativo de tradução a partir da Wikipédia em {{{idioma|{{{1|outro idioma}}}}}}. Trechos ainda não convertidos podem permanecer temporariamente ocultos ou em revisão.|data={{{data|}}}}}</includeonly><noinclude>
Equivalente à \`{{Em tradução}}\` / \`{{In use-translation}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tradução_em_curso|inglês|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Traduzir_seção',
    title: 'Predefinição:Traduzir seção',
    revId: 'rev_wp_tpl_traduzir_secao',
    summary: 'Solicita tradução de texto ainda em língua estrangeira dentro de uma seção específica',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=aviso|título=Seção precisa ser traduzida|texto=Esta seção contém trechos não traduzidos para o português{{#if:{{{idioma|}}}| (original em {{{idioma}}})|}}. Ajude a revisar e converter o texto mantendo as fontes originais.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Traduzir seção}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Traduzir_seção|idioma=espanhol|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citação_necessária',
    title: 'Predefinição:Citação necessária',
    revId: 'rev_wp_tpl_citacao_necessaria',
    summary: 'Marcação inline [citação necessária] para afirmações entre aspas ou atribuições sem referência exata',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de fontes'],
    content: `<includeonly><sup class="text-[10px] text-amber-700 dark:text-amber-400 font-semibold" title="Trecho atribuído ou citação direta sem referência verificável">[citação necessária{{#if:{{{data|}}}| ({{{data}}})|}}]</sup></includeonly><noinclude>
Equivalente à \`{{Citação necessária}}\` / \`{{Quote without source}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Segundo relatório da época, a obra seria concluída em três anos.{{Citação_necessária}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desmembrar',
    title: 'Predefinição:Desmembrar',
    revId: 'rev_wp_tpl_desmembrar',
    summary: 'Propõe desmembrar seção ou lista muito extensa para um anexo ou artigo próprio',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox|tipo=aviso|título=Proposta de desmembramento|texto=Sugere-se desmembrar esta seção ou tabela extensa para um artigo ou anexo independente{{#if:{{{1|}}}| com o título '''[[{{{1}}}]]'''|}}, deixando aqui apenas um resumo.|data={{{data|}}}}}</includeonly><noinclude>
Equivalente à \`{{Desmembrar}}\` / \`{{Split section}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Desmembrar|Lista_de_estações_da_CPTM|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Introdução_insuficiente',
    title: 'Predefinição:Introdução insuficiente',
    revId: 'rev_wp_tpl_introducao_insuficiente',
    summary: 'Sinaliza que o parágrafo introdutório é curto demais e não resume os pontos centrais do verbete',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Introdução muito curta|texto=A seção introdutória deste artigo não resume adequadamente os principais pontos desenvolvidos ao longo do texto. Recomenda-se ampliá-la seguindo o livro de estilo.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Lead missing}}\` / \`{{Introdução insuficiente}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Introdução_insuficiente|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Introdução_longa',
    title: 'Predefinição:Introdução longa',
    revId: 'rev_wp_tpl_introducao_longa',
    summary: 'Sinaliza que a introdução está longa ou detalhada demais e deve ser movida às seções internas',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Introdução excessivamente longa|texto=O texto introdutório antes da primeira seção está extenso demais. Considere condensar o resumo inicial e mover detalhes específicos para seções dedicadas.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Lead too long}}\` / \`{{Introdução longa}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Introdução_longa|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Currículo',
    title: 'Predefinição:Currículo',
    revId: 'rev_wp_tpl_curriculo',
    summary: 'Aviso indicando que uma biografia está redigida em formato de currículo ou portfólio pessoal',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Formato semelhante a currículo|texto=Este artigo biográfico parece estruturado como um currículo profissional ou memorial descritivo, devendo ser reescrito em prosa enciclopédica neutra com fontes secundárias.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Currículo}}\` / \`{{Like resume}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Currículo|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Falta_infobox',
    title: 'Predefinição:Falta infobox',
    revId: 'rev_wp_tpl_falta_infobox',
    summary: 'Solicita a inclusão de caixa informativa lateral (Infobox) adequada ao tema do artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly>{{Ambox|tipo=nota|título=Artigo sem caixa informativa (Infobox)|texto=Este verbete se beneficiaria da inclusão de uma predefinição \`{{Info/...}}\` padronizada para resumir seus principais dados técnicos.{{#if:{{{tipo|}}}| Sugestão: \`{{Info/{{{tipo}}}}}\`.|}}|data={{{data|}}}}}</includeonly><noinclude>
Equivalente à \`{{Falta infobox}}\` da Wikipédia lusófona (usada frequentemente em artigos ou páginas de discussão).

== Uso ==
<syntaxhighlight lang="text">
{{Falta_infobox|tipo=Município|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Evento_recente',
    title: 'Predefinição:Evento recente',
    revId: 'rev_wp_tpl_evento_recente',
    summary: 'Marca artigo sobre acontecimento muito recente cujas informações ainda estão sendo consolidadas',
    extraCategories: ['Predefinições de manutenção', 'Eventos atuais'],
    content: `<includeonly>{{Ambox|tipo=nota|título=Acontecimento recente|texto=Este artigo documenta um evento ocorrido recentemente. Os dados e desdobramentos podem passar por revisões frequentes à medida que novas fontes fiáveis forem publicadas.|data={{{data|}}}}}[[Categoria:Eventos atuais]]</includeonly><noinclude>
Equivalente à \`{{Evento recente}}\` / \`{{Recent death}}\` / \`{{Current}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Evento_recente|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Proteção_permanente',
    title: 'Predefinição:Proteção permanente',
    revId: 'rev_wp_tpl_protecao_permanente',
    summary: 'Selo discreto indicando página ou predefinição protegida indefinidamente por alto risco de vandalismo',
    extraCategories: ['Predefinições de administração e burocratas', 'Páginas protegidas'],
    content: `<includeonly><div class="my-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-red-300 dark:border-red-800 bg-red-50/80 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-xs font-medium" title="Proteção administrativa indefinida"><span>🔐</span><span>Página protegida permanentemente</span>{{#if:{{{motivo|}}}|<span class="opacity-80">— {{{motivo}}}</span>|}}</div>[[Categoria:Páginas protegidas]]</includeonly><noinclude>
Equivalente à \`{{Pp-template}}\` / \`{{Proteção permanente}}\` da Wikipédia para predefinições de alto uso e páginas estruturais.

== Uso ==
<syntaxhighlight lang="text">
{{Proteção_permanente|motivo=Predefinição de alto uso}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Esboço_mínimo',
    title: 'Predefinição:Esboço mínimo',
    revId: 'rev_wp_tpl_esboco_minimo',
    summary: 'Marcação para artigo muito curto (esboço mínimo) que precisa urgentemente de ampliação e fontes',
    extraCategories: ['Predefinições de manutenção', 'Esboços'],
    content: `<includeonly><div class="my-3 p-2.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-xs flex items-center gap-2"><span class="text-base leading-none">🌱</span><div>'''Esboço mínimo:''' Este artigo contém apenas informações iniciais sobre '''{{{1|este assunto}}}'''. Você pode ajudar expandindo o texto com contexto enciclopédico e referências verificáveis.</div></div>[[Categoria:Esboços]]</includeonly><noinclude>
Equivalente à \`{{Esboço mínimo}}\` / \`{{Mínimo}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Esboço_mínimo|transporte ferroviário}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },

  // =========================================================================
  // 27. CITAÇÕES, ARQUIVOS DA WEB E PROJETOS TÉCNICOS EXTERNOS
  // =========================================================================
  {
    slug: 'Predefinição:Citar_arXiv',
    title: 'Predefinição:Citar arXiv',
    revId: 'rev_wp_tpl_citar_arxiv',
    summary: 'Formata citações acadêmicas completas para preprints científicos hospedados no arXiv',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}} |}}{{#if:{{{ano|}}}|({{{ano}}}). |}}«{{{título|{{{titulo|Preprint científico}}}}}}». arXiv:[https://arxiv.org/abs/{{{eprint|{{{1|2401.00001}}}}}} {{{eprint|{{{1|2401.00001}}}}}}]{{#if:{{{classe|}}}| [{{{classe}}}]|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar arXiv}}\` / \`{{Cite arXiv}}\` da Wikipédia para referenciar manuscritos científicos em acesso aberto.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_arXiv|autor=Silva, A.|título=Modelos em física teórica|ano=2025|eprint=2501.01234|classe=hep-th}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_bula',
    title: 'Predefinição:Citar bula',
    revId: 'rev_wp_tpl_citar_bula',
    summary: 'Formata referências oficiais a bulas de medicamentos registradas em agências reguladoras',
    extraCategories: ['Predefinições de citação', 'Ciências Biológicas'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{fabricante|}}}|{{{fabricante}}}. |}}''Bula do medicamento {{{medicamento|{{{1|Medicamento}}}}}}''{{#if:{{{agência|}}}| ({{{agência}}})| (ANVISA)}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{url|}}}|. [{{{url}}} Texto integral]|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar bula}}\` da Wikipédia em português para verbetes de farmacologia e medicina.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_bula|medicamento=Paracetamol 500 mg|fabricante=Laboratório Exemplo|agência=ANVISA|ano=2026}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_norma',
    title: 'Predefinição:Citar norma',
    revId: 'rev_wp_tpl_citar_norma',
    summary: 'Formata referências a normas técnicas oficiais (ABNT NBR, ISO, IEC, IETF, DIN)',
    extraCategories: ['Predefinições de citação', 'Ciência e Tecnologia'],
    content: `<includeonly><span class="mw-citation text-xs">{{{entidade|ABNT}}}. ''{{{código|NBR 6023}}}: {{{título|Título da norma técnica}}}''{{#if:{{{ano|}}}|. {{{ano}}}|}}{{#if:{{{url|}}}|. [{{{url}}} Documento oficial]|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar norma}}\` da Wikipédia para referenciar padrões técnicos e normas regulamentadoras.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_norma|entidade=ABNT|código=NBR 6023|título=Informação e documentação — Referências — Elaboração|ano=2018}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Archive_today',
    title: 'Predefinição:Archive today',
    revId: 'rev_wp_tpl_archive_today',
    summary: 'Link padronizado para cópia arquivada de página web preservada no Archive.today / archive.ph',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">[https://archive.today/{{{1|}}} {{{título|{{{2|Cópia arquivada no Archive.today}}}}}}]{{#if:{{{data|}}}| (arquivado em {{{data}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Archive.today}}\` / \`{{Archive.is}}\` da Wikipédia para preservar referências contra links quebrados.

== Uso ==
<syntaxhighlight lang="text">
{{Archive_today|20261127000000/https://exemplo.com|Artigo arquivado|data=27 de novembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:WebCite',
    title: 'Predefinição:WebCite',
    revId: 'rev_wp_tpl_webcite',
    summary: 'Link padronizado para cópia arquivada no repositório WebCite',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">[https://www.webcitation.org/{{{1|}}} {{{título|{{{2|Cópia arquivada no WebCite}}}}}}]{{#if:{{{data|}}}| (arquivado em {{{data}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{WebCite}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{WebCite|6abc12345|Documento preservado|data=2015}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:PubMed',
    title: 'Predefinição:PubMed',
    revId: 'rev_wp_tpl_pubmed',
    summary: 'Link padronizado para o banco bibliográfico biomédico PubMed (NCBI)',
    extraCategories: ['Predefinições de citação', 'Ciências Biológicas'],
    content: `<includeonly><span class="text-xs font-mono">PubMed: [https://pubmed.ncbi.nlm.nih.gov/{{{1|}}}/ {{{1|00000000}}}]</span></includeonly><noinclude>
Equivalente à \`{{PubMed}}\` da Wikipédia em artigos médicos e biológicos.

== Uso ==
<syntaxhighlight lang="text">
{{PubMed|25600000}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:PMC',
    title: 'Predefinição:PMC',
    revId: 'rev_wp_tpl_pmc',
    summary: 'Link direto para artigo científico em texto integral aberto no PubMed Central',
    extraCategories: ['Predefinições de citação', 'Ciências Biológicas'],
    content: `<includeonly><span class="text-xs font-mono">PMC: [https://pmc.ncbi.nlm.nih.gov/articles/PMC{{{1|}}}/ PMC{{{1|000000}}}]</span></includeonly><noinclude>
Equivalente à \`{{PMC}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{PMC|4321000}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:RFC',
    title: 'Predefinição:RFC',
    revId: 'rev_wp_tpl_rfc',
    summary: 'Link oficial para especificações técnicas Request for Comments (IETF)',
    extraCategories: ['Predefinições de citação', 'Computação e Programação'],
    content: `<includeonly><span class="text-xs font-mono">[https://datatracker.ietf.org/doc/html/rfc{{{1|}}} RFC {{{1|9110}}}]</span></includeonly><noinclude>
Equivalente à \`{{RFC}}\` da Wikipédia para artigos de redes, protocolos da internet e segurança.

== Uso ==
<syntaxhighlight lang="text">
O protocolo HTTP é especificado na {{RFC|9110}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:YouTube',
    title: 'Predefinição:YouTube',
    revId: 'rev_wp_tpl_youtube',
    summary: 'Link padronizado de ligações externas para canais oficiais ou vídeos no YouTube',
    extraCategories: ['Predefinições de citação', 'Predefinições de navegação'],
    content: `<includeonly><span class="text-xs">▶️ [https://www.youtube.com/{{#if:{{{canal|}}}|@{{{canal}}}|watch?v={{{1|}}}}} {{{título|{{{2|{{PAGENAME}} no YouTube}}}}}}]</span></includeonly><noinclude>
Equivalente à \`{{YouTube}}\` da Wikipédia para seções de Ligações externas.

== Uso ==
<syntaxhighlight lang="text">
* {{YouTube|canal=cptmoficial|título=Canal oficial da CPTM no YouTube}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:GitHub',
    title: 'Predefinição:GitHub',
    revId: 'rev_wp_tpl_github',
    summary: 'Link padronizado para repositórios de código aberto ou organizações no GitHub',
    extraCategories: ['Predefinições de navegação', 'Computação e Programação'],
    content: `<includeonly><span class="text-xs">💻 [https://github.com/{{{1|}}} {{{nome|{{{2|Repositório {{{1|}}} no GitHub}}}}}}]</span></includeonly><noinclude>
Equivalente à \`{{GitHub}}\` da Wikipédia para artigos de software livre e bibliotecas.

== Uso ==
<syntaxhighlight lang="text">
* {{GitHub|microsoft/TypeScript|Repositório oficial do TypeScript no GitHub}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Meta-Wiki',
    title: 'Predefinição:Meta-Wiki',
    revId: 'rev_wp_tpl_meta_wiki',
    summary: 'Caixa de projeto-irmão direcionando para políticas globais ou coordenação na Meta-Wiki',
    extraCategories: ['Predefinições de navegação', 'Governança'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">🌐</span><div>A [[Meta-Wiki]] mantém documentação de governança global sobre '''[https://meta.wikimedia.org/wiki/{{{1|Main_Page}}} {{{2|{{{1|este tema}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{Meta-Wiki}}\` da Wikipédia para referenciar o Código Universal de Conduta (UCoC) e projetos globais.

== Uso ==
<syntaxhighlight lang="text">
{{Meta-Wiki|Universal_Code_of_Conduct|Código Universal de Conduta}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:MediaWiki',
    title: 'Predefinição:MediaWiki',
    revId: 'rev_wp_tpl_mediawiki',
    summary: 'Caixa de projeto-irmão apontando para manuais técnicos e extensões no MediaWiki.org',
    extraCategories: ['Predefinições de navegação', 'Documentação'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs flex items-center gap-2.5"><span class="text-lg leading-none">🌻</span><div>O portal '''MediaWiki.org''' disponibiliza manuais técnicos sobre '''[https://www.mediawiki.org/wiki/{{{1|MediaWiki}}} {{{2|{{{1|este recurso}}}}}}]'''.</div></div></includeonly><noinclude>
Equivalente à \`{{MediaWiki}}\` da Wikipédia para páginas técnicas e extensões.

== Uso ==
<syntaxhighlight lang="text">
{{MediaWiki|Help:Templates|Ajuda sobre predefinições no MediaWiki}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },

  // =========================================================================
  // 28. FORMATAÇÃO, TIPOGRAFIA, NOTAS EXPLICATIVAS E ESPORTES
  // =========================================================================
  {
    slug: 'Predefinição:Efn',
    title: 'Predefinição:Efn',
    revId: 'rev_wp_tpl_efn',
    summary: 'Insere nota explicativa inline diferenciada das citações bibliográficas (equivalente à {{efn}})',
    extraCategories: ['Predefinições de citação', 'Predefinições de formatação'],
    content: `<includeonly><sup class="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold cursor-help" title="{{{1|Nota explicativa}}}">[nota{{#if:{{{nome|}}}| {{{nome}}}|}}]</sup></includeonly><noinclude>
Equivalente à \`{{efn}}\` (\`{{Nota explicativa}}\`) da Wikipédia para observações editoriais separadas das referências.

== Uso ==
<syntaxhighlight lang="text">
O ramal foi eletrificado em 1957.{{Efn|A conversão para 3 000 V CC ocorreu em etapas até 1959.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Lista_de_notas',
    title: 'Predefinição:Lista de notas',
    revId: 'rev_wp_tpl_lista_de_notas',
    summary: 'Bloco estruturado para agrupar notas explicativas ao final do artigo (equivalente à {{notelist}})',
    extraCategories: ['Predefinições de citação', 'Predefinições de formatação'],
    content: `<includeonly><div class="my-2 p-3 rounded border border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-gray-900/70 text-xs space-y-1"><div class="font-bold text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Notas explicativas</div><div>{{{1|Nenhuma nota explicativa listada.}}}</div></div></includeonly><noinclude>
Equivalente à \`{{notelist}}\` / \`{{Lista de notas}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
== Notas ==
{{Lista_de_notas|# '''a.''': Texto explicativo da primeira nota.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Espaço',
    title: 'Predefinição:Espaço',
    revId: 'rev_wp_tpl_espaco',
    summary: 'Insere espaçamento vertical controlado entre blocos de texto ou caixas informativas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="h-3" aria-hidden="true"></div></includeonly><noinclude>
Equivalente à \`{{Espaço}}\` / \`{{Spacer}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Espaço}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Data_extenso',
    title: 'Predefinição:Data extenso',
    revId: 'rev_wp_tpl_data_extenso',
    summary: 'Exibe data por extenso padronizada no formato lusófono (ex: 1 de dezembro de 2026)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>{{{1|1}}} de {{#switch:{{{2|1}}}|1|01=janeiro|2|02=fevereiro|3|03=março|4|04=abril|5|05=maio|6|06=junho|7|07=julho|8|08=agosto|9|09=setembro|10=outubro|11=novembro|12=dezembro|#default={{{2|janeiro}}}}} de {{{3|2026}}}</span></includeonly><noinclude>
Equivalente à \`{{Dataext}}\` da Wikipédia em português para grafar datas com o mês por extenso em minúsculas.

== Uso ==
<syntaxhighlight lang="text">
{{Data_extenso|28|05|1992}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Intervalo_de_anos',
    title: 'Predefinição:Intervalo de anos',
    revId: 'rev_wp_tpl_intervalo_de_anos',
    summary: 'Formata intervalos cronológicos com travessão enciclopédico sem quebra de linha',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="whitespace-nowrap">{{{1|1992}}}–{{{2|presente}}}</span></includeonly><noinclude>
Equivalente à \`{{Anos}}\` / \`{{Ndash}}\` da Wikipédia para intervalos históricos e mandatos.

== Uso ==
<syntaxhighlight lang="text">
{{Intervalo_de_anos|1992|2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Nota_musical',
    title: 'Predefinição:Nota musical',
    revId: 'rev_wp_tpl_nota_musical',
    summary: 'Exibe símbolos de notação musical (sustenido ♯, bemol ♭, bequadro ♮) em tipografia legível',
    extraCategories: ['Predefinições de formatação', 'Cultura e Artes'],
    content: `<includeonly><span class="font-sans whitespace-nowrap">{{#switch:{{lc:{{{1|s}}}}}|b|bemol=♭|n|bequadro=♮|dobrado-s|##=𝄪|bb=𝄫|#default=♯}}</span></includeonly><noinclude>
Equivalente à \`{{Música}}\` / \`{{Music}}\` da Wikipédia para artigos de teoria musical e partituras.

== Uso ==
<syntaxhighlight lang="text">
Fá{{Nota_musical|s}} menor ou Si{{Nota_musical|b}} maior.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tabela_climática',
    title: 'Predefinição:Tabela climática',
    revId: 'rev_wp_tpl_tabela_climatica',
    summary: 'Quadro resumido de médias climáticas anuais (máxima, mínima e precipitação) para cidades e regiões',
    extraCategories: ['Predefinições de formatação', 'Geografia'],
    content: `<includeonly><div class="my-3 overflow-x-auto rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 p-2.5 text-xs"><div class="font-bold mb-1.5 text-center">🌦️ Dados climáticos médios — {{{local|{{PAGENAME}}}}}</div><div class="grid grid-cols-3 gap-2 text-center"><div class="p-1.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"><div class="text-[10px] text-gray-500">Máxima média</div><div class="font-bold text-red-700 dark:text-red-300">{{{max|25 °C}}}</div></div><div class="p-1.5 rounded bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900"><div class="text-[10px] text-gray-500">Mínima média</div><div class="font-bold text-sky-700 dark:text-sky-300">{{{min|15 °C}}}</div></div><div class="p-1.5 rounded bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900"><div class="text-[10px] text-gray-500">Precipitação anual</div><div class="font-bold text-indigo-700 dark:text-indigo-300">{{{chuva|1 400 mm}}}</div></div></div></div></includeonly><noinclude>
Equivalente simplificado à \`{{Tabela climática}}\` / \`{{Weather box}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tabela_climática|local=São Paulo|max=24,9 °C|min=15,5 °C|chuva=1 658 mm}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Classificação_indicativa',
    title: 'Predefinição:Classificação indicativa',
    revId: 'rev_wp_tpl_classificacao_indicativa',
    summary: 'Exibe selo colorido oficial da Classificação Indicativa brasileira (L, 10, 12, 14, 16, 18)',
    extraCategories: ['Predefinições de formatação', 'Cultura e Artes'],
    content: `<includeonly><span class="inline-flex items-center gap-1.5 text-xs"><span class="inline-flex items-center justify-center w-5 h-5 rounded font-bold text-white text-[10px] {{#switch:{{lc:{{{1|L}}}}}|10=bg-sky-500|12=bg-amber-400 text-black|14=bg-orange-500|16=bg-red-600|18=bg-zinc-900|#default=bg-emerald-600}}" title="Classificação Indicativa (Brasil)">{{#switch:{{lc:{{{1|L}}}}}|10=10|12=12|14=14|16=16|18=18|#default=L}}</span>{{#if:{{{desc|}}}|<span class="text-[11px] text-gray-600 dark:text-gray-400">{{{desc}}}</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Classificação indicativa}}\` / \`{{DJCTQ}}\` amplamente usada na Wikipédia em português em artigos de filmes, séries e jogos.

== Uso ==
<syntaxhighlight lang="text">
{{Classificação_indicativa|L|desc=Livre para todos os públicos}} {{Classificação_indicativa|14}} {{Classificação_indicativa|18}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Medalhista',
    title: 'Predefinição:Medalhista',
    revId: 'rev_wp_tpl_medalhista',
    summary: 'Exibe selo compacto de colocação olímpica/desportiva (1º ouro, 2º prata, 3º bronze)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs">{{#switch:{{{1|1}}}|2|prata=🥈 '''2.º'''|3|bronze=🥉 '''3.º'''|#default=🥇 '''1.º'''}} {{#if:{{{2|}}}|<span>{{{2}}}</span>|}}{{#if:{{{evento|}}}|<span class="text-gray-500">({{{evento}}})</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Medalhista}}\` / \`{{SortMedal}}\` em quadros de competições esportivas.

== Uso ==
<syntaxhighlight lang="text">
{{Medalhista|1|Rebeca Andrade|evento=Solo — Paris 2024}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Placar_agregado',
    title: 'Predefinição:Placar agregado',
    revId: 'rev_wp_tpl_placar_agregado',
    summary: 'Exibe placar agregado de confrontos eliminatórios de ida e volta',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#eaecf0] dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-[11px] font-mono">Agregado: '''{{{1|0}}}–{{{2|0}}}'''{{#if:{{{obs|}}}| ({{{obs}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Placar agregado}}\` da Wikipédia em tabelas de torneios mata-mata.

== Uso ==
<syntaxhighlight lang="text">
{{Placar_agregado|3|2|obs=após prorrogação}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pênalti',
    title: 'Predefinição:Pênalti',
    revId: 'rev_wp_tpl_penalti',
    summary: 'Ícone indicando cobrança de pênalti convertida ou defendida/perdida em disputas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-0.5 text-[11px] font-semibold" title="{{#switch:{{lc:{{{1|sim}}}}}|nao|não|perdido|errado=Pênalti perdido|#default=Pênalti convertido}}">{{#switch:{{lc:{{{1|sim}}}}}|nao|não|perdido|errado=<span class="text-red-600 dark:text-red-400">❌</span>|#default=<span class="text-emerald-600 dark:text-emerald-400">⚽✓</span>}}{{#if:{{{2|}}}| <span class="font-normal">{{{2}}}</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Pengoal}}\` / \`{{Penmiss}}\` da Wikipédia em súmulas de futebol.

== Uso ==
<syntaxhighlight lang="text">
{{Pênalti|sim|Cobrador A}} {{Pênalti|não|Cobrador B}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Troféu',
    title: 'Predefinição:Troféu',
    revId: 'rev_wp_tpl_trofeu',
    summary: 'Etiqueta com ícone de taça para destacar títulos conquistados em listas de palmarés',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] font-semibold">🏆 {{{1|Campeão}}}{{#if:{{{ano|}}}| ({{{ano}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Trophy}}\` / \`{{Campeão}}\` da Wikipédia em biografias esportivas e listas de títulos.

== Uso ==
<syntaxhighlight lang="text">
{{Troféu|Campeonato Brasileiro|ano=2025}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Subscrito',
    title: 'Predefinição:Subscrito',
    revId: 'rev_wp_tpl_subscrito',
    summary: 'Formata caracteres ou índices em subscrito (<sub>) para fórmulas e notações científicas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><sub>{{{1|}}}</sub></includeonly><noinclude>
Equivalente à \`{{Sub}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
H{{Subscrito|2}}O e CO{{Subscrito|2}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sobrescrito',
    title: 'Predefinição:Sobrescrito',
    revId: 'rev_wp_tpl_sobrescrito',
    summary: 'Formata expoentes, ordinais ou marcas em sobrescrito (<sup>)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><sup>{{{1|}}}</sup></includeonly><noinclude>
Equivalente à \`{{Sup}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
10{{Sobrescrito|6}} metros ou 1{{Sobrescrito|o}} lugar.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Versalete',
    title: 'Predefinição:Versalete',
    revId: 'rev_wp_tpl_versalete',
    summary: 'Aplica estilo tipográfico em versalete (small caps) comum em bibliografias e séculos romanos',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="uppercase tracking-wider text-[0.85em] font-medium">{{{1|Texto}}}</span></includeonly><noinclude>
Equivalente à \`{{Versalete}}\` / \`{{Smallcaps}}\` da Wikipédia para estilização editorial de sobrenomes e séculos em romanos.

== Uso ==
<syntaxhighlight lang="text">
Século {{Versalete|xxi}} ou {{Versalete|Assis}}, Machado de.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },

  // =========================================================================
  // 29. COMUNIDADE, WIKIPROJETOS, ARQUIVOS & AÇÕES DE BUROCRACIA
  // =========================================================================
  {
    slug: 'Predefinição:Boas-vindas_IP',
    title: 'Predefinição:Boas-vindas IP',
    revId: 'rev_wp_tpl_boas_vindas_ip',
    summary: 'Mensagem cordial de boas-vindas para editores anônimos incentivando a criação de conta',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold mb-1">👋 Boas-vindas ao WikiWazzimaGiygg!</div><div>Obrigado pelas suas contribuições! Caso deseje acompanhar suas edições no histórico, receber notificações e personalizar o editor, considere [[Especial:Entrar|criar ou conectar uma conta registrada]]. Consulte também [[Ajuda:Wikitexto]].</div></div></includeonly><noinclude>
Equivalente à \`{{Bv-ip}}\` / \`{{Welcome-anon}}\` da Wikipédia lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Boas-vindas_IP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Convite_projeto',
    title: 'Predefinição:Convite projeto',
    revId: 'rev_wp_tpl_convite_projeto',
    summary: 'Caixa de convite amigável convidando editores para colaborar em um WikiProjeto temático',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-blue-300 dark:border-blue-800 bg-blue-50/75 dark:bg-blue-950/30 text-xs text-blue-950 dark:text-blue-200 flex items-center gap-2.5"><span class="text-lg leading-none shrink-0">🧩</span><div>'''Convite para WikiProjeto:''' Olá! Pelo seu interesse em temas relacionados, convidamos você a participar do '''WikiProjeto {{{1|Temático}}}'''.{{#if:{{{convidado_por|}}}| Convite enviado por [[Usuário:{{{convidado_por}}}]].|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Convite}}\` de WikiProjetos na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Convite_projeto|Ferrovias e Metrôs|convidado_por=EditorExemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:WikiProjeto',
    title: 'Predefinição:WikiProjeto',
    revId: 'rev_wp_tpl_wikiprojeto',
    summary: 'Banner de página de discussão vinculando o artigo a um WikiProjeto e registrando qualidade/importância',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-xs"><div class="font-bold text-gray-900 dark:text-gray-100">📁 Este artigo faz parte do âmbito do WikiProjeto {{{1|Geral}}}</div><div class="mt-1 flex flex-wrap gap-2 text-[11px] text-gray-600 dark:text-gray-400"><span>Qualidade: '''{{{qualidade|não avaliada}}}'''</span><span>•</span><span>Importância: '''{{{importância|não avaliada}}}'''</span></div></div></includeonly><noinclude>
Equivalente à \`{{Marca de projeto}}\` / \`{{WikiProjeto}}\` usada nas páginas de discussão da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{WikiProjeto|Transporte ferroviário|qualidade=4|importância=alta}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Escala_de_qualidade',
    title: 'Predefinição:Escala de qualidade',
    revId: 'rev_wp_tpl_escala_qualidade',
    summary: 'Exibe selo colorido da escala oficial de avaliação de artigos da Wikipédia lusófona (1 a 6)',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de manutenção'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold {{#switch:{{lc:{{{1|1}}}}}|6|destaque=bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-400|5|bom=bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-400|4=bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border-sky-300|3=bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-300|#default=bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-300}}">📊 Qualidade {{{1|1}}}</span></includeonly><noinclude>
Equivalente à \`{{Escala}}\` da Wikipédia em português para classificar a maturidade de um artigo (níveis 1 a 6).

== Uso ==
<syntaxhighlight lang="text">
{{Escala_de_qualidade|4}} {{Escala_de_qualidade|6}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Discussão_encerrada',
    title: 'Predefinição:Discussão encerrada',
    revId: 'rev_wp_tpl_discussao_encerrada',
    summary: 'Banner superior sinalizando que uma seção ou proposta já foi encerrada e não deve ser editada',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-2.5 rounded border border-gray-400 dark:border-gray-600 bg-gray-100 dark:bg-gray-800/80 text-xs text-gray-800 dark:text-gray-200"><div class="font-bold">🗄️ Discussão encerrada e arquivada</div><div class="text-[11px] text-gray-600 dark:text-gray-400">Por favor, não modifique este registro histórico.{{#if:{{{resultado|}}}| Resultado: '''{{{resultado}}}'''.|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Archive top}}\` / \`{{Discussão encerrada}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Discussão_encerrada|resultado=Proposta aprovada por consenso}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aguardando_resposta',
    title: 'Predefinição:Aguardando resposta',
    revId: 'rev_wp_tpl_aguardando_resposta',
    summary: 'Selo de status indicando que um pedido aguarda resposta ou esclarecimento do requerente',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 font-bold text-[11px]">⏳ Aguardando resposta</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Aguardando}}\` / \`{{On hold}}\` usada em pedidos administrativos e de verificação.

== Uso ==
<syntaxhighlight lang="text">
{{Aguardando_resposta|Solicitado complemento de justificativa ao proponente.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_análise_burocrata',
    title: 'Predefinição:Em análise burocrata',
    revId: 'rev_wp_tpl_em_analise_burocrata',
    summary: 'Selo administrativo indicando que a solicitação está sob avaliação dos burocratas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-800 font-bold text-[11px]">🏛️ Em análise pelos burocratas</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente aos marcadores de fila dos burocratas em pedidos de estatuto, renomeação e bots.

== Uso ==
<syntaxhighlight lang="text">
{{Em_análise_burocrata|Conferindo histórico de edições e elegibilidade.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_aprovado',
    title: 'Predefinição:Pedido aprovado',
    revId: 'rev_wp_tpl_pedido_aprovado',
    summary: 'Selo formal de deferimento para pedidos comunitários, estatutos, bots ou desbloqueios',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">✅ Pedido aprovado</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Aprovado}}\` / \`{{Deferido}}\` da Wikipédia em pedidos administrativos e burocráticos.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_aprovado|Estatuto atribuído conforme consenso comunitário.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_recusado',
    title: 'Predefinição:Pedido recusado',
    revId: 'rev_wp_tpl_pedido_recusado',
    summary: 'Selo formal de indeferimento para pedidos administrativos, de bloqueio ou estatuto',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-300 dark:border-red-800 font-bold text-[11px]">❌ Pedido recusado</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Recusado}}\` / \`{{Indeferido}}\` da Wikipédia em pedidos a administradores e burocratas.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_recusado|Não houve consenso ou comprovação técnica suficiente.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:CheckUser_negativo',
    title: 'Predefinição:CheckUser negativo',
    revId: 'rev_wp_tpl_checkuser_negativo',
    summary: 'Selo oficial de verificação de contas indicando ausência de vínculo técnico entre os usuários analisados',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold">🔎 Verificação CheckUser: Sem relação técnica comprovada</div><div>A análise técnica de registros não encontrou evidências de uso compartilhado ou fantoches entre as contas investigadas{{#if:{{{caso|}}}| (caso \`{{{caso}}}\`)|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Não relacionado}}\` / \`{{Unrelated}}\` usada por verificadores (CheckUsers) ao encerrar investigações de fantoches.

== Uso ==
<syntaxhighlight lang="text">
{{CheckUser_negativo|caso=CU-2026-12}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 30. NOVAS INFOBOXES TEMÁTICAS DA WIKIPÉDIA (Info/*)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Região',
    title: 'Predefinição:Info/Região',
    revId: 'rev_wp_tpl_info_regiao',
    summary: 'Ficha geográfica para regiões administrativas, regiões metropolitanas e macrorregiões',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox região
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{país|Região}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| maior_cidade = {{{maior_cidade|}}}
| municípios = {{{municípios|}}}
| área = {{{área|}}}
| população = {{{população|}}}
| pib = {{{pib|}}}
| gentílico = {{{gentílico|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Região}}\` / \`{{Info/Região metropolitana}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Região
| nome = Região Metropolitana de São Paulo
| país = Brasil
| maior_cidade = São Paulo
| municípios = 39 municípios
| área = 7 946,96 km²
| população = 20 743 587 hab.
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Praia',
    title: 'Predefinição:Info/Praia',
    revId: 'rev_wp_tpl_info_praia',
    summary: 'Ficha geográfica costeira para praias, baías e faixas litorâneas',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox praia
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Praia / Litoral
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| município = {{{município|}}}
| país = {{{país|}}}
| oceano = {{{oceano|}}}
| extensão = {{{extensão|}}}
| características = {{{características|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Praia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Praia
| nome = Praia de Copacabana
| município = Rio de Janeiro
| país = Brasil
| oceano = Oceano Atlântico
| extensão = 4,15 km
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Cachoeira',
    title: 'Predefinição:Info/Cachoeira',
    revId: 'rev_wp_tpl_info_cachoeira',
    summary: 'Ficha hidrográfica para cataratas, cachoeiras e saltos naturais',
    extraCategories: ['Predefinições de infobox', 'Geografia'],
    content: `<includeonly>{{Infobox cachoeira
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Queda d'água
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| rio = {{{rio|}}}
| altura = {{{altura|}}}
| quedas = {{{quedas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Cachoeira}}\` / \`{{Info/Queda de água}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Cachoeira
| nome = Cataratas do Iguaçu
| localização = Paraná / Misiones
| país = Brasil / Argentina
| rio = Rio Iguaçu
| altura = 82 m
| quedas = 275 saltos
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Barragem',
    title: 'Predefinição:Info/Barragem',
    revId: 'rev_wp_tpl_info_barragem',
    summary: 'Ficha técnica de engenharia hidráulica para barragens, represas e usinas hidrelétricas',
    extraCategories: ['Predefinições de infobox', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox barragem
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Barragem / Usina Hidrelétrica
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| rio = {{{rio|}}}
| altura = {{{altura|}}}
| comprimento = {{{comprimento|}}}
| capacidade = {{{capacidade|}}}
| potência = {{{potência|}}}
| inauguração = {{{inauguração|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Barragem}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Barragem
| nome = Usina Hidrelétrica de Itaipu
| país = Brasil / Paraguai
| rio = Rio Paraná
| altura = 196 m
| comprimento = 7 919 m
| potência = 14 000 MW
| inauguração = 5 de maio de 1984
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Farol',
    title: 'Predefinição:Info/Farol',
    revId: 'rev_wp_tpl_info_farol',
    summary: 'Ficha marítima para faróis costeiros e sinais náuticos históricos',
    extraCategories: ['Predefinições de infobox', 'Geografia', 'Transportes'],
    content: `<includeonly>{{Infobox farol
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Farol marítimo
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| inauguração = {{{inauguração|}}}
| altura = {{{altura|}}}
| alcance = {{{alcance|}}}
| automação = {{{automação|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Farol}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Farol
| nome = Farol da Barra
| localização = Salvador, BA
| país = Brasil
| inauguração = 1698 (estrutura atual de 1839)
| altura = 22 m
| alcance = 38 milhas náuticas
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Missão_espacial',
    title: 'Predefinição:Info/Missão espacial',
    revId: 'rev_wp_tpl_info_missao_espacial',
    summary: 'Ficha aeroespacial para missões tripuladas, sondas interplanetárias e telescópios espaciais',
    extraCategories: ['Predefinições de infobox', 'Ciência e Tecnologia'],
    content: `<includeonly>{{Infobox missão espacial
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Missão espacial}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| agência = {{{agência|}}}
| tipo = {{{tipo|}}}
| lançamento = {{{lançamento|}}}
| veículo = {{{veículo|}}}
| duração = {{{duração|}}}
| tripulação = {{{tripulação|}}}
| destino = {{{destino|}}}
| status = {{{status|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Missão espacial}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Missão_espacial
| nome = Apollo 11
| agência = NASA
| tipo = Voo espacial tripulado
| lançamento = 16 de julho de 1969
| veículo = Saturno V
| duração = 8 dias, 3 horas e 18 min
| destino = Lua (Mare Tranquillitatis)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Satélite_natural',
    title: 'Predefinição:Info/Satélite natural',
    revId: 'rev_wp_tpl_info_satelite_natural',
    summary: 'Ficha astronômica para luas e satélites naturais de planetas e asteroides',
    extraCategories: ['Predefinições de infobox', 'Ciências Exatas'],
    content: `<includeonly>{{Infobox satélite natural
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{planeta|Satélite natural}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| planeta = {{{planeta|}}}
| descobridor = {{{descobridor|}}}
| descoberta = {{{descoberta|}}}
| raio = {{{raio|}}}
| massa = {{{massa|}}}
| órbita = {{{órbita|}}}
| período = {{{período|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Satélite natural}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Satélite_natural
| nome = Titã
| planeta = Saturno
| descobridor = Christiaan Huygens
| descoberta = 25 de março de 1655
| raio = 2 574,7 km
| período = 15,945 dias
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Escola',
    title: 'Predefinição:Info/Escola',
    revId: 'rev_wp_tpl_info_escola',
    summary: 'Ficha educacional para escolas, colégios técnicos e institutos de ensino básico',
    extraCategories: ['Predefinições de infobox', 'Educação'],
    content: `<includeonly>{{Infobox escola
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Instituição de ensino}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| tipo = {{{tipo|}}}
| fundação = {{{fundação|}}}
| mantenedora = {{{mantenedora|}}}
| diretor = {{{diretor|}}}
| alunos = {{{alunos|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Escola}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Escola
| nome = Colégio Pedro II
| localização = Rio de Janeiro, RJ
| país = Brasil
| tipo = Instituição federal de ensino básico
| fundação = 2 de dezembro de 1837
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Biblioteca',
    title: 'Predefinição:Info/Biblioteca',
    revId: 'rev_wp_tpl_info_biblioteca',
    summary: 'Ficha cultural para bibliotecas públicas, nacionais, universitárias e arquivos históricos',
    extraCategories: ['Predefinições de infobox', 'Educação', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox biblioteca
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Biblioteca}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| localização = {{{localização|}}}
| país = {{{país|}}}
| fundação = {{{fundação|}}}
| acervo = {{{acervo|}}}
| diretor = {{{diretor|}}}
| visitantes = {{{visitantes|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Biblioteca}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Biblioteca
| nome = Biblioteca Nacional do Brasil
| tipo = Biblioteca nacional
| localização = Rio de Janeiro, RJ
| fundação = 29 de outubro de 1810
| acervo = Cerca de 10 milhões de itens
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Emissora_de_TV',
    title: 'Predefinição:Info/Emissora de TV',
    revId: 'rev_wp_tpl_info_emissora_tv',
    summary: 'Ficha institucional para redes e emissoras de televisão aberta, por assinatura ou pública',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox emissora de televisão
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{slogan|Rede de televisão}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|}}}
| sede = {{{sede|}}}
| fundação = {{{fundação|}}}
| proprietário = {{{proprietário|}}}
| slogan = {{{slogan|}}}
| canais = {{{canais|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Rede de televisão}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Emissora_de_TV
| nome = TV Cultura
| país = Brasil
| sede = São Paulo, SP
| fundação = 15 de junho de 1969
| proprietário = Fundação Padre Anchieta
| canais = Canal 2.1 (São Paulo)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Jornal',
    title: 'Predefinição:Info/Jornal',
    revId: 'rev_wp_tpl_info_jornal',
    summary: 'Ficha editorial para jornais diários, semanários e portais jornalísticos',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox jornal
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Jornal}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| proprietário = {{{proprietário|}}}
| editor = {{{editor|}}}
| fundação = {{{fundação|}}}
| sede = {{{sede|}}}
| idioma = {{{idioma|}}}
| tiragem = {{{tiragem|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Jornal}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Jornal
| nome = Jornal Exemplo
| tipo = Diário
| fundação = 1921
| sede = São Paulo, SP
| idioma = Português
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Revista',
    title: 'Predefinição:Info/Revista',
    revId: 'rev_wp_tpl_info_revista',
    summary: 'Ficha editorial para revistas periódicas, científicas ou de interesse geral',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes'],
    content: `<includeonly>{{Infobox revista
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{categoria|Revista}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| categoria = {{{categoria|}}}
| frequência = {{{frequência|}}}
| editora = {{{editora|}}}
| fundação = {{{fundação|}}}
| país = {{{país|}}}
| idioma = {{{idioma|}}}
| tiragem = {{{tiragem|}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Revista}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Revista
| nome = Revista Pesquisa FAPESP
| categoria = Divulgação científica
| frequência = Mensal
| fundação = 1995
| país = Brasil
| idioma = Português
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Religião',
    title: 'Predefinição:Info/Religião',
    revId: 'rev_wp_tpl_info_religiao',
    summary: 'Ficha cultural e histórica para religiões, denominações e tradições filosóficas',
    extraCategories: ['Predefinições de infobox', 'Sociedade e Política', 'História'],
    content: `<includeonly>{{Infobox religião
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = Tradição religiosa
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| fundador = {{{fundador|}}}
| textos_sagrados = {{{textos_sagrados|}}}
| origem = {{{origem|}}}
| sede = {{{sede|}}}
| seguidores = {{{seguidores|}}}
| idioma = {{{idioma|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Religião}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Religião
| nome = Budismo
| fundador = Sidarta Gautama (Buda)
| textos_sagrados = Cânone Páli, Sutras
| origem = Índia antiga (século V a.C.)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Mitologia',
    title: 'Predefinição:Info/Mitologia',
    revId: 'rev_wp_tpl_info_mitologia',
    summary: 'Ficha enciclopédica para divindades, heróis e entidades mitológicas de diversas culturas',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes', 'História'],
    content: `<includeonly>{{Infobox mitologia
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{panteão|Figura mitológica}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| panteão = {{{panteão|}}}
| domínio = {{{domínio|}}}
| símbolos = {{{símbolos|}}}
| equivalentes = {{{equivalentes|}}}
| cônjuge = {{{cônjuge|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Mitologia}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Mitologia
| nome = Atena
| panteão = Mitologia grega
| domínio = Sabedoria, estratégia e artes
| símbolos = Coruja, oliveira, égide
| equivalentes = Minerva (mitologia romana)
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Escrita',
    title: 'Predefinição:Info/Escrita',
    revId: 'rev_wp_tpl_info_escrita',
    summary: 'Ficha linguística para alfabetos, silabários, sistemas logográficos e escritas históricas',
    extraCategories: ['Predefinições de infobox', 'Cultura e Artes', 'História'],
    content: `<includeonly>{{Infobox escrita
| nome = {{{nome|{{PAGENAME}}}}}
| subtítulo = {{{tipo|Sistema de escrita}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| idiomas = {{{idiomas|}}}
| criador = {{{criador|}}}
| época = {{{época|}}}
| direção = {{{direção|}}}
| unicode = {{{unicode|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Escrita}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Escrita
| nome = Alfabeto latino
| tipo = Alfabeto
| idiomas = Português, latim, inglês, espanhol e centenas de outros
| época = Século VII a.C.–presente
| direção = Esquerda para a direita
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },

  // =========================================================================
  // 31. MANUTENÇÃO, VERIFICAÇÃO INLINE E PROTEÇÃO ADICIONAIS
  // =========================================================================
  {
    slug: 'Predefinição:Não_verificável',
    title: 'Predefinição:Não verificável',
    revId: 'rev_wp_tpl_nao_verificavel',
    summary: 'Banner alertando que o conteúdo carece de verificabilidade em fontes independentes',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de fontes'],
    content: `<includeonly>{{Ambox|tipo=conteúdo|título=Verificabilidade questionada|texto=Parte ou a totalidade deste artigo baseia-se em afirmações que não puderam ser verificadas em fontes fiáveis independentes. Conteúdos sem comprovação podem ser removidos.|data={{{data|}}}}}[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{Não verificável}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Não_verificável|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Em_exibição',
    title: 'Predefinição:Em exibição',
    revId: 'rev_wp_tpl_em_exibicao',
    summary: 'Aviso para artigos sobre séries, programas de TV ou produções atualmente no ar',
    extraCategories: ['Predefinições de manutenção', 'Eventos atuais'],
    content: `<includeonly>{{Ambox|tipo=nota|título=Produção em exibição|texto=Este artigo trata de uma obra audiovisual ou programa atualmente em exibição. Dados de episódios, elenco e audiência podem ser atualizados com frequência.|data={{{data|}}}}}[[Categoria:Eventos atuais]]</includeonly><noinclude>
Equivalente à \`{{Em exibição}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
{{Em_exibição|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Spoiler_fim',
    title: 'Predefinição:Spoiler fim',
    revId: 'rev_wp_tpl_spoiler_fim',
    summary: 'Delimitador de encerramento de seção contendo revelações sobre enredo (par de {{Spoiler}})',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de formatação'],
    content: `<includeonly><div class="my-2 px-3 py-1 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-[11px] text-gray-600 dark:text-gray-400 text-center">— Fim das revelações sobre o enredo —</div></includeonly><noinclude>
Equivalente à \`{{Spoiler-fim}}\` / \`{{Endspoiler}}\` usada em conjunto com \`{{Spoiler}}\`.

== Uso ==
<syntaxhighlight lang="text">
{{Spoiler}}
... texto do enredo ...
{{Spoiler_fim}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mais_notas_biográficas',
    title: 'Predefinição:Mais notas biográficas',
    revId: 'rev_wp_tpl_mais_notas_biograficas',
    summary: 'Banner específico para biografias de pessoas vivas (BPV) que requerem fontes adicionais',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de fontes', 'Biografias'],
    content: `<includeonly>{{Ambox|tipo=conteúdo|título=Biografia de pessoa viva com poucas referências|texto=Este artigo biográfico sobre pessoa viva necessita de fontes adicionais fiáveis para todas as afirmações factuais. Declarações controversas sem referência devem ser removidas imediatamente.|data={{{data|}}}}}[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{BPV sem fontes}}\` / \`{{Mais notas biográficas}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Mais_notas_biográficas|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Má_tradução',
    title: 'Predefinição:Má tradução',
    revId: 'rev_wp_tpl_ma_traducao',
    summary: 'Aviso editorial severo para textos traduzidos de forma confusa ou com erros graves de sentido',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=conteúdo|título=Tradução com problemas graves de legibilidade|texto=Este artigo apresenta falhas sérias decorrentes de tradução inadequada{{#if:{{{idioma|}}}| do {{{idioma}}}|}} e necessita de reescrita completa em português correto.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Má tradução}}\` / \`{{Rough translation}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Má_tradução|idioma=inglês|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Universo_fictício',
    title: 'Predefinição:Universo fictício',
    revId: 'rev_wp_tpl_universo_ficticio',
    summary: 'Alerta para artigos escritos dentro da perspectiva interna da ficção em vez do mundo real',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Escrito sob perspectiva interna da ficção|texto=Este artigo descreve elementos ficcionais como se fossem fatos reais. Reescreva contextualizando a obra no mundo real (criação, autores, publicação e recepção crítica).|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Universo fictício}}\` / \`{{In-universe}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Universo_fictício|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fonte_não_fiável',
    title: 'Predefinição:Fonte não fiável',
    revId: 'rev_wp_tpl_fonte_nao_fiavel',
    summary: 'Marcação inline [fonte não fiável?] para blogs pessoais, fóruns ou fontes sem revisão editorial',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de fontes'],
    content: `<includeonly><sup class="text-[10px] text-red-700 dark:text-red-400 font-semibold" title="A fonte citada pode não atender aos critérios de fiabilidade editorial">[fonte não fiável?{{#if:{{{data|}}}| ({{{data}}})|}}]</sup></includeonly><noinclude>
Equivalente à \`{{Fonte não fiável}}\` / \`{{Unreliable source?}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
O projeto começou em 2018.{{Fonte_não_fiável}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Melhorar_fonte',
    title: 'Predefinição:Melhorar fonte',
    revId: 'rev_wp_tpl_melhorar_fonte',
    summary: 'Marcação inline [melhor fonte necessária] solicitando referência secundária independente',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de fontes'],
    content: `<includeonly><sup class="text-[10px] text-amber-700 dark:text-amber-400 font-semibold" title="Solicita fonte secundária mais robusta ou independente">[melhor fonte necessária]</sup></includeonly><noinclude>
Equivalente à \`{{Melhor fonte}}\` / \`{{Better source needed}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A empresa lidera o segmento regional.{{Melhorar_fonte}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Vago',
    title: 'Predefinição:Vago',
    revId: 'rev_wp_tpl_vago',
    summary: 'Marcação inline [vago] indicando expressão imprecisa ou ambígua no texto',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] text-blue-700 dark:text-blue-400 font-semibold" title="Expressão vaga; especifique valores, datas ou critérios objetivos">[vago{{#if:{{{motivo|}}}|: {{{motivo}}}|}}]</sup></includeonly><noinclude>
Equivalente à \`{{Vago}}\` / \`{{Vague}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A frota recebeu vários trens novos recentemente.{{Vago}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Anacronismo',
    title: 'Predefinição:Anacronismo',
    revId: 'rev_wp_tpl_anacronismo',
    summary: 'Marcação inline [anacronismo?] alertando para possível incompatibilidade cronológica no texto',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] text-orange-700 dark:text-orange-400 font-semibold" title="Possível anacronismo histórico ou temporal; revise as datas">[anacronismo?]</sup></includeonly><noinclude>
Equivalente à \`{{Anacronismo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
Em 1880, a linha já operava com computadores digitais.{{Anacronismo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Prosa_para_lista',
    title: 'Predefinição:Prosa para lista',
    revId: 'rev_wp_tpl_prosa_para_lista',
    summary: 'Sugere converter enumeração longa em prosa ou parágrafo confuso para uma lista estruturada',
    extraCategories: ['Predefinições de manutenção', 'Artigos que carecem de revisão'],
    content: `<includeonly>{{Ambox|tipo=estilo|título=Converter prosa em lista|texto=Esta seção contém enumerações extensas em parágrafo único e ficaria mais clara se organizada em forma de lista ou tabela.|data={{{data|}}}}}[[Categoria:Artigos que carecem de revisão]]</includeonly><noinclude>
Equivalente à \`{{Prosa para lista}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Prosa_para_lista|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Proteção_parcial',
    title: 'Predefinição:Proteção parcial',
    revId: 'rev_wp_tpl_protecao_parcial',
    summary: 'Selo discreto indicando que a página encontra-se semi-protegida contra edições anônimas',
    extraCategories: ['Predefinições de administração e burocratas', 'Páginas protegidas'],
    content: `<includeonly><div class="my-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-xs font-medium" title="Semi-proteção ativa contra vandalismos"><span>🔓</span><span>Página semi-protegida</span>{{#if:{{{motivo|}}}|<span class="opacity-80">— {{{motivo}}}</span>|}}</div>[[Categoria:Páginas protegidas]]</includeonly><noinclude>
Equivalente à \`{{Pp-semi}}\` / \`{{Proteção parcial}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Proteção_parcial|motivo=Prevenção contra vandalismo recorrente}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 32. CITAÇÕES ESPECIALIZADAS & LIGAÇÕES EXTERNAS CULTURAIS/ACADÊMICAS
  // =========================================================================
  {
    slug: 'Predefinição:Citar_Bíblia',
    title: 'Predefinição:Citar Bíblia',
    revId: 'rev_wp_tpl_citar_biblia',
    summary: 'Formata referências bíblicas padronizadas com livro, capítulo, versículo e tradução',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">📖 {{{livro|{{{1|Gênesis}}}}}} {{{capítulo|{{{2|1}}}}}}:{{{versículo|{{{3|1}}}}}}{{#if:{{{versão|}}}| ({{{versão}}})|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar Bíblia}}\` / \`{{Ref Bíblia}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_Bíblia|livro=Salmos|capítulo=23|versículo=1|versão=Almeida}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_diário_oficial',
    title: 'Predefinição:Citar diário oficial',
    revId: 'rev_wp_tpl_citar_diario_oficial',
    summary: 'Formata citações de decretos, portarias e leis publicadas no Diário Oficial da União ou dos Estados',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{{órgão|Brasil}}}. ''{{{ato|Lei/Decreto}}}'' — {{{título|Ementa do ato oficial}}}. Publicado no ''{{{diário|Diário Oficial da União}}}''{{#if:{{{seção|}}}| (Seção {{{seção}}})|}}{{#if:{{{data|}}}| em {{{data}}}|}}{{#if:{{{página|}}}|, p. {{{página}}}|}}{{#if:{{{url|}}}|. [{{{url}}} Texto oficial]|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar diário oficial}}\` da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_diário_oficial|órgão=São Paulo (Estado)|ato=Lei Estadual nº 7.861|título=Autoriza a criação da CPTM|diário=Diário Oficial do Estado de São Paulo|data=28 de maio de 1992}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_jurisprudência',
    title: 'Predefinição:Citar jurisprudência',
    revId: 'rev_wp_tpl_citar_jurisprudencia',
    summary: 'Formata citações jurídicas de acórdãos, súmulas e julgados de tribunais superiores',
    extraCategories: ['Predefinições de citação', 'Direito Digital'],
    content: `<includeonly><span class="mw-citation text-xs">⚖️ {{{tribunal|STF}}}. ''{{{processo|Processo nº 0000}}}''{{#if:{{{relator|}}}| (Rel. {{{relator}}})|}}{{#if:{{{data|}}}|, julgado em {{{data}}}|}}{{#if:{{{url|}}}|. [{{{url}}} Íntegra da decisão]|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar jurisprudência}}\` da Wikipédia lusófona para verbetes jurídicos.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_jurisprudência|tribunal=STF|processo=ADI 6387|relator=Min. Rosa Weber|data=7 de maio de 2020}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Google_Livros',
    title: 'Predefinição:Google Livros',
    revId: 'rev_wp_tpl_google_livros',
    summary: 'Link padronizado para visualização digitalizada de livros no Google Books',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">📘 [https://books.google.com/books?id={{{id|{{{1|}}}}}}{{#if:{{{página|}}}|&pg=PA{{{página}}}|}} {{{título|{{{2|Visualização no Google Livros}}}}}}]</span></includeonly><noinclude>
Equivalente à \`{{Google Livros}}\` / \`{{Google books}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Google_Livros|id=ABC123xyz|título=História Ferroviária Paulista|página=45}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Internet_Archive',
    title: 'Predefinição:Internet Archive',
    revId: 'rev_wp_tpl_internet_archive',
    summary: 'Link padronizado para obras, livros e documentos digitalizados no acervo Internet Archive',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🏛️ [https://archive.org/details/{{{1|}}} {{{título|{{{2|Item no Internet Archive}}}}}}]</span></includeonly><noinclude>
Equivalente à \`{{Internet Archive}}\` / \`{{Archive.org}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Internet_Archive|domcasmurro00assi|Dom Casmurro (edição digitalizada no Internet Archive)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Rotten_Tomatoes',
    title: 'Predefinição:Rotten Tomatoes',
    revId: 'rev_wp_tpl_rotten_tomatoes',
    summary: 'Link padronizado para índice de aprovação crítica de filmes e séries no Rotten Tomatoes',
    extraCategories: ['Predefinições de citação', 'Cultura e Artes'],
    content: `<includeonly><span class="text-xs">🍅 [https://www.rottentomatoes.com/{{{tipo|m}}}/{{{1|}}} '''{{{nome|{{{2|{{PAGENAME}}}}}}''' no Rotten Tomatoes]</span></includeonly><noinclude>
Equivalente à \`{{Rotten Tomatoes}}\` da Wikipédia em artigos de cinema e televisão.

== Uso ==
<syntaxhighlight lang="text">
* {{Rotten_Tomatoes|central_station|Central do Brasil|tipo=m}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Metacritic',
    title: 'Predefinição:Metacritic',
    revId: 'rev_wp_tpl_metacritic',
    summary: 'Link padronizado para média crítica de jogos, filmes e álbuns no Metacritic',
    extraCategories: ['Predefinições de citação', 'Cultura e Artes'],
    content: `<includeonly><span class="text-xs">📊 [https://www.metacritic.com/{{{tipo|game}}}/{{{1|}}} '''{{{nome|{{{2|{{PAGENAME}}}}}}''' no Metacritic]</span></includeonly><noinclude>
Equivalente à \`{{Metacritic}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Metacritic|tipo=movie|central-station|Central do Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Spotify',
    title: 'Predefinição:Spotify',
    revId: 'rev_wp_tpl_spotify',
    summary: 'Link padronizado de ligações externas para perfil oficial de artista, álbum ou podcast no Spotify',
    extraCategories: ['Predefinições de navegação', 'Cultura e Artes'],
    content: `<includeonly><span class="text-xs">🎧 [https://open.spotify.com/{{{tipo|artist}}}/{{{1|}}} {{{nome|{{{2|{{PAGENAME}} no Spotify}}}}}}]</span></includeonly><noinclude>
Equivalente à \`{{Spotify}}\` da Wikipédia para artigos musicais e podcasts.

== Uso ==
<syntaxhighlight lang="text">
* {{Spotify|tipo=artist|000000000|Artista no Spotify}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de navegação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Google_Acadêmico',
    title: 'Predefinição:Google Acadêmico',
    revId: 'rev_wp_tpl_google_academico',
    summary: 'Link oficial para perfil de citações acadêmicas no Google Scholar / Google Acadêmico',
    extraCategories: ['Predefinições de citação', 'Educação'],
    content: `<includeonly><span class="text-xs">🎓 [https://scholar.google.com/citations?user={{{1|}}} Publicações de {{{2|{{PAGENAME}}}}} no Google Acadêmico]</span></includeonly><noinclude>
Equivalente à \`{{Google Scholar id}}\` da Wikipédia para biografias de cientistas.

== Uso ==
<syntaxhighlight lang="text">
* {{Google_Acadêmico|ID_PESQUISADOR|Nome do Cientista}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Itaú_Cultural',
    title: 'Predefinição:Itaú Cultural',
    revId: 'rev_wp_tpl_itau_cultural',
    summary: 'Link oficial de referência e biografia cultural na Enciclopédia Itaú Cultural',
    extraCategories: ['Predefinições de citação', 'Cultura e Artes'],
    content: `<includeonly><span class="text-xs">🎨 [https://enciclopedia.itaucultural.org.br/{{{1|}}} {{{2|{{PAGENAME}}}}} na Enciclopédia Itaú Cultural]</span></includeonly><noinclude>
Equivalente à \`{{Enciclopédia Itaú Cultural}}\` amplamente utilizada na Wikipédia em português em artigos sobre arte, literatura e teatro brasileiros.

== Uso ==
<syntaxhighlight lang="text">
* {{Itaú_Cultural|pessoa1234/fernanda-montenegro|Fernanda Montenegro}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:ABL',
    title: 'Predefinição:ABL',
    revId: 'rev_wp_tpl_abl',
    summary: 'Link oficial para biografias de imortais no portal da Academia Brasileira de Letras',
    extraCategories: ['Predefinições de citação', 'Cultura e Artes', 'Biografias'],
    content: `<includeonly><span class="text-xs">🏛️ [https://www.academia.org.br/academicos/{{{1|}}} Perfil de {{{2|{{PAGENAME}}}}} na Academia Brasileira de Letras]</span></includeonly><noinclude>
Equivalente à \`{{ABL}}\` da Wikipédia lusófona para membros da Academia Brasileira de Letras.

== Uso ==
<syntaxhighlight lang="text">
* {{ABL|machado-de-assis|Machado de Assis}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },

  // =========================================================================
  // 33. FORMATAÇÃO, MATEMÁTICA, CRONOLOGIA E ESPORTES
  // =========================================================================
  {
    slug: 'Predefinição:Barra_de_progresso',
    title: 'Predefinição:Barra de progresso',
    revId: 'rev_wp_tpl_barra_de_progresso',
    summary: 'Exibe barra visual percentual de conclusão para projetos, traduções e metas editoriais',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-1.5 inline-flex items-center gap-2 text-xs"><div class="w-32 h-2.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden border border-gray-300 dark:border-gray-700"><div class="h-full bg-emerald-600" style="width:{{{1|50}}}%"></div></div><span class="font-mono text-[11px] font-semibold">{{{1|50}}}%</span>{{#if:{{{rótulo|}}}|<span class="text-[11px] text-gray-600 dark:text-gray-400">({{{rótulo}}})</span>|}}</div></includeonly><noinclude>
Equivalente à \`{{Barra de progresso}}\` / \`{{Progress bar}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Barra_de_progresso|75|rótulo=Tradução concluída}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Caixa_colorida',
    title: 'Predefinição:Caixa colorida',
    revId: 'rev_wp_tpl_caixa_colorida',
    summary: 'Bloco de texto emoldurado com título opcional e paleta selecionável (azul, verde, âmbar, cinza)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border text-xs {{#switch:{{lc:{{{cor|azul}}}}}|verde=border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30|âmbar|ambar|amarelo=border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30|cinza=border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900|#default=border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30}}">{{#if:{{{título|}}}|<div class="font-bold mb-1">{{{título}}}</div>|}}<div>{{{1|Conteúdo da caixa.}}}</div></div></includeonly><noinclude>
Equivalente à \`{{Caixa}}\` / \`{{Box}}\` da Wikipédia para destaques visuais em portais e guias.

== Uso ==
<syntaxhighlight lang="text">
{{Caixa_colorida|cor=verde|título=Resumo rápido|Conteúdo em destaque.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fração',
    title: 'Predefinição:Fração',
    revId: 'rev_wp_tpl_fracao',
    summary: 'Exibe frações numéricas formatadas com barra inclinada tipográfica (equivalente à {{Fração}} / {{Frac}})',
    extraCategories: ['Predefinições de formatação', 'Ciências Exatas'],
    content: `<includeonly><span class="inline-flex items-baseline whitespace-nowrap font-sans">{{#if:{{{3|}}}|<span>{{{1}}}</span>&#8202;<sup>{{{2}}}</sup>&frasl;<sub>{{{3}}}</sub>|<sup>{{{1|1}}}</sup>&frasl;<sub>{{{2|2}}}</sub>}}</span></includeonly><noinclude>
Equivalente à \`{{Fração}}\` / \`{{Frac}}\` da Wikipédia para medidas e frações matemáticas.

== Uso ==
<syntaxhighlight lang="text">
{{Fração|3|4}} ou {{Fração|1|1|2}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Raiz',
    title: 'Predefinição:Raiz',
    revId: 'rev_wp_tpl_raiz',
    summary: 'Formata expressões de raiz quadrada ou enésima em artigos matemáticos e científicos',
    extraCategories: ['Predefinições de formatação', 'Ciências Exatas'],
    content: `<includeonly><span class="font-mono whitespace-nowrap">{{#if:{{{2|}}}|<sup>{{{2}}}</sup>|}}√<span class="border-t border-current px-0.5">{{{1|x}}}</span></span></includeonly><noinclude>
Equivalente à \`{{Raiz}}\` / \`{{Sqrt}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Raiz|2}} ≈ 1,4142 e {{Raiz|27|3}} = 3
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ângulo',
    title: 'Predefinição:Ângulo',
    revId: 'rev_wp_tpl_angulo',
    summary: 'Formata medidas angulares em graus, minutos e segundos (DMS) para astronomia e geografia',
    extraCategories: ['Predefinições de formatação', 'Ciências Exatas', 'Geografia'],
    content: `<includeonly><span class="whitespace-nowrap">{{{1|0}}}°{{#if:{{{2|}}}| {{{2}}}′|}}{{#if:{{{3|}}}| {{{3}}}″|}}</span></includeonly><noinclude>
Equivalente à \`{{Ângulo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ângulo|23|26|11}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Temperatura',
    title: 'Predefinição:Temperatura',
    revId: 'rev_wp_tpl_temperatura',
    summary: 'Exibe valor de temperatura em graus Celsius com equivalência opcional em Fahrenheit ou Kelvin',
    extraCategories: ['Predefinições de formatação', 'Ciências Exatas'],
    content: `<includeonly><span class="whitespace-nowrap">{{{1|20}}} °C{{#if:{{{f|}}}| ({{{f}}} °F)|}}{{#if:{{{k|}}}| ({{{k}}} K)|}}</span></includeonly><noinclude>
Equivalente à \`{{Temperatura}}\` da Wikipédia para artigos de física, química e climatologia.

== Uso ==
<syntaxhighlight lang="text">
{{Temperatura|100|f=212|k=373,15}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Seleção',
    title: 'Predefinição:Seleção',
    revId: 'rev_wp_tpl_selecao',
    summary: 'Exibe nome de seleção esportiva nacional acompanhado de bandeira e código opcional',
    extraCategories: ['Predefinições de formatação', 'Predefinições de navegação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs font-medium">{{Bandeira|{{{1|Brasil}}}}} {{#if:{{{sigla|}}}|<span class="font-mono text-[10px] text-gray-500">({{{sigla}}})</span>|}}</span></includeonly><noinclude>
Equivalente à \`{{Seleção}}\` / \`{{BRAf}}\` da Wikipédia em tabelas de torneios internacionais.

== Uso ==
<syntaxhighlight lang="text">
{{Seleção|Brasil|sigla=BRA}} × {{Seleção|Argentina|sigla=ARG}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Placar_de_tênis',
    title: 'Predefinição:Placar de tênis',
    revId: 'rev_wp_tpl_placar_tenis',
    summary: 'Exibe parciais de sets em partidas de tênis, vôlei ou tênis de mesa',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#f8f9fa] dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-mono text-[11px]"><span>{{{1|6–4}}}</span>{{#if:{{{2|}}}|<span class="opacity-40">,</span><span>{{{2}}}</span>|}}{{#if:{{{3|}}}|<span class="opacity-40">,</span><span>{{{3}}}</span>|}}{{#if:{{{4|}}}|<span class="opacity-40">,</span><span>{{{4}}}</span>|}}{{#if:{{{5|}}}|<span class="opacity-40">,</span><span>{{{5}}}</span>|}}</span></includeonly><noinclude>
Equivalente às tabelas compactas de sets usadas na Wikipédia em artigos de tênis e vôlei.

== Uso ==
<syntaxhighlight lang="text">
{{Placar_de_tênis|6–4|3–6|7–5}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Artilheiro',
    title: 'Predefinição:Artilheiro',
    revId: 'rev_wp_tpl_artilheiro',
    summary: 'Selo compacto destacando o artilheiro de um campeonato com quantidade de gols',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-amber-900 dark:text-amber-200" title="Artilheiro da competição">⚽ {{{1|Jogador}}}{{#if:{{{gols|}}}| ({{{gols}}} gols)|}}</span></includeonly><noinclude>
Equivalente à etiqueta de artilharia usada em competições esportivas na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Artilheiro|Atleta Exemplo|gols=19}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Capitão',
    title: 'Predefinição:Capitão',
    revId: 'rev_wp_tpl_capitao',
    summary: 'Indicador esportivo discreto (C) para capitães de equipe em escalações',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center justify-center px-1 rounded bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-bold text-[10px] border border-gray-300 dark:border-gray-700" title="Capitão da equipe">C</span></includeonly><noinclude>
Equivalente à \`{{Cap}}\` da Wikipédia em escalações e fichas técnicas esportivas.

== Uso ==
<syntaxhighlight lang="text">
Jogador Exemplo {{Capitão}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Linha_do_tempo_item',
    title: 'Predefinição:Linha do tempo item',
    revId: 'rev_wp_tpl_linha_do_tempo_item',
    summary: 'Renderiza marco cronológico em formato de linha do tempo vertical com ano em destaque',
    extraCategories: ['Predefinições de formatação', 'História'],
    content: `<includeonly><div class="flex items-start gap-3 py-1.5 border-l-2 border-[#3366cc] dark:border-[#729fcf] pl-3 ml-1 text-xs"><span class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 font-mono font-bold text-[#0645ad] dark:text-[#6ba4ff] shrink-0">{{{1|Ano}}}</span><div class="pt-0.5 leading-relaxed">{{{2|Descrição do acontecimento histórico.}}}</div></div></includeonly><noinclude>
Útil para apresentar cronologias históricas em artigos de empresas, ferrovias, cidades e biografias.

== Uso ==
<syntaxhighlight lang="text">
{{Linha_do_tempo_item|1992|Criação da Companhia Paulista de Trens Metropolitanos (CPTM).}}
{{Linha_do_tempo_item|1994|Início da operação unificada dos ramais metropolitanos.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },

  // =========================================================================
  // 34. COMUNIDADE, CHECKUSER E ADMINISTRAÇÃO COMPLEMENTARES
  // =========================================================================
  {
    slug: 'Predefinição:Opinião',
    title: 'Predefinição:Opinião',
    revId: 'rev_wp_tpl_opiniao',
    summary: 'Etiqueta neutra para registrar parecer ou observação fundamentada em discussões editoriais',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold text-[11px]">💭 Opinião / Parecer</span>{{#if:{{{1|}}}| — {{{1}}}|}}</includeonly><noinclude>
Equivalente à \`{{Opinião}}\` usada em Páginas para Eliminar e debates editoriais.

== Uso ==
<syntaxhighlight lang="text">
* {{Opinião|Recomendo mover o conteúdo para um anexo dedicado.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fechar_discussão',
    title: 'Predefinição:Fechar discussão',
    revId: 'rev_wp_tpl_fechar_discussao',
    summary: 'Aviso formal indicando o encerramento de uma consulta ou pedido comunitário por administrador',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-slate-600 bg-slate-100 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-100"><div class="font-bold">🔒 Tópico encerrado pela moderação</div><div>Esta discussão foi formalmente concluída{{#if:{{{responsável|}}}| por '''{{{responsável}}}'''|}}.{{#if:{{{motivo|}}}| Síntese: {{{motivo}}}.|}}</div></div></includeonly><noinclude>
Equivalente às predefinições de fechamento administrativo de discussões na Esplanada e PE.

== Uso ==
<syntaxhighlight lang="text">
{{Fechar_discussão|responsável=AdminExemplo|motivo=Consenso obtido após 7 dias de debate}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Usuário_banido',
    title: 'Predefinição:Usuário banido',
    revId: 'rev_wp_tpl_usuario_banido',
    summary: 'Aviso administrativo definitivo indicando que o usuário foi banido da comunidade pelo ArbCom ou UCoC',
    extraCategories: ['Predefinições de administração e burocratas', 'Usuários bloqueados', 'ArbCom', 'UCoC'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-700 bg-red-50 dark:bg-red-950/45 text-xs text-red-950 dark:text-red-200"><div class="font-bold mb-1">⛔ Conta banida definitivamente da comunidade</div><div>Este usuário encontra-se impedido de editar por decisão definitiva do [[Especial:Conselho_de_Arbitragem|Conselho de Arbitragem]] ou medida global do [[Wiki:Código_Universal_de_Conduta|Código Universal de Conduta]].{{#if:{{{caso|}}}| Referência: \`{{{caso}}}\`.|}}</div></div>[[Categoria:Usuários bloqueados]]</includeonly><noinclude>
Equivalente à \`{{Usuário banido}}\` / \`{{Banned user}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Usuário_banido|caso=ARB-2026-03}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Renomeação_concluída',
    title: 'Predefinição:Renomeação concluída',
    revId: 'rev_wp_tpl_renomeacao_concluida',
    summary: 'Notificação oficial emitida por burocrata confirmando conclusão da renomeação de conta',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200">🏷️ '''Renomeação concluída:''' A conta foi renomeada de '''{{{antigo|NomeAntigo}}}''' para '''{{{novo|NomeNovo}}}'''{{#if:{{{burocrata|}}}| pelo burocrata '''{{{burocrata}}}'''|}}. Todo o histórico de contribuições foi preservado.</div></includeonly><noinclude>
Equivalente às respostas padronizadas de burocratas na Wikipédia em pedidos de renomeação de usuário (CHU).

== Uso ==
<syntaxhighlight lang="text">
{{Renomeação_concluída|antigo=UsuarioAntigo|novo=UsuarioNovo|burocrata=BurocrataSP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_de_verificação',
    title: 'Predefinição:Pedido de verificação',
    revId: 'rev_wp_tpl_pedido_de_verificacao',
    summary: 'Caixa de abertura formal de pedido de investigação de fantoches ao setor CheckUser',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-indigo-300 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 text-xs text-indigo-950 dark:text-indigo-200 space-y-1"><div class="font-bold">🕵️ Solicitação de Verificação de Contas (CheckUser)</div><div>'''Conta suspeita principal:''' {{{mestre|Não informada}}} • '''Contas relacionadas:''' {{{fantoches|A verificar}}}</div>{{#if:{{{motivo|}}}|<div>'''Fundamentação:''' {{{motivo}}}</div>|}}</div></includeonly><noinclude>
Equivalente ao formulário estruturado de pedidos de CheckUser da Wikipédia em português.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_de_verificação|mestre=ContaA|fantoches=ContaB, ContaC|motivo=Edições coordenadas idênticas em votação}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:CheckUser_positivo',
    title: 'Predefinição:CheckUser positivo',
    revId: 'rev_wp_tpl_checkuser_positivo',
    summary: 'Selo oficial de verificação de contas confirmando vínculo técnico entre contas investigadas',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-red-600 bg-red-50 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200"><div class="font-bold">🔎 Verificação CheckUser: Relação técnica confirmada</div><div>A auditoria técnica confirmou vínculo direto de uso compartilhado entre as contas investigadas{{#if:{{{caso|}}}| (caso \`{{{caso}}}\`)|}}. Aplicam-se as sanções previstas na política contra fantoches.</div></div></includeonly><noinclude>
Equivalente à \`{{Confirmado}}\` / \`{{Confirmed}}\` usada por verificadores (CheckUsers) ao confirmar uso abusivo de múltiplas contas.

== Uso ==
<syntaxhighlight lang="text">
{{CheckUser_positivo|caso=CU-2026-15}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 35. ADMINISTRAÇÃO AVANÇADA, BUROCRATAS, SUPERVISÃO E PROTEÇÃO (36 novas)
  // =========================================================================
  {
    slug: 'Predefinição:CheckUser',
    title: 'Predefinição:CheckUser',
    revId: 'rev_wp_tpl_checkuser_userbox',
    summary: 'Selo/userbox oficial identificando colaborador com estatuto de Verificador de Contas (CheckUser)',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-1.5 inline-flex items-center gap-2 px-3 py-1.5 rounded border border-indigo-400 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-xs text-indigo-950 dark:text-indigo-200"><span class="font-bold">🕵️ Verificador de Contas (CheckUser)</span><span class="text-[11px] opacity-90">· Este usuário possui acesso à [[Especial:CheckUser|ferramenta de verificação]] para apurar uso indevido de fantoches.</span></div></includeonly><noinclude>
Userbox oficial exibida na página de usuário de verificadores de contas nomeados pelos burocratas e pela comunidade.

== Uso ==
<syntaxhighlight lang="text">
{{CheckUser}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Supervisor',
    title: 'Predefinição:Supervisor',
    revId: 'rev_wp_tpl_supervisor_oversight',
    summary: 'Selo/userbox oficial identificando colaborador com estatuto de Supervisor (Oversight)',
    extraCategories: ['Predefinições de administração e burocratas', 'Privacidade'],
    content: `<includeonly><div class="my-1.5 inline-flex items-center gap-2 px-3 py-1.5 rounded border border-slate-400 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-100"><span class="font-bold">🕶️ Supervisor (Oversight)</span><span class="text-[11px] opacity-90">· Autorizado a ocultar revisões contendo dados pessoais sensíveis, difamação grave ou violações legais.</span></div></includeonly><noinclude>
Equivalente à \`{{Supervisor}}\` / \`{{User wikipedia/Oversighter}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Supervisor}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Administrador_de_interface',
    title: 'Predefinição:Administrador de interface',
    revId: 'rev_wp_tpl_admin_interface',
    summary: 'Selo/userbox oficial identificando Administrador de Interface responsável por CSS, JavaScript e mensagens de sistema',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-1.5 inline-flex items-center gap-2 px-3 py-1.5 rounded border border-cyan-400 dark:border-cyan-700 bg-cyan-50 dark:bg-cyan-950/40 text-xs text-cyan-950 dark:text-cyan-200"><span class="font-bold">⚙️ Administrador de interface</span><span class="text-[11px] opacity-90">· Responsável técnico pela manutenção de scripts, estilos globais e páginas do espaço MediaWiki.</span></div></includeonly><noinclude>
Equivalente à \`{{Administrador de interface}}\` concedida por burocratas após eleição comunitária.

== Uso ==
<syntaxhighlight lang="text">
{{Administrador_de_interface}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Isento_de_bloqueio_de_IP',
    title: 'Predefinição:Isento de bloqueio de IP',
    revId: 'rev_wp_tpl_isento_bloqueio_ip',
    summary: 'Notificação formal de concessão do estatuto de Isento de Bloqueio de IP (IPBE)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-sky-600 bg-sky-50 dark:bg-sky-950/35 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">🔓 Estatuto concedido: Isento de bloqueio de IP</div><div>A conta{{#if:{{{usuário|}}}| '''{{{usuário}}}'''|}} recebeu permissão para editar mesmo a partir de faixas de IP submetidas a bloqueios preventivos{{#if:{{{responsável|}}}|, atribuída por '''{{{responsável}}}'''|}}.</div></div></includeonly><noinclude>
Equivalente à predefinição administrativa de concessão da flag \`ipblock-exempt\` na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Isento_de_bloqueio_de_IP|usuário=EditorExemplo|responsável=BurocrataSP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bot_aprovado',
    title: 'Predefinição:Bot aprovado',
    revId: 'rev_wp_tpl_bot_aprovado',
    summary: 'Despacho oficial de burocrata aprovando o pedido e concedendo a flag de robô (bot)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold">🤖 Pedido de robô aprovado (Flag concedida)</div><div>Após avaliação satisfatória da fase de testes, o estatuto de '''bot''' foi atribuído à conta {{#if:{{{robô|{{{bot|}}}}}}|'''{{{robô|{{{bot}}}}}}'''|solicitada}}{{#if:{{{burocrata|}}}| pelo burocrata '''{{{burocrata}}}'''|}}.{{#if:{{{tarefa|}}}| Tarefa autorizada: {{{tarefa}}}.|}}</div></div></includeonly><noinclude>
Equivalente às predefinições de despacho de burocratas em [[WP:Robôs/Pedidos de aprovação]].

== Uso ==
<syntaxhighlight lang="text">
{{Bot_aprovado|robô=WikiAutoBot|burocrata=BurocrataSP|tarefa=Correção ortográfica e arquivamento de discussões}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bot_em_testes',
    title: 'Predefinição:Bot em testes',
    revId: 'rev_wp_tpl_bot_em_testes',
    summary: 'Autorização de burocrata liberando período controlado de testes para um robô (bot)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">🧪 Robô autorizado para período de testes</div><div>A conta {{#if:{{{robô|{{{bot|}}}}}}|'''{{{robô|{{{bot}}}}}}'''|do robô}} está autorizada a realizar até '''{{{limite|50}}} edições de teste'''{{#if:{{{burocrata|}}}| (autorização de '''{{{burocrata}}}''')|}} em ritmo moderado para validação pelos burocratas antes da concessão definitiva da flag.</div></div></includeonly><noinclude>
Equivalente à \`{{Bot em testes}}\` usada por burocratas em pedidos de aprovação de robôs.

== Uso ==
<syntaxhighlight lang="text">
{{Bot_em_testes|robô=WikiAutoBot|limite=50|burocrata=BurocrataSP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bot_negado',
    title: 'Predefinição:Bot negado',
    revId: 'rev_wp_tpl_bot_negado',
    summary: 'Despacho oficial de burocrata indeferindo pedido de aprovação de robô',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-950 dark:text-rose-200"><div class="font-bold">🚫 Pedido de robô negado</div><div>A solicitação para o robô {{#if:{{{robô|{{{bot|}}}}}}|'''{{{robô|{{{bot}}}}}}'''|}} foi indeferida{{#if:{{{burocrata|}}}| pelo burocrata '''{{{burocrata}}}'''|}}.{{#if:{{{motivo|}}}| Motivo: {{{motivo}}}.|}}</div></div></includeonly><noinclude>
Equivalente ao encerramento negativo de pedidos de bot por burocratas na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Bot_negado|robô=TesteBot|burocrata=BurocrataSP|motivo=Edições em massa sem consenso comunitário prévio}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_de_estatuto',
    title: 'Predefinição:Pedido de estatuto',
    revId: 'rev_wp_tpl_pedido_de_estatuto',
    summary: 'Caixa de apresentação formal de candidatura ou pedido de estatuto editorial/administrativo aos burocratas',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-indigo-300 dark:border-indigo-700 bg-indigo-50/75 dark:bg-indigo-950/30 text-xs text-indigo-950 dark:text-indigo-200 space-y-1"><div class="font-bold">🏛️ Pedido de Atribuição de Estatuto: {{{estatuto|Autorrevisor}}}</div><div>'''Candidato(a):''' {{{usuário|Não informado}}} • '''Estado:''' {{{status|Em avaliação pelos burocratas}}}</div>{{#if:{{{justificativa|}}}|<div>'''Histórico e justificativa:''' {{{justificativa}}}</div>|}}</div></includeonly><noinclude>
Equivalente aos formulários de [[WP:Pedidos/Estatutos]] (Autorrevisor, Reversor, Eliminador, Administrador e Burocrata).

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_de_estatuto|estatuto=Eliminador|usuário=EditorExemplar|status=Em votação|justificativa=Mais de 1.500 edições válidas em manutenção}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desnomeação',
    title: 'Predefinição:Desnomeação',
    revId: 'rev_wp_tpl_desnomeacao',
    summary: 'Registro formal de pedido de remoção voluntária, por inatividade ou por abuso de ferramentas administrativas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-orange-600 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">📉 Processo de Desnomeação de Estatuto</div><div>Foi registrado processo de remoção do estatuto de '''{{{estatuto|administrador}}}''' da conta '''{{{usuário|Usuário}}}''' ({{{tipo|por inatividade ou pedido voluntário}}}).{{#if:{{{burocrata|}}}| Burocrata responsável: '''{{{burocrata}}}'''.|}}</div></div></includeonly><noinclude>
Equivalente às predefinições de [[WP:Pedidos de desnomeação]] executadas por burocratas ou stewards.

== Uso ==
<syntaxhighlight lang="text">
{{Desnomeação|usuário=AdminAntigo|estatuto=administrador|tipo=pedido voluntário|burocrata=BurocrataSP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:USURP',
    title: 'Predefinição:USURP',
    revId: 'rev_wp_tpl_usurp_renomeacao',
    summary: 'Notificação formal de pedido de usurpação de nome de conta inativa encaminhado aos burocratas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-violet-600 bg-violet-50 dark:bg-violet-950/35 text-xs text-violet-950 dark:text-violet-200"><div class="font-bold">🪪 Pedido de Usurpação de Nome de Usuário (USURP)</div><div>O usuário '''{{{solicitante|NovoUsuário}}}''' solicitou aos burocratas a transferência do nome de usuário desta conta inativa. Caso não haja oposição em até '''{{{prazo|7 dias}}}''', o burocrata poderá efetuar a renomeação preservando eventuais contribuições anteriores.</div></div></includeonly><noinclude>
Equivalente à \`{{USURP}}\` colocada na página de discussão de contas sem edições quando um editor solicita o nome aos burocratas.

== Uso ==
<syntaxhighlight lang="text">
{{USURP|solicitante=EditorAtivoSP|prazo=7 dias}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Proteção_de_movimentação',
    title: 'Predefinição:Proteção de movimentação',
    revId: 'rev_wp_tpl_protecao_movimentacao',
    summary: 'Aviso administrativo informando que a página está protegida contra renomeações/movimentações indevidas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-teal-600 bg-teal-50 dark:bg-teal-950/35 text-xs text-teal-950 dark:text-teal-200"><div class="font-bold">🔒 Página protegida contra movimentação</div><div>O título desta página foi protegido por administradores contra renomeações devido a {{#if:{{{motivo|}}}|{{{motivo}}}|guerra de movimentações recorrente}}.{{#if:{{{prazo|}}}| Validade: {{{prazo}}}.|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Pp-move}}\` da Wikipédia para proteção contra movimentações (\`move=sysop\`).

== Uso ==
<syntaxhighlight lang="text">
{{Proteção_de_movimentação|motivo=disputa de título em artigo de destaque|prazo=indefinida}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Proteção_de_criação',
    title: 'Predefinição:Proteção de criação',
    revId: 'rev_wp_tpl_protecao_criacao',
    summary: 'Aviso administrativo de título protegido contra recriação (salted) após eliminações repetidas',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-600 bg-red-50 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200"><div class="font-bold">🧱 Título protegido contra criação</div><div>A criação desta página foi bloqueada administrativamente após sucessivas eliminações por {{#if:{{{motivo|}}}|{{{motivo}}}|conteúdo impróprio, spam ou ausência de notoriedade enciclopédica}}. Para solicitar desproteção, utilize a discussão administrativa com fontes fiáveis.</div></div></includeonly><noinclude>
Equivalente à \`{{Protegida contra criação}}\` / \`{{Salted}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Proteção_de_criação|motivo=recriações repetidas de artigo publicitário eliminado em PE}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Proteção_em_cascata',
    title: 'Predefinição:Proteção em cascata',
    revId: 'rev_wp_tpl_protecao_cascata',
    summary: 'Aviso de proteção em cascata protegendo automaticamente todas as predefinições e ficheiros transcluídos',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-blue-700 bg-blue-50 dark:bg-blue-950/35 text-xs text-blue-950 dark:text-blue-200"><div class="font-bold">🛡️ Proteção total em cascata ativa</div><div>Esta página e todos os elementos nela transcluídos (predefinições e ficheiros) possuem proteção em cascata devido a {{#if:{{{motivo|}}}|{{{motivo}}}|alta visibilidade na Página Principal ou interface crítica}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Proteção em cascata}}\` / \`{{Pp-cascade}}\` aplicada na Página Principal e em páginas críticas.

== Uso ==
<syntaxhighlight lang="text">
{{Proteção_em_cascata|motivo=página de alta visibilidade na capa da wiki}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bloqueio_de_IP',
    title: 'Predefinição:Bloqueio de IP',
    revId: 'rev_wp_tpl_bloqueio_ip',
    summary: 'Notificação administrativa de bloqueio de faixa ou endereço IP por vandalismo recorrente ou proxy aberto',
    extraCategories: ['Predefinições de administração e burocratas', 'Usuários bloqueados'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">🌐 Endereço/Faixa de IP bloqueada</div><div>Este endereço ou faixa de IP foi impedido de editar pelo prazo de '''{{{prazo|30 dias}}}''' por {{#if:{{{motivo|}}}|{{{motivo}}}|vandalismo recorrente ou uso de proxy aberto}}. Usuários afetados podem autenticar-se com uma conta registrada ou solicitar [[Predefinição:Isento_de_bloqueio_de_IP|isenção de bloqueio]].</div></div></includeonly><noinclude>
Equivalente às predefinições \`{{Bloqueado-IP}}\` e \`{{Rangeblock}}\` usadas por administradores.

== Uso ==
<syntaxhighlight lang="text">
{{Bloqueio_de_IP|prazo=6 meses|motivo=proxy aberto ou vandalismo persistente em faixa compartilhada}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bloqueio_de_conta_exclusiva',
    title: 'Predefinição:Bloqueio de conta exclusiva',
    revId: 'rev_wp_tpl_bloqueio_voa',
    summary: 'Aviso administrativo de bloqueio imediato de conta criada exclusivamente para vandalismo ou spam (VOA)',
    extraCategories: ['Predefinições de administração e burocratas', 'Usuários bloqueados'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-700 bg-red-50 dark:bg-red-950/45 text-xs text-red-950 dark:text-red-200"><div class="font-bold">⛔ Conta bloqueada: Uso exclusivo para vandalismo/spam</div><div>Esta conta foi bloqueada em definitivo por se caracterizar como conta criada exclusivamente para vandalismo, ataques pessoais ou divulgação de spam{{#if:{{{administrador|}}}| (aplicado por '''{{{administrador}}}''')|}}.</div></div>[[Categoria:Usuários bloqueados]]</includeonly><noinclude>
Equivalente à \`{{VOA}}\` / \`{{Conta criada para vandalismo}}\` aplicada por administradores em casos inequívocos.

== Uso ==
<syntaxhighlight lang="text">
{{Bloqueio_de_conta_exclusiva|administrador=AdminExemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bloqueio_indefinido',
    title: 'Predefinição:Bloqueio indefinido',
    revId: 'rev_wp_tpl_bloqueio_indefinido',
    summary: 'Notificação formal de bloqueio por tempo indeterminado aplicado por administrador',
    extraCategories: ['Predefinições de administração e burocratas', 'Usuários bloqueados'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-800 bg-red-50 dark:bg-red-950/50 text-xs text-red-950 dark:text-red-200"><div class="font-bold">🔒 Conta bloqueada por tempo indeterminado</div><div>O acesso de edição desta conta foi suspenso indefinidamente{{#if:{{{administrador|}}}| pelo administrador '''{{{administrador}}}'''|}}.{{#if:{{{motivo|}}}| '''Motivo:''' {{{motivo}}}.|}} O usuário pode apresentar recurso em [[Especial:Discussão_de_desbloqueio]] usando \`{{Pedido_de_desbloqueio}}\`.</div></div>[[Categoria:Usuários bloqueados]]</includeonly><noinclude>
Equivalente à \`{{Bloqueio infinito}}\` / \`{{Indefblockeduser}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Bloqueio_indefinido|administrador=AdminExemplo|motivo=Violação reiterada das regras contra fantoches e assédio}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desbloqueio_negado',
    title: 'Predefinição:Desbloqueio negado',
    revId: 'rev_wp_tpl_desbloqueio_negado',
    summary: 'Decisão administrativa formal recusando um pedido de desbloqueio após análise',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-950 dark:text-rose-200"><div class="font-bold">❌ Pedido de desbloqueio recusado</div><div>Após análise administrativa{{#if:{{{administrador|}}}| por '''{{{administrador}}}'''|}}, o pedido de desbloqueio foi negado e o bloqueio permanece vigente.{{#if:{{{motivo|}}}| '''Justificativa:''' {{{motivo}}}.|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Desbloqueio recusado}}\` / \`{{Unblock reviewed|decline=...}}\` usada por administradores em pedidos de desbloqueio.

== Uso ==
<syntaxhighlight lang="text">
{{Desbloqueio_negado|administrador=AdminExemplo|motivo=Não houve reconhecimento da violação nem compromisso com as normas de conduta}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desbloqueio_aceito',
    title: 'Predefinição:Desbloqueio aceito',
    revId: 'rev_wp_tpl_desbloqueio_aceito',
    summary: 'Decisão administrativa ou burocrata aprovando pedido de desbloqueio de conta',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold">✅ Pedido de desbloqueio aceito</div><div>O pedido de revisão foi acolhido{{#if:{{{responsável|}}}| por '''{{{responsável}}}'''|}} e o bloqueio da conta foi revogado.{{#if:{{{condição|}}}| '''Condição / Observação:''' {{{condição}}}.|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Unblock reviewed|accept=...}}\` após consenso em discussão de bloqueio ou decisão de burocrata.

== Uso ==
<syntaxhighlight lang="text">
{{Desbloqueio_aceito|responsável=BurocrataSP|condição=Retorno sob compromisso de respeitar o consenso editorial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Filtro_de_edições',
    title: 'Predefinição:Filtro de edições',
    revId: 'rev_wp_tpl_filtro_edicoes',
    summary: 'Notificação técnica/administrativa sobre bloqueio preventivo ou etiqueta acionada pelo Filtro de Edições (AbuseFilter)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-amber-600 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">🚧 Acionamento do Filtro de Edições{{#if:{{{filtro|}}}| (Filtro #{{{filtro}}})|}}</div><div>Uma tentativa de edição acionou regra automática do filtro de abusos{{#if:{{{ação|}}}| (ação: '''{{{ação}}}''')|}}.{{#if:{{{descrição|}}}| Detalhe: {{{descrição}}}.|}} Caso seja um falso positivo, reporte na área de discussão administrativa.</div></div></includeonly><noinclude>
Equivalente às predefinições de documentação e reporte de falsos positivos do Filtro de Edições (\`AbuseFilter\`).

== Uso ==
<syntaxhighlight lang="text">
{{Filtro_de_edições|filtro=42|ação=etiqueta + aviso|descrição=Inserção em massa de links externos não verificados}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Conta_alternativa',
    title: 'Predefinição:Conta alternativa',
    revId: 'rev_wp_tpl_conta_alternativa',
    summary: 'Declaração pública de conta secundária legítima vinculada a uma conta principal em conformidade com a política de fantoches',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-sky-300 dark:border-sky-800 bg-sky-50/75 dark:bg-sky-950/30 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">👤 Conta Alternativa Declarada</div><div>Esta é uma conta secundária legítima mantida por '''[[Usuário:{{{principal|ContaPrincipal}}}|{{{principal|ContaPrincipal}}}]]'''{{#if:{{{finalidade|}}}| para fins de: {{{finalidade}}}| para testes técnicos ou acesso em dispositivo público}}, declarada conforme as regras de [[Wiki:Verificação_de_contas]].</div></div></includeonly><noinclude>
Equivalente à \`{{Conta alternativa}}\` / \`{{User alternative account}}\` exigida pela política de múltiplas contas legítimas.

== Uso ==
<syntaxhighlight lang="text">
{{Conta_alternativa|principal=EditorAlpha|finalidade=execução de testes de predefinições}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:CheckUser_inconclusivo',
    title: 'Predefinição:CheckUser inconclusivo',
    revId: 'rev_wp_tpl_checkuser_inconclusivo',
    summary: 'Selo de verificação CheckUser declarando resultado tecnicamente inconclusivo entre contas',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">⚠️ Verificação CheckUser: Resultado inconclusivo</div><div>Os registros técnicos disponíveis não são suficientes para confirmar nem descartar o vínculo compartilhado entre as contas analisadas{{#if:{{{caso|}}}| (caso \`{{{caso}}}\`)|}}. Recomenda-se análise comportamental complementar.</div></div></includeonly><noinclude>
Equivalente à \`{{Inconclusivo}}\` / \`{{Inconclusive}}\` emitida por verificadores de contas (CheckUsers).

== Uso ==
<syntaxhighlight lang="text">
{{CheckUser_inconclusivo|caso=CU-2026-18}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:CheckUser_sem_relação',
    title: 'Predefinição:CheckUser sem relação',
    revId: 'rev_wp_tpl_checkuser_sem_relacao',
    summary: 'Selo de verificação CheckUser descartando vínculo técnico direto entre as contas investigadas',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-slate-500 bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-900 dark:text-slate-200"><div class="font-bold">➖ Verificação CheckUser: Sem relação técnica</div><div>Os dados técnicos indicam que as contas avaliadas operam de forma independente e não apresentam vínculo técnico direto{{#if:{{{caso|}}}| (caso \`{{{caso}}}\`)|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Sem relação}}\` / \`{{Unrelated}}\` usada por CheckUsers ao descartar suspeita técnica.

== Uso ==
<syntaxhighlight lang="text">
{{CheckUser_sem_relação|caso=CU-2026-19}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Fantoche_suspeito',
    title: 'Predefinição:Fantoche suspeito',
    revId: 'rev_wp_tpl_fantoche_suspeito',
    summary: 'Marcação administrativa em conta sob suspeita formal de ser fantoche ilícito',
    extraCategories: ['Predefinições de administração e burocratas', 'CheckUser'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-orange-500 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">🎭 Suspeita de Conta Fantoche</div><div>Esta conta encontra-se sob análise por indícios comportamentais de ser fantoche de '''{{{mestre|Conta suspeita}}}'''{{#if:{{{caso|}}}| (ver caso \`{{{caso}}}\` em [[Especial:CheckUser]])|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Suspeito de fantoche}}\` / \`{{Sockpuppet|suspected}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Fantoche_suspeito|mestre=EditorAlpha|caso=CU-2026-20}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_spam',
    title: 'Predefinição:Aviso de spam',
    revId: 'rev_wp_tpl_aviso_spam',
    summary: 'Aviso disciplinar a editor pela inserção de links externos promocionais ou propaganda comercial',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-amber-600 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">📢 Aviso sobre propaganda e ligações externas (Nível {{{nível|1}}})</div><div>Por favor, evite adicionar links promocionais, publicidade comercial ou referências de autopromoção{{#if:{{{página|}}}| na página [[{{{página}}}]]|}}. A reincidência poderá resultar em filtro ou bloqueio administrativo.</div></div></includeonly><noinclude>
Equivalente às predefinições \`{{Aviso-spam1}}\` .. \`{{Aviso-spam4}}\` usadas por patrulheiros e administradores.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_spam|nível=2|página=Empresa_Exemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_remoção',
    title: 'Predefinição:Aviso de remoção',
    revId: 'rev_wp_tpl_aviso_remocao',
    summary: 'Aviso disciplinar por remoção injustificada de texto referenciado ou marcas de manutenção em artigos',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-amber-600 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">✂️ Aviso sobre remoção injustificada de conteúdo (Nível {{{nível|1}}})</div><div>Por favor, não remova conteúdo referenciado ou avisos editoriais sem justificativa no sumário de edição{{#if:{{{página|}}}| em [[{{{página}}}]]|}}. Em caso de dúvida, utilize a página de discussão antes de apagar trechos.</div></div></includeonly><noinclude>
Equivalente à \`{{Aviso-remoção}}\` / \`{{Uw-delete1}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_remoção|nível=1|página=História_do_Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_biografia',
    title: 'Predefinição:Aviso de biografia',
    revId: 'rev_wp_tpl_aviso_biografia',
    summary: 'Notificação rígida sobre a política de Biografias de Pessoas Vivas (BPV) proibindo conteúdo difamatório sem fontes',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-red-600 bg-red-50 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200"><div class="font-bold">⚖️ Alerta de Biografia de Pessoa Viva (BPV)</div><div>Informações controversas ou negativas sobre pessoas vivas devem estar respaldadas por fontes fiáveis e independentes{{#if:{{{página|}}}| no artigo [[{{{página}}}]]|}}. Conteúdo sem fonte ou potencialmente difamatório é removido imediatamente e pode gerar bloqueio sumário.</div></div></includeonly><noinclude>
Equivalente à \`{{Aviso-BPV}}\` / \`{{Uw-biog1}}\` para proteção jurídica e editorial de biografias de pessoas vivas.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_biografia|página=Pessoa_Exemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_direitos_autorais',
    title: 'Predefinição:Aviso de direitos autorais',
    revId: 'rev_wp_tpl_aviso_vda_usuario',
    summary: 'Notificação ao editor sobre proibição de copiar textos protegidos por direitos autorais sem licença compatível',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-950 dark:text-rose-200"><div class="font-bold">©️ Aviso sobre Direitos Autorais (VDA)</div><div>O texto inserido{{#if:{{{página|}}}| em [[{{{página}}}]]|}} aparentemente foi copiado de fonte externa protegida por direitos autorais{{#if:{{{fonte|}}}| ({{{fonte}}})|}}. Todo conteúdo da wiki deve ser redigido com palavras próprias sob licença livre CC BY-SA 4.0.</div></div></includeonly><noinclude>
Equivalente à \`{{Aviso-VDA}}\` / \`{{Uw-copyright}}\` enviada na discussão do usuário.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_direitos_autorais|página=Artigo_Exemplo|fonte=https://siteexterno.com}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Eliminação_semiconsensual',
    title: 'Predefinição:Eliminação semiconsensual',
    revId: 'rev_wp_tpl_esr',
    summary: 'Banner administrativo de Eliminação Semiconsensual (ESR) com prazo de 7 dias para contestação',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-orange-600 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">⏳ Proposta de Eliminação Semiconsensual (ESR)</div><div>Esta página foi proposta para eliminação em até '''7 dias'''{{#if:{{{data|}}}| (marcada em {{{data}}})|}}. '''Motivo:''' {{{motivo|Ausência de fontes fiáveis que comprovem relevância enciclopédica}}}. Qualquer editor pode contestar com fontes válidas ou abrir discussão em [[Predefinição:Páginas_para_eliminar|Páginas para eliminar]].</div></div></includeonly><noinclude>
Equivalente à \`{{ESR}}\` (Eliminação Semiconsensual) da Wikipédia Lusófona, encerrada por eliminadores ou administradores após 7 dias sem contestação.

== Uso ==
<syntaxhighlight lang="text">
{{Eliminação_semiconsensual|motivo=Artigo sem fontes fiáveis e sem notoriedade demonstrada|data=01/12/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Manter_por_consenso',
    title: 'Predefinição:Manter por consenso',
    revId: 'rev_wp_tpl_manter_consenso',
    summary: 'Fechamento oficial de discussão de eliminação por eliminador ou administrador declarando manutenção do artigo',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold">📁 Decisão de PE: Página mantida por consenso</div><div>A consulta de eliminação foi encerrada por '''{{{responsável|Eliminador/Admin}}}''' com decisão de '''manutenção''' do artigo.{{#if:{{{síntese|}}}| Síntese: {{{síntese}}}.|}}</div></div></includeonly><noinclude>
Equivalente ao encerramento oficial de [[WP:PE]] com resultado \`Mantida\`.

== Uso ==
<syntaxhighlight lang="text">
{{Manter_por_consenso|responsável=EliminadorRJ|síntese=Fontes secundárias independentes apresentadas durante o debate}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Eliminar_por_consenso',
    title: 'Predefinição:Eliminar por consenso',
    revId: 'rev_wp_tpl_eliminar_consenso',
    summary: 'Fechamento oficial de discussão de eliminação por eliminador ou administrador determinando a eliminação',
    extraCategories: ['Predefinições de administração e burocratas', 'Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-red-600 bg-red-50 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200"><div class="font-bold">🗑️ Decisão de PE: Página eliminada por consenso</div><div>A consulta de eliminação foi encerrada por '''{{{responsável|Eliminador/Admin}}}''' com decisão de '''eliminação''' da página.{{#if:{{{síntese|}}}| Síntese: {{{síntese}}}.|}}</div></div></includeonly><noinclude>
Equivalente ao encerramento oficial de [[WP:PE]] com resultado \`Eliminada\`.

== Uso ==
<syntaxhighlight lang="text">
{{Eliminar_por_consenso|responsável=AdminSP|síntese=Ausência de notoriedade comprovada por fontes independentes}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_em_espera',
    title: 'Predefinição:Pedido em espera',
    revId: 'rev_wp_tpl_pedido_em_espera',
    summary: 'Marcação administrativa ou de burocrata indicando que o pedido aguarda resposta ou dados complementares',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-[11px] font-semibold text-amber-900 dark:text-amber-200">⏸️ Em espera{{#if:{{{motivo|}}}|: {{{motivo}}}|}}</span></includeonly><noinclude>
Equivalente à \`{{Em espera}}\` / \`{{On hold}}\` utilizada por burocratas e administradores enquanto aguardam manifestação do solicitante.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_em_espera|motivo=Aguardando confirmação da conta principal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Restauro',
    title: 'Predefinição:Restauro',
    revId: 'rev_wp_tpl_restauro_pagina',
    summary: 'Registro formal de pedido ou decisão administrativa de restauração de página eliminada',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-indigo-600 bg-indigo-50 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-200"><div class="font-bold">♻️ Registro de Restauro de Página{{#if:{{{status|}}}| — {{{status}}}|}}</div><div>Pedido de restauração para '''[[{{{página|Página}}}]]'''{{#if:{{{responsável|}}}| analisado por '''{{{responsável}}}'''|}}.{{#if:{{{motivo|}}}| Fundamentação: {{{motivo}}}.|}}</div></div></includeonly><noinclude>
Equivalente aos quadros de [[WP:Pedidos/Restauro]] analisados por administradores e eliminadores.

== Uso ==
<syntaxhighlight lang="text">
{{Restauro|página=Artigo_Exemplo|status=Restaurada|responsável=AdminSP|motivo=Apresentação de novas fontes fiáveis independentes}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ocultação_de_revisão',
    title: 'Predefinição:Ocultação de revisão',
    revId: 'rev_wp_tpl_ocultacao_revisao',
    summary: 'Notificação formal de supressão (RevDel / Oversight) de dados pessoais ou conteúdo ilegal no histórico',
    extraCategories: ['Predefinições de administração e burocratas', 'Privacidade', 'LGPD'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-slate-700 bg-slate-100 dark:bg-slate-800/85 text-xs text-slate-900 dark:text-slate-100"><div class="font-bold">🕶️ Supressão de Revisão (Oversight / RevDel)</div><div>Uma ou mais revisões do histórico foram suprimidas por '''{{{supervisor|Supervisor/Admin}}}''' em razão de {{{motivo|exposição de dados pessoais, LGPD ou difamação grave}}}.{{#if:{{{protocolo|}}}| Protocolo: \`{{{protocolo}}}\`.|}}</div></div></includeonly><noinclude>
Equivalente ao aviso de supressão definitiva de edições por Supervisores (Oversight) ou administradores via RevDel.

== Uso ==
<syntaxhighlight lang="text">
{{Ocultação_de_revisão|supervisor=SupervisorSP|motivo=exposição indevida de dados pessoais (LGPD)|protocolo=OV-2026-07}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Consenso_administrativo',
    title: 'Predefinição:Consenso administrativo',
    revId: 'rev_wp_tpl_consenso_administrativo',
    summary: 'Síntese oficial de deliberação concluída no Café dos Administradores / Área Administrativa',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-indigo-400 dark:border-indigo-700 bg-indigo-50/80 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-200"><div class="font-bold mb-1">⚖️ Deliberação Administrativa Concluída</div><div>'''Decisão:''' {{{decisão|Consenso obtido entre os administradores participantes.}}}</div>{{#if:{{{relator|}}}|<div class="text-[11px] opacity-85 mt-1">Registrado por '''{{{relator}}}'''{{#if:{{{data|}}}| em {{{data}}}|}}.</div>|}}</div></includeonly><noinclude>
Equivalente às caixas de síntese e fechamento de pautas no Café dos Administradores e Burocratas.

== Uso ==
<syntaxhighlight lang="text">
{{Consenso_administrativo|decisão=Aprovada proteção semiautomática para páginas de políticas oficiais|relator=BurocrataSP|data=01/12/2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Conta_global_bloqueada',
    title: 'Predefinição:Conta global bloqueada',
    revId: 'rev_wp_tpl_conta_global_bloqueada',
    summary: 'Aviso de bloqueio global da conta por violação grave do Código Universal de Conduta (UCoC)',
    extraCategories: ['Predefinições de administração e burocratas', 'Usuários bloqueados', 'UCoC'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-800 bg-red-50 dark:bg-red-950/50 text-xs text-red-950 dark:text-red-200"><div class="font-bold">🌐 Conta bloqueada globalmente</div><div>Esta conta sofreu bloqueio global por violação grave do [[Wiki:Código_Universal_de_Conduta|Código Universal de Conduta]] ou abuso coordenado entre múltiplas áreas.{{#if:{{{caso|}}}| Referência: \`{{{caso}}}\`.|}}</div></div>[[Categoria:Usuários bloqueados]]</includeonly><noinclude>
Equivalente à \`{{Locked global account}}\` aplicada em ações globais de segurança.

== Uso ==
<syntaxhighlight lang="text">
{{Conta_global_bloqueada|caso=UCOC-2026-11}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_conflito_de_interesses',
    title: 'Predefinição:Aviso de conflito de interesses',
    revId: 'rev_wp_tpl_aviso_coi_usuario',
    summary: 'Notificação formal ao editor sobre edições com conflito de interesses ou edição remunerada não declarada',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-600 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">💼 Notificação de Conflito de Interesses (COI)</div><div>Foram identificados indícios de ligação pessoal, institucional ou profissional com o tema editado{{#if:{{{página|}}}| em [[{{{página}}}]]|}}. Caso atue em nome de terceiros ou receba remuneração, declare explicitamente o vínculo e utilize a página de discussão para sugerir alterações neutras.</div></div></includeonly><noinclude>
Equivalente à \`{{Aviso-COI}}\` / \`{{Uw-coi}}\` utilizada pela moderação e administradores da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_conflito_de_interesses|página=Organização_Exemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 36. NOVAS PREDEFINIÇÕES DA WIKIPÉDIA (INFOBOXES, CITAÇÕES, MANUTENÇÃO, FORMATAÇÃO E COMUNIDADE - 49 novas)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Artista',
    title: 'Predefinição:Info/Artista',
    revId: 'rev_wp_tpl_info_artista',
    summary: 'Infobox para pintores, escultores, ilustradores e artistas visuais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Artista Visual
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nascimento_data = {{{nascimento_data|}}}
| nascimento_local = {{{nascimento_local|}}}
| falecimento_data = {{{falecimento_data|}}}
| nacionalidade = {{{nacionalidade|}}}
| movimento = {{{movimento|}}}
| obras_notáveis = {{{obras_principais|{{{obras_notáveis|}}}}}}
| prêmios = {{{prêmios|{{{premios|}}}}}}
}}</includeonly><noinclude>
Infobox para biografias de artistas plásticos, pintores, fotógrafos e escultores.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Artista|nome=Tarsila do Amaral|nacionalidade=Brasileira|movimento=Modernismo|obras_principais=Abaporu, Operários}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Igreja',
    title: 'Predefinição:Info/Igreja',
    revId: 'rev_wp_tpl_info_igreja',
    summary: 'Infobox para catedrais, basílicas, igrejas, templos e edifícios religiosos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Templo / Edifício Religioso
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| denominação = {{{denominação|{{{denominacao|}}}}}}
| diocese = {{{diocese|}}}
| país = {{{país|{{{pais|}}}}}}
| local = {{{local|}}}
| estilo = {{{estilo|}}}
| arquiteto = {{{arquiteto|}}}
| inauguração = {{{inauguração|{{{inauguracao|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Igreja}}\` da Wikipédia para arquitetura religiosa.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Igreja|nome=Catedral da Sé|denominação=Católica Romana|diocese=Arquidiocese de São Paulo|estilo=Neogótico|inauguração=1954}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Castelo',
    title: 'Predefinição:Info/Castelo',
    revId: 'rev_wp_tpl_info_castelo',
    summary: 'Infobox para castelos, fortalezas, palácios e cidadelas históricas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Castelo / Fortaleza
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| local = {{{local|}}}
| estilo = {{{estilo|}}}
| fundação = {{{construção|{{{fundação|}}}}}}
| proprietário = {{{proprietário|{{{proprietario|}}}}}}
| status = {{{estado|{{{status|}}}}}}
| área = {{{área|{{{area|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Castelo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Castelo|nome=Castelo de São Jorge|país=Portugal|local=Lisboa|fundação=Século XI|status=Monumento Nacional}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Ferrovia',
    title: 'Predefinição:Info/Ferrovia',
    revId: 'rev_wp_tpl_info_ferrovia',
    summary: 'Infobox para linhas férreas, ferrovias históricas e corredores ferroviários',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Ferrovia
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| operador = {{{operador|}}}
| extensão = {{{extensão|{{{extensao|}}}}}}
| bitola = {{{bitola|}}}
| eletrificação = {{{eletrificação|{{{eletrificacao|}}}}}}
| estações = {{{estações|{{{estacoes|}}}}}}
| inauguração = {{{inauguração|{{{inauguracao|}}}}}}
| status = {{{status|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Ferrovia}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Ferrovia|nome=Estrada de Ferro Santos-Jundiaí|país=Brasil|extensão=139 km|bitola=1.600 mm|eletrificação=3.000 V CC|inauguração=1867}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Porto',
    title: 'Predefinição:Info/Porto',
    revId: 'rev_wp_tpl_info_porto',
    summary: 'Infobox para portos marítimos, fluviais e terminais portuários',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Porto Marítimo / Fluvial
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| local = {{{cidade|{{{local|}}}}}}
| tipo = {{{tipo|}}}
| profundidade = {{{profundidade|}}}
| movimentação = {{{movimentação|{{{movimentacao|}}}}}}
| administrador = {{{administrador|}}}
| inauguração = {{{inauguração|{{{inauguracao|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Porto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Porto|nome=Porto de Santos|país=Brasil|cidade=Santos (SP)|tipo=Marítimo|movimentação=173 milhões de toneladas/ano|inauguração=1892}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Telescópio',
    title: 'Predefinição:Info/Telescópio',
    revId: 'rev_wp_tpl_info_telescopio',
    summary: 'Infobox para observatórios astronômicos e telescópios terrestres ou espaciais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Telescópio / Observatório
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| localização = {{{localização|{{{local|}}}}}}
| tipo = {{{tipo|}}}
| diâmetro = {{{diâmetro|{{{diametro|}}}}}}
| comprimento_focal = {{{comprimento_focal|}}}
| altitude = {{{altitude|}}}
| inauguração = {{{inauguração|{{{primeira_luz|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Telescópio}}\` da Wikipédia para astronomia e observatórios.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Telescópio|nome=Telescópio Espacial James Webb|tipo=Infravermelho espacial|diâmetro=6,5 m|inauguração=2021}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Cratera',
    title: 'Predefinição:Info/Cratera',
    revId: 'rev_wp_tpl_info_cratera',
    summary: 'Infobox para crateras de impacto em planetas, luas ou na Terra',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Cratera Astronômica / Geológica
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| planeta = {{{planeta|{{{corpo|}}}}}}
| diâmetro = {{{diâmetro|{{{diametro|}}}}}}
| profundidade = {{{profundidade|}}}
| coordenadas = {{{coordenadas|}}}
| epônimo = {{{epônimo|{{{eponimo|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Cratera}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Cratera|nome=Cratera Tycho|planeta=Lua|diâmetro=85 km|profundidade=4,8 km|epônimo=Tycho Brahe}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Terremoto',
    title: 'Predefinição:Info/Terremoto',
    revId: 'rev_wp_tpl_info_terremoto',
    summary: 'Infobox para sismos e terremotos históricos com magnitude, epicentro e impacto',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Terremoto / Sismo
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| data = {{{data|}}}
| magnitude = {{{magnitude|}}}
| profundidade = {{{profundidade|}}}
| epicentro = {{{epicentro|}}}
| país = {{{países|{{{país|}}}}}}
| vítimas = {{{vítimas|{{{vitimas|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Terremoto}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Terremoto|nome=Sismo de Lisboa de 1755|data=1 de novembro de 1755|magnitude=8,5–9,0 Mw|epicentro=Oceano Atlântico|países=Portugal, Espanha, Marrocos}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Furacão',
    title: 'Predefinição:Info/Furacão',
    revId: 'rev_wp_tpl_info_furacao',
    summary: 'Infobox meteorológico para ciclones tropicais, furacões e tufões',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Ciclone Tropical / Furacão
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| temporada = {{{temporada|}}}
| categoria = {{{categoria|}}}
| vento_máximo = {{{vento_máximo|{{{vento maximo|}}}}}}
| pressão_mínima = {{{pressão_mínima|{{{pressao minima|}}}}}}
| danos = {{{danos|}}}
| vítimas = {{{vítimas|{{{vitimas|}}}}}}
| local = {{{áreas|{{{local|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Furacão}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Furacão|nome=Furacão Katrina|temporada=2005|categoria=Categoria 5 (Saffir-Simpson)|vento_máximo=280 km/h|pressão_mínima=902 hPa}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Raça_de_cão',
    title: 'Predefinição:Info/Raça de cão',
    revId: 'rev_wp_tpl_info_raca_cao',
    summary: 'Infobox para raças caninas com origem, porte, pelagem e classificação FCI',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Raça Canina
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| origem = {{{origem|{{{país|}}}}}}
| altura = {{{altura|}}}
| peso = {{{peso|}}}
| pelagem = {{{pelagem|}}}
| expectativa_vida = {{{expectativa_vida|}}}
| fci = {{{fci|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Raça de cão}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Raça_de_cão|nome=Fila Brasileiro|origem=Brasil|altura=60–75 cm|pelagem=Curta e densa|fci=Grupo 2, Seção 2.1}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Unidade',
    title: 'Predefinição:Info/Unidade',
    revId: 'rev_wp_tpl_info_unidade',
    summary: 'Infobox para unidades de medida físicas, métricas ou históricas e equivalência no SI',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Unidade de Medida
| nome = {{{nome|{{PAGENAME}}}}}
| símbolo = {{{símbolo|{{{simbolo|}}}}}}
| grandeza = {{{grandeza|}}}
| sistema = {{{sistema|}}}
| equivalente = {{{equivalente|}}}
| epônimo = {{{epônimo|{{{eponimo|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Unidade}}\` da Wikipédia para metrologia e física.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Unidade|nome=Newton|símbolo=N|grandeza=Força|sistema=Sistema Internacional (SI)|equivalente=1 kg·m/s²|epônimo=Isaac Newton}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Protocolo_de_rede',
    title: 'Predefinição:Info/Protocolo de rede',
    revId: 'rev_wp_tpl_info_protocolo_rede',
    summary: 'Infobox técnico para protocolos de comunicação e redes de computadores (TCP/IP, HTTP, DNS, etc.)',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Protocolo de Rede
| nome = {{{nome|{{PAGENAME}}}}}
| sigla = {{{sigla|}}}
| camada = {{{camada|}}}
| porta = {{{porta|}}}
| rfc = {{{rfc|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| lançamento = {{{ano|{{{lançamento|}}}}}}
| padrão = {{{padrão|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Protocolo de rede}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Protocolo_de_rede|nome=Hypertext Transfer Protocol|sigla=HTTP|camada=Aplicação|porta=80 (HTTP) / 443 (HTTPS)|rfc=RFC 9110|desenvolvedor=IETF / W3C}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Extensão_de_arquivo',
    title: 'Predefinição:Info/Extensão de arquivo',
    revId: 'rev_wp_tpl_info_extensao_arquivo',
    summary: 'Infobox técnico para formatos e extensões de arquivo digitais (PNG, JSON, PDF, etc.)',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Formato de Arquivo
| nome = {{{nome|{{PAGENAME}}}}}
| logotipo = {{{logotipo|{{{imagem|}}}}}}
| extensão = {{{extensão|{{{extensao|}}}}}}
| mime = {{{mime|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| lançamento = {{{lançamento|{{{ano|}}}}}}
| tipo = {{{tipo|}}}
| licença = {{{padrão|{{{licença|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Formato de ficheiro}}\` / \`{{Info/Extensão de arquivo}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Extensão_de_arquivo|nome=Portable Network Graphics|extensão=.png|mime=image/png|tipo=Imagem raster sem perdas|lançamento=1996|licença=ISO/IEC 15948}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Moeda',
    title: 'Predefinição:Info/Moeda',
    revId: 'rev_wp_tpl_info_moeda',
    summary: 'Infobox econômico para moedas nacionais e internacionais com código ISO 4217 e banco emissor',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Moeda / Divisa
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| iso4217 = {{{iso4217|{{{código|}}}}}}
| símbolo = {{{símbolo|{{{simbolo|}}}}}}
| fração = {{{fração|{{{fracao|}}}}}}
| país = {{{país|{{{usuários|}}}}}}
| banco_central = {{{banco_central|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Moeda}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Moeda|nome=Real brasileiro|iso4217=BRL|símbolo=R$|fração=1/100 (Centavo)|país=Brasil|banco_central=Banco Central do Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Feriado',
    title: 'Predefinição:Info/Feriado',
    revId: 'rev_wp_tpl_info_feriado',
    summary: 'Infobox para feriados, datas comemorativas, festividades civis ou religiosas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Feriado / Data Comemorativa
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| data = {{{data|}}}
| país = {{{país|{{{observado_por|}}}}}}
| significado = {{{significado|}}}
| duração = {{{duração|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Feriado}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Feriado|nome=Dia da Independência do Brasil|tipo=Feriado nacional|data=7 de setembro|país=Brasil|significado=Proclamação da Independência (1822)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_carta',
    title: 'Predefinição:Citar carta',
    revId: 'rev_wp_tpl_citar_carta',
    summary: 'Formata referências a correspondências, cartas manuscritas e arquivos epistolares históricos',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}''Carta{{#if:{{{destinatário|}}}| a {{{destinatário}}}|}}''{{#if:{{{título|}}}| ({{{título}}})|}}{{#if:{{{data|}}}|, {{{data}}}|}}{{#if:{{{local|}}}|, {{{local}}}|}}{{#if:{{{acervo|}}}|. Acervo: {{{acervo}}}|}}.</span></includeonly><noinclude>
Equivalente à \`{{Citar carta}}\` para referenciar acervos históricos e correspondências.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_carta|autor=Machado de Assis|destinatário=Joaquim Nabuco|data=19 de agosto de 1906|acervo=Arquivo ABL}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_dissertação',
    title: 'Predefinição:Citar dissertação',
    revId: 'rev_wp_tpl_citar_dissertacao',
    summary: 'Formata referências acadêmicas de dissertações de mestrado e trabalhos de conclusão de curso',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|Dissertação}}}]''|''{{{título|Dissertação}}}''}}{{#if:{{{grau|}}}| ({{{grau}}})| (Dissertação de Mestrado)}}{{#if:{{{instituição|}}}|. {{{instituição}}}|}}{{#if:{{{orientador|}}}|. Orientação: {{{orientador}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}.</span></includeonly><noinclude>
Complemento à \`{{Citar tese}}\` para dissertações e monografias acadêmicas.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_dissertação|autor=Silva, João|título=Mobilidade Urbana na Grande São Paulo|grau=Mestrado|instituição=USP|ano=2025}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_anais',
    title: 'Predefinição:Citar anais',
    revId: 'rev_wp_tpl_citar_anais',
    summary: 'Formata citações de artigos publicados em anais de congressos, simpósios e eventos científicos',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{autor|}}}|{{{autor}}}. |}}"{{{título|Artigo em Anais}}}". In: ''{{{evento|Anais do Congresso}}}''{{#if:{{{local|}}}|, {{{local}}}|}}{{#if:{{{editora|}}}|, {{{editora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{páginas|}}}|, pp. {{{páginas}}}|}}.</span></includeonly><noinclude>
Equivalente às citações de *proceedings* / anais científicos na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_anais|autor=Souza, M.|título=Parsers Wiki em TypeScript|evento=Anais do Simpósio Brasileiro de Engenharia de Software|ano=2026|páginas=45–54}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Genius',
    title: 'Predefinição:Genius',
    revId: 'rev_wp_tpl_genius',
    summary: 'Ligação externa padronizada para letras e fichas musicais no portal Genius',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🎵 [https://genius.com/{{{1|}}} {{{2|{{PAGENAME}}}}}] no [[Genius (site)|Genius]]</span></includeonly><noinclude>
Equivalente à \`{{Genius}}\` em seções de ligações externas musicais.

== Uso ==
<syntaxhighlight lang="text">
* {{Genius|artists/Legiao-urbana|Legião Urbana}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Steam',
    title: 'Predefinição:Steam',
    revId: 'rev_wp_tpl_steam',
    summary: 'Ligação externa padronizada para catálogo oficial de jogos eletrônicos na plataforma Steam',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🎮 [https://store.steampowered.com/app/{{{1|}}} {{{2|{{PAGENAME}}}}}] na plataforma [[Steam]]</span></includeonly><noinclude>
Equivalente à \`{{Steam}}\` da Wikipédia para artigos de jogos eletrônicos.

== Uso ==
<syntaxhighlight lang="text">
* {{Steam|620|Portal 2}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:TSE',
    title: 'Predefinição:TSE',
    revId: 'rev_wp_tpl_tse',
    summary: 'Referência e ligação oficial para dados eleitorais e candidaturas do Tribunal Superior Eleitoral (TSE)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🗳️ [https://www.tse.jus.br/ {{{1|Dados Oficiais do Tribunal Superior Eleitoral (TSE)}}}]{{#if:{{{ano|}}}| — Eleições {{{ano}}}|}}</span></includeonly><noinclude>
Equivalente às predefinições de fonte eleitoral oficial brasileira (\`{{TSE}}\` / DivulgaCand).

== Uso ==
<syntaxhighlight lang="text">
* {{TSE|Estatísticas Eleitorais Oficiais|ano=2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Câmara_dos_Deputados',
    title: 'Predefinição:Câmara dos Deputados',
    revId: 'rev_wp_tpl_camara_deputados',
    summary: 'Ligação oficial para ficha parlamentar ou proposição legislativa na Câmara dos Deputados do Brasil',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🏛️ [https://www.camara.leg.br/deputados/{{{1|}}} {{{2|Perfil oficial na Câmara dos Deputados}}}]</span></includeonly><noinclude>
Equivalente à \`{{Câmara dos Deputados}}\` para biografias de parlamentares e projetos de lei brasileiros.

== Uso ==
<syntaxhighlight lang="text">
* {{Câmara_dos_Deputados|204554|Perfil parlamentar oficial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Senado_Federal',
    title: 'Predefinição:Senado Federal',
    revId: 'rev_wp_tpl_senado_federal',
    summary: 'Ligação oficial para ficha senatorial ou tramitação legislativa no Senado Federal do Brasil',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🏛️ [https://www25.senado.leg.br/web/senadores/senador/-/perfil/{{{1|}}} {{{2|Perfil oficial no Senado Federal}}}]</span></includeonly><noinclude>
Equivalente à \`{{Senado Federal}}\` em artigos biográficos e legislativos.

== Uso ==
<syntaxhighlight lang="text">
* {{Senado_Federal|5000|Ficha oficial no Senado Federal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:BVS',
    title: 'Predefinição:BVS',
    revId: 'rev_wp_tpl_bvs',
    summary: 'Identificador e ligação para artigos médicos e científicos indexados na Biblioteca Virtual em Saúde (BVS / BIREME)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">BVS: [https://pesquisa.bvsalud.org/portal/resource/pt/lil-{{{1|0}}} {{{1|0}}}]</span></includeonly><noinclude>
Equivalente à ligação externa para a Biblioteca Virtual em Saúde (BIREME/OPAS/OMS).

== Uso ==
<syntaxhighlight lang="text">
{{BVS|789456}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Europeana',
    title: 'Predefinição:Europeana',
    revId: 'rev_wp_tpl_europeana',
    summary: 'Ligação externa para acervos históricos e obras digitalizadas na biblioteca digital Europeana',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🖼️ [https://www.europeana.eu/pt/item/{{{1|}}} {{{2|Acervo digital na Europeana}}}]</span></includeonly><noinclude>
Equivalente à \`{{Europeana}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
* {{Europeana|9200579/sample|Manuscrito digitalizado}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Artigo_em_desenvolvimento',
    title: 'Predefinição:Artigo em desenvolvimento',
    revId: 'rev_wp_tpl_artigo_em_desenvolvimento',
    summary: 'Aviso editorial informando que o artigo está em fase de desenvolvimento cooperativo ativo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-sky-600 bg-sky-50 dark:bg-sky-950/35 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">🛠️ Artigo em desenvolvimento ativo</div><div>Este artigo encontra-se em ampliação gradual{{#if:{{{editor|}}}| por '''{{{editor}}}'''|}}. Novas seções, tabelas e referências estão sendo incorporadas progressivamente.</div></div></includeonly><noinclude>
Equivalente à \`{{Em desenvolvimento}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Artigo_em_desenvolvimento|editor=Equipe Editorial}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Má_formatação',
    title: 'Predefinição:Má formatação',
    revId: 'rev_wp_tpl_ma_formatacao',
    summary: 'Banner sinalizando problemas de formatação visual, quebras de linha ou sintaxe wikitexto irregular',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">📐 Esta página apresenta problemas de formatação</div><div>O texto ou as tabelas necessitam de ajustes de wikitexto, hierarquia de títulos ou alinhamento conforme o manual de estilo{{#if:{{{data|}}}| (desde {{{data}}})|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Má formatação}}\` / \`{{Formatação}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Má_formatação|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tradução_incompleta',
    title: 'Predefinição:Tradução incompleta',
    revId: 'rev_wp_tpl_traducao_incompleta',
    summary: 'Banner avisando que o artigo foi traduzido apenas parcialmente de outro idioma',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-indigo-500 bg-indigo-50 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-200"><div class="font-bold">🌐 Tradução incompleta</div><div>Este artigo contém trechos ainda não traduzidos{{#if:{{{idioma|}}}| do idioma '''{{{idioma}}}'''| de outra edição linguística}}. Você pode ajudar concluindo a tradução e verificando as referências.</div></div></includeonly><noinclude>
Equivalente à \`{{Tradução incompleta}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tradução_incompleta|idioma=inglês}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Excesso_de_citações',
    title: 'Predefinição:Excesso de citações',
    revId: 'rev_wp_tpl_excesso_citacoes',
    summary: 'Aviso editorial para artigos com número excessivo de transcrições literais no lugar de prosa enciclopédica',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">❝ Excesso de citações diretas</div><div>Este artigo contém quantidade excessiva de citações literais. Considere sintetizá-las em prosa enciclopédica neutra ou transferir trechos extensos para o [[Wikiquote]].</div></div></includeonly><noinclude>
Equivalente à \`{{Excesso de citações}}\` / \`{{Too many quotes}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Excesso_de_citações}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Tom_publicitário',
    title: 'Predefinição:Tom publicitário',
    revId: 'rev_wp_tpl_tom_publicitario',
    summary: 'Banner sinalizando adjetivação promocional, ufanismo ou linguagem mercadológica que viola a imparcialidade',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-orange-600 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">📣 Tom promocional ou não enciclopédico</div><div>Este artigo apresenta redação com tom publicitário, elogioso ou subjetivo{{#if:{{{data|}}}| (marcado em {{{data}}})|}}. Reescreva o texto mantendo ponto de vista neutro e fontes independentes.</div></div></includeonly><noinclude>
Equivalente à \`{{Tom publicitário}}\` / \`{{Advert}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Tom_publicitário|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Notoriedade_duvidosa',
    title: 'Predefinição:Notoriedade duvidosa',
    revId: 'rev_wp_tpl_notoriedade_duvidosa',
    summary: 'Banner editorial questionando se o assunto atende aos critérios de relevância enciclopédica',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-orange-600 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">❓ Notoriedade enciclopédica questionada</div><div>O tema deste artigo pode não atender aos critérios gerais de notoriedade{{#if:{{{data|}}}| (desde {{{data}}})|}}. Adicione fontes secundárias independentes e fiáveis que demonstrem cobertura significativa.</div></div></includeonly><noinclude>
Equivalente à \`{{Notoriedade}}\` / \`{{Notability}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Notoriedade_duvidosa|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Falta_resumo',
    title: 'Predefinição:Falta resumo',
    revId: 'rev_wp_tpl_falta_resumo',
    summary: 'Aviso de manutenção indicando ausência de introdução resumida antes do índice do artigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-sky-500 bg-sky-50 dark:bg-sky-950/35 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">📝 Introdução ausente</div><div>Este artigo carece de uma seção introdutória que defina e resuma claramente os pontos principais do tema antes das seções detalhadas.</div></div></includeonly><noinclude>
Equivalente à \`{{Falta introdução}}\` / \`{{Lead missing}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Falta_resumo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Desambiguação_necessária',
    title: 'Predefinição:Desambiguação necessária',
    revId: 'rev_wp_tpl_desambiguacao_necessaria',
    summary: 'Marcação inline indicando ligação interna que aponta para uma página de desambiguação e precisa de link específico',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] font-semibold text-amber-700 dark:text-amber-300" title="Ligação ambígua: direciona para desambiguação">[<i>desambiguação necessária</i>]</sup></includeonly><noinclude>
Equivalente à \`{{Dn}}\` / \`{{Disambiguation needed}}\` usada inline após ligações internas ambíguas.

== Uso ==
<syntaxhighlight lang="text">
O termo refere-se à [[São Paulo]]{{Desambiguação_necessária}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Afirmação_duvidosa',
    title: 'Predefinição:Afirmação duvidosa',
    revId: 'rev_wp_tpl_afirmacao_duvidosa',
    summary: 'Marcação inline sinalizando afirmação factual controversa ou potencialmente incorreta que exige verificação',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] font-semibold text-rose-700 dark:text-rose-300" title="Afirmação questionada quanto à exatidão">[<i>duvidoso – discutir</i>]</sup></includeonly><noinclude>
Equivalente à \`{{Duvidoso}}\` / \`{{Dubious}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
O recorde teria ocorrido em 1910{{Afirmação_duvidosa}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Atualizar_dados',
    title: 'Predefinição:Atualizar dados',
    revId: 'rev_wp_tpl_atualizar_dados',
    summary: 'Marcação inline ou discreta indicando estatísticas, censos ou números que precisam de atualização recente',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] font-semibold text-amber-700 dark:text-amber-300" title="Dados estatísticos potencialmente defasados">[<i>atualizar dados{{#if:{{{ano|}}}| (ref. {{{ano}}})|}}</i>]</sup></includeonly><noinclude>
Equivalente à \`{{Atualizar dados}}\` para tabelas econômicas, demográficas e rankings.

== Uso ==
<syntaxhighlight lang="text">
A frota contava com 120 unidades{{Atualizar_dados|ano=2020}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Acorde',
    title: 'Predefinição:Acorde',
    revId: 'rev_wp_tpl_acorde_musical',
    summary: 'Formata notação de acorde musical com notas componentes em tooltip',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-block px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 font-mono text-[11px] font-semibold text-indigo-800 dark:text-indigo-200" title="{{{notas|Acorde musical}}}">{{{1|C}}}</span></includeonly><noinclude>
Predefinição de teoria musical para exibir cifras e acordes destacados.

== Uso ==
<syntaxhighlight lang="text">
{{Acorde|Cmaj7|notas=Dó–Mi–Sol–Si}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Compasso',
    title: 'Predefinição:Compasso',
    revId: 'rev_wp_tpl_compasso_musical',
    summary: 'Formata fórmula de compasso musical em fração vertical estilizada (ex: 4/4, 3/4, 6/8)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex flex-col items-center justify-center leading-none align-middle mx-0.5 px-1 font-serif font-bold text-[11px] text-gray-900 dark:text-gray-100 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900"><span>{{{1|4}}}</span><span class="border-t border-gray-400 dark:border-gray-600 w-full text-center">{{{2|4}}}</span></span></includeonly><noinclude>
Equivalente à \`{{Compasso}}\` / \`{{Time signature}}\` para artigos sobre música.

== Uso ==
<syntaxhighlight lang="text">
A valsa utiliza fórmula de compasso {{Compasso|3|4}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Escala',
    title: 'Predefinição:Escala',
    revId: 'rev_wp_tpl_escala_cartografica',
    summary: 'Exibe escala cartográfica ou de modelismo formatada (ex: 1:50.000)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="font-mono text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">{{{1|1:50.000}}}</span></includeonly><noinclude>
Predefinição utilitária para exibir escalas geográficas, arquitetônicas e de mapas.

== Uso ==
<syntaxhighlight lang="text">
Carta topográfica na escala {{Escala|1:25.000}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Densidade',
    title: 'Predefinição:Densidade',
    revId: 'rev_wp_tpl_densidade_demografica',
    summary: 'Formata ou calcula densidade demográfica em habitantes por quilômetro quadrado (hab./km²)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs font-medium">{{#if:{{{2|}}}|{{#expr: ({{{1|0}}} / {{{2|1}}}) }}|{{{1|0}}}}} hab./km²</span></includeonly><noinclude>
Calcula automaticamente ou exibe a densidade populacional a partir de população e área.

== Uso ==
<syntaxhighlight lang="text">
{{Densidade|12000000|1521}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Cartão_azul',
    title: 'Predefinição:Cartão azul',
    revId: 'rev_wp_tpl_cartao_azul',
    summary: 'Ícone esportivo de cartão azul aplicado em modalidades como hóquei em patins, futsal ou handebol',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs" title="Cartão azul{{#if:{{{minuto|}}}| aos {{{minuto}}}'|}}"><span class="inline-block w-2.5 h-3.5 rounded-[2px] bg-blue-600 border border-blue-800 align-middle"></span>{{#if:{{{minuto|}}}|<span class="text-[11px] font-mono">{{{minuto}}}'</span>|}}</span></includeonly><noinclude>
Complementa \`{{Cartão amarelo}}\` e \`{{Cartão vermelho}}\` em tabelas esportivas.

== Uso ==
<syntaxhighlight lang="text">
{{Cartão_azul|minuto=34}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Substituição_esportiva',
    title: 'Predefinição:Substituição esportiva',
    revId: 'rev_wp_tpl_substituicao_esportiva',
    summary: 'Sinaliza entrada e saída de atletas em súmulas de partidas esportivas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs font-mono"><span class="text-emerald-600 dark:text-emerald-400">▲ {{{entra|Jogador A}}}</span><span class="text-gray-400">/</span><span class="text-rose-600 dark:text-rose-400">▼ {{{sai|Jogador B}}}</span>{{#if:{{{minuto|}}}| <span class="text-gray-500">({{{minuto}}}')</span>|}}</span></includeonly><noinclude>
Equivalente às predefinições \`{{Subon}}\` / \`{{Suboff}}\` em artigos de partidas esportivas.

== Uso ==
<syntaxhighlight lang="text">
{{Substituição_esportiva|entra=Lucas|sai=Rafael|minuto=72}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Posição_futebol',
    title: 'Predefinição:Posição futebol',
    revId: 'rev_wp_tpl_posicao_futebol',
    summary: 'Etiqueta padronizada para posição tática de jogadores em elencos (GOL, ZAG, LAT, MEI, ATA)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-block px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200">{{{1|MEI}}}</span></includeonly><noinclude>
Equivalente às siglas padronizadas de posição em tabelas de elencos de clubes e seleções.

== Uso ==
<syntaxhighlight lang="text">
{{Posição_futebol|GOL}} · {{Posição_futebol|ATA}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Nomenclatura_binomial',
    title: 'Predefinição:Nomenclatura binomial',
    revId: 'rev_wp_tpl_nomenclatura_binomial',
    summary: 'Formata nomes científicos de espécies biológicas em itálico seguidos por autoridade taxonômica e ano',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span>''{{{1|Homo sapiens}}}''{{#if:{{{2|}}}| <span class="text-xs text-gray-700 dark:text-gray-300">{{{2}}}{{#if:{{{3|}}}|, {{{3}}}|}}</span>|}}</span></includeonly><noinclude>
Padroniza a grafia taxonômica científica em artigos de biologia, botânica e zoologia.

== Uso ==
<syntaxhighlight lang="text">
{{Nomenclatura_binomial|Panthera onca|Linnaeus|1758}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Convite_tutoria',
    title: 'Predefinição:Convite tutoria',
    revId: 'rev_wp_tpl_convite_tutoria',
    summary: 'Convite amigável enviado na página de discussão de novos colaboradores oferecendo acompanhamento de tutoria',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold mb-1">🎓 Convite para o Programa de Tutoria</div><div>Olá! Caso tenha dúvidas sobre formatação wikitexto, citação de fontes ou criação de seus primeiros artigos, visite [[Ajuda:Wikitexto]] e [[Ajuda:Predefinições]] ou peça orientação direta a um tutor{{#if:{{{tutor|}}}| (como '''{{{tutor}}}''')|}}.</div></div></includeonly><noinclude>
Equivalente ao convite comunitário do Programa de Tutoria da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Convite_tutoria|tutor=EditorVeterano}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Agradecimento',
    title: 'Predefinição:Agradecimento',
    revId: 'rev_wp_tpl_agradecimento_wikilove',
    summary: 'Mensagem afetuosa de agradecimento comunitário (WikiLove) por edições construtivas',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border border-pink-300 dark:border-pink-800 bg-pink-50/75 dark:bg-pink-950/30 text-xs text-pink-950 dark:text-pink-200"><div class="font-bold">💐 Muito obrigado pela sua contribuição!</div><div>{{{1|Suas edições recentes ajudaram a melhorar a qualidade e a verificabilidade do WikiWazzimaGiygg. Continue colaborando!}}}{{#if:{{{autor|}}}| — '''{{{autor}}}'''|}}</div></div></includeonly><noinclude>
Equivalente à \`{{Obrigado}}\` / \`{{WikiLove}}\` usada para reconhecer boas contribuições na comunidade.

== Uso ==
<syntaxhighlight lang="text">
{{Agradecimento|Excelente revisão das referências no artigo!|autor=EditorSP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Mediação_em_curso',
    title: 'Predefinição:Mediação em curso',
    revId: 'rev_wp_tpl_mediacao_em_curso',
    summary: 'Aviso em página de discussão informando que uma disputa editorial encontra-se em processo de mediação voluntária',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-teal-600 bg-teal-50 dark:bg-teal-950/35 text-xs text-teal-950 dark:text-teal-200"><div class="font-bold">🕊️ Disputa em Mediação Editorial</div><div>As divergências sobre este artigo estão sob mediação construtiva{{#if:{{{mediador|}}}| conduzida por '''{{{mediador}}}'''|}}. Enquanto o diálogo estiver em curso, evite reversões unilaterais e apresente argumentos baseados em fontes.</div></div></includeonly><noinclude>
Equivalente à \`{{Mediação}}\` usada na resolução pacífica de conflitos editoriais.

== Uso ==
<syntaxhighlight lang="text">
{{Mediação_em_curso|mediador=MediadorExemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Votação_prorrogada',
    title: 'Predefinição:Votação prorrogada',
    revId: 'rev_wp_tpl_votacao_prorrogada',
    summary: 'Aviso formal indicando prorrogação do prazo de uma consulta comunitária ou eliminação por consenso',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-indigo-500 bg-indigo-50 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-200"><div class="font-bold">⏱️ Prazo de deliberação prorrogado</div><div>Esta discussão foi prorrogada por mais '''{{{dias|7}}} dias'''{{#if:{{{motivo|}}}| devido a: {{{motivo}}}| para ampliar a participação da comunidade e alcançar consenso claro}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Prorrogada}}\` utilizada em PE e votações comunitárias.

== Uso ==
<syntaxhighlight lang="text">
{{Votação_prorrogada|dias=7|motivo=Baixo quórum de participantes na primeira semana}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Conta_verificada',
    title: 'Predefinição:Conta verificada',
    revId: 'rev_wp_tpl_conta_verificada',
    summary: 'Selo formal atestando identidade confirmada de instituição ou personalidade oficial na wiki',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border border-emerald-400 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold">☑️ Identidade de Conta Verificada</div><div>A equipe de governança confirmou a autenticidade desta conta oficial pertencente a '''{{{titular|Entidade/Pessoa}}}'''{{#if:{{{burocrata|}}}| (verificação validada por '''{{{burocrata}}}''')|}}.</div></div></includeonly><noinclude>
Equivalente às notificações de contas oficiais verificadas (VRT / Burocratas).

== Uso ==
<syntaxhighlight lang="text">
{{Conta_verificada|titular=Assessoria Cultural SP|burocrata=BurocrataSP}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pedido_arquivado',
    title: 'Predefinição:Pedido arquivado',
    revId: 'rev_wp_tpl_pedido_arquivado',
    summary: 'Etiqueta formal de arquivamento de pedido administrativo ou burocrata concluído ou expirado',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200">📦 Pedido arquivado{{#if:{{{motivo|}}}| ({{{motivo}}})|}}</span></includeonly><noinclude>
Equivalente à \`{{Arquivado}}\` em quadros de pedidos aos administradores e burocratas.

== Uso ==
<syntaxhighlight lang="text">
{{Pedido_arquivado|motivo=Concluído sem pendências}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 37. MAIS PREDEFINIÇÕES DA WIKIPÉDIA (CULTURA, CIÊNCIA, CITAÇÕES, MANUTENÇÃO E ADMIN - 50 novas)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Programa_de_televisão',
    title: 'Predefinição:Info/Programa de televisão',
    revId: 'rev_wp_tpl_info_programa_tv',
    summary: 'Infobox para programas televisivos de auditório, jornalismo, entretenimento e variedades',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Programa de Televisão
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| apresentador = {{{apresentador|}}}
| emissora = {{{emissora|}}}
| país = {{{país|{{{pais|}}}}}}
| duração = {{{duração|{{{duracao|}}}}}}
| episódios = {{{episódios|{{{episodios|}}}}}}
| exibição = {{{início|{{{exibição|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Programa de televisão}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Programa_de_televisão|nome=Jornal Nacional|gênero=Telejornal|emissora=TV Globo|país=Brasil|exibição=1969–presente}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Rádio',
    title: 'Predefinição:Info/Rádio',
    revId: 'rev_wp_tpl_info_radio',
    summary: 'Infobox para emissoras e estações de rádio AM, FM e web rádios',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Emissora de Rádio
| nome = {{{nome|{{PAGENAME}}}}}
| logotipo = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| frequência = {{{frequência|{{{frequencia|}}}}}}
| cidade = {{{cidade|{{{local|}}}}}}
| país = {{{país|{{{pais|}}}}}}
| fundação = {{{fundação|{{{fundacao|}}}}}}
| slogan = {{{slogan|}}}
| potência = {{{potência|{{{potencia|}}}}}}
| proprietário = {{{proprietário|{{{proprietario|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Emissora de rádio}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Rádio|nome=Rádio Nacional|frequência=96,1 MHz FM|cidade=Rio de Janeiro|país=Brasil|fundação=1936}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Festival',
    title: 'Predefinição:Info/Festival',
    revId: 'rev_wp_tpl_info_festival',
    summary: 'Infobox para festivais musicais, cinematográficos, culturais e gastronômicos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Festival / Evento Cultural
| nome = {{{nome|{{PAGENAME}}}}}
| logotipo = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| local = {{{local|}}}
| país = {{{país|{{{pais|}}}}}}
| fundação = {{{fundação|{{{fundacao|}}}}}}
| edição = {{{edição|{{{edicao|}}}}}}
| data = {{{data|}}}
| público = {{{público|{{{publico|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Festival}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Festival|nome=Festival de Gramado|gênero=Cinema|local=Gramado (RS)|país=Brasil|fundação=1973}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Turnê',
    title: 'Predefinição:Info/Turnê',
    revId: 'rev_wp_tpl_info_turne',
    summary: 'Infobox para turnês e digressões musicais nacionais ou mundiais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Turnê Musical
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| artista = {{{artista|}}}
| álbum = {{{álbum|{{{album|}}}}}}
| início = {{{início|{{{inicio|}}}}}}
| fim = {{{fim|}}}
| shows = {{{shows|}}}
| arrecadação = {{{arrecadação|{{{arrecadacao|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Turnê}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Turnê|nome=Turnê Acústica|artista=Banda Exemplo|álbum=Ao Vivo|início=2025|fim=2026|shows=48}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Pintura',
    title: 'Predefinição:Info/Pintura',
    revId: 'rev_wp_tpl_info_pintura',
    summary: 'Infobox para quadros, afrescos e pinturas famosas das artes plásticas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Pintura / Obra de Arte
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| artista = {{{artista|{{{autor|}}}}}}
| ano = {{{ano|{{{data|}}}}}}
| técnica = {{{técnica|{{{tecnica|}}}}}}
| dimensões = {{{dimensões|{{{dimensoes|}}}}}}
| movimento = {{{movimento|}}}
| museu = {{{museu|{{{acervo|}}}}}}
| local = {{{local|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Pintura}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Pintura|nome=Abaporu|artista=Tarsila do Amaral|ano=1928|técnica=Óleo sobre tela|dimensões=85 × 73 cm|museu=MALBA|local=Buenos Aires}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Escultura',
    title: 'Predefinição:Info/Escultura',
    revId: 'rev_wp_tpl_info_escultura',
    summary: 'Infobox para esculturas, estátuas e monumentos escultóricos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Escultura / Monumento
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| artista = {{{artista|{{{escultor|}}}}}}
| ano = {{{ano|{{{data|}}}}}}
| materiais = {{{material|{{{materiais|}}}}}}
| altura = {{{altura|}}}
| museu = {{{museu|}}}
| local = {{{local|}}}
| país = {{{país|{{{pais|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Escultura}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Escultura|nome=Cristo Redentor|artista=Paul Landowski|ano=1931|materiais=Concreto armado e pedra-sabão|altura=38 m|local=Rio de Janeiro|país=Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Ópera',
    title: 'Predefinição:Info/Ópera',
    revId: 'rev_wp_tpl_info_opera',
    summary: 'Infobox para óperas, operetas e obras líricas teatrais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Ópera
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| compositor = {{{compositor|}}}
| libretista = {{{libretista|}}}
| idioma = {{{idioma|}}}
| atos = {{{atos|}}}
| estreia = {{{estreia|}}}
| local = {{{local|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Ópera}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Ópera|nome=O Guarani|compositor=Antônio Carlos Gomes|libretista=Antonio Scalvini|idioma=Italiano|atos=4 atos|estreia=19 de março de 1870|local=Teatro alla Scala, Milão}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Divindade',
    title: 'Predefinição:Info/Divindade',
    revId: 'rev_wp_tpl_info_divindade',
    summary: 'Infobox para divindades, deuses e entidades mitológicas de diversas culturas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Divindade Mitológica
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| panteão = {{{mitologia|{{{panteão|}}}}}}
| domínio = {{{domínio|{{{dominio|}}}}}}
| símbolos = {{{símbolos|{{{simbolos|}}}}}}
| cônjuge = {{{cônjuge|{{{conjuge|}}}}}}
| equivalentes = {{{equivalentes|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Divindade}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Divindade|nome=Atena|mitologia=Grega|domínio=Sabedoria, estratégia e justiça|símbolos=Coruja, oliveira, égide|equivalentes=Minerva (romana)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Sítio_arqueológico',
    title: 'Predefinição:Info/Sítio arqueológico',
    revId: 'rev_wp_tpl_info_sitio_arqueologico',
    summary: 'Infobox para sítios arqueológicos, ruínas antigas e achados pré-históricos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Sítio Arqueológico
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| local = {{{local|}}}
| cultura = {{{cultura|}}}
| época = {{{época|{{{epoca|}}}}}}
| área = {{{área|{{{area|}}}}}}
| escavações = {{{escavações|{{{escavacoes|}}}}}}
| coordenadas = {{{coordenadas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Sítio arqueológico}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Sítio_arqueológico|nome=Serra da Capivara|país=Brasil|local=Piauí|época=Pleistoceno / Holoceno|cultura=Pinturas rupestres pré-históricas}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Patrimônio_Mundial',
    title: 'Predefinição:Info/Patrimônio Mundial',
    revId: 'rev_wp_tpl_info_patrimonio_mundial',
    summary: 'Infobox específico para bens inscritos como Patrimônio Mundial da UNESCO',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Patrimônio Mundial (UNESCO)
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| tipo = {{{tipo|Cultural / Natural}}}
| critérios = {{{critérios|{{{criterios|}}}}}}
| inscrição = {{{inscrição|{{{inscricao|}}}}}}
| área = {{{área|{{{area|}}}}}}
| região = {{{região|{{{regiao|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Património Mundial}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Patrimônio_Mundial|nome=Cidade Histórica de Ouro Preto|país=Brasil|tipo=Cultural|critérios=(i)(iii)|inscrição=1980}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Unidade_de_conservação',
    title: 'Predefinição:Info/Unidade de conservação',
    revId: 'rev_wp_tpl_info_unidade_conservacao',
    summary: 'Infobox para parques nacionais, reservas ecológicas, APAs e áreas de proteção ambiental',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Unidade de Conservação
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| iucn = {{{iucn|}}}
| país = {{{país|{{{pais|}}}}}}
| estado = {{{estado|}}}
| bioma = {{{bioma|}}}
| área = {{{área|{{{area|}}}}}}
| fundação = {{{criação|{{{fundação|}}}}}}
| órgão_gestor = {{{órgão_gestor|{{{orgao gestor|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Área protegida}}\` / \`{{Info/Unidade de conservação}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Unidade_de_conservação|nome=Parque Nacional do Iguaçu|iucn=Categoria II|país=Brasil|estado=Paraná|bioma=Mata Atlântica|órgão_gestor=ICMBio}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Geleira',
    title: 'Predefinição:Info/Geleira',
    revId: 'rev_wp_tpl_info_geleira',
    summary: 'Infobox geográfico para glaciares, geleiras e calotas polares',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Geleira / Glaciar
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| cordilheira = {{{cordilheira|{{{local|}}}}}}
| extensão = {{{extensão|{{{comprimento|}}}}}}
| área = {{{área|{{{area|}}}}}}
| espessura = {{{espessura|}}}
| altitude = {{{altitude|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Glaciar}}\` / \`{{Info/Geleira}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Geleira|nome=Geleira Perito Moreno|país=Argentina|cordilheira=Andes Patagônicos|extensão=30 km|área=250 km²}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Cânion',
    title: 'Predefinição:Info/Cânion',
    revId: 'rev_wp_tpl_info_canion',
    summary: 'Infobox geográfico para desfiladeiros, gargantas e cânions naturais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Cânion / Desfiladeiro
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{pais|}}}}}}
| local = {{{local|}}}
| rio = {{{rio|}}}
| comprimento = {{{comprimento|}}}
| profundidade = {{{profundidade|}}}
| largura = {{{largura|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Cânion}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Cânion|nome=Cânion do Itaimbezinho|país=Brasil|local=Rio Grande do Sul / Santa Catarina|comprimento=5,8 km|profundidade=720 m}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Metrô',
    title: 'Predefinição:Info/Metrô',
    revId: 'rev_wp_tpl_info_metro',
    summary: 'Infobox para sistemas metroviários e redes de metrô urbanas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Sistema de Metrô
| nome = {{{nome|{{PAGENAME}}}}}
| logotipo = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| local = {{{cidade|{{{local|}}}}}}
| país = {{{país|{{{pais|}}}}}}
| linhas = {{{linhas|}}}
| estações = {{{estações|{{{estacoes|}}}}}}
| extensão = {{{extensão|{{{extensao|}}}}}}
| passageiros = {{{passageiros|}}}
| operador = {{{operador|}}}
| inauguração = {{{inauguração|{{{inauguracao|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Metrô}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Metrô|nome=Metrô de São Paulo|cidade=São Paulo|país=Brasil|linhas=6|estações=91|extensão=104,4 km|inauguração=1974}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Arma',
    title: 'Predefinição:Info/Arma',
    revId: 'rev_wp_tpl_info_arma',
    summary: 'Infobox histórico/técnico para armamentos, espadas históricas, fuzis ou peças de artilharia',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Armamento Histórico / Militar
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| origem = {{{origem|{{{país|}}}}}}
| serviço = {{{serviço|{{{servico|}}}}}}
| fabricante = {{{fabricante|}}}
| calibre = {{{calibre|}}}
| comprimento = {{{comprimento|}}}
| massa = {{{peso|{{{massa|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Arma}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Arma|nome=Mosquetão M1908|tipo=Fuzil de ferrolho|origem=Alemanha / Brasil|calibre=7×57mm Mauser}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Satélite_artificial',
    title: 'Predefinição:Info/Satélite artificial',
    revId: 'rev_wp_tpl_info_satelite_artificial',
    summary: 'Infobox aeroespacial para satélites artificiais de observação, comunicação ou navegação',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox_generico
| tipo_infobox = Satélite Artificial
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| operador = {{{operador|{{{agência|}}}}}}
| tipo = {{{tipo|}}}
| lançamento = {{{lançamento|{{{lancamento|}}}}}}
| veículo = {{{veículo|{{{veiculo|}}}}}}
| órbita = {{{órbita|{{{orbita|}}}}}}
| massa = {{{massa|}}}
| status = {{{status|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Satélite artificial}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Satélite_artificial|nome=Amazônia-1|operador=INPE|tipo=Observação da Terra|lançamento=28 de fevereiro de 2021|órbita=Heliossíncrona|status=Operacional}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_boletim',
    title: 'Predefinição:Citar boletim',
    revId: 'rev_wp_tpl_citar_boletim',
    summary: 'Formata referências a boletins técnicos, epidemiológicos, econômicos ou informativos oficiais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{órgão|}}}|{{{órgão}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} {{{título|Boletim Técnico}}}]''|''{{{título|Boletim Técnico}}}''}}{{#if:{{{número|}}}|, nº {{{número}}}|}}{{#if:{{{data|}}}| ({{{data}}})|}}.</span></includeonly><noinclude>
Predefinição de citação para boletins oficiais e séries informativas institucionais.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_boletim|órgão=Ministério da Saúde|título=Boletim Epidemiológico|número=14|data=2026}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_resolução',
    title: 'Predefinição:Citar resolução',
    revId: 'rev_wp_tpl_citar_resolucao',
    summary: 'Formata citações de resoluções administrativas, normativas ou da ONU (ex: Resoluções ANPD, CONAMA, ONU)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{órgão|}}}|{{{órgão}}}. |}}{{#if:{{{url|}}}|''[{{{url}}} Resolução nº {{{número|0}}}]''|''Resolução nº {{{número|0}}}''}}{{#if:{{{data|}}}|, de {{{data}}}|}}{{#if:{{{ementa|}}}| — {{{ementa}}}|}}.</span></includeonly><noinclude>
Predefinição jurídica para citar resoluções normativas e internacionais.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_resolução|órgão=ANPD|número=19/2024|data=23 de agosto de 2024|ementa=Regulamento de Transferência Internacional de Dados}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_documentário',
    title: 'Predefinição:Citar documentário',
    revId: 'rev_wp_tpl_citar_documentario',
    summary: 'Formata referências bibliográficas de documentários cinematográficos, televisivos ou digitais',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{diretor|}}}|{{{diretor}}} (dir.). |}}''{{{título|Documentário}}}'' (Documentário){{#if:{{{distribuidora|}}}|. {{{distribuidora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{duração|}}}| ({{{duração}}})|}}.</span></includeonly><noinclude>
Predefinição de citação audiovisual específica para documentários.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_documentário|diretor=Coutinho, Eduardo|título=Edifício Master|ano=2002|duração=110 min}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Citar_música',
    title: 'Predefinição:Citar música',
    revId: 'rev_wp_tpl_citar_musica',
    summary: 'Formata referências a faixas musicais, singles e gravações fonográficas específicas',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="mw-citation text-xs">{{#if:{{{artista|}}}|{{{artista}}}. |}}"{{{título|Faixa}}}". {{#if:{{{álbum|}}}|In: ''{{{álbum}}}''|Single}}{{#if:{{{gravadora|}}}|. {{{gravadora}}}|}}{{#if:{{{ano|}}}|, {{{ano}}}|}}{{#if:{{{faixa|}}}| (faixa {{{faixa}}})|}}.</span></includeonly><noinclude>
Predefinição para citar faixas musicais e encartes de gravações.

== Uso ==
<syntaxhighlight lang="text">
<ref>{{Citar_música|artista=Tom Jobim|título=Águas de Março|álbum=Matita Perê|ano=1973}}</ref>
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:SciELO',
    title: 'Predefinição:SciELO',
    revId: 'rev_wp_tpl_scielo',
    summary: 'Identificador e ligação direta para artigos científicos de acesso aberto na plataforma SciELO',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">SciELO: [https://www.scielo.br/scielo.php?script=sci_arttext&pid={{{1|}}} {{{2|{{{1|Artigo}}}}}}]</span></includeonly><noinclude>
Equivalente à ligação externa científica para a Scientific Electronic Library Online (SciELO).

== Uso ==
<syntaxhighlight lang="text">
{{SciELO|S0102-311X2020000100001|Texto completo no SciELO}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:CAPES',
    title: 'Predefinição:CAPES',
    revId: 'rev_wp_tpl_capes',
    summary: 'Referência e ligação para o Catálogo de Teses e Dissertações ou Portal de Periódicos da CAPES',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🎓 [https://catalogodeteses.capes.gov.br/ {{{1|Catálogo de Teses e Dissertações (CAPES)}}}]</span></includeonly><noinclude>
Ligação acadêmica para registros científicos brasileiros indexados pela CAPES.

== Uso ==
<syntaxhighlight lang="text">
* {{CAPES|Registro no Catálogo de Teses da CAPES}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:DOAJ',
    title: 'Predefinição:DOAJ',
    revId: 'rev_wp_tpl_doaj',
    summary: 'Identificador para periódicos científicos indexados no Directory of Open Access Journals (DOAJ)',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs font-mono">DOAJ: [https://doaj.org/toc/{{{1|}}} {{{1|Periódico}}}]</span></includeonly><noinclude>
Equivalente à ligação de periódicos de acesso aberto no DOAJ.

== Uso ==
<syntaxhighlight lang="text">
{{DOAJ|1234-5678}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Discogs',
    title: 'Predefinição:Discogs',
    revId: 'rev_wp_tpl_discogs',
    summary: 'Ligação externa padronizada para artistas, álbuns e lançamentos no banco de dados Discogs',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">💿 [https://www.discogs.com/{{{1|artist/0}}} {{{2|{{PAGENAME}}}}}] no [[Discogs]]</span></includeonly><noinclude>
Equivalente à \`{{Discogs}}\` usada em artigos musicais e discografias.

== Uso ==
<syntaxhighlight lang="text">
* {{Discogs|artist/12345|Discografia no Discogs}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:AllMusic',
    title: 'Predefinição:AllMusic',
    revId: 'rev_wp_tpl_allmusic',
    summary: 'Ligação externa padronizada para fichas de artistas e críticas musicais no portal AllMusic',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🎼 [https://www.allmusic.com/{{{1|artist/mn0000000000}}} {{{2|{{PAGENAME}}}}}] no [[AllMusic]]</span></includeonly><noinclude>
Equivalente à \`{{AllMusic}}\` em ligações externas de álbuns e músicos.

== Uso ==
<syntaxhighlight lang="text">
* {{AllMusic|artist/mn0000789|Ficha no AllMusic}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Box_Office_Mojo',
    title: 'Predefinição:Box Office Mojo',
    revId: 'rev_wp_tpl_box_office_mojo',
    summary: 'Ligação externa para estatísticas oficiais de bilheteria cinematográfica no Box Office Mojo',
    extraCategories: ['Predefinições de citação'],
    content: `<includeonly><span class="text-xs">🎬 [https://www.boxofficemojo.com/title/{{{1|tt0000000}}}/ {{{2|{{PAGENAME}}}}}] no [[Box Office Mojo]]</span></includeonly><noinclude>
Equivalente à \`{{Mojo title}}\` / \`{{Box Office Mojo}}\` em artigos de cinema.

== Uso ==
<syntaxhighlight lang="text">
* {{Box_Office_Mojo|tt0133093|The Matrix}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de citação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Artigo_recente',
    title: 'Predefinição:Artigo recente',
    revId: 'rev_wp_tpl_artigo_recente',
    summary: 'Aviso editorial para temas recentes cujos fatos ou repercussões ainda estão se consolidando',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-sky-500 bg-sky-50 dark:bg-sky-950/35 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">🗞️ Tema recente em evolução</div><div>Este artigo aborda um assunto recente{{#if:{{{assunto|}}}| ({{{assunto}}})|}}. As informações podem mudar rapidamente conforme novas fontes fiáveis forem publicadas.</div></div></includeonly><noinclude>
Equivalente à \`{{Recente}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Artigo_recente|assunto=Descoberta científica de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Sem_referências_biográficas',
    title: 'Predefinição:Sem referências biográficas',
    revId: 'rev_wp_tpl_sem_refs_bpv',
    summary: 'Banner rígido para biografias de pessoas vivas sem quaisquer fontes citadas (política BPV)',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-600 bg-red-50 dark:bg-red-950/35 text-xs text-red-950 dark:text-red-200"><div class="font-bold">⚖️ Biografia de pessoa viva sem fontes citadas</div><div>Esta biografia de pessoa viva não cita nenhuma fonte verificável{{#if:{{{data|}}}| (desde {{{data}}})|}}. Afirmações controversas ou sem respaldo em fontes fiáveis podem ser removidas imediatamente.</div></div>[[Categoria:Artigos que carecem de fontes]]</includeonly><noinclude>
Equivalente à \`{{Sem fontes-bpv}}\` / \`{{BLP unsourced}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Sem_referências_biográficas|data=Dezembro de 2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Texto_obscuro',
    title: 'Predefinição:Texto obscuro',
    revId: 'rev_wp_tpl_texto_obscuro',
    summary: 'Banner editorial sinalizando trechos confusos, ambíguos ou incompreensíveis ao leitor leigo',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">🔍 Texto pouco claro ou confuso</div><div>Partes deste artigo ou seção{{#if:{{{seção|}}}| (seção '''{{{seção}}}''')|}} apresentam redação obscura ou técnica demais sem explicação contextual. Ajude a reescrevê-lo com maior clareza.</div></div></includeonly><noinclude>
Equivalente à \`{{Obscuro}}\` / \`{{Confuse}}\` de estilo editorial na Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Texto_obscuro|seção=Metodologia}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Falta_transcrição',
    title: 'Predefinição:Falta transcrição',
    revId: 'rev_wp_tpl_falta_transcricao',
    summary: 'Aviso solicitando transcrição textual acessível para áudios, documentos digitalizados ou imagens com texto',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-sky-500 bg-sky-50 dark:bg-sky-950/35 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">♿ Acessibilidade: Transcrição recomendada</div><div>Esta seção ou ficheiro beneficiar-se-ia de uma transcrição textual completa ou descrição alternativa detalhada para leitores de tela.</div></div></includeonly><noinclude>
Predefinição de acessibilidade e manutenção editorial.

== Uso ==
<syntaxhighlight lang="text">
{{Falta_transcrição}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ligação_spam',
    title: 'Predefinição:Ligação spam',
    revId: 'rev_wp_tpl_ligacao_spam',
    summary: 'Banner sinalizando presença excessiva de links externos promocionais ou de afiliados na seção de ligações externas',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-orange-600 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">🔗 Ligações externas promocionais ou excessivas</div><div>A seção de ligações externas contém links que podem violar as diretrizes de conteúdo por caráter comercial, promocional ou redundante. Remova links que não agreguem informação enciclopédica.</div></div></includeonly><noinclude>
Equivalente à \`{{Links externos}}\` / \`{{External links}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Ligação_spam}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Atualizar_seção_esportiva',
    title: 'Predefinição:Atualizar seção esportiva',
    revId: 'rev_wp_tpl_atualizar_esporte',
    summary: 'Aviso para tabelas de títulos, estatísticas de carreira ou elencos esportivos que precisam de atualização',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">⚽ Estatísticas esportivas desatualizadas</div><div>Os números de jogos, gols, títulos ou elenco desta seção podem não refletir a temporada atual{{#if:{{{temporada|}}}| (última atualização conhecida: {{{temporada}}})|}}.</div></div></includeonly><noinclude>
Equivalente à \`{{Atualizar esporte}}\` usada em artigos de clubes e atletas.

== Uso ==
<syntaxhighlight lang="text">
{{Atualizar_seção_esportiva|temporada=2025}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Esboço_geográfico',
    title: 'Predefinição:Esboço geográfico',
    revId: 'rev_wp_tpl_esboco_geografico',
    summary: 'Banner temático de esboço indicando artigo curto sobre geografia, relevo, cidades ou regiões',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-2.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 text-xs text-emerald-950 dark:text-emerald-200">🗺️ ''Este artigo sobre '''{{{1|geografia}}}''' é um esboço. Você pode ajudar a enciclopédia expandindo-o com dados demográficos, relevo, clima e referências.''</div>[[Categoria:Esboços]]</includeonly><noinclude>
Equivalente à \`{{Esboço-geo}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Esboço_geográfico|geografia do Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Esboço_biográfico',
    title: 'Predefinição:Esboço biográfico',
    revId: 'rev_wp_tpl_esboco_biografico',
    summary: 'Banner temático de esboço para biografias curtas que necessitam de ampliação com fontes',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><div class="my-2.5 p-2.5 rounded border border-sky-300 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/25 text-xs text-sky-950 dark:text-sky-200">👤 ''Esta biografia sobre '''{{{1|uma personalidade}}}''' é um esboço. Você pode ajudar expandindo-a com trajetória profissional, obras e fontes fiáveis.''</div>[[Categoria:Esboços]]</includeonly><noinclude>
Equivalente à \`{{Esboço-biografia}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
{{Esboço_biográfico|cientista brasileiro}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Verificar_tradução',
    title: 'Predefinição:Verificar tradução',
    revId: 'rev_wp_tpl_verificar_traducao',
    summary: 'Marcação inline indicando termo ou expressão traduzida que necessita conferência terminológica',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300" title="Termo traduzido sob revisão">[<i>verificar tradução</i>]</sup></includeonly><noinclude>
Marcação inline utilizada em artigos traduzidos para revisão terminológica.

== Uso ==
<syntaxhighlight lang="text">
O componente atua como interface de acoplamento{{Verificar_tradução}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Ano_necessário',
    title: 'Predefinição:Ano necessário',
    revId: 'rev_wp_tpl_ano_necessario',
    summary: 'Marcação inline indicando ausência de ano preciso para fato histórico ou publicação mencionada',
    extraCategories: ['Predefinições de manutenção'],
    content: `<includeonly><sup class="text-[10px] font-semibold text-amber-700 dark:text-amber-300" title="Ano exato não informado">[<i>ano necessário</i>]</sup></includeonly><noinclude>
Equivalente à \`{{Ano?}}\` / \`{{Year needed}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
A primeira edição da obra circulou em abril{{Ano_necessário}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Graus',
    title: 'Predefinição:Graus',
    revId: 'rev_wp_tpl_graus_dms',
    summary: 'Formata coordenadas geográficas em graus, minutos, segundos e hemisfério (ex: 23° 33′ 00″ S)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="font-mono text-xs whitespace-nowrap">{{{1|0}}}°{{#if:{{{2|}}}| {{{2}}}′|}}{{#if:{{{3|}}}| {{{3}}}″|}}{{#if:{{{4|}}}| {{{4}}}|}}</span></includeonly><noinclude>
Formata medidas angulares e coordenadas geográficas no padrão DMS.

== Uso ==
<syntaxhighlight lang="text">
{{Graus|23|33|01|S}} {{Graus|46|38|02|O}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Século',
    title: 'Predefinição:Século',
    revId: 'rev_wp_tpl_seculo',
    summary: 'Padroniza a grafia de séculos em algarismos romanos em versalete (ex: Século XXI)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs">[[Século {{{1|XXI}}}|século <span class="uppercase font-serif">{{{1|XXI}}}</span>]]</span></includeonly><noinclude>
Equivalente à \`{{Século}}\` / \`{{Séc}}\` da Wikipédia Lusófona.

== Uso ==
<syntaxhighlight lang="text">
Construído no {{Século|XIX}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Década',
    title: 'Predefinição:Década',
    revId: 'rev_wp_tpl_decada',
    summary: 'Padroniza referência e ligação interna a uma década histórica (ex: década de 1990)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs">[[Década de {{{1|1990}}}|década de {{{1|1990}}}]]</span></includeonly><noinclude>
Padroniza ligações cronológicas de décadas históricas.

== Uso ==
<syntaxhighlight lang="text">
Popularizou-se na {{Década|1980}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:População',
    title: 'Predefinição:População',
    revId: 'rev_wp_tpl_populacao_habitantes',
    summary: 'Formata número populacional com ano censitário e fonte institucional opcional',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs">{{{1|0}}} habitantes{{#if:{{{2|}}}| <span class="text-gray-500">({{#if:{{{3|}}}|{{{3}}}/|}}{{{2}}})</span>|}}</span></includeonly><noinclude>
Formata populações em artigos e infoboxes geográficos.

== Uso ==
<syntaxhighlight lang="text">
{{População|11 451 245|2022|IBGE}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Área_km2',
    title: 'Predefinição:Área km2',
    revId: 'rev_wp_tpl_area_km2',
    summary: 'Formata valores de área territorial em quilômetros quadrados (km²) com separação limpa',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs whitespace-nowrap">{{{1|0}}} km²</span></includeonly><noinclude>
Formata superfícies territoriais no padrão métrico lusófono.

== Uso ==
<syntaxhighlight lang="text">
Área total: {{Área_km2|1 521,11}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Velocidade',
    title: 'Predefinição:Velocidade',
    revId: 'rev_wp_tpl_velocidade',
    summary: 'Formata medidas de velocidade sem quebra de linha (km/h, m/s, nós)',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="text-xs whitespace-nowrap font-medium">{{{1|0}}} {{{2|km/h}}}</span></includeonly><noinclude>
Predefinição utilitária para velocidades máximas e operacionais em artigos técnicos.

== Uso ==
<syntaxhighlight lang="text">
Velocidade máxima operacional: {{Velocidade|320|km/h}}.
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Pódio',
    title: 'Predefinição:Pódio',
    revId: 'rev_wp_tpl_podio_classificacao',
    summary: 'Exibe medalha/posição de pódio (1º Ouro, 2º Prata, 3º Bronze) para rankings e competições',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold {{#ifeq:{{{1|1}}}|1|bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200|{{#ifeq:{{{1|1}}}|2|bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-200|bg-orange-100 text-orange-900 dark:bg-orange-950/50 dark:text-orange-200}}}}">{{#ifeq:{{{1|1}}}|1|🥇 1º lugar|{{#ifeq:{{{1|1}}}|2|🥈 2º lugar|{{#ifeq:{{{1|1}}}|3|🥉 3º lugar|🏅 {{{1}}}º lugar}}}}}</span></includeonly><noinclude>
Formata posições de pódio em tabelas esportivas e premiações.

== Uso ==
<syntaxhighlight lang="text">
{{Pódio|1}} · {{Pódio|2}} · {{Pódio|3}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Golo_contra',
    title: 'Predefinição:Golo contra',
    revId: 'rev_wp_tpl_golo_contra',
    summary: 'Ícone esportivo indicando gol contra em súmulas e estatísticas de partidas de futebol',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><span class="inline-flex items-center gap-1 text-xs font-mono text-rose-700 dark:text-rose-400" title="Gol contra">⚽ (g.c.){{#if:{{{1|}}}| {{{1}}}'|}}</span></includeonly><noinclude>
Complementa \`{{Gol}}\` e \`{{Pênalti}}\` em artigos de partidas esportivas.

== Uso ==
<syntaxhighlight lang="text">
Jogador X {{Golo_contra|58}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Treinador_futebol',
    title: 'Predefinição:Treinador futebol',
    revId: 'rev_wp_tpl_treinador_futebol',
    summary: 'Linha padronizada exibindo o técnico/treinador principal abaixo de escalações esportivas',
    extraCategories: ['Predefinições de formatação'],
    content: `<includeonly><div class="my-1 text-xs text-gray-800 dark:text-gray-200"><span class="font-semibold">📋 Técnico(a):</span> {{{1|Nome do Treinador}}}{{#if:{{{2|}}}| <span class="text-gray-500">({{{2}}})</span>|}}</div></includeonly><noinclude>
Predefinição complementar para escalações táticas e fichas de partidas.

== Uso ==
<syntaxhighlight lang="text">
{{Treinador_futebol|Nome Exemplo|Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de formatação]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Resumo_de_edição',
    title: 'Predefinição:Resumo de edição',
    revId: 'rev_wp_tpl_resumo_de_edicao',
    summary: 'Lembrete amigável na página de discussão incentivando o colaborador a preencher o sumário de edição',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-sky-500 bg-sky-50 dark:bg-sky-950/35 text-xs text-sky-950 dark:text-sky-200"><div class="font-bold">✍️ Dica: Utilize sempre o Sumário de Edição</div><div>Ao publicar alterações em artigos, preencha brevemente o campo '''Resumo da edição''' explicando o que foi alterado ou corrigido. Isso ajuda os demais editores e revisores a acompanhar o histórico com facilidade!</div></div></includeonly><noinclude>
Equivalente à \`{{Sumário}}\` / \`{{Uw-editsummary}}\` da Wikipédia.

== Uso ==
<syntaxhighlight lang="text">
{{Resumo_de_edição}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Guerra_de_edições_aviso',
    title: 'Predefinição:Guerra de edições aviso',
    revId: 'rev_wp_tpl_r3r_aviso',
    summary: 'Aviso formal sobre a regra das três reversões (R3R) em disputas editoriais em páginas de discussão',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-orange-600 bg-orange-50 dark:bg-orange-950/35 text-xs text-orange-950 dark:text-orange-200"><div class="font-bold">⚔️ Aviso: Regra das Três Reversões (R3R)</div><div>Evite reverter edições repetidamente{{#if:{{{página|}}}| em [[{{{página}}}]]| nesta página}}. Guerras de edições são proibidas e podem levar à proteção do artigo e ao bloqueio das contas envolvidas. Busque consenso na página de discussão.</div></div></includeonly><noinclude>
Equivalente à \`{{R3R}}\` / \`{{Aviso-GE}}\` usada na prevenção de guerras de edições.

== Uso ==
<syntaxhighlight lang="text">
{{Guerra_de_edições_aviso|página=Artigo_Exemplo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Consenso_obtido',
    title: 'Predefinição:Consenso obtido',
    revId: 'rev_wp_tpl_consenso_obtido',
    summary: 'Selo formal destacando que um debate editorial alcançou consenso comunitário claro',
    extraCategories: ['Predefinições de comunidade'],
    content: `<includeonly><div class="my-2 p-2.5 rounded border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-200"><div class="font-bold">🤝 Consenso Comunitário Alcançado</div><div>{{{1|Os participantes da discussão chegaram a um acordo editorial sobre a proposta apresentada.}}}</div></div></includeonly><noinclude>
Equivalente ao selo de fechamento consensual de propostas editoriais.

== Uso ==
<syntaxhighlight lang="text">
{{Consenso_obtido|Aprovada a fusão das duas seções introdutórias.}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Aviso_de_vandalismo_4im',
    title: 'Predefinição:Aviso de vandalismo 4im',
    revId: 'rev_wp_tpl_aviso_vandalismo_4im',
    summary: 'Aviso final imediato sem gradação prévia por vandalismo severo ou ataque grave (nível 4im)',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-red-700 bg-red-50 dark:bg-red-950/45 text-xs text-red-950 dark:text-red-200"><div class="font-bold">🚨 Única advertência: Vandalismo grave</div><div>Este é o '''único aviso''' antes de bloqueio imediato devido à gravidade da alteração realizada{{#if:{{{página|}}}| em [[{{{página}}}]]|}}. Qualquer nova edição destrutiva resultará em bloqueio direto pela administração.</div></div></includeonly><noinclude>
Equivalente à \`{{Uw-vandalism4im}}\` da Wikipédia para vandalismo severo.

== Uso ==
<syntaxhighlight lang="text">
{{Aviso_de_vandalismo_4im|página=Página_principal}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Bloqueio_parcial',
    title: 'Predefinição:Bloqueio parcial',
    revId: 'rev_wp_tpl_bloqueio_parcial',
    summary: 'Notificação administrativa de bloqueio parcial restringindo edição apenas em páginas ou espaços específicos',
    extraCategories: ['Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3 rounded border-l-4 border-amber-700 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"><div class="font-bold">🚧 Bloqueio parcial aplicado</div><div>Esta conta foi impedida de editar especificamente {{{escopo|determinadas páginas ou espaços nominais}}} pelo prazo de '''{{{prazo|14 dias}}}'''{{#if:{{{administrador|}}}| (por '''{{{administrador}}}''')|}}.{{#if:{{{motivo|}}}| Motivo: {{{motivo}}}.|}} O restante da enciclopédia permanece acessível para edições construtivas.</div></div></includeonly><noinclude>
Equivalente à \`{{Bloqueio parcial}}\` / \`{{Partial block}}\` do MediaWiki.

== Uso ==
<syntaxhighlight lang="text">
{{Bloqueio_parcial|escopo=artigos sobre transportes|prazo=30 dias|administrador=AdminSP|motivo=Guerra de edições recorrente no tema}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Reavaliar_conteúdo',
    title: 'Predefinição:Reavaliar conteúdo',
    revId: 'rev_wp_tpl_reavaliar_conteudo_wzm19',
    summary: 'Banner superior automático inserido pelos bots de verificação indicando que o conteúdo tem que ser reavaliado (duplicado, vandalismo ou sem critério)',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-red-400 dark:border-red-800 border-l-[6px] border-l-red-600 bg-red-50/95 dark:bg-red-950/45 text-xs text-red-950 dark:text-red-100 flex items-start gap-3 shadow-xs"><span class="text-xl leading-none shrink-0 mt-0.5">🤖</span><div class="min-w-0 flex-1 space-y-1"><div class="font-bold text-sm text-red-900 dark:text-red-200">O conteúdo tem que ser reavaliado{{#if:{{{tipo|}}}| <span class="ml-1 inline-block px-1.5 py-0.5 rounded bg-red-200/80 dark:bg-red-900 text-[10px] font-mono uppercase">{{{tipo}}}</span>|}}</div><div class="leading-relaxed">{{#if:{{{motivo|{{{1|}}}}}}|'''Motivo apontado:''' {{{motivo|{{{1}}}}}}|Este artigo foi sinalizado automaticamente para revisão editorial e comunitária.}}{{#if:{{{duplicado_de|}}}|<div class="mt-1">Possível duplicado de: '''[[{{{duplicado_de}}}]]'''.</div>|}}</div><div class="text-[11px] text-red-800/85 dark:text-red-300/90 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">{{#if:{{{bot|}}}|<span>Verificado por: <code>{{{bot}}}</code></span>|}}{{#if:{{{data|}}}|<span>Data: {{{data}}}</span>|}}<span>Ciclo WZM1.9 (WZM1.9.1DU.42)</span></div></div></div>[[Categoria:Artigos que necessitam de reavaliação]]</includeonly><noinclude>
Predefinição inserida no topo de artigos sinalizados automaticamente pelos bots de patrulha do ciclo '''WZM1.9''' (verificação de duplicados, detecção de vandalismo e critérios enciclopédicos).

== Uso ==
<syntaxhighlight lang="text">
{{Reavaliar_conteúdo
| tipo = Duplicado / Vandalismo / Sem critério
| motivo = Descrição objetiva da inconsistência detectada
| bot = BotVerificador
| duplicado_de = Artigo_Original
| data = 09/12/2026
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Alerta_Wikimedia',
    title: 'Predefinição:Alerta Wikimedia',
    revId: 'rev_wp_tpl_alerta_wikimedia_wzw14c',
    summary: 'Banner automático inserido pelo BotVerificadorWikimedia sobre possível uso não permitido de dados da Wikimedia Foundation (WZW.14.C.111618.7EA)',
    extraCategories: ['Predefinições de manutenção', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-3 p-3.5 rounded border border-amber-500 dark:border-amber-700 border-l-[6px] border-l-amber-600 bg-amber-50/95 dark:bg-amber-950/45 text-xs text-amber-950 dark:text-amber-100"><div class="font-bold text-sm text-amber-900 dark:text-amber-200">Alerta de Conformidade: Possível uso de dados da Wikimedia Foundation <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900">WZW.14.C.111618.7EA</span></div><div>O uso de dados da Wikimedia Foundation não é permitido no ecossistema WazzimaGiygg. '''Motivo:''' {{{motivo|{{{1|Referência detectada automaticamente.}}}}}}</div></div></includeonly><noinclude>
Predefinição inserida pelo '''BotVerificadorWikimedia''' (ID de atualização: <code>WZW.14.C.111618.7EA</code>) quando um artigo contém links, menções ou indícios de conteúdo oriundo da Wikimedia Foundation (Wikipédia, Wikimedia Commons, Wikidata etc.), cujo uso não é permitido no ecossistema WazzimaGiygg.

== Uso ==
<syntaxhighlight lang="text">
{{Alerta_Wikimedia
| motivo = Descrição da ocorrência detectada
| termos = wikipedia.org, Wikimedia Commons
| bot = BotVerificadorWikimedia
| data = 20/12/2026
| id = WZW.14.C.111618.7EA
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de manutenção]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:YouTube',
    title: 'Predefinição:YouTube',
    revId: 'rev_wp_tpl_youtube_player_wzw14c',
    summary: 'Predefinição para inserir URL do YouTube nos artigos e abrir o player incorporado seguro (WZW.14.C.111610.7EA / WZW.14.C.1116.7EA / WZW.14.C.1115.7EA)',
    extraCategories: ['Predefinições do WikiWazzimaGiygg'],
    content: `<noinclude>
Predefinição oficial para incorporar um player de vídeo do YouTube nos artigos do '''WikiWazzimaGiygg''' (IDs de atualização: <code>WZW.14.C.111610.7EA</code>, <code>WZW.14.C.1116.7EA</code>, <code>WZW.14.C.1115.7EA</code>).

Aceita apenas URLs oficiais (<code>youtube.com/watch?v=...</code>, <code>youtu.be/...</code>, <code>youtube.com/shorts/...</code>) ou o identificador de 11 caracteres do vídeo. O player carrega sob demanda com privacidade aprimorada (<code>youtube-nocookie.com</code>).

== Uso ==
<syntaxhighlight lang="text">
{{YouTube
| url = https://www.youtube.com/watch?v=ID_DO_VIDEO
| titulo = Título exibido no player
| legenda = Fonte ou descrição opcional
| inicio = 1m30s
}}
</syntaxhighlight>

Forma curta (parâmetros posicionais):
<syntaxhighlight lang="text">
{{YouTube|https://youtu.be/ID_DO_VIDEO|Título do vídeo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Notificação_administrativa',
    title: 'Predefinição:Notificação administrativa',
    revId: 'rev_wp_tpl_notificacao_administrativa_wzm19',
    summary: 'Aviso automático inserido na página de discussão do usuário sobre ações em artigos criados por ele ou decisões administrativas em sua conta (WZM1.9.1RP.42)',
    extraCategories: ['Predefinições de comunidade', 'Predefinições de administração e burocratas'],
    content: `<includeonly><div class="my-2.5 p-3.5 rounded border border-indigo-300 dark:border-indigo-800 border-l-[6px] border-l-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-100 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">📬</span><div class="min-w-0 flex-1 space-y-1"><div class="font-bold text-sm">{{{assunto|Notificação de Ação Administrativa / Editorial}}}</div><div class="leading-relaxed">{{#if:{{{página|}}}|'''Página envolvida:''' [[{{{página}}}]]<br />|}}{{#if:{{{motivo|{{{1|}}}}}}|'''Detalhes:''' {{{motivo|{{{1}}}}}}|}}</div><div class="text-[11px] text-indigo-800/85 dark:text-indigo-300/90 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">{{#if:{{{responsável|}}}|<span>Ação por: '''{{{responsável}}}'''</span>|}}{{#if:{{{data|}}}|<span>Em: {{{data}}}</span>|}}<span>Registro automático WZM1.9.1RP.42</span></div></div></div></includeonly><noinclude>
Predefinição utilizada pelo sistema de registro automático em páginas de discussão de usuários (<code>Discussão_Usuário:Nome</code>).

== Uso ==
<syntaxhighlight lang="text">
{{Notificação_administrativa
| assunto = Eliminação rápida de página criada por você
| página = Artigo_Exemplo
| motivo = Conteúdo fora dos critérios enciclopédicos
| responsável = Admin_Exemplo
| data = 09/12/2026
}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de comunidade]]
[[Categoria:Predefinições de administração e burocratas]]
</noinclude>`,
  },

  // =========================================================================
  // 38. NOVOS INFOBOXES AINDA NÃO CADASTRADOS (WZW.C.C.2137.7EA - 30 modelos)
  // =========================================================================
  {
    slug: 'Predefinição:Info/Banco_de_dados',
    title: 'Predefinição:Info/Banco de dados',
    revId: 'rev_wp_tpl_info_banco_de_dados',
    summary: 'Infobox para sistemas gerenciadores de bancos de dados (SQL, NoSQL, NewSQL e séries temporais)',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox banco de dados
| subtítulo = {{{subtítulo|Sistema Gerenciador de Banco de Dados}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| lançamento = {{{lançamento|{{{lancamento|}}}}}}
| versão = {{{versão|{{{versao|}}}}}}
| linguagem = {{{linguagem|}}}
| arquitetura = {{{arquitetura|}}}
| protocolo = {{{protocolo|}}}
| licença = {{{licença|{{{licenca|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Banco de dados}}\` para documentação de SGBDs relacionais, NoSQL e distribuídos.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Banco_de_dados|nome=PostgreSQL|desenvolvedor=PostgreSQL Global Development Group|lançamento=1996|versão=17|linguagem=C|arquitetura=Objeto-relacional|licença=PostgreSQL License|site=https://www.postgresql.org}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Framework',
    title: 'Predefinição:Info/Framework',
    revId: 'rev_wp_tpl_info_framework',
    summary: 'Infobox para frameworks, bibliotecas e plataformas de desenvolvimento de software',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox framework
| subtítulo = {{{subtítulo|Framework / Biblioteca}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| criador = {{{criador|{{{desenvolvedor|}}}}}}
| lançamento = {{{lançamento|{{{lancamento|}}}}}}
| versão = {{{versão|{{{versao|}}}}}}
| linguagem = {{{linguagem|}}}
| paradigma = {{{paradigma|}}}
| plataforma = {{{plataforma|}}}
| licença = {{{licença|{{{licenca|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Framework}}\` para frameworks web, mobile e backend.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Framework|nome=React|criador=Meta Open Source|lançamento=2013|linguagem=TypeScript / JavaScript|paradigma=Declarativo, Baseado em Componentes|licença=MIT|site=https://react.dev}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Inteligência_artificial',
    title: 'Predefinição:Info/Inteligência artificial',
    revId: 'rev_wp_tpl_info_ia',
    summary: 'Infobox para modelos de linguagem, redes neurais e sistemas de inteligência artificial',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox inteligência artificial
| subtítulo = {{{subtítulo|Modelo / Sistema de IA}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| arquitetura = {{{arquitetura|}}}
| parâmetros = {{{parâmetros|{{{parametros|}}}}}}
| modalidades = {{{modalidades|}}}
| lançamento = {{{lançamento|{{{lancamento|}}}}}}
| licença = {{{licença|{{{licenca|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Infobox para catalogar modelos fundacionais, sistemas de aprendizagem de máquina e ferramentas de IA.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Inteligência_artificial|nome=Modelo Exemplo|desenvolvedor=Laboratório Aberto|arquitetura=Transformer|parâmetros=70B|modalidades=Texto, Imagem, Código|lançamento=2026|licença=Apache 2.0}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Processador',
    title: 'Predefinição:Info/Processador',
    revId: 'rev_wp_tpl_info_processador',
    summary: 'Infobox para microprocessadores (CPUs), placas gráficas (GPUs) e chips ARM/RISC-V',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox processador
| subtítulo = {{{subtítulo|Microprocessador / CPU}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| fabricante = {{{fabricante|}}}
| arquitetura = {{{arquitetura|}}}
| microarquitetura = {{{microarquitetura|}}}
| núcleos = {{{núcleos|{{{nucleos|}}}}}}
| frequência = {{{frequência|{{{clock|}}}}}}
| litografia = {{{litografia|}}}
| soquete = {{{soquete|}}}
| lançamento = {{{lançamento|{{{lancamento|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Processador}}\` para microarquiteturas de hardware e chips.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Processador|nome=Processador RISC-V X1|fabricante=Consórcio Aberto|arquitetura=RISC-V 64-bit|núcleos=16|frequência=3,8 GHz|litografia=5 nm|lançamento=2026}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Criptomoeda',
    title: 'Predefinição:Info/Criptomoeda',
    revId: 'rev_wp_tpl_info_criptomoeda',
    summary: 'Infobox para criptomoedas, redes blockchain, algoritmos de consenso e tokens digitais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox criptomoeda
| subtítulo = {{{subtítulo|Ativo Digital / Blockchain}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| símbolo = {{{símbolo|{{{simbolo|}}}}}}
| criador = {{{criador|}}}
| lançamento = {{{lançamento|{{{lancamento|}}}}}}
| algoritmo_consenso = {{{algoritmo_consenso|{{{consenso|}}}}}}
| linguagem = {{{linguagem|}}}
| fornecimento_máximo = {{{fornecimento_máximo|{{{fornecimento|}}}}}}
| licença = {{{licença|{{{licenca|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Criptomoeda}}\` para redes descentralizadas e moedas criptográficas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Criptomoeda|nome=Bitcoin|símbolo=BTC|criador=Satoshi Nakamoto|lançamento=2009|algoritmo_consenso=Prova de Trabalho (SHA-256)|fornecimento_máximo=21.000.000 BTC}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Robô',
    title: 'Predefinição:Info/Robô',
    revId: 'rev_wp_tpl_info_robo',
    summary: 'Infobox para robôs autônomos, humanoides, industriais e sondas robóticas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox robô
| subtítulo = {{{subtítulo|Sistema Robótico}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| fabricante = {{{fabricante|{{{criador|}}}}}}
| país = {{{país|{{{pais|}}}}}}
| propósito = {{{propósito|{{{proposito|}}}}}}
| atuação = {{{atuação|{{{atuacao|}}}}}}
| sensores = {{{sensores|}}}
| altura = {{{altura|}}}
| peso = {{{peso|}}}
| lançamento = {{{lançamento|{{{ano|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Robô}}\` para robótica industrial, médica, humanoide e espacial.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Robô|nome=Perseverance|fabricante=NASA / JPL|país=Estados Unidos|propósito=Exploração marciana|atuação=6 rodas autônomas|peso=1.025 kg|lançamento=2020}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Algoritmo',
    title: 'Predefinição:Info/Algoritmo',
    revId: 'rev_wp_tpl_info_algoritmo',
    summary: 'Infobox para algoritmos de ordenação, grafos, criptografia e estruturas computacionais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox algoritmo
| subtítulo = {{{subtítulo|Algoritmo Computacional}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| classe = {{{classe|}}}
| estrutura_dados = {{{estrutura_dados|}}}
| criador = {{{criador|}}}
| ano = {{{ano|}}}
| melhor_caso = {{{melhor_caso|}}}
| caso_médio = {{{caso_médio|{{{caso_medio|}}}}}}
| pior_caso = {{{pior_caso|}}}
| complexidade_espacial = {{{complexidade_espacial|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Algoritmo}}\` para análise assintótica e catalogação de algoritmos.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Algoritmo|nome=Merge Sort|classe=Algoritmo de ordenação|criador=John von Neumann|ano=1945|melhor_caso=O(n log n)|caso_médio=O(n log n)|pior_caso=O(n log n)|complexidade_espacial=O(n)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Mangá',
    title: 'Predefinição:Info/Mangá',
    revId: 'rev_wp_tpl_info_manga',
    summary: 'Infobox para séries de mangá, webtoons e light novels com editora, demografia e volumes',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox mangá
| subtítulo = {{{subtítulo|Série de Mangá}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| autor = {{{autor|{{{roteiro|}}}}}}
| ilustrador = {{{ilustrador|{{{arte|}}}}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| demografia_leitura = {{{demografia|}}}
| editora = {{{editora|}}}
| revista = {{{revista|}}}
| exibição = {{{publicação|{{{publicacao|}}}}}}
| volumes = {{{volumes|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Mangá}}\` para publicações de quadrinhos japoneses e asiáticos.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Mangá|nome=Obra Exemplo|autor=Autor(a)|gênero=Aventura, Ficção Científica|demografia=Shōnen|editora=Editora Exemplo|volumes=24}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/História_em_quadrinhos',
    title: 'Predefinição:Info/História em quadrinhos',
    revId: 'rev_wp_tpl_info_hq',
    summary: 'Infobox para histórias em quadrinhos (HQs), graphic novels, tiras e álbuns gráficos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox história em quadrinhos
| subtítulo = {{{subtítulo|História em Quadrinhos}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| editora = {{{editora|}}}
| formato = {{{formato|}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| roteirista = {{{roteirista|{{{autor|}}}}}}
| desenhista = {{{desenhista|{{{ilustrador|}}}}}}
| idioma = {{{idioma|}}}
| país = {{{país|{{{pais|}}}}}}
| lançamento = {{{lançamento|{{{publicação|}}}}}}
| edições = {{{edições|{{{edicoes|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/História em quadrinhos}}\` para HQs brasileiras, europeias e americanas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/História_em_quadrinhos|nome=Turma da Mônica|editora=Panini / MSP|roteirista=Mauricio de Sousa|país=Brasil|idioma=Português|lançamento=1970}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Documentário',
    title: 'Predefinição:Info/Documentário',
    revId: 'rev_wp_tpl_info_documentario',
    summary: 'Infobox para filmes e séries documentais jornalísticas, científicas e históricas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox documentário
| subtítulo = {{{subtítulo|Documentário}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| diretor = {{{diretor|}}}
| produtor = {{{produtor|}}}
| narrador = {{{narrador|}}}
| tema = {{{tema|}}}
| país = {{{país|{{{pais|}}}}}}
| idioma = {{{idioma|}}}
| duração = {{{duração|{{{duracao|}}}}}}
| lançamento = {{{lançamento|{{{ano|}}}}}}
| prêmios = {{{prêmios|{{{premios|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Documentário}}\` para produções documentais audiovisuais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Documentário|nome=Cosmos|diretor=Carl Sagan|narrador=Carl Sagan|tema=Astronomia e Divulgação Científica|país=Estados Unidos|lançamento=1980}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Peça_teatral',
    title: 'Predefinição:Info/Peça teatral',
    revId: 'rev_wp_tpl_info_peca_teatral',
    summary: 'Infobox para obras dramatúrgicas e peças de teatro',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox peça teatral
| subtítulo = {{{subtítulo|Peça de Teatro}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| dramaturgo = {{{dramaturgo|{{{autor|}}}}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| idioma = {{{idioma|}}}
| atos = {{{atos|}}}
| estreia = {{{estreia|}}}
| teatro = {{{teatro|}}}
| personagens = {{{personagens|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Peça teatral}}\` para textos teatrais e encenações clássicas ou contemporâneas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Peça_teatral|nome=O Auto da Compadecida|dramaturgo=Ariano Suassuna|gênero=Comédia dramática|idioma=Português|atos=3|estreia=1956}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Musical',
    title: 'Predefinição:Info/Musical',
    revId: 'rev_wp_tpl_info_musical',
    summary: 'Infobox para espetáculos e produções de teatro musical',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox musical
| subtítulo = {{{subtítulo|Teatro Musical}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| compositor = {{{compositor|{{{música|}}}}}}
| letrista = {{{letrista|}}}
| libretista = {{{libretista|}}}
| baseado_em = {{{baseado_em|}}}
| estreia = {{{estreia|}}}
| teatro = {{{teatro|}}}
| prêmios = {{{prêmios|{{{premios|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Musical}}\` para musicais da Broadway, West End e produções nacionais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Musical|nome=O Fantasma da Ópera|compositor=Andrew Lloyd Webber|letrista=Charles Hart|libretista=Richard Stilgoe|estreia=9 de outubro de 1986|teatro=Her Majesty's Theatre}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Personagem_de_videogame',
    title: 'Predefinição:Info/Personagem de videogame',
    revId: 'rev_wp_tpl_info_personagem_jogo',
    summary: 'Infobox para personagens jogáveis, protagonistas e antagonistas de jogos eletrônicos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox personagem de videogame
| subtítulo = {{{subtítulo|Personagem de Jogo Eletrônico}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| série = {{{série|{{{franquia|}}}}}}
| estreia = {{{estreia|{{{primeira_aparição|}}}}}}
| criador = {{{criador|}}}
| designer = {{{designer|}}}
| dublador = {{{dublador|}}}
| espécie = {{{espécie|{{{especie|}}}}}}
| habilidades = {{{habilidades|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Personagem de videogame}}\` para enciclopédias de jogos digitais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Personagem_de_videogame|nome=Link|série=The Legend of Zelda|estreia=1986|criador=Shigeru Miyamoto|espécie=Hylian}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Composto_químico',
    title: 'Predefinição:Info/Composto químico',
    revId: 'rev_wp_tpl_info_composto_quimico',
    summary: 'Infobox para compostos químicos, moléculas orgânicas e substâncias inorgânicas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox composto químico
| subtítulo = {{{subtítulo|Composto Químico}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nomenclatura_iupac = {{{iupac|{{{nomenclatura_iupac|}}}}}}
| fórmula_molecular = {{{fórmula|{{{fórmula_molecular|}}}}}}
| massa_molar = {{{massa_molar|}}}
| aparência = {{{aparência|{{{aparencia|}}}}}}
| densidade = {{{densidade|}}}
| ponto_fusão = {{{ponto_fusão|{{{ponto_fusao|}}}}}}
| ponto_ebulição = {{{ponto_ebulição|{{{ponto_ebulicao|}}}}}}
| solubilidade = {{{solubilidade|}}}
| cas = {{{cas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Composto químico}}\` da Wikipédia para substâncias químicas e propriedades físico-químicas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Composto_químico|nome=Água|iupac=Oxidano|fórmula_molecular=H₂O|massa_molar=18,015 g/mol|densidade=0,998 g/cm³|ponto_fusão=0 °C|ponto_ebulição=100 °C|cas=7732-18-5}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Vacina',
    title: 'Predefinição:Info/Vacina',
    revId: 'rev_wp_tpl_info_vacina',
    summary: 'Infobox para imunizantes e vacinas médicas com alvo patogênico, tecnologia e eficácia',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox vacina
| subtítulo = {{{subtítulo|Imunizante / Vacina}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| doença_alvo = {{{doença_alvo|{{{alvo|}}}}}}
| tipo_vacina = {{{tipo|{{{tipo_vacina|}}}}}}
| via_administração = {{{via_administração|{{{via|}}}}}}
| eficácia = {{{eficácia|{{{eficacia|}}}}}}
| esquema_doses = {{{doses|{{{esquema_doses|}}}}}}
| armazenamento = {{{armazenamento|}}}
| desenvolvedor = {{{desenvolvedor|}}}
| aprovação = {{{aprovação|{{{aprovacao|}}}}}}
}}</includeonly><noinclude>
Infobox para artigos de imunologia e saúde pública sobre vacinas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Vacina|nome=Vacina BCG|doença_alvo=Tuberculose|tipo_vacina=Bactéria viva atenuada|via_administração=Intradérmica|esquema_doses=Dose única|aprovação=1921}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Vírus',
    title: 'Predefinição:Info/Vírus',
    revId: 'rev_wp_tpl_info_virus',
    summary: 'Infobox virológico seguindo a classificação do ICTV com genoma e hospedeiros',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox vírus
| subtítulo = {{{subtítulo|Taxonomia Viral (ICTV)}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| grupo_baltimore = {{{grupo_baltimore|{{{baltimore|}}}}}}
| família_viral = {{{família|{{{família_viral|}}}}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| espécie = {{{espécie|{{{especie|}}}}}}
| genoma = {{{genoma|}}}
| hospedeiros = {{{hospedeiros|}}}
| transmissão = {{{transmissão|{{{transmissao|}}}}}}
| doença_associada = {{{doença|{{{doenca|}}}}}}
}}</includeonly><noinclude>
Infobox para microbiologia e virologia com taxonomia viral e tipo de material genético.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Vírus|nome=Influenza A|grupo_baltimore=Grupo V ((-)ssRNA)|família_viral=Orthomyxoviridae|gênero=Alphainfluenzavirus|hospedeiros=Humanos, aves, suínos|doença=Gripe}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Anatomia',
    title: 'Predefinição:Info/Anatomia',
    revId: 'rev_wp_tpl_info_anatomia',
    summary: 'Infobox para órgãos, ossos, músculos, artérias, nervos e estruturas anatômicas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox anatomia
| subtítulo = {{{subtítulo|Estrutura Anatômica}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nome_latim = {{{latim|{{{nome_latim|}}}}}}
| sistema = {{{sistema|}}}
| vascularização = {{{vascularização|{{{arteria|}}}}}}
| drenagem_venosa = {{{drenagem_venosa|{{{veia|}}}}}}
| inervação = {{{inervação|{{{nervo|}}}}}}
| função = {{{função|{{{funcao|}}}}}}
| terminologia_anatomica = {{{ta98|{{{terminologia|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Anatomia}}\` para medicina, biologia humana e anatomia comparada.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Anatomia|nome=Coração|nome_latim=Cor|sistema=Sistema cardiovascular|vascularização=Artérias coronárias|inervação=Plexo cardíaco|função=Bombeamento sanguíneo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Raça_de_gato',
    title: 'Predefinição:Info/Raça de gato',
    revId: 'rev_wp_tpl_info_raca_gato',
    summary: 'Infobox para raças felinas com origem, pelagem, porte e associações reconhecidas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox raça de gato
| subtítulo = {{{subtítulo|Raça Felina}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| origem = {{{origem|{{{país|}}}}}}
| porte = {{{porte|}}}
| pelagem = {{{pelagem|}}}
| peso = {{{peso|}}}
| expectativa_vida = {{{expectativa_vida|}}}
| temperamento = {{{temperamento|}}}
| registros = {{{registros|{{{fife|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Raça de gato}}\` para catalogação de raças domésticas felinas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Raça_de_gato|nome=Siamês|origem=Tailândia|porte=Médio|pelagem=Curta, padrão colorpoint|expectativa_vida=15 a 20 anos|temperamento=Vocal, sociável e ativo}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Planta',
    title: 'Predefinição:Info/Planta',
    revId: 'rev_wp_tpl_info_planta',
    summary: 'Infobox botânico para espécies vegetais, árvores, flores, cultivares e flora nativa',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox planta
| subtítulo = {{{subtítulo|Botânica / Espécie Vegetal}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| nome_científico = {{{nome_científico|{{{binomial|}}}}}}
| família = {{{família|{{{familia|}}}}}}
| gênero = {{{gênero|{{{genero|}}}}}}
| origem = {{{origem|{{{região|}}}}}}
| altura = {{{altura|}}}
| floração = {{{floração|{{{floracao|}}}}}}
| bioma = {{{bioma|}}}
| iucn = {{{iucn|}}}
}}</includeonly><noinclude>
Infobox dedicado à botânica, agricultura e floricultura.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Planta|nome=Ipê-amarelo|nome_científico=Handroanthus albus|família=Bignoniaceae|origem=América do Sul|altura=20–30 m|floração=Agosto a outubro|bioma=Cerrado e Mata Atlântica}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Asteroide',
    title: 'Predefinição:Info/Asteroide',
    revId: 'rev_wp_tpl_info_asteroide',
    summary: 'Infobox astronômico para asteroides, objetos transnetunianos e corpos menores do Sistema Solar',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox asteroide
| subtítulo = {{{subtítulo|Corpo Menor do Sistema Solar}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| descobridor = {{{descobridor|}}}
| descoberta = {{{descoberta|{{{data|}}}}}}
| categoria = {{{categoria|{{{grupo|}}}}}}
| diâmetro = {{{diâmetro|{{{diametro|}}}}}}
| período_orbital = {{{período_orbital|{{{periodo|}}}}}}
| excentricidade = {{{excentricidade|}}}
| inclinação = {{{inclinação|{{{inclinacao|}}}}}}
| espectro_tipo = {{{espectro|{{{classe_espectral|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Asteroide}}\` para astronomia planetária.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Asteroide|nome=4 Vesta|descobridor=Heinrich Wilhelm Olbers|descoberta=29 de março de 1807|categoria=Cinturão de Asteroides|diâmetro=525,4 km|período_orbital=3,63 anos}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Cometa',
    title: 'Predefinição:Info/Cometa',
    revId: 'rev_wp_tpl_info_cometa',
    summary: 'Infobox astronômico para cometas periódicos e interestelares com periélio e afélio',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox cometa
| subtítulo = {{{subtítulo|Cometa}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| designação = {{{designação|{{{designacao|}}}}}}
| descobridor = {{{descobridor|}}}
| descoberta = {{{descoberta|}}}
| periélio = {{{periélio|{{{perielio|}}}}}}
| afélio = {{{afélio|{{{afelio|}}}}}}
| excentricidade = {{{excentricidade|}}}
| período_orbital = {{{período_orbital|{{{periodo|}}}}}}
| último_periélio = {{{último_periélio|}}}
| próximo_periélio = {{{próximo_periélio|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Cometa}}\` para registro orbital de cometas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Cometa|nome=Cometa Halley|designação=1P/Halley|periélio=0,586 UA|afélio=35,08 UA|período_orbital=75,3 anos|próximo_periélio=2061}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Fenômeno_meteorológico',
    title: 'Predefinição:Info/Fenômeno meteorológico',
    revId: 'rev_wp_tpl_info_fenomeno_meteo',
    summary: 'Infobox para eventos climáticos, frentes frias, ciclones extratropicais, tornados e fenômenos atmosféricos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox fenômeno meteorológico
| subtítulo = {{{subtítulo|Fenômeno Meteorológico}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| data = {{{data|{{{período|}}}}}}
| regiões_afetadas = {{{regiões_afetadas|{{{local|}}}}}}
| vento_máximo = {{{vento_máximo|}}}
| pressão_mínima = {{{pressão_mínima|}}}
| precipitação = {{{precipitação|{{{chuva|}}}}}}
| danos = {{{danos|}}}
}}</includeonly><noinclude>
Infobox para catalogar eventos atmosféricos e climáticos extremos ou sazonais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Fenômeno_meteorológico|nome=Ciclone Extratropical Exemplo|tipo=Ciclone extratropical|data=2026|regiões_afetadas=Região Sul do Brasil|vento_máximo=120 km/h|pressão_mínima=982 hPa}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Tratado',
    title: 'Predefinição:Info/Tratado',
    revId: 'rev_wp_tpl_info_tratado',
    summary: 'Infobox para tratados internacionais, convenções multilaterais, acordos comerciais e pactos',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox tratado
| subtítulo = {{{subtítulo|Tratado / Acordo Internacional}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| tipo = {{{tipo|}}}
| assinatura = {{{assinatura|{{{data|}}}}}}
| local = {{{local|}}}
| vigência = {{{vigência|{{{vigencia|}}}}}}
| signatários = {{{signatários|{{{signatarios|}}}}}}
| ratificação = {{{ratificação|{{{ratificacao|}}}}}}
| depositário = {{{depositário|{{{depositario|}}}}}}
| idiomas = {{{idiomas|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Tratado}}\` para direito internacional público e história diplomática.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Tratado|nome=Acordo de Paris|tipo=Tratado ambiental (CQNUMC)|assinatura=22 de abril de 2016|local=Nova Iorque / Paris|vigência=4 de novembro de 2016|signatários=195 partes|depositário=Secretário-Geral da ONU}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Constituição',
    title: 'Predefinição:Info/Constituição',
    revId: 'rev_wp_tpl_info_constituicao',
    summary: 'Infobox para cartas magnas, constituições nacionais e leis fundamentais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox constituição
| subtítulo = {{{subtítulo|Lei Fundamental / Constituição}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| jurisdição = {{{jurisdição|{{{país|}}}}}}
| promulgação = {{{promulgação|{{{data|}}}}}}
| vigência = {{{vigência|}}}
| autores = {{{autores|{{{assembleia|}}}}}}
| emendas = {{{emendas|}}}
| sistema_governo = {{{sistema_governo|}}}
| antecessora = {{{antecessora|}}}
}}</includeonly><noinclude>
Infobox para direito constitucional e história política.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Constituição|nome=Constituição da República Federativa do Brasil de 1988|jurisdição=Brasil|promulgação=5 de outubro de 1988|autores=Assembleia Nacional Constituinte|sistema_governo=República federativa presidencialista|antecessora=Constituição de 1967}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Império',
    title: 'Predefinição:Info/Império',
    revId: 'rev_wp_tpl_info_imperio',
    summary: 'Infobox histórico para impérios, reinos antigos e potências históricas extintas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox império
| subtítulo = {{{subtítulo|Estado Histórico}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{bandeira|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| período = {{{período|{{{periodo|}}}}}}
| capital = {{{capital|}}}
| idiomas = {{{idiomas|}}}
| religião = {{{religião|{{{religiao|}}}}}}
| governo = {{{governo|}}}
| dinastia = {{{dinastia|}}}
| área = {{{área|{{{area|}}}}}}
| moeda = {{{moeda|}}}
| antecessor = {{{antecessor|}}}
| sucessor = {{{sucessor|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Império}}\` / \`{{Info/Antigo país}}\` para historiografia.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Império|nome=Império do Brasil|período=1822–1889|capital=Rio de Janeiro|idiomas=Português|governo=Monarquia constitucional parlamentarista|dinastia=Casa de Bragança|moeda=Réis|antecessor=Reino Unido de Portugal, Brasil e Algarves|sucessor=República dos Estados Unidos do Brasil}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Revolução',
    title: 'Predefinição:Info/Revolução',
    revId: 'rev_wp_tpl_info_revolucao',
    summary: 'Infobox histórico para revoluções, movimentos políticos, insurreições e transformações sociais',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox revolução
| subtítulo = {{{subtítulo|Movimento Histórico}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| data = {{{data|{{{período|}}}}}}
| local = {{{local|}}}
| participantes = {{{participantes|}}}
| líderes = {{{líderes|{{{lideres|}}}}}}
| causas = {{{causas|}}}
| resultado = {{{resultado|{{{consequências|}}}}}}
}}</includeonly><noinclude>
Infobox para acontecimentos revolucionários e grandes movimentos sociais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Revolução|nome=Revolução Industrial|data=Séculos XVIII–XIX|local=Grã-Bretanha e Europa Ocidental|causas=Inovações tecnológicas, energia a vapor e acúmulo de capital|resultado=Industrialização global e urbanização acelerada}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Banco_central',
    title: 'Predefinição:Info/Banco central',
    revId: 'rev_wp_tpl_info_banco_central',
    summary: 'Infobox para bancos centrais, autoridades monetárias e órgãos reguladores financeiros',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox banco central
| subtítulo = {{{subtítulo|Autoridade Monetária}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| país = {{{país|{{{jurisdição|}}}}}}
| sede = {{{sede|}}}
| fundação = {{{fundação|{{{fundacao|}}}}}}
| presidente = {{{presidente|{{{governador|}}}}}}
| moeda = {{{moeda|}}}
| taxa_básica = {{{taxa_básica|{{{juros|}}}}}}
| site = {{{site|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Banco central}}\` para instituições financeiras estatais e supranacionais.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Banco_central|nome=Banco Central do Brasil|país=Brasil|sede=Brasília|fundação=31 de dezembro de 1964|moeda=Real (BRL)|site=https://www.bcb.gov.br}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Esporte',
    title: 'Predefinição:Info/Esporte',
    revId: 'rev_wp_tpl_info_esporte',
    summary: 'Infobox para modalidades esportivas coletivas, individuais e olímpicas',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox esporte
| subtítulo = {{{subtítulo|Modalidade Esportiva}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| federação = {{{federação|{{{federacao|}}}}}}
| origens = {{{origens|{{{origem|}}}}}}
| participantes = {{{participantes|{{{jogadores|}}}}}}
| equipamento = {{{equipamento|}}}
| local = {{{local|{{{recinto|}}}}}}
| olímpico = {{{olímpico|{{{olimpico|}}}}}}
| características = {{{características|}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Esporte}}\` para regras e características gerais de modalidades esportivas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Esporte|nome=Voleibol|federação=FIVB|origens=1895, Massachusetts (EUA)|participantes=6 jogadores por equipe|equipamento=Bola de vôlei e rede|olímpico=Desde 1964}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Jogos_Olímpicos',
    title: 'Predefinição:Info/Jogos Olímpicos',
    revId: 'rev_wp_tpl_info_jogos_olimpicos',
    summary: 'Infobox para edições dos Jogos Olímpicos e Paralímpicos de Verão ou Inverno',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox jogos olímpicos
| subtítulo = {{{subtítulo|Edição Olímpica}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{logotipo|{{{imagem|}}}}}}
| legenda = {{{legenda|}}}
| sede = {{{sede|{{{cidade|}}}}}}
| país = {{{país|{{{pais|}}}}}}
| lema = {{{lema|}}}
| delegações = {{{delegações|{{{paises|}}}}}}
| atletas = {{{atletas|}}}
| eventos = {{{eventos|}}}
| abertura = {{{abertura|}}}
| encerramento = {{{encerramento|}}}
| estádio = {{{estádio|{{{estadio|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Jogos Olímpicos}}\` para edições olímpicas e multiesportivas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Jogos_Olímpicos|nome=Jogos Olímpicos de Verão de 2016|sede=Rio de Janeiro|país=Brasil|delegações=207|atletas=11.238|eventos=306|abertura=5 de agosto de 2016|encerramento=21 de agosto de 2016|estádio=Estádio do Maracanã}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
  {
    slug: 'Predefinição:Info/Arte_marcial',
    title: 'Predefinição:Info/Arte marcial',
    revId: 'rev_wp_tpl_info_arte_marcial',
    summary: 'Infobox para artes marciais, lutas tradicionais e sistemas de defesa pessoal',
    extraCategories: ['Predefinições de infobox'],
    content: `<includeonly>{{Infobox arte marcial
| subtítulo = {{{subtítulo|Arte Marcial}}}
| nome = {{{nome|{{PAGENAME}}}}}
| imagem = {{{imagem|}}}
| legenda = {{{legenda|}}}
| origens = {{{origens|{{{país|}}}}}}
| criador = {{{criador|{{{fundador|}}}}}}
| foco = {{{foco|{{{estilo|}}}}}}
| características = {{{características|{{{tecnicas|}}}}}}
| ancestralidade = {{{ancestralidade|}}}
| descendentes = {{{descendentes|}}}
| olímpico = {{{olímpico|{{{olimpico|}}}}}}
}}</includeonly><noinclude>
Equivalente à \`{{Info/Arte marcial}}\` para artes marciais orientais, brasileiras e olímpicas.

== Uso ==
<syntaxhighlight lang="text">
{{Info/Arte_marcial|nome=Capoeira|origens=Brasil (séculos XVI–XVII)|foco=Golpes acrobáticos, esquivas, rasteiras e musicalidade|características=Roda de capoeira, berimbau e ginga|olímpico=Patrimônio Cultural Imaterial (UNESCO)}}
</syntaxhighlight>

[[Categoria:Predefinições do WikiWazzimaGiygg]]
[[Categoria:Predefinições de infobox]]
</noinclude>`,
  },
];

export const WIKIPEDIA_DEFAULT_TEMPLATES: Record<string, WikiPage> = Object.fromEntries(
  TEMPLATE_SEEDS.map(seed => [seed.slug, makeTemplatePage(seed)])
);
