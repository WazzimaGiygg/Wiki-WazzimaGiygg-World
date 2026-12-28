import React, { useMemo, useState } from 'react';
import { BookOpen, FileText, List, Plus, Repeat2, X } from 'lucide-react';
import { extractCitationsAndNotes } from '../../utils/wikitextHelpers';

interface EditorReferenceDrawerProps {
  wikitext: string;
  onInsert: (snippet: string) => void;
  onClose: () => void;
}

type CiteType = 'web' | 'livro' | 'periodico' | 'jornal' | 'lei' | 'livre';

export const EditorReferenceDrawer: React.FC<EditorReferenceDrawerProps> = ({
  wikitext,
  onInsert,
  onClose,
}) => {
  const [tab, setTab] = useState<'ref' | 'note' | 'manage'>('ref');
  const [citeType, setCiteType] = useState<CiteType>('web');
  const [refName, setRefName] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [url, setUrl] = useState('');
  const [work, setWork] = useState('');
  const [date, setDate] = useState('');
  const [extra, setExtra] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteStyle, setNoteStyle] = useState<'efn' | 'group'>('efn');

  const items = useMemo(() => extractCitationsAndNotes(wikitext), [wikitext]);
  const namedRefs = useMemo(
    () => items.filter(it => it.kind === 'ref' && it.name && !it.isReuse),
    [items]
  );

  const builtRefSnippet = useMemo(() => {
    const cleanName = refName.trim().replace(/["'<>]/g, '');
    const openTag = cleanName ? `<ref name="${cleanName}">` : '<ref>';
    const today = new Date().toLocaleDateString('pt-BR');

    if (citeType === 'livre') {
      const body = title.trim() || url.trim() || 'Fonte ou descrição bibliográfica';
      return `${openTag}${body}</ref>`;
    }
    if (citeType === 'web') {
      const parts = ['Citar_web'];
      if (url.trim()) parts.push(`url=${url.trim()}`);
      if (title.trim()) parts.push(`título=${title.trim()}`);
      if (author.trim()) parts.push(`autor=${author.trim()}`);
      if (work.trim()) parts.push(`obra=${work.trim()}`);
      if (date.trim()) parts.push(`data=${date.trim()}`);
      parts.push(`acessodata=${today}`);
      return `${openTag}{{${parts.join('|')}}}</ref>`;
    }
    if (citeType === 'livro') {
      const parts = ['Citar_livro'];
      if (author.trim()) parts.push(`autor=${author.trim()}`);
      if (title.trim()) parts.push(`título=${title.trim()}`);
      if (work.trim()) parts.push(`editora=${work.trim()}`);
      if (date.trim()) parts.push(`ano=${date.trim()}`);
      if (extra.trim()) parts.push(`isbn=${extra.trim()}`);
      return `${openTag}{{${parts.join('|')}}}</ref>`;
    }
    if (citeType === 'periodico') {
      const parts = ['Citar_periódico'];
      if (author.trim()) parts.push(`autor=${author.trim()}`);
      if (title.trim()) parts.push(`título=${title.trim()}`);
      if (work.trim()) parts.push(`periódico=${work.trim()}`);
      if (date.trim()) parts.push(`ano=${date.trim()}`);
      if (extra.trim()) parts.push(`doi=${extra.trim()}`);
      if (url.trim()) parts.push(`url=${url.trim()}`);
      return `${openTag}{{${parts.join('|')}}}</ref>`;
    }
    if (citeType === 'jornal') {
      const parts = ['Citar_jornal'];
      if (author.trim()) parts.push(`autor=${author.trim()}`);
      if (title.trim()) parts.push(`título=${title.trim()}`);
      if (work.trim()) parts.push(`jornal=${work.trim()}`);
      if (date.trim()) parts.push(`data=${date.trim()}`);
      if (url.trim()) parts.push(`url=${url.trim()}`);
      parts.push(`acessodata=${today}`);
      return `${openTag}{{${parts.join('|')}}}</ref>`;
    }
    // lei
    const parts = ['Citar_lei', 'jurisdição=Brasil'];
    if (title.trim()) parts.push(`número=${title.trim()}`);
    if (date.trim()) parts.push(`data=${date.trim()}`);
    if (extra.trim()) parts.push(`ementa=${extra.trim()}`);
    if (url.trim()) parts.push(`url=${url.trim()}`);
    return `${openTag}{{${parts.join('|')}}}</ref>`;
  }, [citeType, refName, title, author, url, work, date, extra]);

  const builtNoteSnippet = useMemo(() => {
    const clean = noteText.trim() || 'Nota explicativa ao leitor.';
    return noteStyle === 'efn'
      ? `{{Efn|${clean}}}`
      : `<ref group="nota">${clean}</ref>`;
  }, [noteText, noteStyle]);

  const handleInsertRef = () => {
    onInsert(builtRefSnippet);
    setTitle('');
    setAuthor('');
    setUrl('');
    setWork('');
    setDate('');
    setExtra('');
    setRefName('');
  };

  const handleInsertNote = () => {
    onInsert(builtNoteSnippet);
    setNoteText('');
  };

  return (
    <div className="p-3 bg-blue-50/50 dark:bg-slate-900 border-b border-blue-200 dark:border-slate-700 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('ref')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              tab === 'ref'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Referência / Citação</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('note')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              tab === 'note'
                ? 'bg-indigo-600 text-white border-indigo-700'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Nota de rodapé</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('manage')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer tabular-nums ${
              tab === 'manage'
                ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 border-gray-800 dark:border-gray-200'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>No artigo ({items.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
          aria-label="Fechar painel de referências"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {tab === 'ref' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['web', 'Web'],
                ['livro', 'Livro'],
                ['periodico', 'Periódico'],
                ['jornal', 'Jornal'],
                ['lei', 'Lei'],
                ['livre', 'Texto livre'],
              ] as Array<[CiteType, string]>
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCiteType(id)}
                className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                  citeType === id
                    ? 'bg-blue-100 dark:bg-blue-950 text-[#0645ad] dark:text-[#6ba4ff] border-blue-400 dark:border-blue-700 font-semibold'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={
                citeType === 'lei'
                  ? 'Número (ex: Lei nº 13.709/2018)'
                  : citeType === 'livre'
                  ? 'Texto completo da fonte...'
                  : 'Título da fonte'
              }
              className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            />
            {citeType !== 'livre' && (
              <>
                {citeType !== 'lei' && (
                  <input
                    type="text"
                    value={author}
                    onChange={e => setAuthor(e.target.value)}
                    placeholder="Autor(a) / Entidade"
                    className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                  />
                )}
                <input
                  type="url"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://url-da-fonte..."
                  className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                />
                {citeType !== 'lei' && (
                  <input
                    type="text"
                    value={work}
                    onChange={e => setWork(e.target.value)}
                    placeholder={
                      citeType === 'livro'
                        ? 'Editora'
                        : citeType === 'periodico'
                        ? 'Revista / Periódico'
                        : citeType === 'jornal'
                        ? 'Nome do jornal'
                        : 'Site / Obra'
                    }
                    className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                  />
                )}
                <input
                  type="text"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  placeholder={citeType === 'livro' || citeType === 'periodico' ? 'Ano' : 'Data'}
                  className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                />
                {(citeType === 'livro' || citeType === 'periodico' || citeType === 'lei') && (
                  <input
                    type="text"
                    value={extra}
                    onChange={e => setExtra(e.target.value)}
                    placeholder={citeType === 'livro' ? 'ISBN' : citeType === 'periodico' ? 'DOI' : 'Ementa curta'}
                    className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                  />
                )}
              </>
            )}
            <input
              type="text"
              value={refName}
              onChange={e => setRefName(e.target.value)}
              placeholder="Nome p/ reutilizar (opcional)"
              className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <code className="flex-1 min-w-[200px] px-2 py-1 rounded bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 font-mono text-[10px] text-gray-700 dark:text-gray-300 truncate">
              {builtRefSnippet}
            </code>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onInsert('\n== Referências ==\n{{Referências}}\n')}
                className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-[11px] font-medium cursor-pointer"
              >
                + Seção Referências
              </button>
              <button
                type="button"
                onClick={handleInsertRef}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Inserir referência</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'note' && (
        <div className="space-y-2">
          <p className="text-[11px] text-gray-600 dark:text-gray-400">
            Notas de rodapé explicam termos ou detalhes extras sem misturar com as referências bibliográficas. Elas aparecem numeradas por letras (<code>[a]</code>, <code>[b]</code>...).
          </p>
          <textarea
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            rows={2}
            placeholder="Escreva a nota explicativa de rodapé..."
            className="w-full p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-[11px] text-gray-700 dark:text-gray-300">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  name="noteStyle"
                  checked={noteStyle === 'efn'}
                  onChange={() => setNoteStyle('efn')}
                />
                <span><code>{'{{Efn|...}}'}</code></span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  name="noteStyle"
                  checked={noteStyle === 'group'}
                  onChange={() => setNoteStyle('group')}
                />
                <span><code>{'<ref group="nota">'}</code></span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onInsert('\n== Notas ==\n{{Lista_de_notas}}\n')}
                className="px-2.5 py-1.5 rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium cursor-pointer"
              >
                + Seção Notas
              </button>
              <button
                type="button"
                onClick={handleInsertNote}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Inserir nota</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'manage' && (
        <div className="space-y-2">
          {namedRefs.length > 0 && (
            <div className="p-2 rounded bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 space-y-1.5">
              <div className="text-[11px] font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Repeat2 className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
                <span>Reutilizar referência nomeada:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {namedRefs.map(nr => (
                  <button
                    key={nr.id}
                    type="button"
                    onClick={() => onInsert(`<ref name="${nr.name}" />`)}
                    className="px-2 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-[#0645ad] dark:text-[#6ba4ff] font-mono text-[10px] hover:bg-blue-100 cursor-pointer"
                  >
                    + &lt;ref name=&quot;{nr.name}&quot; /&gt;
                  </button>
                ))}
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <div className="p-3 text-center text-[11px] text-gray-500 dark:text-gray-400">
              Este artigo ainda não possui referências ou notas de rodapé.
            </div>
          ) : (
            <ul className="max-h-44 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded bg-white dark:bg-gray-950">
              {items.map(it => (
                <li key={it.id} className="px-2.5 py-1.5 flex items-start justify-between gap-2 text-[11px]">
                  <div className="min-w-0 flex-1">
                    <span
                      className={`font-mono mr-1.5 ${
                        it.kind === 'note'
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-[#0645ad] dark:text-[#6ba4ff]'
                      }`}
                    >
                      {it.kind === 'note' ? `[nota ${it.index}]` : `[${it.index}]`}
                    </span>
                    {it.name && (
                      <code className="mr-1.5 text-[10px] text-gray-500">name=&quot;{it.name}&quot;</code>
                    )}
                    <span className="text-gray-700 dark:text-gray-300 break-words">
                      {it.content.slice(0, 140)}
                      {it.content.length > 140 ? '…' : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onInsert('\n== Notas ==\n{{Lista_de_notas}}\n')}
              className="px-2.5 py-1 rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-gray-800 text-indigo-700 dark:text-indigo-300 text-[11px] cursor-pointer"
            >
              Inserir lista de notas
            </button>
            <button
              type="button"
              onClick={() => onInsert('\n== Referências ==\n{{Referências}}\n')}
              className="px-2.5 py-1 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-gray-800 text-[#0645ad] dark:text-[#6ba4ff] text-[11px] cursor-pointer"
            >
              Inserir lista de referências
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
