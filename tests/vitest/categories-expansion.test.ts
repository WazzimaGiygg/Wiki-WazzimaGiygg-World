import { describe, it, expect } from 'vitest';
import {
  ADMIN_RESTRICTED_CATEGORY_ROOT,
  DEFAULT_CATEGORY_DEFINITIONS,
  WIKI_DEFAULT_CATEGORY_PAGES,
  isAdminOnlyCategory,
} from '../../src/core/defaultCategories';
import { JSON_IMAGE_CATEGORY_PRESETS } from '../../src/utils/paintProject';
import { normalizeCategoryKey } from '../../src/utils/categoryUtils';

describe('Expansão de categorias e subcategorias (públicas e administrativas)', () => {
  it('mantém nomes e revIds 100% únicos (incluindo normalização sem acentos)', () => {
    const names = new Set<string>();
    const normalized = new Set<string>();
    const revIds = new Set<string>();

    const dupNames: string[] = [];
    const dupRevs: string[] = [];

    for (const def of DEFAULT_CATEGORY_DEFINITIONS) {
      const key = normalizeCategoryKey(def.name);
      if (names.has(def.name) || normalized.has(key)) {
        dupNames.push(def.name);
      }
      names.add(def.name);
      normalized.add(key);

      if (revIds.has(def.revId)) {
        dupRevs.push(def.revId);
      }
      revIds.add(def.revId);
    }

    expect(dupNames).toEqual([]);
    expect(dupRevs).toEqual([]);
    expect(DEFAULT_CATEGORY_DEFINITIONS.length).toBeGreaterThanOrEqual(1050);
    expect(Object.keys(WIKI_DEFAULT_CATEGORY_PAGES).length).toBe(
      DEFAULT_CATEGORY_DEFINITIONS.length
    );
  });

  it('mantém todas as referências de parentCategories válidas e sem ciclos óbvios', () => {
    const knownNames = new Set(DEFAULT_CATEGORY_DEFINITIONS.map(d => d.name));
    knownNames.add(ADMIN_RESTRICTED_CATEGORY_ROOT);

    const missingParents: Array<{ child: string; parent: string }> = [];
    const selfRefs: string[] = [];

    for (const def of DEFAULT_CATEGORY_DEFINITIONS) {
      for (const parent of def.parentCategories || []) {
        if (parent === def.name) selfRefs.push(def.name);
        if (!knownNames.has(parent)) {
          missingParents.push({ child: def.name, parent });
        }
      }
    }

    expect(selfRefs).toEqual([]);
    expect(missingParents).toEqual([]);
  });

  it('isola corretamente categorias administrativas e mantém públicas acessíveis', () => {
    const newAdminCategories = [
      'Auditoria de IA e Conteúdo Assistido (Admin)',
      'Revisões Assistidas por IA Pendentes',
      'Logs de Fundo e Diagnóstico Técnico (Burocratas)',
      'Relatórios TXT de Sessão (Admin)',
      'Importação Verificável e Compliance (Admin)',
      'Licenças Incompatíveis Bloqueadas (Admin)',
      'Testes, CI/CD e Qualidade do Sistema (Burocratas)',
      'Homologação de Regras Firestore',
      'Relatórios de Updates e Rastreabilidade (Burocratas)',
      'Governança de Categorias e Taxonomia (Admin)',
    ];

    for (const name of newAdminCategories) {
      expect(isAdminOnlyCategory(name)).toBe(true);
      expect(isAdminOnlyCategory(`Categoria:${name.replace(/\s+/g, '_')}`)).toBe(true);
    }

    const newPublicCategories = [
      'Ciência de Dados',
      'Modelos de Linguagem (LLMs)',
      'Linguística',
      'Artes Cênicas',
      'Climatologia',
      'Saúde Pública',
      'Assistência Editorial com IA',
      'Importação Verificável por URL',
      'Logs de Fundo e Diagnóstico',
      'Relatórios de Updates em PDF',
      'Manutenção do Wiki',
      'Testes e Qualidade',
    ];

    for (const name of newPublicCategories) {
      expect(isAdminOnlyCategory(name)).toBe(false);
    }

    const adminTotal = DEFAULT_CATEGORY_DEFINITIONS.filter(d => d.adminOnly).length;
    expect(adminTotal).toBeGreaterThanOrEqual(190);
  });

  it('sincroniza os 10 novos presets de Imagens JSON do Editor com DEFAULT_CATEGORY_DEFINITIONS', () => {
    const knownNames = new Set(DEFAULT_CATEGORY_DEFINITIONS.map(d => d.name));
    const newJsonPresets = [
      'Infográficos de Ciência de Dados JSON',
      'Fluxogramas de Software e Cloud JSON',
      'Diagramas de IA e Redes Neurais JSON',
      'Tipografia e Letras JSON',
      'Capas e Banners Wiki JSON',
      'Selos e Badges de Sistema JSON',
      'Diagramas de Arquitetura Web JSON',
      'Ilustrações Educacionais JSON',
      'Mapas Conceituais JSON',
      'Cronologias e Linhas do Tempo JSON',
    ];

    for (const preset of newJsonPresets) {
      expect(JSON_IMAGE_CATEGORY_PRESETS).toContain(preset);
      expect(knownNames.has(preset)).toBe(true);
      const def = DEFAULT_CATEGORY_DEFINITIONS.find(d => d.name === preset);
      expect(def?.parentCategories).toContain('Imagens JSON do Editor');
      expect(def?.adminOnly).toBeFalsy();
    }
  });
});
