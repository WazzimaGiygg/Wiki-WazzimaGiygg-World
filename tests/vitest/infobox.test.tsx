import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  buildInfoboxWikitext,
  INFOBOX_CATEGORIES,
  INFOBOX_TYPES,
  resolveInfoboxType,
} from '../../src/core/infoboxTypes';
import { parseWikitext } from '../../src/core/parser';
import { InfoboxBuilderModal } from '../../src/components/editor/InfoboxBuilderModal';

describe('Catálogo unificado de tipos de infobox', () => {
  it('contém um conjunto amplo de tipos únicos distribuídos em todas as categorias', () => {
    expect(INFOBOX_TYPES.length).toBeGreaterThanOrEqual(40);

    const ids = new Set<string>();
    const categoryIds = new Set(INFOBOX_CATEGORIES.map(c => c.id));

    for (const def of INFOBOX_TYPES) {
      expect(ids.has(def.id), `ID duplicado: ${def.id}`).toBe(false);
      ids.add(def.id);
      expect(categoryIds.has(def.category), `Categoria inválida em ${def.id}`).toBe(true);
      expect(def.fields.length, `Tipo sem campos: ${def.id}`).toBeGreaterThanOrEqual(5);
      expect(Object.keys(def.exampleValues).length, `Tipo sem exemplos: ${def.id}`).toBeGreaterThanOrEqual(3);
      expect(resolveInfoboxType(def.infoboxName)?.id).toBe(def.id);
      if (def.infoTemplateName) {
        expect(resolveInfoboxType(def.infoTemplateName)?.id).toBe(def.id);
      }
    }
  });

  it('faz round-trip válido de todos os tipos gerados em parseWikitext (Infobox e Info/*)', () => {
    for (const def of INFOBOX_TYPES) {
      const wikitext = buildInfoboxWikitext(def, def.exampleValues, { syntax: 'infobox' });
      const parsed = parseWikitext(wikitext, new Set());
      expect(parsed.html).toContain(`<aside class="infobox`);
      expect(parsed.html).toContain(`data-infobox-type="${def.id}"`);
      expect(parsed.html).toContain(def.badgeLabel.replace(/&/g, '&amp;'));

      if (def.infoTemplateName) {
        const infoWikitext = buildInfoboxWikitext(def, def.exampleValues, { syntax: 'info' });
        const infoParsed = parseWikitext(infoWikitext, new Set());
        expect(infoParsed.html).toContain(`<aside class="infobox`);
        expect(infoParsed.html).toContain(`data-infobox-type="${def.id}"`);
      }
    }
  });
});

describe('Parser de Infobox — correções e recursos', () => {
  it('suporta sintaxe em linha única e não trunca pipes em wikilinks', () => {
    const html = parseWikitext(
      '{{Infobox país | nome = Brasil | capital = [[Brasília|Capital Federal]] | moeda = Real (BRL) }}',
      new Set(['Brasília'])
    ).html;

    expect(html).toContain('data-infobox-type="pais"');
    expect(html).toContain('Brasil');
    expect(html).toContain('Capital Federal');
    expect(html).toContain('Real (BRL)');
    expect(html).toContain('Capital');
    expect(html).toContain('Moeda');
  });

  it('corrige {{Infobox_tipo}} com sublinhado sem gerar link vermelho de predefinição', () => {
    const html = parseWikitext(
      '{{Infobox_biografia\n| nome = Ada Lovelace\n| nascimento = 1815\n}}',
      new Set()
    ).html;

    expect(html).not.toContain('Predefinição:Infobox_biografia');
    expect(html).toContain('data-infobox-type="biografia"');
    expect(html).toContain('Ada Lovelace');
  });

  it('oferece fallback integrado para {{Info/...}} mesmo sem cache de predefinição', () => {
    const html = parseWikitext(
      '{{Info/Software|nome=WikiTest|versao_estavel=2.0|licenca=MIT|site=https://example.com}}',
      new Set()
    ).html;

    expect(html).not.toContain('Predefinição:Info/Software');
    expect(html).toContain('data-infobox-type="software"');
    expect(html).toContain('Versão estável');
    expect(html).toContain('Licença');
    expect(html).toContain('href="https://example.com"');
  });

  it('não trunca o infobox quando há predefinições aninhadas em valores', () => {
    const html = parseWikitext(
      '{{Infobox software\n| nome = {{PAGENAME}}\n| linguagem = {{lc:TypeScript}}\n| licença = MIT\n}}',
      new Set(),
      { pageTitle: 'MeuProjeto' }
    ).html;

    expect(html).toContain('MeuProjeto');
    expect(html).toContain('typescript');
    expect(html).toContain('MIT');
    expect(html).toContain('</aside>');
  });

  it('elimina falso positivo de usuário quando o texto de outro infobox contém "user"', () => {
    const html = parseWikitext(
      '{{Infobox software\n| nome = HelperCLI\n| descrição = A user management tool\n| e-mail = dev@example.com\n}}',
      new Set()
    ).html;

    expect(html).toContain('data-infobox-type="software"');
    expect(html).not.toContain('data-infobox-type="user"');
    expect(html).not.toContain('rounded-full object-cover');
    expect(html).toContain('href="mailto:dev@example.com"');
  });

  it('normaliza rótulos com ou sem acentos/hífens/sublinhados e aliases do editor', () => {
    const html = parseWikitext(
      '{{Infobox biografia\n| nome = Pessoa\n| nascimento_data = 1990\n| nascimento_local = Recife\n| obras_principais = Obra X\n| lingua_oficial = Português\n}}',
      new Set()
    ).html;

    expect(html).toContain('Nascimento');
    expect(html).toContain('Local de nascimento');
    expect(html).toContain('Obras principais');
    expect(html).toContain('Idioma oficial');
  });

  it('formata negrito, itálico, código inline, <br/>, seções, imagem secundária e sanitiza XSS', () => {
    const html = parseWikitext(
      `{{Infobox país
| nome = República Exemplo
| subtítulo = ''Lema em itálico''
| bandeira = https://example.com/bandeira.png
| brasão = https://example.com/brasao.png
| legenda_brasão = Brasão oficial
| seção = Dados Gerais
| observação = '''Importante'''<br/>Código: \`ISO-EX\` <script>alert(1)</script>
}}`,
      new Set()
    ).html;

    expect(html).toContain('<em>Lema em itálico</em>');
    expect(html).toContain('src="https://example.com/bandeira.png"');
    expect(html).toContain('src="https://example.com/brasao.png"');
    expect(html).toContain('Brasão oficial');
    expect(html).toContain('Dados Gerais');
    expect(html).toContain('<strong>Importante</strong>');
    expect(html).toContain('<br />');
    expect(html).toContain('ISO-EX');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});

describe('InfoboxBuilderModal', () => {
  it('permite buscar um novo tipo, preencher exemplo, adicionar campo personalizado e inserir wikitexto', () => {
    const onInsert = vi.fn();
    const onClose = vi.fn();

    render(
      <InfoboxBuilderModal
        isOpen={true}
        onClose={onClose}
        onInsert={onInsert}
        onNavigateToHelp={vi.fn()}
        isUserNamespacePage={false}
        pageTitle="Página Teste"
        currentUser={{
          isAnonymous: false,
          username: 'EditorTeste',
          email: 'editor@example.com',
          uid: 'uid_123',
        }}
        existingPages={new Set()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Mais Tipos/i }));
    fireEvent.change(screen.getByLabelText(/Buscar tipo de infobox/i), {
      target: { value: 'pais' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^País/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preencher exemplo/i }));

    fireEvent.click(screen.getByRole('button', { name: /Adicionar campo/i }));
    fireEvent.change(screen.getByLabelText(/Nome do campo personalizado 1/i), {
      target: { value: 'idh' },
    });
    fireEvent.change(screen.getByLabelText(/Valor do campo personalizado 1/i), {
      target: { value: '0,760' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Inserir Infobox no Artigo/i }));

    expect(onInsert).toHaveBeenCalledTimes(1);
    const inserted = onInsert.mock.calls[0][0] as string;
    expect(inserted).toContain('{{Infobox país');
    expect(inserted).toContain('| nome = Brasil');
    expect(inserted).toContain('| capital = Brasília');
    expect(inserted).toContain('| idh = 0,760');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
