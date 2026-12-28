import { diffLines, diffWordsWithSpace, Change } from 'diff';

export interface DiffRow {
  type: 'unchanged' | 'modified' | 'added' | 'deleted';
  leftLineNumber?: number;
  rightLineNumber?: number;
  leftContent?: string;
  rightContent?: string;
  leftDiffHtml?: string;
  rightDiffHtml?: string;
}

export function computeRevisionDiff(oldText: string, newText: string): DiffRow[] {
  const lineDiffs = diffLines(oldText, newText);
  const rows: DiffRow[] = [];

  let leftLine = 1;
  let rightLine = 1;

  for (let i = 0; i < lineDiffs.length; i++) {
    const part = lineDiffs[i];
    const nextPart = lineDiffs[i + 1];

    // Check if this is a modification (deleted immediately followed by added)
    if (part.removed && nextPart && nextPart.added) {
      const removedLines = part.value.replace(/\n$/, '').split('\n');
      const addedLines = nextPart.value.replace(/\n$/, '').split('\n');
      const maxLen = Math.max(removedLines.length, addedLines.length);

      for (let j = 0; j < maxLen; j++) {
        const remLine = removedLines[j];
        const addLine = addedLines[j];

        if (remLine !== undefined && addLine !== undefined) {
          // Word-level diff within the line
          const wordDiff = diffWordsWithSpace(remLine, addLine);
          let leftHtml = '';
          let rightHtml = '';

          wordDiff.forEach((wd: Change) => {
            if (wd.removed) {
              leftHtml += `<span class="bg-red-200 dark:bg-red-900/60 text-red-900 dark:text-red-200 font-bold px-0.5 rounded">${escapeHtml(wd.value)}</span>`;
            } else if (wd.added) {
              rightHtml += `<span class="bg-emerald-200 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 font-bold px-0.5 rounded">${escapeHtml(wd.value)}</span>`;
            } else {
              leftHtml += escapeHtml(wd.value);
              rightHtml += escapeHtml(wd.value);
            }
          });

          rows.push({
            type: 'modified',
            leftLineNumber: leftLine++,
            rightLineNumber: rightLine++,
            leftContent: remLine,
            rightContent: addLine,
            leftDiffHtml: leftHtml,
            rightDiffHtml: rightHtml,
          });
        } else if (remLine !== undefined) {
          rows.push({
            type: 'deleted',
            leftLineNumber: leftLine++,
            leftContent: remLine,
            leftDiffHtml: escapeHtml(remLine),
          });
        } else if (addLine !== undefined) {
          rows.push({
            type: 'added',
            rightLineNumber: rightLine++,
            rightContent: addLine,
            rightDiffHtml: escapeHtml(addLine),
          });
        }
      }
      i++; // skip nextPart
    } else if (part.removed) {
      const lines = part.value.replace(/\n$/, '').split('\n');
      lines.forEach(line => {
        rows.push({
          type: 'deleted',
          leftLineNumber: leftLine++,
          leftContent: line,
          leftDiffHtml: escapeHtml(line),
        });
      });
    } else if (part.added) {
      const lines = part.value.replace(/\n$/, '').split('\n');
      lines.forEach(line => {
        rows.push({
          type: 'added',
          rightLineNumber: rightLine++,
          rightContent: line,
          rightDiffHtml: escapeHtml(line),
        });
      });
    } else {
      // Unchanged lines
      const lines = part.value.replace(/\n$/, '').split('\n');
      lines.forEach(line => {
        rows.push({
          type: 'unchanged',
          leftLineNumber: leftLine++,
          rightLineNumber: rightLine++,
          leftContent: line,
          rightContent: line,
          leftDiffHtml: escapeHtml(line),
          rightDiffHtml: escapeHtml(line),
        });
      });
    }
  }

  return rows;
}

export interface DiffStats {
  added: number;
  deleted: number;
  modified: number;
  unchanged: number;
  total: number;
}

export function computeDiffStats(rows: DiffRow[]): DiffStats {
  const stats: DiffStats = {
    added: 0,
    deleted: 0,
    modified: 0,
    unchanged: 0,
    total: rows.length,
  };
  for (const row of rows) {
    if (row.type === 'added') stats.added++;
    else if (row.type === 'deleted') stats.deleted++;
    else if (row.type === 'modified') stats.modified++;
    else stats.unchanged++;
  }
  return stats;
}

export type DisplayDiffItem =
  | { kind: 'row'; row: DiffRow; index: number }
  | { kind: 'collapsed'; count: number; key: string };

/**
 * Keeps changed rows plus `contextLines` surrounding unchanged lines, collapsing long unchanged stretches.
 */
export function collapseUnchangedRows(rows: DiffRow[], contextLines = 2): DisplayDiffItem[] {
  if (rows.length === 0) return [];
  const keep = new Array<boolean>(rows.length).fill(false);

  for (let i = 0; i < rows.length; i++) {
    if (rows[i].type !== 'unchanged') {
      const start = Math.max(0, i - contextLines);
      const end = Math.min(rows.length - 1, i + contextLines);
      for (let j = start; j <= end; j++) {
        keep[j] = true;
      }
    }
  }

  const out: DisplayDiffItem[] = [];
  let hiddenRun = 0;
  let runStart = 0;

  for (let i = 0; i < rows.length; i++) {
    if (keep[i]) {
      if (hiddenRun > 0) {
        out.push({ kind: 'collapsed', count: hiddenRun, key: `collapsed_${runStart}` });
        hiddenRun = 0;
      }
      out.push({ kind: 'row', row: rows[i], index: i });
    } else {
      if (hiddenRun === 0) runStart = i;
      hiddenRun++;
    }
  }

  if (hiddenRun > 0) {
    out.push({ kind: 'collapsed', count: hiddenRun, key: `collapsed_${runStart}` });
  }

  return out;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

