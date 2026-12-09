/**
 * Padronizador de Markdown/Wikitexto (WC5.07.LY.00) e Adaptador de Wikis Externos (WC5.07.PA.00)
 * Garante que qualquer conteúdo ou update importado fique 100% compatível com a sintaxe nativa do Wiki.
 */

export function sanitizeTemplateValue(raw: string): string {
  return String(raw ?? '')
    .replace(/\|/g, '—')
    .replace(/\{\{/g, '(')
    .replace(/\}\}/g, ')')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function stripOuterQuotes(s: string): string {
  return s.replace(/^["'“”]+|["'“”]+$/g, '').trim();
}

function convertInlineMarkdownToWikitext(line: string): string {
  if (!line) return '';
  return line
    // Markdown images -> external labeled link or caption
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g, (_m, alt, url) => `[${url.trim()} ${alt.trim() || 'Imagem externa'}]`)
    // Markdown external links -> MediaWiki [url label]
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, label, url) => `[${url.trim()} ${label.trim()}]`)
    // Markdown relative links -> MediaWiki [[Target|Label]]
    .replace(/\[([^\]]+)\]\(([^)\s#][^)]*)\)/g, (_m, label, target) => `[[${target.trim().replace(/\.md$/i, '')}|${label.trim()}]]`)
    // Bold + italic ***text*** -> '''''text'''''
    .replace(/\*\*\*([^*]+)\*\*\*/g, "'''''$1'''''")
    // Bold **text** or __text__ -> '''text'''
    .replace(/\*\*([^*]+)\*\*/g, "'''$1'''")
    .replace(/__([^_]+)__/g, "'''$1'''")
    // Italic *text* -> ''text'' (avoid matching wikitext bullets/italics)
    .replace(/(^|[^*'])\*([^*\n]+)\*(?!\*)/g, "$1''$2''")
    // Inline code `code` -> <code>code</code>
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    // Common inline HTML tags -> wikitext
    .replace(/<(?:b|strong)>([\s\S]*?)<\/(?:b|strong)>/gi, "'''$1'''")
    .replace(/<(?:i|em)>([\s\S]*?)<\/(?:i|em)>/gi, "''$1''");
}

/**
 * Converte texto misto (Markdown GFM, HTML simples ou Wikitexto parcial) para Wikitexto nativo padronizado.
 */
export function normalizeTextToWikiMarkdown(rawInput: string): string {
  if (!rawInput || !rawInput.trim()) return '';

  // Protect existing <syntaxhighlight> and <pre> blocks before line transformations
  const protectedBlocks: string[] = [];
  const textWithPlaceholders = rawInput
    .replace(/\r\n/g, '\n')
    .replace(/<syntaxhighlight\b[^>]*>[\s\S]*?<\/syntaxhighlight>/gi, match => {
      const token = `__WIKI_CODE_BLOCK_${protectedBlocks.length}__`;
      protectedBlocks.push(match);
      return token;
    })
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, match => {
      const token = `__WIKI_CODE_BLOCK_${protectedBlocks.length}__`;
      protectedBlocks.push(match);
      return token;
    });

  // Convert standalone HTML heading/paragraph blocks if present outside wikitext
  const preNormalized = textWithPlaceholders
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n= $1 =\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n== $1 ==\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n=== $1 ===\n')
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n==== $1 ====\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner) => `\n{{Citação|${sanitizeTemplateValue(inner)}}}\n`);

  const lines = preNormalized.split('\n');
  const out: string[] = [];
  let inCodeBlock = false;
  let codeLang = 'text';
  let codeLines: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks ```lang ... ```
    const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = fenceMatch[1] || 'text';
        codeLines = [];
      } else {
        out.push(`<syntaxhighlight lang="${codeLang}">\n${codeLines.join('\n')}\n</syntaxhighlight>`);
        inCodeBlock = false;
        codeLines = [];
      }
      i++;
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      i++;
      continue;
    }

    // Protected block tokens pass through unchanged
    if (/^__WIKI_CODE_BLOCK_\d+__$/.test(line.trim())) {
      out.push(line.trim());
      i++;
      continue;
    }

    // Keep native {{Infobox ...}} blocks intact without breaking template syntax
    if (line.trim().startsWith('{{Infobox') || line.trim().startsWith('{{Info/')) {
      const boxLines = [line];
      let depth = (line.match(/\{\{/g) || []).length - (line.match(/\}\}/g) || []).length;
      i++;
      while (i < lines.length && depth > 0) {
        const cur = lines[i];
        boxLines.push(cur);
        depth += (cur.match(/\{\{/g) || []).length - (cur.match(/\}\}/g) || []).length;
        i++;
      }
      out.push(boxLines.join('\n'));
      continue;
    }

    // Keep native wikitables intact
    if (line.trim().startsWith('{|')) {
      const tableLines = [line];
      i++;
      while (i < lines.length) {
        tableLines.push(lines[i]);
        if (lines[i].trim().startsWith('|}')) {
          i++;
          break;
        }
        i++;
      }
      out.push(tableLines.join('\n'));
      continue;
    }

    // Markdown table block -> Wiki table
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const splitMdCells = (raw: string) =>
        raw
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(c => convertInlineMarkdownToWikitext(c.trim()));

      const mdHeaders = splitMdCells(line);
      i += 2;
      const mdRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        mdRows.push(splitMdCells(lines[i]));
        i++;
      }

      out.push(
        [
          '{| class="wikitable" style="width:100%;"',
          `! ${mdHeaders.join(' !! ')}`,
          ...mdRows.map(r => `|-\n| ${r.join(' || ')}`),
          '|}',
        ].join('\n')
      );
      continue;
    }

    // Markdown headings -> MediaWiki headings (avoid colliding with # ordered wikitext lists: require whitespace after #)
    const mdHeading = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (mdHeading) {
      const level = Math.min(6, Math.max(2, mdHeading[1].length + 1));
      const eq = '='.repeat(level);
      out.push(`${eq} ${convertInlineMarkdownToWikitext(mdHeading[2])} ${eq}`);
      i++;
      continue;
    }

    // Horizontal rules
    if (/^[-*_]{3,}\s*$/.test(line.trim())) {
      out.push('----');
      i++;
      continue;
    }

    // Blockquotes -> {{Citação|...}}
    if (line.trim().startsWith('> ')) {
      const quoteLines = [line.trim().slice(2).trim()];
      i++;
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i++;
      }
      out.push(`{{Citação|${sanitizeTemplateValue(stripOuterQuotes(quoteLines.join(' ')))}}}`);
      continue;
    }

    // Unordered Markdown lists `- item` or `+ item` -> `* item`
    const ulMatch = line.match(/^(\s*)[-+]\s+(.+)$/);
    if (ulMatch) {
      const depth = Math.min(3, Math.floor(ulMatch[1].length / 2) + 1);
      out.push(`${'*'.repeat(depth)} ${convertInlineMarkdownToWikitext(ulMatch[2])}`);
      i++;
      continue;
    }

    // Ordered Markdown lists `1. item` -> `# item`
    const olMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);
    if (olMatch) {
      const depth = Math.min(3, Math.floor(olMatch[1].length / 2) + 1);
      out.push(`${'#'.repeat(depth)} ${convertInlineMarkdownToWikitext(olMatch[2])}`);
      i++;
      continue;
    }

    // Already native MediaWiki heading/list/template/ref lines still get safe inline MD cleanup where appropriate
    if (/^\s*(==+|\[\[Categoria:|<references|\{\{Citar)/i.test(line)) {
      out.push(line);
      i++;
      continue;
    }

    out.push(convertInlineMarkdownToWikitext(line));
    i++;
  }

  if (inCodeBlock && codeLines.length > 0) {
    out.push(`<syntaxhighlight lang="${codeLang}">\n${codeLines.join('\n')}\n</syntaxhighlight>`);
  }

  let result = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  protectedBlocks.forEach((orig, idx) => {
    result = result.replace(`__WIKI_CODE_BLOCK_${idx}__`, orig);
  });
  return result;
}

/**
 * Normaliza e adapta Wikitexto bruto de wikis externos (exceto Wikipédia) para a sintaxe do WikiWazzimaGiygg (WC5.07.PA.00 + WC5.07.LY.00).
 */
export function adaptExternalWikiWikitextToLocalWiki(
  rawWikitext: string,
  options: {
    title: string;
    wikiSiteName: string;
    sourceUrl: string;
    domain: string;
    author?: string;
    publishedAt?: string;
    extraCategories?: string[];
  }
): { adaptedBody: string; extractedCategories: string[] } {
  const categories = new Set<string>(options.extraCategories || []);

  let text = rawWikitext.replace(/\r\n/g, '\n');

  // Remove MediaWiki behavior switches and Wikipedia-specific metadata tags
  text = text
    .replace(/__(?:TOC|NOTOC|FORCETOC|NOEDITSECTION|NEWSECTIONLINK|NONEWSECTIONLINK|NOGALLERY|HIDDENCAT)__/gi, '')
    .replace(/\{\{\s*(?:DEFAULTSORT|ORDENAR|Short description|Displaytitle)[^}]*\}\}\n?/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  // Extract [[Category:...]] / [[Categoria:...]] and strip inline duplicates so they go at the bottom
  text = text.replace(/\[\[(?:Category|Categoria):([^\]|]+)(?:\|[^\]]*)?\]\]/gi, (_m, cat) => {
    const clean = cat.replace(/[#<>[\]|{}]/g, '').trim();
    if (clean && clean.length <= 60) {
      categories.add(clean);
    }
    return '';
  });

  // Normalize [[File:...]] / [[Image:...]] / [[Arquivo:...]] captions gracefully
  text = text.replace(/\[\[(?:File|Image|Arquivo|Ficheiro):([^\]]+)\]\]/gi, (_m, inner) => {
    const parts = inner.split('|').map((p: string) => p.trim());
    const fileName = parts[0] || '';
    const captionParts = parts
      .slice(1)
      .filter(
        (p: string) =>
          !/^(?:thumb|thumbnail|frameless|frame|right|left|center|none|border|\d*x?\d+px|alt=.*|link=.*)$/i.test(p)
      );
    const caption = captionParts[captionParts.length - 1] || fileName.replace(/_/g, ' ');
    return `[[Ficheiro:${fileName.replace(/\s+/g, '_')}|thumb|${caption}]]`;
  });

  // Normalize external wiki templates {{reflist}} / {{Reflist}} / <references/> -> <references />
  text = text
    .replace(/\{\{\s*(?:Reflist|Referências|Notas)\s*(?:\|[^}]*)?\}\}/gi, '<references />')
    .replace(/<references\s*\/>/gi, '<references />');

  // Normalize common English cite templates -> Portuguese equivalents supported by WikiWazzimaGiygg
  text = text
    .replace(/\{\{\s*Cite\s+web\b/gi, '{{Citar web')
    .replace(/\{\{\s*Cite\s+news\b/gi, '{{Citar jornal')
    .replace(/\{\{\s*Cite\s+journal\b/gi, '{{Citar periódico')
    .replace(/\{\{\s*Cite\s+book\b/gi, '{{Citar livro')
    .replace(/\{\{\s*Cite\s+encyclopedia\b/gi, '{{Citar enciclopédia');

  // Flatten nested {{...}} inside Infobox templates so non-greedy Infobox parser stays intact
  text = text.replace(/\{\{\s*(Infobox[^}\n]*[\s\S]*?\n\}\})/gi, block => {
    const lines = block.split('\n');
    if (lines.length <= 2) return block;
    return lines
      .map((ln, idx) => {
        if (idx === 0 || idx === lines.length - 1) return ln;
        return ln.replace(/\{\{([^}]*)\}\}/g, '($1)');
      })
      .join('\n');
  });

  // Convert Markdown remnants (in case the external wiki uses Markdown like BookStack/GitHub Wiki)
  text = normalizeTextToWikiMarkdown(text);

  // Rewrite <ref> without closing or clean redundant blank lines
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return {
    adaptedBody: text,
    extractedCategories: Array.from(categories),
  };
}
