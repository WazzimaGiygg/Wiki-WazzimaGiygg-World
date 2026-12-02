import React, { useEffect, useMemo, useState } from 'react';
import { Braces, Check, Copy, ExternalLink, Search, Sparkles, Tag } from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { subscribeToTemplates, TemplateCatalogEntry } from '../services/templateService';

type TemplateGroupId =
  | 'all'
  | 'infobox'
  | 'citation'
  | 'maintenance'
  | 'formatting'
  | 'navigation'
  | 'community'
  | 'admin';

const GROUP_LABELS: Record<TemplateGroupId, string> = {
  all: 'Todas',
  infobox: 'Infoboxes (Info/*)',
  citation: 'Citações e Identificadores',
  maintenance: 'Manutenção e Qualidade',
  formatting: 'Formatação e Esportes',
  navigation: 'Navegação e Portais',
  community: 'Comunidade e Votações',
  admin: 'Administração e Burocratas',
};

function classifyTemplateGroup(entry: TemplateCatalogEntry): Exclude<TemplateGroupId, 'all'> {
  const nameLower = entry.name.toLowerCase();
  const contentLower = entry.content.toLowerCase();

  if (nameLower.startsWith('info/') || nameLower.startsWith('infobox')) {
    return 'infobox';
  }
  if (
    contentLower.includes('categoria:predefinições de administração e burocratas') ||
    /^(administrador|burocrata|supervisor|bloqueado|bloqueio_|desbloqueado|desbloqueio_|protegido|proteção_|usuário_banido|fantoche|investigação_de_fantoche|checkuser|pedido_de_verificação|pedido_de_burocrata|pedido_de_desbloqueio|pedido_de_estatuto|pedido_em_espera|pedido_arquivado|direitos_|ação_lgpd|decisão_arbcom|discussão_administrativa|consenso_administrativo|aviso_de_|último_aviso|guerra_de_edições_aviso|conta_|renomeação_|revisão_eliminada|ocultação_de_revisão|restauro|página_restaurada|eliminador|reversor|autorrevisor|bot|isento_de_bloqueio|desnomeação|usurp|filtro_de_edições|eliminação_semiconsensual|manter_por_consenso|eliminar_por_consenso|medida_ucoc|em_análise_burocrata|pedido_aprovado|pedido_recusado)/.test(
      nameLower
    )
  ) {
    return 'admin';
  }
  if (
    contentLower.includes('categoria:predefinições de citação') ||
    /^(citar|fonte|referências|lista_de_notas|efn|isbn|issn|doi|pmid|pmc|pubmed|arxiv|bibcode|jstor|s2cid|lccn|oclc|orcid|viaf|isni|wayback|archive_|webcite|rfc|imdb|musicbrainz|openlibrary|lattes|ibge|google_|internet_archive|rotten_tomatoes|metacritic|itaú_cultural|abl|domínio_público|genius|steam|tse|câmara_dos_deputados|senado_federal|bvs|europeana|scielo|capes|doaj|discogs|allmusic|box_office_mojo|\bq\b)/.test(
      nameLower
    )
  ) {
    return 'citation';
  }
  if (
    contentLower.includes('categoria:predefinições de manutenção') ||
    /^(esboço|carece_|sem_|poucas_|mais_notas|wikificar|reciclagem|contextualizar|falta_|estilo_|expandir|lista_incompleta|lista_dinâmica|prosa|dividir|desmembrar|dicionário|parcialidade|contraditório|controvérsia|globalizar|publicidade|tom_publicitário|notoriedade_duvidosa|autobiografia|conflito_|fusão|órfão|traduzir|tradução_|revisão|atualizar|desatualizado|evento_|futuro|ficção|universo_fictício|eliminação_rápida|páginas_para_eliminar|direitos_autorais|spoiler|médico|aviso_legal|não_enciclopédico|não_verificável|sinopse_longa|trivialidade|formatar_|má_formatação|introdução_|currículo|má_tradução|em_construção|em_uso|em_exibição|em_revisão|artigo_em_desenvolvimento|artigo_recente|texto_obscuro|ligação_spam|morte_recente|múltiplos_problemas|texto_em_excesso|seção_vazia|excesso_de_citações|desambiguação_necessária|afirmação_duvidosa|verificar_|ano_necessário|quando|quem|onde|vago|anacronismo|ligação_|melhorar_fonte|exemplo_necessário|segundo_quem|substituir_predefinição|renomear_página|corrigir|curiosidades|ambox)/.test(
      nameLower
    )
  ) {
    return 'maintenance';
  }
  if (
    contentLower.includes('categoria:predefinições de navegação') ||
    /^(artigo_principal|ver_|mais_detalhes|sobre|outros_significados|não_confundir|redireciona|homônimos|minidesambiguação|desambiguação|navbox|sucessão|portal|projetos_irmãos|controle_de_autoridade|coordenadas|atalho|commons|wikcionário|wikidata|wikiquote|wikisource|wikivoyage|wikinotícias|wikilivros|wikiversidade|meta-wiki|mediawiki|topo|versão_estável|youtube|github|spotify)/.test(
      nameLower
    )
  ) {
    return 'navigation';
  }
  if (
    contentLower.includes('categoria:predefinições de comunidade') ||
    /^(boas-vindas|ping|resposta|assinado|não_assinado|apoio|contra|abstenção|concordo|discordo|neutro|opinião|manter|mantenha|eliminar|elimine|fundir|mover|pergunta|sugestão|comentário|feito|em_andamento|em_análise|em_votação|votação_|voto|não_feito|resolvido|consenso|sem_consenso|cancelado|aguardando_resposta|fechar_discussão|discussão_encerrada|estrela|artigo_destacado|artigo_bom|anexo_destacado|portal_destacado|esplanada|tutoria|convite_|agradecimento|mediação_em_curso|resumo_de_edição|wikiprojeto|escala_de_qualidade|arquivo|histórico_unido|página_de_testes|página_de_usuário|traduzido_de|nota_de_tradução)/.test(
      nameLower
    )
  ) {
    return 'community';
  }
  return 'formatting';
}

function buildQuickCall(entry: TemplateCatalogEntry): string {
  const cleanName = entry.name.replace(/\s+/g, '_');
  if (entry.params.length === 0) return `{{${cleanName}}}`;
  const previewParams = entry.params
    .slice(0, 3)
    .map(p => (p.isPositional ? p.defaultValue || 'valor' : `${p.name}=${p.defaultValue || ''}`))
    .join('|');
  return `{{${cleanName}|${previewParams}}}`;
}

export interface TemplateDirectoryProps {
  compactHeader?: boolean;
}

export const TemplateDirectory: React.FC<TemplateDirectoryProps> = ({
  compactHeader = false,
}) => {
  const { navigateToPage } = useWiki();
  const [templates, setTemplates] = useState<TemplateCatalogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<TemplateGroupId>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToTemplates(list => {
      setTemplates(list);
    });
    return () => unsubscribe();
  }, []);

  const groupCounts = useMemo(() => {
    const counts: Record<TemplateGroupId, number> = {
      all: templates.length,
      infobox: 0,
      citation: 0,
      maintenance: 0,
      formatting: 0,
      navigation: 0,
      community: 0,
      admin: 0,
    };
    for (const tpl of templates) {
      counts[classifyTemplateGroup(tpl)]++;
    }
    return counts;
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter(tpl => {
      if (selectedGroup !== 'all' && classifyTemplateGroup(tpl) !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.title.toLowerCase().includes(q) ||
        tpl.summary.toLowerCase().includes(q) ||
        tpl.params.some(p => p.name.toLowerCase().includes(q))
      );
    });
  }, [templates, searchQuery, selectedGroup]);

  const handleCopySnippet = (tpl: TemplateCatalogEntry) => {
    const snippet = buildQuickCall(tpl);
    navigator.clipboard.writeText(snippet);
    setCopiedSlug(tpl.slug);
    setTimeout(() => {
      setCopiedSlug(prev => (prev === tpl.slug ? null : prev));
    }, 1600);
  };

  return (
    <div className="my-5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900/90 overflow-hidden shadow-2xs">
      {/* Header */}
      <div className="px-4 py-3 bg-[#eaecf0] dark:bg-gray-850 border-b border-[#a2a9b1] dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Braces className="w-5 h-5 text-[#0645ad] dark:text-[#6ba4ff] shrink-0" />
          <div>
            <h2
              className={`font-serif font-bold text-gray-900 dark:text-gray-100 leading-tight ${
                compactHeader ? 'text-base' : 'text-lg'
              }`}
            >
              Lista Completa e Atualizada de Predefinições ({templates.length})
            </h2>
            <p className="text-[11px] text-gray-600 dark:text-gray-400">
              Catálogo sincronizado automaticamente em tempo real com todas as páginas do espaço{' '}
              <code>Predefinição:</code>.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{filteredTemplates.length} exibidas</span>
        </span>
      </div>

      {/* Filters */}
      <div className="p-3 border-b border-gray-200 dark:border-gray-800 space-y-2.5 bg-white dark:bg-gray-950/60">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filtrar predefinições por nome, descrição ou parâmetro (ex: Info/Ator, Citar, CheckUser, Efn)..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded text-gray-900 dark:text-gray-100 focus:outline-none focus:border-[#3366cc]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(GROUP_LABELS) as TemplateGroupId[]).map(groupId => (
            <button
              key={groupId}
              type="button"
              onClick={() => setSelectedGroup(groupId)}
              className={`px-2.5 py-1 rounded border text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                selectedGroup === groupId
                  ? 'bg-[#3366cc] text-white border-[#3366cc]'
                  : 'bg-[#f8f9fa] dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <Tag className="w-3 h-3 opacity-75" />
              <span>{GROUP_LABELS[groupId]}</span>
              <span
                className={`font-mono text-[10px] px-1 rounded ${
                  selectedGroup === groupId
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}
              >
                {groupCounts[groupId]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Template Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="p-8 text-center text-xs text-gray-500 dark:text-gray-400">
          Nenhuma predefinição encontrada para &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[620px] overflow-y-auto">
          {filteredTemplates.map(tpl => {
            const snippet = buildQuickCall(tpl);
            const isCopied = copiedSlug === tpl.slug;
            return (
              <div
                key={tpl.slug}
                className="p-2.5 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-[#3366cc] dark:hover:border-[#6ba4ff] transition-colors flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigateToPage(tpl.slug, 'view')}
                      className="text-left font-semibold text-xs text-[#0645ad] dark:text-[#6ba4ff] hover:underline flex items-center gap-1 cursor-pointer break-words"
                    >
                      <span>{tpl.name}</span>
                      <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                    </button>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 shrink-0">
                      {GROUP_LABELS[classifyTemplateGroup(tpl)].split(' ')[0]}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 dark:text-gray-400 line-clamp-2 leading-snug">
                    {tpl.summary || 'Predefinição reutilizável no formato MediaWiki.'}
                  </p>
                </div>

                <div className="pt-1.5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-1.5">
                  <code className="text-[10px] font-mono text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30 px-1.5 py-0.5 rounded truncate flex-1">
                    {snippet}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopySnippet(tpl)}
                    title="Copiar chamada de exemplo"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-[10px] font-medium text-gray-700 dark:text-gray-200 cursor-pointer shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
