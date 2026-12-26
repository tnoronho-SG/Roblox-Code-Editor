const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
const TOKENS = /(--.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(and|break|continue|do|else|elseif|end|false|for|function|if|in|local|nil|not|or|repeat|return|then|true|until|while)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_]\w*)(?=\s*\()/gm;
const CLASSES = ['comment', 'str', 'kw', 'num', 'fn'];

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ENTITIES[char]);
}

export function highlightLuau(code) {
  let html = '';
  let last = 0;
  for (const match of String(code).matchAll(TOKENS)) {
    const group = match.slice(1).findIndex(value => value !== undefined);
    html += escapeHtml(code.slice(last, match.index)) + `<span class="${CLASSES[group]}">${escapeHtml(match[0])}</span>`;
    last = match.index + match[0].length;
  }
  return html + escapeHtml(code.slice(last));
}

// Uma linha por elemento: permite numerar e ligar cada linha ao bloco que a gerou.
export function highlightLines(code, owners = [], selected = null) {
  return String(code).split('\n').map((line, index) => {
    const id = owners[index];
    return `<span class="code-line${id && id === selected ? ' is-selected' : ''}"${id ? ` data-line-owner="${escapeHtml(id)}"` : ''}>${highlightLuau(line) || ' '}</span>`;
  }).join('');
}
