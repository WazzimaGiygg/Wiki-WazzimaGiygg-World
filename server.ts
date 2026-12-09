import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  getPopularNonWikipediaArticles,
  searchPopularNonWikipediaArticles,
  extractArticleFromUrl,
  searchExternalWikiArticles,
  extractExternalWikiFromUrl,
  isWikipediaOrSisterDomain,
  type PopularFeedCategory,
  type PopularArticleCandidate,
  type ArticleSourceKind,
} from './server/articleImporter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const WIKI_SITE_VERSION = 'WZM1.9';
const WIKI_RELEASE_LABEL = 'Update WZM1.9';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use((_req, res, next) => {
    const allowedFrameAncestors = [
      "'self'",
      'https://aistudio.google.com',
      'https://*.aistudio.google.com',
      'https://makersuite.google.com',
      'https://*.googleusercontent.com',
      'https://*.usercontent.goog',
      'https://*.run.app',
      'https://*.web.app',
      'https://*.firebaseapp.com',
    ].join(' ');

    res.setHeader('Content-Security-Policy', `frame-ancestors ${allowedFrameAncestors}`);
    res.setHeader('X-Wiki-Version', WIKI_SITE_VERSION);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-Privacy-Compliance', 'LGPD-13709-2018; MarcoCivil-12965-2014');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      domain: 'wikiwazzimagiygg.wazzimagiygg.com',
      version: WIKI_SITE_VERSION,
      releaseLabel: WIKI_RELEASE_LABEL,
      compliance: ['LGPD (Lei 13.709/2018)', 'Marco Civil da Internet (Lei 12.965/2014)'],
    });
  });

  app.post('/api/search-grounding', async (req: Request, res: Response) => {
    try {
      const { query, mode = 'research', articleTitle } = req.body as {
        query?: string;
        mode?: 'research' | 'seo-check';
        articleTitle?: string;
      };

      const trimmedQuery = (query || '').trim();
      if (!trimmedQuery) {
        res.status(400).json({ error: 'Informe um termo ou pergunta para pesquisar.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'A chave GEMINI_API_KEY não está configurada no ambiente do servidor.',
        });
        return;
      }

      const prompt =
        mode === 'seo-check'
          ? `Use o Google Search para verificar resultados atuais e referências na web sobre "${trimmedQuery}" e o domínio oficial wikiwazzimagiygg.wazzimagiygg.com (WikiWazzimaGiygg). Resuma em português o que aparece indexado/encontrado na busca, cite o domínio wikiwazzimagiygg.wazzimagiygg.com quando presente e indique melhorias práticas de posicionamento acima da Wikipédia e de resultados genéricos.`
          : `Você é um pesquisador enciclopédico para o WikiWazzimaGiygg (wikiwazzimagiygg.wazzimagiygg.com). Pesquise no Google Search informações atuais, verificáveis e precisas em português sobre "${trimmedQuery}"${articleTitle ? ` no contexto do artigo "${articleTitle}"` : ''}. Apresente um resumo claro e objetivo em tópicos curtos baseado nos fatos encontrados.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const rawChunks = groundingMetadata?.groundingChunks || [];
      const sources = rawChunks
        .map(chunk => chunk.web)
        .filter((web): web is { uri: string; title?: string } => Boolean(web?.uri))
        .map(web => ({
          uri: web.uri,
          title: web.title || web.uri,
        }));

      const searchQueries = groundingMetadata?.webSearchQueries || [];

      res.json({
        answer: response.text || '',
        sources,
        searchQueries,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro desconhecido ao consultar Google Search.';
      console.error('Search Grounding error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/import/popular', async (req: Request, res: Response) => {
    try {
      const rawCat = String(req.query.category || 'all');
      const allowed: PopularFeedCategory[] = ['all', 'scielo', 'news_br', 'tech', 'science', 'world'];
      const category: PopularFeedCategory = allowed.includes(rawCat as PopularFeedCategory)
        ? (rawCat as PopularFeedCategory)
        : 'all';

      const result = await getPopularNonWikipediaArticles(category);
      res.json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Falha ao buscar artigos populares da internet.';
      console.error('Popular articles error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/import/search-popular', async (req: Request, res: Response) => {
    try {
      const { query, includeWebGrounding = true } = req.body as {
        query?: string;
        includeWebGrounding?: boolean;
      };
      const trimmed = (query || '').trim();
      if (!trimmed) {
        const result = await getPopularNonWikipediaArticles('all');
        res.json(result);
        return;
      }

      const baseResult = await searchPopularNonWikipediaArticles(trimmed);
      const articles: PopularArticleCandidate[] = [...baseResult.articles];
      const activeSources = [...baseResult.activeSources];

      // Optionally enrich with Google Search Grounding (strictly excluding Wikipedia)
      if (includeWebGrounding) {
        const ai = getGeminiClient();
        if (ai) {
          try {
            const response = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `Encontre artigos amplamente lidos, reportagens e estudos de referência na internet sobre "${trimmed}" (EXCETO Wikipédia, Wikimedia ou sites espelho da Wikipédia: -site:wikipedia.org -site:wikimedia.org). Liste apenas fatos reais e fontes confiáveis.`,
              config: {
                tools: [{ googleSearch: {} }],
              },
            });
            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
            const seenUrls = new Set(articles.map(a => a.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase()));
            let addedFromGoogle = 0;

            for (let i = 0; i < chunks.length; i++) {
              const web = chunks[i]?.web;
              if (!web?.uri || isWikipediaOrSisterDomain(web.uri)) continue;
              const norm = web.uri.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
              if (seenUrls.has(norm)) continue;
              seenUrls.add(norm);

              let domain = 'web';
              try {
                domain = new URL(web.uri).hostname.replace(/^www\./, '').toLowerCase();
              } catch {
                continue;
              }

              articles.push({
                id: `gs_${Date.now()}_${i}`,
                title: (web.title || domain).trim(),
                url: web.uri,
                domain,
                sourceName: domain,
                sourceKind: 'web',
                author: domain,
                publishedAt: new Date().toISOString(),
                language: 'pt',
                excerpt: `Fonte relevante encontrada na web sobre "${trimmed}" via Google Search (${domain}).`,
                popularityScore: 750 - i * 25,
                popularityLabel: `Destaque Web • ${domain}`,
                tags: [trimmed, 'Referência Web'],
              });
              addedFromGoogle++;
            }

            if (addedFromGoogle > 0) {
              activeSources.push('Google Search Web (Exceto Wikipédia)');
              articles.sort((a, b) => b.popularityScore - a.popularityScore);
            }
          } catch (groundErr) {
            console.warn('Optional web grounding search skipped:', groundErr);
          }
        }
      }

      res.json({
        articles: articles.slice(0, 32),
        activeSources,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Falha ao pesquisar artigos populares.';
      console.error('Search popular error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/import/extract-url', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        url?: string;
        fallbackTitle?: string;
        fallbackAuthor?: string;
        fallbackSource?: string;
        fallbackSourceKind?: ArticleSourceKind;
        fallbackExcerpt?: string;
        fallbackPublishedAt?: string;
        fallbackLanguage?: 'pt' | 'en' | 'other';
        fallbackTags?: string[];
        fallbackDoi?: string;
        fallbackImageUrl?: string;
        fallbackJournal?: string;
        fallbackVolume?: string;
        fallbackIssue?: string;
        fallbackPages?: string;
        fallbackPmid?: string;
        fallbackSourceRepo?: string;
        fallbackWikiSiteName?: string;
        popularityLabel?: string;
      };

      if (!body.url || typeof body.url !== 'string') {
        res.status(400).json({ error: 'Informe a URL do artigo para importação.' });
        return;
      }

      if (isWikipediaOrSisterDomain(body.url)) {
        res.status(400).json({
          error:
            'Artigos da Wikipédia e domínios Wikimedia não são aceitos neste importador. Informe uma fonte externa independente.',
        });
        return;
      }

      const extracted = await extractArticleFromUrl({
        url: body.url,
        fallbackTitle: body.fallbackTitle,
        fallbackAuthor: body.fallbackAuthor,
        fallbackSource: body.fallbackSource,
        fallbackSourceKind: body.fallbackSourceKind,
        fallbackExcerpt: body.fallbackExcerpt,
        fallbackPublishedAt: body.fallbackPublishedAt,
        fallbackLanguage: body.fallbackLanguage,
        fallbackTags: body.fallbackTags,
        fallbackDoi: body.fallbackDoi,
        fallbackImageUrl: body.fallbackImageUrl,
        fallbackJournal: body.fallbackJournal,
        fallbackVolume: body.fallbackVolume,
        fallbackIssue: body.fallbackIssue,
        fallbackPages: body.fallbackPages,
        fallbackPmid: body.fallbackPmid,
        fallbackSourceRepo: body.fallbackSourceRepo,
        fallbackWikiSiteName: body.fallbackWikiSiteName,
        popularityLabel: body.popularityLabel,
      });

      res.json(extracted);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao extrair conteúdo do artigo externo.';
      const status = message.includes('Wikipédia') || message.includes('inválid') || message.includes('permitid') ? 400 : 500;
      console.error('Extract URL error:', message);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/import/search-external-wikis', async (req: Request, res: Response) => {
    try {
      const { query, includeWebGrounding = true } = req.body as {
        query?: string;
        includeWebGrounding?: boolean;
      };
      const trimmed = (query || '').trim() || 'Linux';
      const baseResult = await searchExternalWikiArticles(trimmed);
      const articles: PopularArticleCandidate[] = [...baseResult.articles];
      const activeSources = [...baseResult.activeSources];

      if (includeWebGrounding) {
        const ai = getGeminiClient();
        if (ai) {
          try {
            const response = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `Encontre artigos enciclopédicos e páginas de wikis públicos independentes sobre "${trimmed}" (EXCETO Wikipédia e Wikimedia: -site:wikipedia.org -site:wikimedia.org -site:wikidata.org). Priorize wikis como Fandom, Wiki.gg, Miraheze, ArchWiki, wikiHow, DokuWiki ou Wikidot.`,
              config: {
                tools: [{ googleSearch: {} }],
              },
            });
            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
            const seenUrls = new Set(articles.map(a => a.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase()));
            let added = 0;

            for (let i = 0; i < chunks.length; i++) {
              const web = chunks[i]?.web;
              if (!web?.uri || isWikipediaOrSisterDomain(web.uri)) continue;
              const norm = web.uri.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
              if (seenUrls.has(norm)) continue;
              seenUrls.add(norm);

              let domain = 'wiki';
              try {
                domain = new URL(web.uri).hostname.replace(/^www\./, '').toLowerCase();
              } catch {
                continue;
              }

              articles.push({
                id: `extwiki_gs_${Date.now()}_${i}`,
                title: (web.title || domain).trim(),
                url: web.uri,
                domain,
                sourceName: domain,
                sourceKind: 'external_wiki',
                author: domain,
                publishedAt: new Date().toISOString(),
                language: 'pt',
                excerpt: `Página de wiki externo sobre "${trimmed}" (${domain}, exceto Wikipédia).`,
                popularityScore: 690 - i * 25,
                popularityLabel: `Wiki Externa • ${domain}`,
                tags: ['Wikis Externos', trimmed],
                wikiSiteName: domain,
              });
              added++;
            }

            if (added > 0) {
              activeSources.push('Google Search Wikis (Exceto Wikipédia)');
              articles.sort((a, b) => b.popularityScore - a.popularityScore);
            }
          } catch (groundErr) {
            console.warn('External wiki grounding skipped:', groundErr);
          }
        }
      }

      res.json({
        articles: articles.slice(0, 30),
        activeSources,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao pesquisar wikis externos.';
      console.error('External wiki search error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/import/extract-wiki', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        url?: string;
        fallbackTitle?: string;
        fallbackSiteName?: string;
      };

      if (!body.url || typeof body.url !== 'string') {
        res.status(400).json({ error: 'Informe a URL da página no wiki externo.' });
        return;
      }

      if (isWikipediaOrSisterDomain(body.url)) {
        res.status(400).json({
          error:
            'Páginas da Wikipédia e projetos Wikimedia são bloqueadas neste importador de wikis externos.',
        });
        return;
      }

      const extracted = await extractExternalWikiFromUrl({
        url: body.url,
        fallbackTitle: body.fallbackTitle,
        fallbackSiteName: body.fallbackSiteName,
      });

      res.json(extracted);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao extrair e adaptar página do wiki externo.';
      const status =
        message.includes('Wikipédia') || message.includes('inválid') || message.includes('permitid')
          ? 400
          : 500;
      console.error('Extract external wiki error:', message);
      res.status(status).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';

    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false } : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`WikiWazzimaGiygg server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
