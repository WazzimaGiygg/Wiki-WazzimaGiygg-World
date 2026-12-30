import { PageNamespace, TOCItem } from '../types/wiki';
import { getCachedFileUrl } from '../services/extensionService';
import { WIKI_SITE_VERSION, WIKI_SITE_NAME } from './version';
import {
  resolveTranscludedPage,
  extractTransclusionBody,
  stripTemplateViewingTags,
  stripTemplateNamespacePrefix,
} from './templateRegistry';
import {
  renderWikimediaAlertTemplateHtml,
  renderYouTubeTemplateHtml,
} from '../utils/youtube';
import { renderPossibleSpamTemplateHtml } from '../utils/spamAlert';
import {
  DEFAULT_INFOBOX_THEME,
  INFOBOX_REGISTRY_LABELS,
  normalizeInfoboxKey,
  resolveInfoboxType,
} from './infoboxTypes';

import { extractRedirectTarget, ParsedRedirect } from '../utils/wikitextHelpers';

export interface ParseResult {
  html: string;
  toc: TOCItem[];
  categories: string[];
  references: string[];
  footnotes: string[];
  redirect: ParsedRedirect | null;
}

export interface ParseWikitextOptions {
  pageTitle?: string;
  pageSlug?: string;
  namespace?: PageNamespace;
  totalPages?: number;
  disabledExtensions?: string[] | Set<string>;
}

const NAMESPACE_LABELS: Record<PageNamespace, string> = {
  Main: '',
  Talk: 'Discussão',
  Special: 'Especial',
  Help: 'Ajuda',
  Manual: 'Manual',
  Template: 'Predefinição',
  Category: 'Categoria',
  User: 'Usuário',
  File: 'Ficheiro',
  Wiki: 'Wiki',
};

function getPageContext(options?: ParseWikitextOptions) {
  const fullTitle =
    options?.pageTitle ||
    (options?.pageSlug ? options.pageSlug.replace(/_/g, ' ') : 'Página_principal');
  const fullSlug = options?.pageSlug || slugify(fullTitle);
  const colonIdx = fullTitle.indexOf(':');
  const inferredNs =
    options?.namespace && options.namespace !== 'Main'
      ? NAMESPACE_LABELS[options.namespace] || ''
      : colonIdx > 0
      ? fullTitle.slice(0, colonIdx).trim()
      : '';
  const pagename = colonIdx > 0 ? fullTitle.slice(colonIdx + 1).trim() : fullTitle;
  return {
    fullTitle,
    fullSlug,
    pagename,
    pagenamee: slugify(pagename),
    namespace: inferredNs,
  };
}

export function parseWikitext(
  wikitext: string,
  existingPages: Set<string> = new Set(),
  options?: ParseWikitextOptions
): ParseResult {
  if (!wikitext) {
    return { html: '', toc: [], categories: [], references: [], footnotes: [], redirect: null };
  }

  const disabledSet = options?.disabledExtensions
    ? new Set(options.disabledExtensions)
    : new Set<string>();
  const isExtActive = (id: string) => !disabledSet.has(id);

  const redirect = extractRedirectTarget(wikitext);
  let text = wikitext;
  const categories: string[] = [];
  const references: string[] = [];
  const footnotes: string[] = [];
  const refNameToIndex = new Map<string, number>();
  const noteNameToIndex = new Map<string, number>();
  const toc: TOCItem[] = [];

  if (redirect) {
    const safeTarget = escapeHtml(redirect.target);
    const safeSlug = encodeURIComponent(redirect.slug);
    const noteBody = wikitext.replace(
      /^\s*#(?:REDIRECIONAMENTO|REDIRECT)\s*\[\[[^\]]+\]\]\s*/i,
      ''
    ).trim();
    const redirectHtml = `<div class="mw-redirect-box my-3 p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 flex items-start gap-3">
      <span class="text-xl leading-none text-[#3366cc] dark:text-[#6ba4ff] select-none" aria-hidden="true">↳</span>
      <div class="min-w-0 flex-1">
        <div class="text-xs uppercase tracking-wider font-sans text-gray-500 dark:text-gray-400">Redirecionamento</div>
        <div class="mt-0.5 font-serif text-base">
          Redireciona para <a href="#/wiki/${safeSlug}" class="mw-wiki-link text-[#0645ad] dark:text-[#6ba4ff] font-semibold hover:underline" data-target="${escapeHtml(redirect.slug)}">${safeTarget}</a>
        </div>
        ${noteBody ? `<div class="mt-2 text-xs text-gray-600 dark:text-gray-400">${escapeHtml(noteBody)}</div>` : ''}
      </div>
    </div>`;
    return {
      html: sanitizeWikiHtml(redirectHtml),
      toc: [],
      categories: [],
      references: [],
      footnotes: [],
      redirect,
    };
  }

  const codeBlocks: string[] = [];
  const nowikiBlocks: string[] = [];
  const inlineCodeBlocks: string[] = [];

  const protectLiteralSyntaxes = (raw: string): string => {
    let out = raw;

    if (isExtActive('syntax-highlight')) {
      // Protect <syntaxhighlight> blocks
      out = out.replace(
        /<syntaxhighlight(?:\s+lang="([^"]*)")?\s*>([\s\S]*?)<\/syntaxhighlight>/gi,
        (_, lang, code) => {
          const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
          const escaped = escapeHtml(code.trim());
          codeBlocks.push(
            `<div class="my-4 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 overflow-x-auto text-xs font-mono">
        ${lang ? `<div class="px-3 py-1 bg-gray-200 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-sans font-semibold">${escapeHtml(lang)}</div>` : ''}
        <pre class="p-3 leading-relaxed text-gray-800 dark:text-gray-200 whitespace-pre"><code>${escaped}</code></pre>
      </div>`
          );
          return placeholder;
        }
      );

      // Protect <pre> blocks
      out = out.replace(/<pre(?:\s+[^>]*)?>([\s\S]*?)<\/pre>/gi, (_, code) => {
        const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
        codeBlocks.push(
          `<div class="my-4 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 overflow-x-auto text-xs font-mono"><pre class="p-3 leading-relaxed text-gray-800 dark:text-gray-200 whitespace-pre"><code>${escapeHtml(code.trim())}</code></pre></div>`
        );
        return placeholder;
      });
    }

    if (isExtActive('math')) {
      out = out.replace(/<math>([\s\S]*?)<\/math>/gi, (_, formula) => {
        const placeholder = `__INLINE_CODE_${inlineCodeBlocks.length}__`;
        inlineCodeBlocks.push(
          `<span class="inline-block px-2 py-0.5 mx-0.5 rounded bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 font-serif italic text-gray-900 dark:text-blue-100 text-sm" title="Expressão Matemática (TeX)">${escapeHtml(formula.trim())}</span>`
        );
        return placeholder;
      });
    }

    // Protect <nowiki>...</nowiki> literal spans
    out = out.replace(/<nowiki>([\s\S]*?)<\/nowiki>/gi, (_, literal) => {
      const placeholder = `__NOWIKI_BLOCK_${nowikiBlocks.length}__`;
      nowikiBlocks.push(escapeHtml(literal));
      return placeholder;
    });

    if (isExtActive('syntax-highlight')) {
      // Protect inline `...` literals before template/magic-word expansion
      out = out.replace(/`([^`\n]+)`/g, (_, codeLiteral) => {
        const placeholder = `__INLINE_CODE_${inlineCodeBlocks.length}__`;
        inlineCodeBlocks.push(
          `<code class="px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-pink-600 dark:text-pink-400 font-mono text-xs">${escapeHtml(codeLiteral)}</code>`
        );
        return placeholder;
      });
    }

    // Protect literal <code>...</code> spans so wikitext/category examples inside code tags are preserved verbatim
    out = out.replace(/<code([^>]*)>([\s\S]*?)<\/code>/gi, (_, attrs, inner) => {
      const placeholder = `__INLINE_CODE_${inlineCodeBlocks.length}__`;
      const defaultClass =
        'px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-pink-600 dark:text-pink-400 font-mono text-xs';
      const classMatch = attrs ? attrs.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i) : null;
      const rawClass = (classMatch?.[1] ?? classMatch?.[2] ?? '').trim();
      const safeClass = rawClass.replace(/[^a-zA-Z0-9\s_:\/\[\]\-]/g, '').trim() || defaultClass;
      const escapedInner = String(inner || '')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      inlineCodeBlocks.push(`<code class="${escapeHtml(safeClass)}">${escapedInner}</code>`);
      return placeholder;
    });

    return out;
  };

  // 1. Protect code & nowiki literals first so template examples inside docs aren't executed
  text = protectLiteralSyntaxes(text);

  // 2. If viewing a Template (Predefinição:...) page directly, strip <includeonly> and unwrap <noinclude>/<onlyinclude>
  const isTemplatePage =
    options?.namespace === 'Template' ||
    /^(?:Predefinição|Predefinicao|Template):/i.test(
      options?.pageSlug || options?.pageTitle || ''
    );
  if (isTemplatePage && isExtActive('templates-transclusion')) {
    text = stripTemplateViewingTags(text);
  }

  // 3. Expand MediaWiki Templates ({{Predefinição}}), Magic Words ({{PAGENAME}}), and ParserFunctions ({{#if:}})
  if (isExtActive('templates-transclusion') || isExtActive('parser-functions')) {
    text = expandTemplatesAndFunctions(text, {
      existingPages,
      options,
      protectFn: protectLiteralSyntaxes,
      emitCodeBlockFn: (blockHtml: string) => {
        const idx = codeBlocks.length;
        codeBlocks.push(blockHtml);
        return `\n\n__CODE_BLOCK_${idx}__\n\n`;
      },
      visitedStack: new Set<string>(),
      depth: 0,
      enableTemplates: isExtActive('templates-transclusion'),
      enableParserFunctions: isExtActive('parser-functions'),
    });
  }

  // 4. Extract Categories [[Categoria:...]] or [[Category:...]] (including ones emitted by templates!)
  if (isExtActive('dynamic-page-list')) {
    const seenCategoryKeys = new Set<string>();
    text = text.replace(
      /\[\[\s*(?:Categoria|Category)\s*:\s*([^\]|]+?)(?:\s*\|[^\]]*)?\s*\]\]/gi,
      (_, rawCatName) => {
        const cleaned = rawCatName
          .replace(/_/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned && !cleaned.includes('{{') && !cleaned.includes('{{{')) {
          const dedupKey = cleaned
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
          if (!seenCategoryKeys.has(dedupKey)) {
            seenCategoryKeys.add(dedupKey);
            categories.push(cleaned);
          }
        }
        return '';
      }
    );
  }

  // 5. Extract Footnotes ({{Efn|...}}, {{Nota_de_rodapé|...}}, <ref group="nota">...</ref>) & References (<ref>...</ref> with named reuse)
  if (isExtActive('cite')) {
    const parseRefAttrs = (attrs: string) => {
      const nameMatch = attrs.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i);
      const groupMatch = attrs.match(/\bgroup\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i);
      const name = (nameMatch?.[1] ?? nameMatch?.[2] ?? nameMatch?.[3] ?? '').trim();
      const group = (groupMatch?.[1] ?? groupMatch?.[2] ?? groupMatch?.[3] ?? '').trim().toLowerCase();
      return { name, group };
    };

    // Match {{Efn|...}} / {{Nota_de_rodapé|...}} before general <ref> extraction
    text = text.replace(
      /\{\{\s*(?:Efn|Nota_de_rodapé|Nota_de_rodape)\s*\|([\s\S]*?)\}\}/gi,
      (_, noteContent) => {
        footnotes.push(noteContent.trim());
        const noteIndex = footnotes.length;
        return `__NOTE_${noteIndex}__`;
      }
    );

    // Match both <ref ...>...</ref> and self-closing <ref name="..." />
    text = text.replace(
      /<ref((?:\s+[^/>]*?)?)(?:\/>|>([\s\S]*?)<\/ref>)/gi,
      (full, attrs = '', refContent = '') => {
        const { name, group } = parseRefAttrs(attrs);
        const isNote = ['nota', 'notas', 'note', 'efn'].includes(group);
        const isSelfClosing = full.trim().endsWith('/>');
        const cleanedBody = String(refContent || '').trim();

        if (isNote) {
          if (name && noteNameToIndex.has(name.toLowerCase())) {
            const existingIdx = noteNameToIndex.get(name.toLowerCase())!;
            if (cleanedBody && !footnotes[existingIdx - 1]) {
              footnotes[existingIdx - 1] = cleanedBody;
            }
            return `__NOTE_${existingIdx}__`;
          }
          if (isSelfClosing && !name) {
            return '';
          }
          footnotes.push(cleanedBody || (name ? `Nota "${name}"` : ''));
          const noteIndex = footnotes.length;
          if (name) noteNameToIndex.set(name.toLowerCase(), noteIndex);
          return `__NOTE_${noteIndex}__`;
        }

        if (name && refNameToIndex.has(name.toLowerCase())) {
          const existingIdx = refNameToIndex.get(name.toLowerCase())!;
          if (cleanedBody && !references[existingIdx - 1]) {
            references[existingIdx - 1] = cleanedBody;
          }
          return `__REF_${existingIdx}__`;
        }
        if (isSelfClosing && !name) {
          return '';
        }
        references.push(cleanedBody || (name ? `Referência "${name}"` : ''));
        const refIndex = references.length;
        if (name) refNameToIndex.set(name.toLowerCase(), refIndex);
        return `__REF_${refIndex}__`;
      }
    );
  }

  // 6. Process Infoboxes: {{Infobox ...}}, {{Infobox_...}}, {{Infobox_generico ...}}, and built-in fallback {{Info/...}}
  if (isExtActive('scribunto')) {
    text = replaceInfoboxBlocks(text, rawInner => {
      const renderedHtml = parseInfobox(rawInner, existingPages, inlineCodeBlocks, nowikiBlocks);
      const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
      codeBlocks.push(renderedHtml);
      return `\n\n${placeholder}\n\n`;
    });
  }

  // 7. Process Fallback Built-in Notices if {{Aviso|...}} or {{Reavaliar conteúdo|...}} wasn't overridden
  if (isExtActive('templates-transclusion')) {
    text = text.replace(/\{\{Reavaliar(?:_| )conteúdo\|([\s\S]*?)\}\}/gi, (_, rawArgs) => {
      const argsMap: Record<string, string> = {};
      splitTopLevel(rawArgs, '|').forEach(part => {
        const eqIdx = part.indexOf('=');
        if (eqIdx > 0) {
          argsMap[part.slice(0, eqIdx).trim().toLowerCase()] = part.slice(eqIdx + 1).trim();
        } else if (!argsMap['motivo']) {
          argsMap['motivo'] = part.trim();
        }
      });
      const motivo = argsMap['motivo'] || 'Este artigo foi sinalizado para revisão editorial.';
      const tipo = argsMap['tipo'] ? ` <span class="ml-1 inline-block px-1.5 py-0.5 rounded bg-red-200/80 dark:bg-red-900 text-[10px] font-mono uppercase">${escapeHtml(argsMap['tipo'])}</span>` : '';
      const dupLine = argsMap['duplicado_de']
        ? `<div class="mt-1">Possível duplicado de: <strong>${parseInlineWikitext(`[[${argsMap['duplicado_de']}]]`, existingPages)}</strong>.</div>`
        : '';
      const metaBits = [
        argsMap['bot'] ? `<span>Verificado por: <code>${escapeHtml(argsMap['bot'])}</code></span>` : '',
        argsMap['data'] ? `<span>Data: ${escapeHtml(argsMap['data'])}</span>` : '',
        '<span>Ciclo WZM1.9 (WZM1.9.1DU.42)</span>',
      ].filter(Boolean).join('');
      return `<div class="my-3 p-3.5 rounded border border-red-400 dark:border-red-800 border-l-[6px] border-l-red-600 bg-red-50/95 dark:bg-red-950/45 text-xs text-red-950 dark:text-red-100 flex items-start gap-3 shadow-xs"><span class="text-xl leading-none shrink-0 mt-0.5">🤖</span><div class="min-w-0 flex-1 space-y-1"><div class="font-bold text-sm text-red-900 dark:text-red-200">O conteúdo tem que ser reavaliado${tipo}</div><div class="leading-relaxed">${parseInlineWikitext(motivo, existingPages)}${dupLine}</div><div class="text-[11px] text-red-800/85 dark:text-red-300/90 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">${metaBits}</div></div></div>`;
    });

    text = text.replace(/\{\{Notificação(?:_| )administrativa\|([\s\S]*?)\}\}/gi, (_, rawArgs) => {
      const argsMap: Record<string, string> = {};
      splitTopLevel(rawArgs, '|').forEach(part => {
        const eqIdx = part.indexOf('=');
        if (eqIdx > 0) {
          argsMap[part.slice(0, eqIdx).trim().toLowerCase()] = part.slice(eqIdx + 1).trim();
        } else if (!argsMap['motivo']) {
          argsMap['motivo'] = part.trim();
        }
      });
      const assunto = argsMap['assunto'] || 'Notificação de Ação Administrativa / Editorial';
      const pageLine = argsMap['página']
        ? `<strong>Página envolvida:</strong> ${parseInlineWikitext(`[[${argsMap['página']}]]`, existingPages)}<br />`
        : '';
      const motivoLine = argsMap['motivo']
        ? `<strong>Detalhes:</strong> ${parseInlineWikitext(argsMap['motivo'], existingPages)}`
        : '';
      const metaBits = [
        argsMap['responsável'] ? `<span>Ação por: <strong>${escapeHtml(argsMap['responsável'])}</strong></span>` : '',
        argsMap['data'] ? `<span>Em: ${escapeHtml(argsMap['data'])}</span>` : '',
        '<span>Registro automático WZM1.9.1RP.42</span>',
      ].filter(Boolean).join('');
      return `<div class="my-2.5 p-3.5 rounded border border-indigo-300 dark:border-indigo-800 border-l-[6px] border-l-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/35 text-xs text-indigo-950 dark:text-indigo-100 flex items-start gap-3 shadow-2xs"><span class="text-lg leading-none shrink-0 mt-0.5">📬</span><div class="min-w-0 flex-1 space-y-1"><div class="font-bold text-sm">${escapeHtml(assunto)}</div><div class="leading-relaxed">${pageLine}${motivoLine}</div><div class="text-[11px] text-indigo-800/85 dark:text-indigo-300/90 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">${metaBits}</div></div></div>`;
    });

    text = text.replace(/\{\{(?:Aviso|Notice)\|([\s\S]*?)\}\}/gi, (_, noticeContent) => {
      return `<div class="my-3 p-3 bg-amber-50 dark:bg-amber-950/40 border-l-4 border-amber-500 rounded text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2 shadow-xs">
      <span class="text-amber-600 dark:text-amber-400 font-bold">ℹ</span>
      <div>${parseInlineWikitext(noticeContent.trim(), existingPages)}</div>
    </div>`;
    });
  }

  // 8. Process Wikitables: {| ... |}
  if (isExtActive('wikitable-parser')) {
    text = text.replace(/\{\|([\s\S]*?)\|\}/g, (_, tableContent) => {
      return parseWikitable(tableContent);
    });
  }

  // 9. Parse Headings & collect TOC: == Heading ==, === Sub ===
  const headingCounters = [0, 0, 0, 0];
  const usedHeadingIds = new Map<string, number>();
  let sectionIndex = 0;

  text = text.replace(/^(={1,4})\s*(.*?)\s*\1$/gm, (_, levelStr, title) => {
    const level = levelStr.length;
    const cleanTitle = title.trim();
    const baseId = slugify(cleanTitle) || 'secao';
    const seenCount = (usedHeadingIds.get(baseId) ?? 0) + 1;
    usedHeadingIds.set(baseId, seenCount);
    const id = seenCount === 1 ? baseId : `${baseId}_${seenCount}`;

    if (level === 2) {
      headingCounters[0]++;
      headingCounters[1] = 0;
      headingCounters[2] = 0;
    } else if (level === 3) {
      headingCounters[1]++;
      headingCounters[2] = 0;
    } else if (level === 4) {
      headingCounters[2]++;
    }

    const numberStr =
      level === 1
        ? ''
        : level === 2
        ? `${headingCounters[0]}`
        : level === 3
        ? `${headingCounters[0]}.${headingCounters[1]}`
        : `${headingCounters[0]}.${headingCounters[1]}.${headingCounters[2]}`;

    if (level >= 2) {
      toc.push({
        id,
        level,
        text: cleanTitle,
        number: numberStr,
      });
    }

    sectionIndex++;
    const currentSection = sectionIndex;

    const baseClass =
      'group font-serif font-medium text-gray-900 dark:text-gray-100 flex items-baseline justify-between';
    const safeId = escapeHtml(id);
    if (level === 1) {
      return `<h1 id="${safeId}" class="${baseClass} text-2xl pb-1 mb-3 border-b border-gray-300 dark:border-gray-700">
        <span>${escapeHtml(cleanTitle)}</span>
      </h1>`;
    } else if (level === 2) {
      return `<h2 id="${safeId}" class="${baseClass} text-xl mt-6 pb-1 mb-2 border-b border-gray-300 dark:border-gray-700">
        <span class="mw-headline">${escapeHtml(cleanTitle)}</span>
        <button type="button" data-section="${currentSection}" class="mw-section-edit text-xs font-sans text-blue-600 dark:text-blue-400 opacity-60 group-hover:opacity-100 hover:underline cursor-pointer ml-3">[editar]</button>
      </h2>`;
    } else if (level === 3) {
      return `<h3 id="${safeId}" class="${baseClass} text-lg font-semibold mt-4 mb-1">
        <span class="mw-headline">${escapeHtml(cleanTitle)}</span>
        <button type="button" data-section="${currentSection}" class="mw-section-edit text-xs font-sans text-blue-600 dark:text-blue-400 opacity-60 group-hover:opacity-100 hover:underline cursor-pointer ml-3">[editar]</button>
      </h3>`;
    } else {
      return `<h4 id="${safeId}" class="${baseClass} text-base font-semibold mt-3 mb-1">
        <span class="mw-headline">${escapeHtml(cleanTitle)}</span>
        <button type="button" data-section="${currentSection}" class="mw-section-edit text-xs font-sans text-blue-600 dark:text-blue-400 opacity-60 group-hover:opacity-100 hover:underline cursor-pointer ml-3">[editar]</button>
      </h4>`;
    }
  });

  // 10. Process Lists (* and #)
  text = parseLists(text);

  // 11. Process Paragraphs
  const rawParagraphs = text.split(/\n\s*\n/);
  const formattedParagraphs = rawParagraphs.map(p => {
    const trimmed = p.trim();
    if (!trimmed) return '';
    if (
      /^<(?:h[1-6]|div|\/div|blockquote|hr|table|ul|ol|figure|p|section|aside)\b/i.test(trimmed) ||
      trimmed.startsWith('__CODE_BLOCK_')
    ) {
      return trimmed;
    }
    return `<p class="my-3 leading-relaxed text-[14.5px] text-gray-800 dark:text-gray-200">${trimmed}</p>`;
  });
  text = formattedParagraphs.filter(Boolean).join('\n\n');

  // 12. Process Inline Wikitext (bold, italic, links, etc.)
  text = parseInlineWikitext(text, existingPages);

  // 13. Restore Inline Code, Nowiki, and Code Blocks
  inlineCodeBlocks.forEach((codeHtml, index) => {
    text = text.replaceAll(`__INLINE_CODE_${index}__`, codeHtml);
  });
  nowikiBlocks.forEach((literalHtml, index) => {
    text = text.replaceAll(`__NOWIKI_BLOCK_${index}__`, literalHtml);
  });
  codeBlocks.forEach((blockHtml, index) => {
    text = text.replaceAll(`__CODE_BLOCK_${index}__`, blockHtml);
  });

  // 14. References & Footnotes Placeholder Replacement
  const formatNoteLabel = (idxNum: number): string => {
    const n = Math.max(1, idxNum) - 1;
    return n < 26 ? String.fromCharCode(97 + n) : `n${n + 1}`;
  };
  text = text.replace(/__NOTE_(\d+)__/g, (_, noteNum) => {
    const lbl = formatNoteLabel(parseInt(noteNum, 10));
    return `<sup class="mw-footnote" id="foot_ref-${noteNum}"><a href="#foot_note-${noteNum}" class="text-indigo-700 dark:text-indigo-300 hover:underline font-serif italic text-[11px] font-medium">[${lbl}]</a></sup>`;
  });
  text = text.replace(/__REF_(\d+)__/g, (_, refNum) => {
    return `<sup class="reference" id="cite_ref-${refNum}"><a href="#cite_note-${refNum}" class="text-blue-600 dark:text-blue-400 hover:underline font-mono text-[11px] font-medium">[${refNum}]</a></sup>`;
  });

  // 15. Handle Footnotes (<references group="nota" /> / {{Lista_de_notas}}) and References (<references /> / {{reflist}} / {{Referências}})
  if (isExtActive('cite')) {
    const footnotesHtml =
      footnotes.length > 0
        ? `
    <div class="mw-footnotes-wrap my-4 pt-2 border-t border-gray-200 dark:border-gray-800 text-xs">
      <ol class="list-none pl-2 space-y-1.5 text-gray-700 dark:text-gray-300">
        ${footnotes
          .map((note, idx) => {
            const lbl = formatNoteLabel(idx + 1);
            return `
          <li id="foot_note-${idx + 1}" class="leading-relaxed flex items-baseline gap-2">
            <span class="shrink-0 font-serif italic text-indigo-700 dark:text-indigo-300 tabular-nums"><a href="#foot_ref-${idx + 1}" class="hover:underline">↑ ${lbl}.</a></span>
            <span class="min-w-0 flex-1">${parseInlineWikitext(note, existingPages)}</span>
          </li>
        `;
          })
          .join('')}
      </ol>
    </div>
  `
        : '';

    const hasFootnoteListPlaceholder =
      /<references[^>]*\bgroup\s*=\s*["']?(?:nota|notas|note|efn)["']?[^>]*\/?>|\{\{\s*(?:lista[_\s]+de[_\s]+notas|notelist)\s*\}\}/i.test(
        text
      );
    if (hasFootnoteListPlaceholder) {
      text = text.replace(
        /<references[^>]*\bgroup\s*=\s*["']?(?:nota|notas|note|efn)["']?[^>]*\/?>|\{\{\s*(?:lista[_\s]+de[_\s]+notas|notelist)\s*\}\}/gi,
        footnotesHtml
      );
    } else if (footnotes.length > 0) {
      text += `<div class="mt-5"><h3 class="font-serif font-medium text-base mb-1 text-gray-800 dark:text-gray-200">Notas de rodapé</h3>${footnotesHtml}</div>`;
    }

    const referencesHtml =
      references.length > 0
        ? `
    <div class="mw-references-wrap my-4 pt-2 border-t border-gray-200 dark:border-gray-800 text-xs">
      <ol class="list-decimal pl-6 space-y-1 text-gray-600 dark:text-gray-400">
        ${references
          .map(
            (ref, idx) => `
          <li id="cite_note-${idx + 1}" class="leading-normal">
            <span class="mr-1 text-blue-600 dark:text-blue-400"><a href="#cite_ref-${idx + 1}">↑</a></span>
            ${parseInlineWikitext(ref, existingPages)}
          </li>
        `
          )
          .join('')}
      </ol>
    </div>
  `
        : '';

    const hasRefListPlaceholder =
      /<references\s*\/?>|\{\{\s*(?:reflist|refer[eê]ncias)\s*\}\}/i.test(text);
    if (hasRefListPlaceholder) {
      text = text.replace(
        /<references\s*\/?>|\{\{\s*(?:reflist|refer[eê]ncias)\s*\}\}/gi,
        referencesHtml
      );
    } else if (references.length > 0 && !text.includes('cite_note-')) {
      text += `<div class="mt-5"><h3 class="font-serif font-medium text-base mb-1 text-gray-800 dark:text-gray-200">Referências</h3>${referencesHtml}</div>`;
    }
  }

  // 16. Sanitize resulting HTML against XSS while keeping MediaWiki template styling intact
  text = sanitizeWikiHtml(text);

  return {
    html: text,
    toc: isExtActive('auto-toc') ? toc : [],
    categories: isExtActive('dynamic-page-list') ? categories : [],
    references: isExtActive('cite') ? references : [],
    footnotes: isExtActive('cite') ? footnotes : [],
    redirect: null,
  };
}

// ============================================================================
// MEDIAWIKI TEMPLATE TRANSCUSION, MAGIC WORDS & PARSER FUNCTIONS ENGINE
// ============================================================================

interface ExpansionContext {
  existingPages: Set<string>;
  options?: ParseWikitextOptions;
  protectFn: (raw: string) => string;
  emitCodeBlockFn?: (blockHtml: string) => string;
  visitedStack: Set<string>;
  depth: number;
  enableTemplates?: boolean;
  enableParserFunctions?: boolean;
}

const MAX_TEMPLATE_DEPTH = 10;

function splitTopLevel(input: string, separator = '|'): string[] {
  const parts: string[] = [];
  let braceDepth = 0;
  let bracketDepth = 0;
  let current = '';

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '{') {
      braceDepth++;
    } else if (ch === '}') {
      if (braceDepth > 0) braceDepth--;
    } else if (ch === '[') {
      bracketDepth++;
    } else if (ch === ']') {
      if (bracketDepth > 0) bracketDepth--;
    }

    if (ch === separator && braceDepth === 0 && bracketDepth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }

  parts.push(current);
  return parts;
}

function splitFirstTopLevelEquals(arg: string): [string, string] | null {
  let braceDepth = 0;
  let bracketDepth = 0;
  let angleDepth = 0;

  for (let i = 0; i < arg.length; i++) {
    const ch = arg[i];
    if (ch === '{') braceDepth++;
    else if (ch === '}' && braceDepth > 0) braceDepth--;
    else if (ch === '[') bracketDepth++;
    else if (ch === ']' && bracketDepth > 0) bracketDepth--;
    else if (ch === '<' && /^<\/?[a-zA-Z]/.test(arg.slice(i))) angleDepth++;
    else if (ch === '>' && angleDepth > 0) angleDepth--;
    else if (ch === '=' && braceDepth === 0 && bracketDepth === 0 && angleDepth === 0) {
      const lhs = arg.slice(0, i);
      // Do not treat newline or markup as parameter name
      if (!lhs.includes('\n') && !lhs.includes('<')) {
        return [lhs.trim(), arg.slice(i + 1).trim()];
      }
    }
  }
  return null;
}

function buildArgsMap(rawArgs: string[]): Map<string, string> {
  const map = new Map<string, string>();
  let positionalIndex = 1;

  for (const rawArg of rawArgs) {
    const eq = splitFirstTopLevelEquals(rawArg);
    if (eq && eq[0]) {
      map.set(eq[0], eq[1]);
    } else {
      map.set(String(positionalIndex), rawArg.trim());
      positionalIndex++;
    }
  }
  return map;
}

function substituteParameters(body: string, argsMap: Map<string, string>): string {
  let out = '';
  let i = 0;

  while (i < body.length) {
    if (body[i] === '{' && body[i + 1] === '{' && body[i + 2] === '{') {
      // Find balanced closing }}}
      let depth = 3;
      let j = i + 3;
      while (j < body.length && depth > 0) {
        if (body[j] === '{') depth++;
        else if (body[j] === '}') depth--;
        j++;
      }

      if (depth === 0) {
        const inner = body.slice(i + 3, j - 3);
        const parts = splitTopLevel(inner, '|');
        const paramName = (parts[0] || '').trim();
        const hasDefault = parts.length > 1;
        const defaultRaw = hasDefault ? parts.slice(1).join('|') : '';

        if (argsMap.has(paramName)) {
          out += argsMap.get(paramName)!;
        } else if (hasDefault) {
          out += substituteParameters(defaultRaw, argsMap);
        } else {
          out += `{{{${paramName}}}}`;
        }
        i = j;
        continue;
      }
    }

    out += body[i];
    i++;
  }

  return out;
}

function resolveMagicWord(name: string, ctx: ExpansionContext): string | null {
  const upper = name.trim().toUpperCase();
  const pageCtx = getPageContext(ctx.options);
  const now = new Date();

  switch (upper) {
    case '!':
      return '|';
    case 'SITENAME':
      return WIKI_SITE_NAME;
    case 'CURRENTVERSION':
    case 'VERSÃO':
    case 'VERSAO':
    case 'WIKIVERSION':
      return WIKI_SITE_VERSION;
    case 'PAGENAME':
      return pageCtx.pagename;
    case 'PAGENAMEE':
      return pageCtx.pagenamee;
    case 'FULLPAGENAME':
      return pageCtx.fullTitle;
    case 'FULLPAGENAMEE':
      return pageCtx.fullSlug;
    case 'NAMESPACE':
      return pageCtx.namespace;
    case 'CURRENTYEAR':
      return String(now.getFullYear());
    case 'CURRENTMONTH':
      return String(now.getMonth() + 1).padStart(2, '0');
    case 'CURRENTDAY':
      return String(now.getDate()).padStart(2, '0');
    case 'CURRENTDATE':
      return now.toLocaleDateString('pt-BR');
    case 'NUMBEROFPAGES':
      return String(ctx.options?.totalPages || ctx.existingPages.size || 15);
    default:
      return null;
  }
}

function evaluateParserFunction(
  funcName: string,
  firstArgRaw: string,
  restArgs: string[],
  ctx: ExpansionContext
): string | null {
  const lower = funcName.trim().toLowerCase();
  const expand = (val: string) => expandTemplatesAndFunctions(val, ctx);

  if (lower === '#if') {
    const cond = expand(firstArgRaw).trim();
    const thenBranch = restArgs[0] ?? '';
    const elseBranch = restArgs[1] ?? '';
    return cond !== '' ? expand(thenBranch) : expand(elseBranch);
  }

  if (lower === '#ifeq') {
    const left = expand(firstArgRaw).trim();
    const right = expand(restArgs[0] ?? '').trim();
    const thenBranch = restArgs[1] ?? '';
    const elseBranch = restArgs[2] ?? '';
    const numLeft = left !== '' ? Number(left) : NaN;
    const numRight = right !== '' ? Number(right) : NaN;
    const isEqual =
      left === right ||
      (!Number.isNaN(numLeft) && !Number.isNaN(numRight) && numLeft === numRight);
    return isEqual ? expand(thenBranch) : expand(elseBranch);
  }

  if (lower === '#switch') {
    const switchVal = expand(firstArgRaw).trim();
    const cases = restArgs;
    let defaultBranch = '';
    let matchedFallthrough = false;

    for (let idx = 0; idx < cases.length; idx++) {
      const part = cases[idx];
      const eq = splitFirstTopLevelEquals(part);
      if (eq) {
        const [caseKeyRaw, caseResult] = eq;
        const caseKey = expand(caseKeyRaw).trim();
        if (caseKey.toLowerCase() === '#default') {
          defaultBranch = caseResult;
          if (matchedFallthrough) {
            return expand(caseResult);
          }
        } else if (matchedFallthrough || caseKey === switchVal) {
          return expand(caseResult);
        }
      } else {
        const bareKey = expand(part).trim();
        // Last bare item without '=' acts as #default fallback if not matched yet
        if (idx === cases.length - 1 && !matchedFallthrough) {
          return bareKey;
        }
        if (bareKey === switchVal) {
          matchedFallthrough = true;
        } else if (bareKey.toLowerCase() === '#default') {
          matchedFallthrough = true;
        }
      }
    }
    return defaultBranch ? expand(defaultBranch) : '';
  }

  if (lower === '#expr') {
    const exprText = expand(firstArgRaw).trim();
    return evaluateMathExpression(exprText);
  }

  if (lower === 'lc') {
    return expand(firstArgRaw).toLowerCase();
  }
  if (lower === 'uc') {
    return expand(firstArgRaw).toUpperCase();
  }
  if (lower === 'lcfirst') {
    const v = expand(firstArgRaw);
    return v ? v.charAt(0).toLowerCase() + v.slice(1) : '';
  }
  if (lower === 'ucfirst') {
    const v = expand(firstArgRaw);
    return v ? v.charAt(0).toUpperCase() + v.slice(1) : '';
  }

  return null;
}

// Safe recursive-descent arithmetic evaluator for {{#expr:...}} (no eval/Function)
function evaluateMathExpression(expr: string): string {
  if (!expr) return '';
  const tokens: Array<{ type: 'num' | 'op' | 'id'; val: string }> = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      tokens.push({ type: 'num', val: numStr });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        id += expr[i++];
      }
      tokens.push({ type: 'id', val: id.toLowerCase() });
      continue;
    }
    const twoChar = expr.slice(i, i + 2);
    if (twoChar === '!=' || twoChar === '<=' || twoChar === '>=' || twoChar === '<>') {
      tokens.push({ type: 'op', val: twoChar });
      i += 2;
      continue;
    }
    if ('+-*/%^()=<>'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    return '<span class="text-red-600 dark:text-red-400 font-mono text-xs">[Erro de expressão]</span>';
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseOr = (): number => {
    let left = parseAnd();
    while (peek()?.type === 'id' && peek()?.val === 'or') {
      consume();
      const right = parseAnd();
      left = left !== 0 || right !== 0 ? 1 : 0;
    }
    return left;
  };

  const parseAnd = (): number => {
    let left = parseCmp();
    while (peek()?.type === 'id' && peek()?.val === 'and') {
      consume();
      const right = parseCmp();
      left = left !== 0 && right !== 0 ? 1 : 0;
    }
    return left;
  };

  const parseCmp = (): number => {
    let left = parseAddSub();
    const tok = peek();
    if (tok?.type === 'op' && ['=', '!=', '<>', '<', '>', '<=', '>='].includes(tok.val)) {
      consume();
      const right = parseAddSub();
      switch (tok.val) {
        case '=':
          return left === right ? 1 : 0;
        case '!=':
        case '<>':
          return left !== right ? 1 : 0;
        case '<':
          return left < right ? 1 : 0;
        case '>':
          return left > right ? 1 : 0;
        case '<=':
          return left <= right ? 1 : 0;
        case '>=':
          return left >= right ? 1 : 0;
      }
    }
    return left;
  };

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek()?.val === '+' || peek()?.val === '-')) {
      const op = consume().val;
      const right = parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parsePow();
    while (
      (peek()?.type === 'op' && (peek()?.val === '*' || peek()?.val === '/' || peek()?.val === '%')) ||
      (peek()?.type === 'id' && (peek()?.val === 'mod' || peek()?.val === 'div'))
    ) {
      const op = consume().val;
      const right = parsePow();
      if (op === '*') left *= right;
      else if (op === '/' || op === 'div') {
        if (right === 0) throw new Error('Divisão por zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Divisão por zero');
        left %= right;
      }
    }
    return left;
  };

  const parsePow = (): number => {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek()?.val === '^') {
      consume();
      return Math.pow(base, parsePow());
    }
    return base;
  };

  const parseUnary = (): number => {
    const tok = peek();
    if (tok?.type === 'op' && tok.val === '+') {
      consume();
      return parseUnary();
    }
    if (tok?.type === 'op' && tok.val === '-') {
      consume();
      return -parseUnary();
    }
    if (tok?.type === 'id' && tok.val === 'not') {
      consume();
      return parseUnary() === 0 ? 1 : 0;
    }
    if (tok?.type === 'id' && ['round', 'floor', 'ceil', 'abs', 'trunc'].includes(tok.val)) {
      const fn = consume().val;
      const arg = parseUnary();
      if (fn === 'round') return Math.round(arg);
      if (fn === 'floor') return Math.floor(arg);
      if (fn === 'ceil') return Math.ceil(arg);
      if (fn === 'abs') return Math.abs(arg);
      return Math.trunc(arg);
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    const tok = peek();
    if (!tok) throw new Error('Fim inesperado');
    if (tok.type === 'num') {
      consume();
      const n = Number(tok.val);
      if (Number.isNaN(n)) throw new Error('Número inválido');
      return n;
    }
    if (tok.type === 'id') {
      consume();
      if (tok.val === 'pi') return Math.PI;
      if (tok.val === 'e') return Math.E;
      throw new Error('Identificador desconhecido');
    }
    if (tok.type === 'op' && tok.val === '(') {
      consume();
      const val = parseOr();
      if (peek()?.val !== ')') throw new Error('Parêntese não fechado');
      consume();
      return val;
    }
    throw new Error('Token inesperado');
  };

  try {
    const result = parseOr();
    if (pos < tokens.length || !Number.isFinite(result)) {
      return '<span class="text-red-600 dark:text-red-400 font-mono text-xs">[Erro de expressão]</span>';
    }
    return Number.isInteger(result)
      ? String(result)
      : String(Number(result.toFixed(6)));
  } catch {
    return '<span class="text-red-600 dark:text-red-400 font-mono text-xs">[Erro de expressão]</span>';
  }
}

function expandTemplatesAndFunctions(input: string, ctx: ExpansionContext): string {
  if (!input || ctx.depth >= MAX_TEMPLATE_DEPTH) return input;

  let out = '';
  let i = 0;

  while (i < input.length) {
    // Skip triple-brace parameter syntax {{{...}}} so we never misparse its inner {{
    if (input[i] === '{' && input[i + 1] === '{' && input[i + 2] === '{') {
      let depth = 3;
      let j = i + 3;
      while (j < input.length && depth > 0) {
        if (input[j] === '{') depth++;
        else if (input[j] === '}') depth--;
        j++;
      }
      out += input.slice(i, j);
      i = j;
      continue;
    }

    // Match {{...}} template / parser function / magic word call
    if (input[i] === '{' && input[i + 1] === '{') {
      let depth = 2;
      let j = i + 2;
      while (j < input.length && depth > 0) {
        if (input[j] === '{') depth++;
        else if (input[j] === '}') depth--;
        j++;
      }

      if (depth === 0) {
        const inner = input.slice(i + 2, j - 2);
        const trimmedInner = inner.trim();

        // Keep Infobox (including {{Infobox_tipo}} / {{Infobox tipo}}) and reflist intact for their dedicated post-steps
        if (/^infobox(?:[\s_:]|$)/i.test(trimmedInner)) {
          const expandedInfoboxInner = expandTemplatesAndFunctions(inner, {
            ...ctx,
            depth: ctx.depth + 1,
          });
          out += `{{${expandedInfoboxInner}}}`;
          i = j;
          continue;
        }
        if (/^(?:reflist|refer[eê]ncias|lista[_\s]+de[_\s]+notas|notelist)$/i.test(trimmedInner)) {
          out += `{{${trimmedInner}}}`;
          i = j;
          continue;
        }
        if (/^(?:efn|nota[_\s]+de[_\s]+rodap[eé])\s*\|/i.test(trimmedInner)) {
          out += `{{${inner}}}`;
          i = j;
          continue;
        }

        const parts = splitTopLevel(inner, '|');
        const headRaw = parts[0] || '';
        const headTrimmed = headRaw.trim();
        const restParts = parts.slice(1);

        // 0. Built-in safe widgets: {{YouTube|...}} / {{YT|...}} (WZW.14.C.111610.7EA) & {{Alerta_Wikimedia|...}} (WZW.14.C.111618.7EA)
        if (/^(?:youtube|yt)$/i.test(headTrimmed)) {
          const expandedArgs = restParts.map(arg =>
            expandTemplatesAndFunctions(arg, { ...ctx, depth: ctx.depth + 1 })
          );
          const widgetHtml = renderYouTubeTemplateHtml(expandedArgs);
          out += ctx.emitCodeBlockFn ? ctx.emitCodeBlockFn(widgetHtml) : widgetHtml;
          i = j;
          continue;
        }
        if (/^(?:alerta[_\s]+wikimedia)$/i.test(headTrimmed)) {
          const expandedArgs = restParts.map(arg =>
            expandTemplatesAndFunctions(arg, { ...ctx, depth: ctx.depth + 1 })
          );
          const alertHtml = renderWikimediaAlertTemplateHtml(expandedArgs);
          out += ctx.emitCodeBlockFn ? ctx.emitCodeBlockFn(alertHtml) : alertHtml;
          i = j;
          continue;
        }
        if (/^(?:poss[ií]vel[_\s]+spam|alerta[_\s]+spam|spam)$/i.test(headTrimmed)) {
          const expandedArgs = restParts.map(arg =>
            expandTemplatesAndFunctions(arg, { ...ctx, depth: ctx.depth + 1 })
          );
          const spamHtml = renderPossibleSpamTemplateHtml(expandedArgs);
          out += ctx.emitCodeBlockFn ? ctx.emitCodeBlockFn(spamHtml) : spamHtml;
          i = j;
          continue;
        }

        // 1. Check ParserFunctions with colon syntax: {{#if:...}}, {{#ifeq:...}}, {{#switch:...}}, {{#expr:...}}, {{lc:...}}, {{uc:...}}
        const colonIdx = headTrimmed.indexOf(':');
        if (colonIdx > 0 && ctx.enableParserFunctions !== false) {
          const maybeFunc = headTrimmed.slice(0, colonIdx).trim();
          const lowerFunc = maybeFunc.toLowerCase();
          if (
            ['#if', '#ifeq', '#switch', '#expr', 'lc', 'uc', 'lcfirst', 'ucfirst'].includes(
              lowerFunc
            )
          ) {
            const firstArg = headTrimmed.slice(colonIdx + 1);
            const evaluated = evaluateParserFunction(maybeFunc, firstArg, restParts, {
              ...ctx,
              depth: ctx.depth + 1,
            });
            if (evaluated !== null) {
              out += evaluated;
              i = j;
              continue;
            }
          }
        }

        // 2. Check Magic Words (no args)
        if (restParts.length === 0 && ctx.enableParserFunctions !== false) {
          const magicVal = resolveMagicWord(headTrimmed, ctx);
          if (magicVal !== null) {
            out += magicVal;
            i = j;
            continue;
          }
        }

        // 3. Resolve Transcluded Template / Article from live cache (only when templates-transclusion is active)
        if (ctx.enableTemplates !== false) {
          const expandedHead = expandTemplatesAndFunctions(headTrimmed, {
            ...ctx,
            depth: ctx.depth + 1,
          }).trim();

          const targetPage = resolveTranscludedPage(expandedHead);
          if (targetPage) {
            const loopKey = targetPage.slug.toLowerCase();
            if (ctx.visitedStack.has(loopKey)) {
              out += `<span class="text-red-600 dark:text-red-400 font-mono text-xs">[Ciclo de predefinição detectado: ${escapeHtml(targetPage.title)}]</span>`;
              i = j;
              continue;
            }

            // Expand each argument before substituting so nested {{...}} inside arguments resolve cleanly
            const expandedArgs = restParts.map(arg =>
              expandTemplatesAndFunctions(arg, { ...ctx, depth: ctx.depth + 1 })
            );
            const argsMap = buildArgsMap(expandedArgs);

            let transcludedBody = extractTransclusionBody(targetPage.content);
            transcludedBody = ctx.protectFn(transcludedBody);
            transcludedBody = substituteParameters(transcludedBody, argsMap);

            const nextVisited = new Set(ctx.visitedStack);
            nextVisited.add(loopKey);

            out += expandTemplatesAndFunctions(transcludedBody, {
              ...ctx,
              visitedStack: nextVisited,
              depth: ctx.depth + 1,
            });
            i = j;
            continue;
          }

          // 4. Built-in fallback for {{Aviso|...}} / {{Notice|...}} if Predefinição:Aviso was not seeded
          if (/^(?:Aviso|Notice)$/i.test(expandedHead) && restParts.length > 0) {
            const expandedRest = restParts
              .map(arg => expandTemplatesAndFunctions(arg, { ...ctx, depth: ctx.depth + 1 }))
              .join('|');
            out += `{{Aviso|${expandedRest}}}`;
            i = j;
            continue;
          }

          // 4b. Built-in fallback for {{Info/...}} if the template isn't seeded/cached yet
          if (/^info\/.+/i.test(expandedHead)) {
            const expandedRest = restParts
              .map(arg => expandTemplatesAndFunctions(arg, { ...ctx, depth: ctx.depth + 1 }))
              .join('|');
            out += `{{${expandedHead}${expandedRest ? `|${expandedRest}` : ''}}}`;
            i = j;
            continue;
          }

          // 5. Missing template -> authentic MediaWiki red link [[Predefinição:Nome]]
          if (expandedHead) {
            const isMainNsTransclusion = expandedHead.startsWith(':');
            const missingTarget = isMainNsTransclusion
              ? expandedHead.slice(1).trim()
              : `Predefinição:${stripTemplateNamespacePrefix(expandedHead)}`;
            out += `[[${missingTarget}]]`;
          }
          i = j;
          continue;
        }

        // Templates disabled: leave template call untouched
        out += `{{${inner}}}`;
        i = j;
        continue;
      }
    }

    out += input[i];
    i++;
  }

  return out;
}

/**
 * Expands MediaWiki {{subst:Predefinição|...}} calls directly into wikitext upon saving.
 */
export function expandSubstTemplates(wikitext: string, pageTitle?: string): string {
  if (!wikitext || !/\{\{\s*subst:/i.test(wikitext)) {
    return wikitext;
  }

  // Temporarily protect <syntaxhighlight>, <pre>, <nowiki>, and inline backticks
  const literals: string[] = [];
  let protectedText = wikitext
    .replace(/<syntaxhighlight[\s\S]*?<\/syntaxhighlight>/gi, m => {
      const k = `__SUBST_LIT_${literals.length}__`;
      literals.push(m);
      return k;
    })
    .replace(/<pre[\s\S]*?<\/pre>/gi, m => {
      const k = `__SUBST_LIT_${literals.length}__`;
      literals.push(m);
      return k;
    })
    .replace(/<nowiki>[\s\S]*?<\/nowiki>/gi, m => {
      const k = `__SUBST_LIT_${literals.length}__`;
      literals.push(m);
      return k;
    })
    .replace(/`[^`\n]+`/g, m => {
      const k = `__SUBST_LIT_${literals.length}__`;
      literals.push(m);
      return k;
    });

  const dummyCtx: ExpansionContext = {
    existingPages: new Set(),
    options: { pageTitle },
    protectFn: raw => raw,
    visitedStack: new Set(),
    depth: 0,
  };

  let out = '';
  let i = 0;
  while (i < protectedText.length) {
    if (protectedText[i] === '{' && protectedText[i + 1] === '{' && protectedText[i + 2] !== '{') {
      let depth = 2;
      let j = i + 2;
      while (j < protectedText.length && depth > 0) {
        if (protectedText[j] === '{') depth++;
        else if (protectedText[j] === '}') depth--;
        j++;
      }

      if (depth === 0) {
        const inner = protectedText.slice(i + 2, j - 2);
        const parts = splitTopLevel(inner, '|');
        const head = (parts[0] || '').trim();
        const substMatch = head.match(/^subst:\s*([\s\S]+)$/i);

        if (substMatch) {
          const targetName = substMatch[1].trim();
          const restParts = parts.slice(1);

          if (restParts.length === 0) {
            const magicVal = resolveMagicWord(targetName, dummyCtx);
            if (magicVal !== null) {
              out += magicVal;
              i = j;
              continue;
            }
          }

          const targetPage = resolveTranscludedPage(targetName);
          if (targetPage) {
            const argsMap = buildArgsMap(restParts);
            const body = extractTransclusionBody(targetPage.content);
            out += substituteParameters(body, argsMap).trim();
            i = j;
            continue;
          }
        }
      }
    }

    out += protectedText[i];
    i++;
  }

  literals.forEach((orig, idx) => {
    out = out.replaceAll(`__SUBST_LIT_${idx}__`, orig);
  });

  return out;
}

function sanitizeMediaUrl(rawUrl: string): string {
  const cleaned = (rawUrl || '').trim();
  if (!cleaned || /[\s"'<>\\]/.test(cleaned)) {
    return '';
  }
  if (/^https?:\/\/[^\s<>]+$/i.test(cleaned)) {
    return cleaned;
  }
  if (/^\/assets\/[a-zA-Z0-9._\-\/]+$/i.test(cleaned) || /^\/images\/[a-zA-Z0-9._\-\/]+$/i.test(cleaned)) {
    return cleaned;
  }
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(cleaned)) {
    return cleaned;
  }
  return '';
}

function sanitizeExternalHref(rawUrl: string): string {
  const cleaned = (rawUrl || '').trim();
  if (!cleaned || /[\s"'<>\\]/.test(cleaned)) {
    return '#';
  }
  if (/^https?:\/\/[^\s<>]+$/i.test(cleaned) || /^mailto:[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/i.test(cleaned)) {
    return cleaned;
  }
  return '#';
}

// Strict HTML sanitizer permitting safe MediaWiki layout tags while blocking XSS & unsafe URIs
function sanitizeWikiHtml(html: string): string {
  return html
    .replace(
      /<\s*(script|iframe|object|embed|form|input|textarea|select|svg|style|template|noscript|frame|frameset|applet|meta|link|base)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi,
      ''
    )
    .replace(
      /<\s*(script|iframe|object|embed|form|input|textarea|select|svg|style|template|noscript|frame|frameset|applet|meta|link|base)\b[^>]*\/?>/gi,
      ''
    )
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(?:formaction|srcdoc|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /\b(href|src|action|poster)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*(?:text\/html|application\/|image\/svg\+xml))[\s\S]*?\2/gi,
      '$1=$2#$2'
    )
    .replace(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi, (_m, quote, cssBody: string) => {
      const safeCss = cssBody
        .replace(/expression\s*\(/gi, 'blocked(')
        .replace(/url\s*\(/gi, 'blocked(')
        .replace(/-moz-binding|behavior\s*:/gi, 'blocked:');
      return `style=${quote}${safeCss}${quote}`;
    });
}

function parseInlineWikitext(input: string, existingPages: Set<string>): string {
  let text = input;

  // Bold & Italic: '''''text'''''
  text = text.replace(/'''''(.*?)'''''/g, '<strong><em>$1</em></strong>');
  // Bold: '''text'''
  text = text.replace(/'''(.*?)'''/g, '<strong>$1</strong>');
  // Italic: ''text''
  text = text.replace(/''(.*?)''/g, '<em>$1</em>');
  // Strike: <s>text</s>
  text = text.replace(/<s>(.*?)<\/s>/gi, '<del class="line-through text-gray-500">$1</del>');
  // Underline: <u>text</u>
  text = text.replace(/<u>(.*?)<\/u>/gi, '<u class="underline">$1</u>');

  // Internal Links & Media: [[Target]] or [[Target|Label]] or [[Ficheiro:...|thumb|...]]
  text = text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, rawParams) => {
    const rawTarget = target.trim();

    // Check for MediaWiki media syntax: Ficheiro:, File:, Imagem:, Image:
    const mediaMatch = rawTarget.match(/^(?:Ficheiro|File|Imagem|Image):(.*)$/i);
    if (mediaMatch) {
      const fileName = mediaMatch[1].trim();
      const cleanFileName = fileName.replace(/\s+/g, '_');
      const fileTargetSlug = `Ficheiro:${cleanFileName}`;

      const paramsList = rawParams ? rawParams.split('|').map((p: string) => p.trim()) : [];
      let align = 'right';
      let widthPx: number | null = null;
      let heightPx: number | null = null;
      let caption = '';
      let altText = '';
      let description = '';
      let hasBorder = false;
      let isFrameless = false;

      paramsList.forEach((param: string) => {
        const lower = param.toLowerCase();
        if (lower === 'thumb' || lower === 'thumbnail' || lower === 'quadro' || lower === 'frame') {
          hasBorder = true;
        } else if (lower === 'border' || lower === 'borda') {
          hasBorder = true;
        } else if (lower === 'frameless' || lower === 'sem_borda') {
          isFrameless = true;
        } else if (lower === 'left' || lower === 'esquerda') {
          align = 'left';
        } else if (lower === 'right' || lower === 'direita') {
          align = 'right';
        } else if (lower === 'center' || lower === 'centro') {
          align = 'center';
        } else if (lower === 'none' || lower === 'nenhum') {
          align = 'none';
        } else if (/^alt\s*=/i.test(param)) {
          altText = param.replace(/^alt\s*=/i, '').trim();
        } else if (/^(?:desc|descrição|descricao)\s*=/i.test(param)) {
          description = param.replace(/^(?:desc|descrição|descricao)\s*=/i, '').trim();
        } else if (/^(\d+)x(\d+)px$/.test(lower)) {
          const dimMatch = lower.match(/^(\d+)x(\d+)px$/);
          if (dimMatch) {
            widthPx = Math.min(Math.max(parseInt(dimMatch[1], 10), 24), 1200);
            heightPx = Math.min(Math.max(parseInt(dimMatch[2], 10), 24), 1200);
          }
        } else if (/^\d+px$/.test(lower)) {
          const parsedPx = parseInt(lower, 10);
          if (Number.isFinite(parsedPx)) {
            widthPx = Math.min(Math.max(parsedPx, 24), 1200);
          }
        } else if (param) {
          caption = param;
        }
      });

      let imgSrc = getCachedFileUrl(cleanFileName) || getCachedFileUrl(fileTargetSlug) || '';
      if (!imgSrc) {
        if (/^(https?:|data:)/.test(fileName)) {
          imgSrc = fileName;
        } else if (fileName.includes('image_19fe7a14')) {
          imgSrc = '/assets/aistudio/image_19fe7a14.png';
        }
      }
      const safeImgSrc = sanitizeMediaUrl(imgSrc);
      const isJsonPaintFile = /\.json$/i.test(cleanFileName);

      const alignClasses =
        align === 'left'
          ? 'md:float-left md:mr-4 mr-auto ml-0 clear-left'
          : align === 'center'
          ? 'mx-auto clear-both block text-center'
          : align === 'none'
          ? 'inline-block align-top my-1'
          : 'md:float-right md:ml-4 ml-auto mr-0 clear-right';

      const widthStyle = widthPx
        ? `style="width: ${widthPx}px; max-width: 100%;"`
        : 'style="max-width: 320px;"';
      const imgSizingAttr = heightPx
        ? `style="max-height: ${heightPx}px; width: auto; height: auto;"`
        : widthPx
        ? `style="width: 100%; height: auto;"`
        : '';
      const imgSizingClass = heightPx || widthPx
        ? 'mx-auto object-contain rounded group-hover:opacity-95 transition-opacity'
        : 'mx-auto h-auto object-contain max-h-80 w-auto rounded group-hover:opacity-95 transition-opacity';

      const resolvedAlt = altText || caption || description || fileName;
      const mediaBody = safeImgSrc
        ? `<img src="${escapeHtml(safeImgSrc)}" alt="${escapeHtml(resolvedAlt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="${imgSizingClass}" ${imgSizingAttr} />`
        : `<div class="px-3 py-8 rounded bg-[#f1f3f5] dark:bg-gray-900 border border-dashed border-gray-300 dark:border-gray-700 text-center">
            <div class="text-xs font-semibold text-gray-700 dark:text-gray-300 break-all">📁 ${escapeHtml(cleanFileName)}</div>
            <div class="text-[11px] text-gray-500 dark:text-gray-400 mt-1">Clique para detalhes ou envio do ficheiro</div>
          </div>`;

      const frameClass = isFrameless && !hasBorder
        ? 'my-3'
        : 'border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800 p-1.5 rounded my-3';

      const hasCaptionArea = Boolean(caption || description || isJsonPaintFile);
      return `<figure class="mw-halign-${align} mw-image-thumb ${frameClass} ${alignClasses}" ${widthStyle}>
        <a href="#/wiki/${encodeURIComponent(fileTargetSlug)}" class="block overflow-hidden rounded bg-white dark:bg-black/30 text-center cursor-pointer group" title="${escapeHtml(description || caption || fileName)}">
          ${mediaBody}
        </a>
        ${hasCaptionArea ? `<figcaption class="text-xs text-gray-600 dark:text-gray-300 mt-1.5 px-1 leading-snug text-left space-y-0.5">
          ${caption || isJsonPaintFile ? `<div class="flex flex-wrap items-center justify-between gap-1 font-medium text-gray-800 dark:text-gray-200"><span>${escapeHtml(caption || (isJsonPaintFile ? cleanFileName : ''))}</span>${isJsonPaintFile ? '<span class="font-mono text-[9px] px-1 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">JSON</span>' : ''}</div>` : ''}
          ${description ? `<div class="text-[11px] text-gray-500 dark:text-gray-400 italic">${escapeHtml(description)}</div>` : ''}
        </figcaption>` : ''}
      </figure>`;
    }

    const normalizedTarget = rawTarget.replace(/^:/, '').trim();
    const cleanTarget = normalizedTarget.replace(/\s+/g, '_');
    const label = rawParams ? rawParams.trim() : normalizedTarget;

    const isSpecialValidRoute = /^(?:Especial|Special):(?:Diff\/|Páginas_especiais|Paginas_especiais|Todas_as_páginas|Mudanças_recentes|RecentChanges|Categorias|Categories|Versão|Version|Extensões|Extensions|Carregar_arquivo|Carregar_ficheiro|Upload|Editor_de_Imagens|Editor_de_imagens|Editor_de_imagem|Paint|ImageEditor|Privacidade|LGPD|Aplicativo|App|PWA|ArbCom|Conselho_de_Arbitragem|Denúncias|Denuncias|UCoC|Administração|Administracao|CheckUser|Pedidos_LGPD|Discussão_Administrativa|Desbloqueio|GitHubSync|Atualizações|SEO|Banco_de_Dados|Firebase|Páginas_protegidas|Importar_artigos|Importar_dados)/i.test(cleanTarget);
    const pageExists =
      isSpecialValidRoute || existingPages.has(cleanTarget) || existingPages.has(normalizedTarget);

    if (pageExists) {
      return `<a href="#/wiki/${encodeURIComponent(cleanTarget)}" class="mw-wiki-link text-[#0645ad] dark:text-[#6ba4ff] hover:underline" data-target="${escapeHtml(cleanTarget)}">${escapeHtml(label)}</a>`;
    } else {
      return `<a href="#/wiki/${encodeURIComponent(cleanTarget)}?action=edit" class="mw-new-link text-[#ba0000] dark:text-[#ff7878] hover:underline cursor-pointer" title="${escapeHtml(normalizedTarget)} (página ainda não criada)" data-target="${escapeHtml(cleanTarget)}">${escapeHtml(label)}</a>`;
    }
  });

  // External & Mailto Links: [https://example.com Label] or [mailto:a@b.com Label]
  text = text.replace(/\[((?:https?:\/\/|mailto:)[^\s\]]+)(?:\s+([^\]]+))?\]/gi, (_, url, label) => {
    const safeHref = sanitizeExternalHref(url);
    const textLabel = label ? label.trim() : url.replace(/^mailto:/i, '');
    const isMailto = /^mailto:/i.test(safeHref);
    return `<a href="${escapeHtml(safeHref)}" ${isMailto || safeHref === '#' ? '' : 'target="_blank" rel="noopener noreferrer" '}class="mw-external-link text-[#3366cc] dark:text-[#729fcf] hover:underline inline-flex items-center gap-0.5"><span>${escapeHtml(textLabel)}</span>${isMailto || safeHref === '#' ? '' : '<span class="text-[10px] opacity-70">↗</span>'}</a>`;
  });

  // Inline code `code` (fallback for any generated dynamically)
  text = text.replace(
    /`([^`]+)`/g,
    '<code class="px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-pink-600 dark:text-pink-400 font-mono text-xs">$1</code>'
  );

  return text;
}

function parseLists(text: string): string {
  const lines = text.split('\n');
  const result: string[] = [];
  let inUl = false;
  let inOl = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('*')) {
      if (inOl) {
        result.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        result.push(
          '<ul class="list-disc pl-6 my-2 space-y-1 text-gray-800 dark:text-gray-200 text-[14px]">'
        );
        inUl = true;
      }
      const itemContent = line.replace(/^\*+\s*/, '');
      result.push(`<li>${itemContent}</li>`);
    } else if (line.startsWith('#')) {
      if (inUl) {
        result.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        result.push(
          '<ol class="list-decimal pl-6 my-2 space-y-1 text-gray-800 dark:text-gray-200 text-[14px]">'
        );
        inOl = true;
      }
      const itemContent = line.replace(/^#+\s*/, '');
      result.push(`<li>${itemContent}</li>`);
    } else {
      if (inUl) {
        result.push('</ul>');
        inUl = false;
      }
      if (inOl) {
        result.push('</ol>');
        inOl = false;
      }
      result.push(line);
    }
  }

  if (inUl) result.push('</ul>');
  if (inOl) result.push('</ol>');

  return result.join('\n');
}

function parseWikitable(content: string): string {
  const lines = content.split('\n');
  let html =
    '<div class="overflow-x-auto my-4"><table class="wikitable w-full text-left text-xs md:text-sm border-collapse border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900">';
  let inRow = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('|+')) {
      const caption = line.substring(2).trim();
      html += `<caption class="p-2 font-bold text-gray-800 dark:text-gray-200 text-sm">${escapeHtml(caption)}</caption>`;
    } else if (line.startsWith('|-')) {
      if (inRow) html += '</tr>';
      html += '<tr class="border-b border-[#a2a9b1] dark:border-gray-700">';
      inRow = true;
    } else if (line.startsWith('!')) {
      if (!inRow) {
        html += '<tr class="border-b border-[#a2a9b1] dark:border-gray-700">';
        inRow = true;
      }
      const headers = line.substring(1).split('!!');
      headers.forEach(h => {
        html += `<th class="p-2 bg-[#eaecf0] dark:bg-gray-800 font-semibold border-r border-[#a2a9b1] dark:border-gray-700 text-gray-900 dark:text-gray-100">${h.trim()}</th>`;
      });
    } else if (line.startsWith('|') && !line.startsWith('|}')) {
      if (!inRow) {
        html += '<tr class="border-b border-[#a2a9b1] dark:border-gray-700">';
        inRow = true;
      }
      const cells = line.substring(1).split('||');
      cells.forEach(c => {
        html += `<td class="p-2 border-r border-[#a2a9b1] dark:border-gray-700 text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-900/60">${c.trim()}</td>`;
      });
    }
  }

  if (inRow) html += '</tr>';
  html += '</table></div>';
  return html;
}

const INFOBOX_LABEL_MAP: Record<string, string> = {
  email: 'E-mail',
  'e-mail': 'E-mail',
  'e mail': 'E-mail',
  usuario: 'Usuário',
  'usuário': 'Usuário',
  uid: 'Google UID',
  'google uid': 'Google UID',
  funcao: 'Função',
  'função': 'Função',
  especialidade: 'Especialidade',
  idiomas: 'Idiomas',
  localizacao: 'Localização',
  'localização': 'Localização',
  biografia: 'Biografia',
  contribuicoes: 'Contribuições',
  'contribuições': 'Contribuições',
  projeto: 'Projeto',
  'pagina de discussao': 'Discussão',
  'página de discussão': 'Discussão',
  'registrado em': 'Registrado em',
  versao: 'Versão',
  'versão': 'Versão',
  'versao estavel': 'Versão estável',
  'ultima versao': 'Última versão',
  lancamento: 'Lançamento',
  licenca: 'Licença',
  repositorio: 'Repositório',
  documentacao: 'Documentação',
  descricao: 'Descrição',
  genero: 'Gênero',
  'codigo fonte': 'Código-fonte',
  'sistema operacional': 'Sistema operacional',
  desenvolvedor: 'Desenvolvedor',
  mantenedor: 'Mantenedor',
  autor: 'Autor',
  linguagem: 'Linguagem',
  plataforma: 'Plataforma',
  site: 'Site oficial',
  status: 'Status',
  tipo: 'Tipo',
  nascimento: 'Nascimento',
  falecimento: 'Falecimento',
  nacionalidade: 'Nacionalidade',
  ocupacao: 'Ocupação',
  'ocupação': 'Ocupação',
  capital: 'Capital',
  populacao: 'População',
  'população': 'População',
  area: 'Área',
  'área': 'Área',
  moeda: 'Moeda',
  'idioma oficial': 'Idioma oficial',
  pais: 'País',
  'país': 'País',
  editora: 'Editora',
  isbn: 'ISBN',
  paginas: 'Páginas',
  'páginas': 'Páginas',
  fundacao: 'Fundação',
  'fundação': 'Fundação',
  sede: 'Sede',
  industria: 'Indústria',
  'indústria': 'Indústria',
  direcao: 'Direção',
  'direção': 'Direção',
  duracao: 'Duração',
  'duração': 'Duração',
  'local nascimento': 'Local de nascimento',
  'local falecimento': 'Local de falecimento',
  conjuge: 'Cônjuge',
  'cônjuge': 'Cônjuge',
  filhos: 'Filhos',
  premios: 'Prêmios',
  'prêmios': 'Prêmios',
  lema: 'Lema',
  hino: 'Hino',
  'maior cidade': 'Maior cidade',
  governo: 'Governo',
  pib: 'PIB',
  'fuso horario': 'Fuso horário',
  'fuso horário': 'Fuso horário',
  'codigo iso': 'Código ISO',
  'código iso': 'Código ISO',
  estado: 'Estado',
  densidade: 'Densidade',
  gentilico: 'Gentílico',
  'gentílico': 'Gentílico',
  prefeito: 'Prefeito(a)',
  fundadores: 'Fundadores',
  produtos: 'Produtos',
  receita: 'Receita',
  funcionarios: 'Funcionários',
  'funcionários': 'Funcionários',
  sigla: 'Sigla',
  proposito: 'Propósito',
  'propósito': 'Propósito',
  membros: 'Membros',
  tradutor: 'Tradutor(a)',
  ilustrador: 'Ilustrador(a)',
  roteiro: 'Roteiro',
  elenco: 'Elenco',
  distribuidora: 'Distribuidora',
  artista: 'Artista',
  gravadora: 'Gravadora',
  produtor: 'Produtor(a)',
  publicadora: 'Publicadora',
  diretor: 'Diretor(a)',
  serie: 'Série',
  'série': 'Série',
  modos: 'Modos de jogo',
  reino: 'Reino',
  filo: 'Filo',
  classe: 'Classe',
  ordem: 'Ordem',
  familia: 'Família',
  'família': 'Família',
  especie: 'Espécie',
  'espécie': 'Espécie',
  'nome binomial': 'Nome binomial',
  'estado conservacao': 'Estado de conservação',
  'estado conservação': 'Estado de conservação',
  data: 'Data',
  local: 'Local',
  participantes: 'Participantes',
  resultado: 'Resultado',
  consequencias: 'Consequências',
  'consequências': 'Consequências',
  simbolo: 'Símbolo',
  'símbolo': 'Símbolo',
  'numero atomico': 'Número atômico',
  'número atômico': 'Número atômico',
  'massa atomica': 'Massa atômica',
  'massa atômica': 'Massa atômica',
  'serie quimica': 'Série química',
  'série química': 'Série química',
  grupo: 'Grupo',
  periodo: 'Período',
  'período': 'Período',
  'estado materia': 'Estado da matéria',
  'estado matéria': 'Estado da matéria',
  idioma: 'Idioma',
  operador: 'Operador(a)',
  operadora: 'Operadora',
  inauguracao: 'Inauguração',
  'inauguração': 'Inauguração',
  extensao: 'Extensão',
  'extensão': 'Extensão',
  linhas: 'Linhas',
  linha: 'Linha(s)',
  estacoes: 'Estações',
  'estações': 'Estações',
  bitola: 'Bitola',
  eletrificacao: 'Eletrificação',
  'eletrificação': 'Eletrificação',
  passageiros: 'Passageiros',
  frota: 'Frota',
  tarifa: 'Tarifa / Bilhetagem',
  inicio: 'Início',
  'início': 'Início',
  fim: 'Fim / Término',
  cidades: 'Municípios atendidos',
  conexoes: 'Conexões',
  'conexões': 'Conexões',
  reitor: 'Reitor(a)',
  estudantes: 'Estudantes',
  emissora: 'Emissora / Rede',
  temporadas: 'Temporadas',
  episodios: 'Episódios',
  'episódios': 'Episódios',
  alcunha: 'Alcunha(s)',
  estadio: 'Estádio',
  'estádio': 'Estádio',
  treinador: 'Treinador(a)',
  liga: 'Liga / Competição',
  altitude: 'Altitude',
  cordilheira: 'Cordilheira',
  comprimento: 'Comprimento',
  nascente: 'Nascente',
  foz: 'Foz',
  bacia: 'Bacia hidrográfica',
  album: 'Álbum',
  'álbum': 'Álbum',
  compositor: 'Compositor(a)',
  obra: 'Obra',
  criador: 'Criador(a)',
  interprete: 'Intérprete',
  'intérprete': 'Intérprete',
  'primeira aparicao': 'Primeira aparição',
  'primeira aparição': 'Primeira aparição',
  cargo: 'Cargo',
  mandato: 'Mandato',
  antecessor: 'Antecessor(a)',
  sucessor: 'Sucessor(a)',
  partido: 'Partido político',
  origem: 'Origem',
  'periodo atividade': 'Período em atividade',
  'período atividade': 'Período em atividade',
  integrantes: 'Integrantes',
  altura: 'Altura',
  andares: 'Andares',
  arquiteto: 'Arquiteto(a)',
  iata: 'Código IATA',
  icao: 'Código ICAO',
  pistas: 'Pistas',
  paradigma: 'Paradigma',
  tipagem: 'Sistema de tipos',
  'extensao arquivo': 'Extensão de arquivo',
  'extensão arquivo': 'Extensão de arquivo',
  governador: 'Governador(a)',
  regiao: 'Região',
  'região': 'Região',
  municipio: 'Município',
  'município': 'Município',
  curador: 'Curador(a)',
  acervo: 'Acervo',
  leitos: 'Leitos',
  descoberta: 'Descoberta',
  descobridor: 'Descobridor(a)',
  orbita: 'Órbita',
  'órbita': 'Órbita',
  massa: 'Massa',
  raio: 'Raio',
  constelacao: 'Constelação',
  'constelação': 'Constelação',
  magnitude: 'Magnitude aparente',
  distancia: 'Distância',
  'distância': 'Distância',
  cid10: 'CID-10',
  sintomas: 'Sintomas',
  causas: 'Causas',
  tratamento: 'Tratamento',
  'formula quimica': 'Fórmula química',
  'fórmula química': 'Fórmula química',
  'via administracao': 'Vias de administração',
  'via administração': 'Vias de administração',
  falantes: 'Falantes',
  'familia linguistica': 'Família linguística',
  'família linguística': 'Família linguística',
  iso639: 'Código ISO 639',
  escrita: 'Sistema de escrita',
  outorgante: 'Entidade outorgante',
  categoria: 'Categoria',
  fabricante: 'Fabricante',
  motor: 'Motorização',
  producao: 'Produção',
  'produção': 'Produção',
  estaleiro: 'Estaleiro',
  confederacao: 'Confederação',
  'confederação': 'Confederação',
  'cod fifa': 'Código FIFA',
  'cód fifa': 'Código FIFA',
  edicao: 'Edição',
  'edição': 'Edição',
  campeao: 'Campeão',
  'campeão': 'Campeão',
  hub: 'Hub / Base principal',
  destinos: 'Destinos',
  registro: 'Registro / Domínio',
  proprietario: 'Proprietário(a)',
  'proprietário': 'Proprietário(a)',
  beligerantes: 'Beligerantes',
  comandantes: 'Comandantes',
  baixas: 'Baixas',
  campo: 'Campo de atuação',
  instituicao: 'Instituição',
  'instituição': 'Instituição',
  'alma mater': 'Alma mater',
  descobertas: 'Descobertas',
  'obras notaveis': 'Obras notáveis',
  'obras notáveis': 'Obras notáveis',
  movimento: 'Movimento literário',
  titulo: 'Título',
  'título': 'Título',
  reinado: 'Reinado',
  coroacao: 'Coroação',
  'coroação': 'Coroação',
  predecessor: 'Predecessor(a)',
  dinastia: 'Dinastia',
  'venerado em': 'Venerado em',
  canonizacao: 'Canonização',
  'canonização': 'Canonização',
  'dia festivo': 'Dia festivo',
  padroado: 'Padroado',
  posicao: 'Posição',
  'posição': 'Posição',
  'clube atual': 'Clube atual',
  camisa: 'Número da camisa',
  selecao: 'Seleção nacional',
  'seleção': 'Seleção nacional',
  presidente: 'Presidente',
  ideologia: 'Ideologia',
  espectro: 'Espectro político',
  cores: 'Cores oficiais',
  arquipelago: 'Arquipélago',
  'arquipélago': 'Arquipélago',
  travessia: 'Travessia',
  'vao principal': 'Vão principal',
  'vão principal': 'Vão principal',
  'ascensao reta': 'Ascensão reta',
  'ascensão reta': 'Ascensão reta',
  declinacao: 'Declinação',
  'declinação': 'Declinação',
  genitivo: 'Genitivo',
  abreviatura: 'Abreviatura',
  'estrela brilhante': 'Estrela mais brilhante',
  vizinhas: 'Constelações vizinhas',
  estudio: 'Estúdio',
  'estúdio': 'Estúdio',
  volumes: 'Volumes',
  ano: 'Ano',
  apresentador: 'Apresentador(a)',
  geracao: 'Geração',
  'geração': 'Geração',
  descontinuado: 'Descontinuado',
  midia: 'Mídia',
  'mídia': 'Mídia',
  cpu: 'Processador (CPU)',
  vendas: 'Vendas',
  classificacao: 'Classificação',
  'classificação': 'Classificação',
  'extensao sonora': 'Extensão sonora',
  'extensão sonora': 'Extensão sonora',
  materiais: 'Materiais',
  musicos: 'Músicos de destaque',
  'músicos': 'Músicos de destaque',
  'ultima erupcao': 'Última erupção',
  'última erupção': 'Última erupção',
  profundidade: 'Profundidade máxima',
  afluentes: 'Afluentes',
  efluentes: 'Efluentes',
  clima: 'Clima',
  temperatura: 'Temperatura média',
  visitantes: 'Visitantes / ano',
  administrador: 'Administração',
  capacidade: 'Capacidade',
  'nome oficial': 'Nome oficial',
  gramado: 'Gramado / Piso',
  mandante: 'Mandante(s)',
  abertura: 'Abertura',
  especies: 'Espécies',
  'espécies': 'Espécies',
  animais: 'Animais',
  'era geologica': 'Era geológica',
  'era geológica': 'Era geológica',
  'sistema cristalino': 'Sistema cristalino',
  cor: 'Cor',
  'dureza mohs': 'Dureza (Mohs)',
  brilho: 'Brilho',
  clivagem: 'Clivagem',
  nucleo: 'Núcleo (Kernel)',
  'núcleo': 'Núcleo (Kernel)',
  interface: 'Interface gráfica',
  usuarios: 'Usuários ativos',
  'usuários': 'Usuários ativos',
  culinaria: 'Culinária',
  'culinária': 'Culinária',
  ingredientes: 'Ingredientes',
  servido: 'Modo de servir',
  'teor alcoolico': 'Teor alcoólico',
  'teor alcoólico': 'Teor alcoólico',
  eleitorado: 'Eleitorado',
  comparecimento: 'Comparecimento',
  vencedor: 'Vencedor(a)',
  caracteristicas: 'Características',
  'características': 'Características',
  mar: 'Mar / Oceano',
  oceano: 'Oceano',
  rio: 'Rio',
  quedas: 'Quedas d’água',
  potencia: 'Potência instalada',
  'potência': 'Potência instalada',
  alcance: 'Alcance luminoso',
  automacao: 'Automação',
  'automação': 'Automação',
  agencia: 'Agência espacial',
  'agência': 'Agência espacial',
  tripulacao: 'Tripulação',
  'tripulação': 'Tripulação',
  destino: 'Destino',
  veiculo: 'Veículo lançador',
  'veículo': 'Veículo lançador',
  planeta: 'Planeta hospedeiro',
  mantenedora: 'Mantenedora',
  alunos: 'Alunos',
  slogan: 'Slogan',
  canais: 'Canais',
  editor: 'Editor-chefe',
  tiragem: 'Tiragem',
  frequencia: 'Periodicidade',
  'frequência': 'Periodicidade',
  fundador: 'Fundador(a)',
  'textos sagrados': 'Textos sagrados',
  seguidores: 'Seguidores',
  panteao: 'Panteão',
  'panteão': 'Panteão',
  equivalentes: 'Equivalentes',
  simbolos: 'Símbolos',
  'símbolos': 'Símbolos',
  dominio: 'Domínio / Atributos',
  'domínio': 'Domínio / Atributos',
  epoca: 'Época / Origem',
  'época': 'Época / Origem',
  unicode: 'Bloco Unicode',
  municipios: 'Municípios',
  'municípios': 'Municípios',
  diocese: 'Diocese / Jurisdição',
  denominacao: 'Denominação',
  'denominação': 'Denominação',
  movimentacao: 'Movimentação anual',
  'movimentação': 'Movimentação anual',
  diametro: 'Diâmetro',
  'diâmetro': 'Diâmetro',
  'comprimento focal': 'Comprimento focal',
  eponimo: 'Epônimo',
  'epônimo': 'Epônimo',
  epicentro: 'Epicentro',
  vitimas: 'Vítimas',
  'vítimas': 'Vítimas',
  temporada: 'Temporada',
  'vento maximo': 'Vento máximo',
  'vento máximo': 'Vento máximo',
  'pressao minima': 'Pressão mínima',
  'pressão mínima': 'Pressão mínima',
  danos: 'Danos estimados',
  pelagem: 'Pelagem',
  'expectativa vida': 'Expectativa de vida',
  fci: 'Classificação FCI',
  grandeza: 'Grandeza física',
  equivalente: 'Equivalente no SI',
  camada: 'Camada OSI',
  porta: 'Porta padrão',
  mime: 'Tipo MIME',
  fracao: 'Subdivisão / Fração',
  'fração': 'Subdivisão / Fração',
  'banco central': 'Banco emissor',
  iso4217: 'Código ISO 4217',
  significado: 'Significado',
  shows: 'Número de apresentações',
  arrecadacao: 'Arrecadação',
  'arrecadação': 'Arrecadação',
  tecnica: 'Técnica',
  'técnica': 'Técnica',
  dimensoes: 'Dimensões',
  'dimensões': 'Dimensões',
  museu: 'Museu / Acervo',
  libretista: 'Libretista',
  estreia: 'Estreia',
  atos: 'Número de atos',
  cultura: 'Cultura / Civilização',
  escavacoes: 'Escavações',
  'escavações': 'Escavações',
  criterios: 'Critérios UNESCO',
  'critérios': 'Critérios UNESCO',
  inscricao: 'Ano de inscrição',
  'inscrição': 'Ano de inscrição',
  bioma: 'Bioma',
  iucn: 'Categoria IUCN',
  'orgao gestor': 'Órgão gestor',
  'órgão gestor': 'Órgão gestor',
  espessura: 'Espessura média',
  largura: 'Largura',
  calibre: 'Calibre',
  servico: 'Em serviço',
  'serviço': 'Em serviço',
  arquitetura: 'Arquitetura',
  microarquitetura: 'Microarquitetura',
  nucleos: 'Núcleos',
  'núcleos': 'Núcleos',
  litografia: 'Litografia',
  soquete: 'Soquete',
  parametros: 'Parâmetros',
  'parâmetros': 'Parâmetros',
  modalidades: 'Modalidades',
  protocolo: 'Protocolo',
  'algoritmo consenso': 'Algoritmo de consenso',
  'fornecimento maximo': 'Fornecimento máximo',
  'fornecimento máximo': 'Fornecimento máximo',
  atuacao: 'Atuação / Locomoção',
  'atuação': 'Atuação / Locomoção',
  sensores: 'Sensores',
  peso: 'Peso',
  'estrutura dados': 'Estrutura de dados',
  'melhor caso': 'Melhor caso',
  'caso medio': 'Caso médio',
  'caso médio': 'Caso médio',
  'pior caso': 'Pior caso',
  'complexidade espacial': 'Complexidade espacial',
  'demografia leitura': 'Demografia',
  revista: 'Revista / Serialização',
  formato: 'Formato',
  roteirista: 'Roteirista',
  desenhista: 'Desenhista',
  edicoes: 'Edições',
  'edições': 'Edições',
  narrador: 'Narrador(a)',
  tema: 'Tema',
  dramaturgo: 'Dramaturgo(a)',
  teatro: 'Teatro de estreia',
  personagens: 'Personagens principais',
  letrista: 'Letrista',
  'baseado em': 'Baseado em',
  designer: 'Designer',
  dublador: 'Dublador(a) / Voz',
  habilidades: 'Habilidades',
  'nomenclatura iupac': 'Nomenclatura IUPAC',
  'formula molecular': 'Fórmula molecular',
  'fórmula molecular': 'Fórmula molecular',
  'massa molar': 'Massa molar',
  aparencia: 'Aparência',
  'aparência': 'Aparência',
  'ponto fusao': 'Ponto de fusão',
  'ponto fusão': 'Ponto de fusão',
  'ponto ebulicao': 'Ponto de ebulição',
  'ponto ebulição': 'Ponto de ebulição',
  solubilidade: 'Solubilidade',
  cas: 'Número CAS',
  'doenca alvo': 'Doença-alvo',
  'doença alvo': 'Doença-alvo',
  'tipo vacina': 'Tipo de vacina',
  eficacia: 'Eficácia',
  'eficácia': 'Eficácia',
  'esquema doses': 'Esquema de doses',
  armazenamento: 'Armazenamento',
  aprovacao: 'Aprovação / Ano',
  'aprovação': 'Aprovação / Ano',
  'grupo baltimore': 'Grupo de Baltimore',
  'familia viral': 'Família viral',
  'família viral': 'Família viral',
  genoma: 'Genoma',
  hospedeiros: 'Hospedeiros',
  transmissao: 'Transmissão',
  'transmissão': 'Transmissão',
  'doenca associada': 'Doença associada',
  'doença associada': 'Doença associada',
  'nome latim': 'Nome em latim',
  sistema: 'Sistema anatômico',
  vascularizacao: 'Vascularização',
  'vascularização': 'Vascularização',
  'drenagem venosa': 'Drenagem venosa',
  inervacao: 'Inervação',
  'inervação': 'Inervação',
  'terminologia anatomica': 'Terminologia Anatômica',
  porte: 'Porte',
  temperamento: 'Temperamento',
  registros: 'Registros felinos',
  'nome cientifico': 'Nome científico',
  'nome científico': 'Nome científico',
  floracao: 'Floração',
  'floração': 'Floração',
  'periodo orbital': 'Período orbital',
  'período orbital': 'Período orbital',
  excentricidade: 'Excentricidade',
  inclinacao: 'Inclinação orbital',
  'inclinação': 'Inclinação orbital',
  'espectro tipo': 'Classe espectral',
  designacao: 'Designação oficial',
  'designação': 'Designação oficial',
  perielio: 'Periélio',
  'periélio': 'Periélio',
  afelio: 'Afélio',
  'afélio': 'Afélio',
  'ultimo perielio': 'Último periélio',
  'último periélio': 'Último periélio',
  'proximo perielio': 'Próximo periélio',
  'próximo periélio': 'Próximo periélio',
  'regioes afetadas': 'Regiões afetadas',
  'regiões afetadas': 'Regiões afetadas',
  precipitacao: 'Precipitação',
  'precipitação': 'Precipitação',
  assinatura: 'Data de assinatura',
  vigencia: 'Vigência',
  'vigência': 'Vigência',
  signatarios: 'Signatários',
  'signatários': 'Signatários',
  ratificacao: 'Ratificação',
  'ratificação': 'Ratificação',
  depositario: 'Depositário',
  'depositário': 'Depositário',
  jurisdicao: 'Jurisdição',
  'jurisdição': 'Jurisdição',
  promulgacao: 'Promulgação',
  'promulgação': 'Promulgação',
  autores: 'Autores / Constituinte',
  emendas: 'Emendas',
  'sistema governo': 'Sistema de governo',
  antecessora: 'Antecessora',
  lideres: 'Líderes',
  'líderes': 'Líderes',
  'taxa basica': 'Taxa básica de juros',
  'taxa básica': 'Taxa básica de juros',
  federacao: 'Federação internacional',
  'federação': 'Federação internacional',
  origens: 'Origens',
  equipamento: 'Equipamento',
  olimpico: 'Status olímpico',
  'olímpico': 'Status olímpico',
  delegacoes: 'Delegações',
  'delegações': 'Delegações',
  atletas: 'Atletas',
  eventos: 'Eventos',
  encerramento: 'Encerramento',
  foco: 'Foco / Estilo',
  ancestralidade: 'Ancestralidade',
  descendentes: 'Descendentes',
  // Aliases aligned with toolbar snippets and common Wikipedia PT variants
  'nascimento data': 'Nascimento',
  'nascimento local': 'Local de nascimento',
  'falecimento data': 'Falecimento',
  'falecimento local': 'Local de falecimento',
  'lingua oficial': 'Idioma oficial',
  'area total': 'Área total',
  desenvolvedora: 'Desenvolvedora',
  plataformas: 'Plataformas',
  'obras principais': 'Obras principais',
  rfc: 'RFC / Padrão',
  iupac: 'Nomenclatura IUPAC',
  exibicao: 'Período de exibição',
  estilo: 'Estilo',
  doenca: 'Doença associada',
  'mapa legenda': 'Legenda do mapa',
  brasao: 'Brasão',
  mapa: 'Mapa',
};

const NORMALIZED_INFOBOX_LABEL_MAP: Record<string, string> = (() => {
  const merged: Record<string, string> = { ...INFOBOX_REGISTRY_LABELS };
  for (const [k, v] of Object.entries(INFOBOX_LABEL_MAP)) {
    merged[normalizeInfoboxKey(k)] = v;
  }
  return merged;
})();

function getInfoboxFieldLabel(rawKey: string): string {
  const norm = normalizeInfoboxKey(rawKey);
  if (NORMALIZED_INFOBOX_LABEL_MAP[norm]) {
    return NORMALIZED_INFOBOX_LABEL_MAP[norm];
  }
  const cleaned = rawKey.trim().replace(/_/g, ' ');
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : rawKey;
}

/**
 * Brace-depth-aware scanner matching {{Infobox ...}}, {{Infobox_...}},
 * {{Infobox_generico ...}}, and fallback {{Info/...}} blocks without truncating
 * on nested templates inside field values.
 */
function replaceInfoboxBlocks(
  input: string,
  renderFn: (innerContent: string) => string
): string {
  let out = '';
  let i = 0;

  while (i < input.length) {
    if (input[i] === '{' && input[i + 1] === '{') {
      let depth = 2;
      let j = i + 2;
      while (j < input.length && depth > 0) {
        if (input[j] === '{') depth++;
        else if (input[j] === '}') depth--;
        j++;
      }

      if (depth === 0) {
        const inner = input.slice(i + 2, j - 2);
        const trimmedStart = inner.trimStart();
        const infoboxMatch = trimmedStart.match(/^infobox(?:_generico|_genérico)?(?=$|[\s_:|])/i);
        const infoSlashMatch = trimmedStart.match(/^info\/[^\s|]+/i);

        if (infoboxMatch) {
          const rest = trimmedStart.slice(infoboxMatch[0].length);
          out += renderFn(rest);
          i = j;
          continue;
        }
        if (infoSlashMatch) {
          out += renderFn(trimmedStart);
          i = j;
          continue;
        }
      }
    }
    out += input[i];
    i++;
  }

  return out;
}

function linkifyBareUrls(html: string): string {
  // Split into HTML tags vs text nodes so we never touch URLs already inside href/src/<a> tags
  const tokens = html.split(/(<[^>]+>)/g);
  let insideAnchor = false;
  return tokens
    .map(tok => {
      if (tok.startsWith('<')) {
        if (/^<a\b/i.test(tok)) insideAnchor = true;
        else if (/^<\/a>/i.test(tok)) insideAnchor = false;
        return tok;
      }
      if (insideAnchor) return tok;
      return tok.replace(/(https?:\/\/[^\s<>"'()]+[^\s<>"'().,;:!?])/gi, match => {
        return `<a href="${match}" target="_blank" rel="noopener noreferrer" class="mw-external-link text-[#3366cc] dark:text-[#729fcf] hover:underline break-all inline-flex items-center gap-0.5"><span>${match}</span><span class="text-[10px] opacity-70">↗</span></a>`;
      });
    })
    .join('');
}

function formatInfoboxValue(
  value: string,
  existingPages: Set<string>,
  inlineCodeBlocks: string[] = [],
  nowikiBlocks: string[] = []
): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  // Pure URL
  if (/^https?:\/\/[^\s<>"]+$/i.test(trimmed)) {
    const safeUrl = escapeHtml(trimmed);
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="mw-external-link text-[#3366cc] dark:text-[#729fcf] hover:underline break-all inline-flex items-center justify-end gap-0.5"><span>${safeUrl}</span><span class="text-[10px] opacity-70">↗</span></a>`;
  }

  // Pure e-mail
  if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/i.test(trimmed)) {
    const safeEmail = escapeHtml(trimmed);
    return `<a href="mailto:${safeEmail}" class="text-[#3366cc] dark:text-[#729fcf] hover:underline break-all">${safeEmail}</a>`;
  }

  // Preserve safe <br> / <br/> and actual line breaks while escaping all raw HTML
  const BR_TOKEN = '@@WWG_INFOBOX_BR@@';
  const withBrTokens = trimmed.replace(/<br\s*\/?>/gi, BR_TOKEN).replace(/\r?\n/g, BR_TOKEN);

  // Escape &, <, >, " while preserving apostrophes so '''negrito''' and ''itálico'' work cleanly
  let safe = withBrTokens
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  // Restore inline wikitext formatting (wikilinks, bold, italic) safely on escaped text
  safe = parseInlineWikitext(safe, existingPages);

  // Linkify bare http(s) URLs that are mixed with prose
  safe = linkifyBareUrls(safe);

  // Restore inline code and nowiki blocks inside the protected infobox HTML
  inlineCodeBlocks.forEach((codeHtml, index) => {
    safe = safe.replaceAll(`__INLINE_CODE_${index}__`, codeHtml);
  });
  nowikiBlocks.forEach((literalHtml, index) => {
    safe = safe.replaceAll(`__NOWIKI_BLOCK_${index}__`, literalHtml);
  });

  // Convert line-break tokens back to safe <br />
  safe = safe.replaceAll(BR_TOKEN, '<br />');

  return safe;
}

function resolveInfoboxImage(rawValue: string): string {
  const cleaned = rawValue.replace(/^\[\[/, '').replace(/\]\]$/, '').split('|')[0].trim();
  if (!cleaned) return '';
  const mediaMatch = cleaned.match(/^(?:Ficheiro|File|Imagem|Image):(.*)$/i);
  if (mediaMatch) {
    const fileName = mediaMatch[1].trim().replace(/\s+/g, '_');
    const cached = getCachedFileUrl(fileName) || getCachedFileUrl(`Ficheiro:${fileName}`);
    if (cached) return sanitizeMediaUrl(cached);
    if (fileName.includes('image_19fe7a14')) return '/assets/aistudio/image_19fe7a14.png';
  }
  return sanitizeMediaUrl(cleaned);
}

type InfoboxRow =
  | { kind: 'field'; label: string; value: string }
  | { kind: 'section'; label: string };

const PRIMARY_IMAGE_KEYS = new Set([
  'logo',
  'logotipo',
  'imagem',
  'foto',
  'avatar',
  'bandeira',
  'capa',
  'poster',
  'escudo',
  'emblema',
  'insignia',
]);

const SECONDARY_IMAGE_KEYS = new Set(['brasao', 'mapa', 'imagem2', 'imagem 2']);

function parseInfobox(
  content: string,
  existingPages: Set<string> = new Set(),
  inlineCodeBlocks: string[] = [],
  nowikiBlocks: string[] = []
): string {
  // Separate header type (before first top-level pipe or newline) from parameters
  const firstPipeIdx = content.indexOf('|');
  const firstNewlineIdx = content.indexOf('\n');
  let headerEnd = content.length;
  if (firstPipeIdx >= 0 && firstNewlineIdx >= 0) {
    headerEnd = Math.min(firstPipeIdx, firstNewlineIdx);
  } else if (firstPipeIdx >= 0) {
    headerEnd = firstPipeIdx;
  } else if (firstNewlineIdx >= 0) {
    headerEnd = firstNewlineIdx;
  }

  const rawHeader = content.slice(0, headerEnd).trim();
  const paramsRaw = content.slice(headerEnd);
  const typeDef = resolveInfoboxType(rawHeader);
  const theme = typeDef?.theme || DEFAULT_INFOBOX_THEME;
  const isCircularImage = Boolean(typeDef?.isCircularImage);

  let title = typeDef?.defaultTitle || 'Informações';
  let subtitle = '';
  let lemaFallback = '';
  let imageSrc = '';
  let imageCaption = '';
  let secondaryImageSrc = '';
  let secondaryImageCaption = '';
  const rows: InfoboxRow[] = [];

  // Split parameters on top-level pipes so [[Página|Rótulo]] and nested {{...}} never break parsing
  const segments = splitTopLevel(paramsRaw, '|');
  for (const seg of segments) {
    const trimmed = seg.trim();
    if (!trimmed) continue;

    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) continue;

    const rawKey = trimmed.slice(0, eqIdx).trim();
    const rawValue = trimmed.slice(eqIdx + 1).trim();
    if (!rawKey || !rawValue) continue;

    const normKey = normalizeInfoboxKey(rawKey);

    if (normKey === 'nome' || normKey === 'titulo') {
      title = rawValue;
    } else if (normKey === 'subtitulo') {
      subtitle = rawValue;
    } else if (normKey === 'tipo infobox') {
      if (!subtitle) subtitle = rawValue;
    } else if (normKey === 'lema') {
      lemaFallback = rawValue;
      // Also include motto as a labeled field for countries/universities when subtitle is set separately
      if (typeDef?.id !== 'pais') {
        rows.push({ kind: 'field', label: getInfoboxFieldLabel(rawKey), value: rawValue });
      }
    } else if (PRIMARY_IMAGE_KEYS.has(normKey)) {
      const resolved = resolveInfoboxImage(rawValue);
      if (resolved) imageSrc = resolved;
    } else if (SECONDARY_IMAGE_KEYS.has(normKey)) {
      const resolved = resolveInfoboxImage(rawValue);
      if (resolved) {
        if (!imageSrc) imageSrc = resolved;
        else secondaryImageSrc = resolved;
      }
    } else if (normKey === 'legenda' || normKey === 'legenda imagem') {
      imageCaption = rawValue;
    } else if (normKey === 'legenda mapa' || normKey === 'legenda brasao' || normKey === 'mapa legenda') {
      secondaryImageCaption = rawValue;
    } else if (normKey === 'secao' || normKey === 'cabecalho' || normKey === 'header') {
      rows.push({ kind: 'section', label: rawValue });
    } else {
      rows.push({ kind: 'field', label: getInfoboxFieldLabel(rawKey), value: rawValue });
    }
  }

  if (!subtitle && lemaFallback) {
    subtitle = lemaFallback;
  }

  const badgeHtml = typeDef?.badgeLabel
    ? `<div class="mb-1 flex justify-center"><span class="inline-block px-1.5 py-0.5 rounded text-[9.5px] font-sans font-semibold uppercase tracking-wider ${theme.badgeClass}">${escapeHtml(typeDef.badgeLabel)}</span></div>`
    : '';

  const formattedSubtitle = subtitle
    ? formatInfoboxValue(subtitle, existingPages, inlineCodeBlocks, nowikiBlocks)
    : '';
  const formattedCaption = imageCaption
    ? formatInfoboxValue(imageCaption, existingPages, inlineCodeBlocks, nowikiBlocks)
    : '';
  const formattedSecondaryCaption = secondaryImageCaption
    ? formatInfoboxValue(secondaryImageCaption, existingPages, inlineCodeBlocks, nowikiBlocks)
    : '';

  const dataTypeAttr = typeDef ? ` data-infobox-type="${escapeHtml(typeDef.id)}"` : '';

  let html = `<aside class="infobox float-none md:float-right md:ml-6 mb-4 w-full md:w-80 rounded border border-[#a2a9b1] dark:border-gray-700 ${theme.accentBorder} bg-[#f8f9fa] dark:bg-gray-800 p-3 shadow-xs text-xs"${dataTypeAttr} aria-label="${escapeHtml(title)}">`;
  html += `<div class="${theme.headerBg} ${theme.headerBorder} ${theme.headerText} p-2 font-serif font-bold text-center text-sm rounded-t mb-2">${badgeHtml}<div class="leading-snug">${escapeHtml(title)}</div>${formattedSubtitle ? `<div class="text-[11px] font-sans font-normal opacity-80 mt-0.5 leading-snug">${formattedSubtitle}</div>` : ''}</div>`;

  if (imageSrc) {
    html += `<div class="my-2 p-2 bg-white dark:bg-black/60 rounded border border-gray-200 dark:border-gray-700 flex flex-col items-center"><img src="${escapeHtml(imageSrc)}" alt="${escapeHtml(title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="${isCircularImage ? 'w-24 h-24 rounded-full object-cover border border-gray-200 dark:border-gray-700' : 'max-h-36 max-w-full object-contain rounded-xs'}" />${formattedCaption ? `<div class="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5 text-center leading-snug">${formattedCaption}</div>` : ''}</div>`;
  }

  if (secondaryImageSrc) {
    html += `<div class="my-2 p-2 bg-white dark:bg-black/60 rounded border border-gray-200 dark:border-gray-700 flex flex-col items-center"><img src="${escapeHtml(secondaryImageSrc)}" alt="${escapeHtml(title)} — imagem complementar" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="max-h-28 max-w-full object-contain rounded-xs" />${formattedSecondaryCaption ? `<div class="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5 text-center leading-snug">${formattedSecondaryCaption}</div>` : ''}</div>`;
  }

  if (rows.length > 0) {
    html += `<div class="divide-y divide-gray-200 dark:divide-gray-700">`;
    for (const row of rows) {
      if (row.kind === 'section') {
        html += `<div class="py-1 px-1.5 mt-1 text-[10.5px] font-sans font-bold uppercase tracking-wider text-center rounded ${theme.headerBg} ${theme.headerText}">${escapeHtml(row.label)}</div>`;
      } else {
        html += `<div class="py-1.5 flex justify-between gap-2"><span class="font-semibold text-gray-600 dark:text-gray-400 w-2/5 break-words leading-snug">${escapeHtml(row.label)}</span><span class="text-gray-900 dark:text-gray-100 w-3/5 text-right break-words leading-snug">${formatInfoboxValue(row.value, existingPages, inlineCodeBlocks, nowikiBlocks)}</span></div>`;
      }
    }
    html += `</div>`;
  }

  html += `</aside>`;
  return html;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function slugify(text: string): string {
  return text
    .trim()
    .replace(/[\s/]+/g, '_')
    .replace(/[^\w\u00C0-\u024F_:.()-]/g, '');
}
