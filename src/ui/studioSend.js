// Janela "Enviar para o Studio": guarda o script no banco e mostra o código que o plugin usa para buscar.
import { usesParent } from '../core/usesParent.js';
import { ask } from './account.js';
import { escapeHtml } from './highlightLuau.js';

const TELL = 1500;
const LINKED = 'codegator:studio';

export function startStudioSend({ button, modal, readLanguage, readScript }) {
  const say = (pt, en) => (readLanguage() === 'en' ? en : pt);
  const request = (path, body) => ask('POST', `studio/${path}?lang=${readLanguage()}`, body);
  let turn = 0; // muda quando a janela fecha ou outro envio começa
  const find = selector => modal.querySelector(selector);

  function frame(title, content) {
    modal.innerHTML = `<div class="evaluation-panel studio-panel"><div class="code-modal-head"><h2 tabindex="-1">${title}</h2><button type="button" class="icon-btn" data-studio="close" title="${say('Fechar', 'Close')}" aria-label="${say('Fechar', 'Close')}">×</button></div><p class="evaluation-error" role="alert"></p><div role="status">${content}</div></div>`;
    modal.hidden = false;
    find('h2').focus();
  }
  const fail = error => { if (!modal.hidden) find('.evaluation-error').textContent = error.message; };
  const actionButton = (action, text, main) => `<button type="button" class="${main ? 'primary' : 'secondary'}-btn" data-studio="${action}">${text}</button>`;

  function showSent(name, code) {
    frame(say('Script enviado! 🎉', 'Script sent! 🎉'), `<p>${say(`<b>${escapeHtml(name)}</b> chega ao Studio em alguns segundos. Veja a janela do CodeGator lá: ela mostra onde o script ficou ou pede um objeto.`, `<b>${escapeHtml(name)}</b> gets to Studio in a few seconds. Look at the CodeGator window there: it shows where the script is, or asks for an object.`)}</p>
      <h3>${say('Primeira vez hoje neste Studio?', 'First time today in this Studio?')}</h3><ol class="studio-steps">
      <li>${say('Abra o seu jogo no <b>Roblox Studio</b>.', 'Open your game in <b>Roblox Studio</b>.')}</li>
      <li>${say('Na aba <b>Plugins</b>, clique em <b>CodeGator</b>. Se o Studio pedir permissão, clique em <b>Permitir</b>.', 'In the <b>Plugins</b> tab, click <b>CodeGator</b>. If Studio asks for permission, click <b>Allow</b>.')}</li>
      <li>${say('Digite lá o seu código:', 'Type your code there:')}</li></ol>
      <p class="studio-my-code"><code>${code.slice(0, 4)} ${code.slice(4)}</code></p>
      <p>${say('Só você deve usar este código. Se alguém descobrir, troque.', 'Only you should use this code. If someone finds out, change it.')}</p>
      <details><summary>${say('O CodeGator não aparece na aba Plugins', 'CodeGator is not in the Plugins tab')}</summary><ol class="studio-steps">
      <li><a href="dist/CodeGator.lua" download="CodeGator.lua">${say('Baixe o plugin', 'Download the plugin')}</a>.</li>
      <li>${say('No Studio, na aba <b>Plugins</b>, clique em <b>Pasta de plug-ins</b> (Plugins Folder).', 'In Studio, in the <b>Plugins</b> tab, click <b>Plugins Folder</b>.')}</li>
      <li>${say('Coloque o arquivo nessa pasta. Depois feche e abra o Studio.', 'Put the file in that folder. Then close and open Studio.')}</li></ol></details>
      <div class="evaluation-foot">${actionButton('new-code', say('Trocar o código', 'Change the code'))}${actionButton('close', 'OK', true)}</div>`);
  }

  async function start(renew = false) {
    const script = readScript();
    if (script.problem) { frame(say('Ainda não dá para enviar', 'Not ready to send yet'), `<p>${escapeHtml(script.problem)}</p><div class="evaluation-foot">${actionButton('close', 'OK', true)}</div>`); return; }
    const mine = turn += 1;
    frame(say('Enviando para o Studio…', 'Sending to Studio…'), `<p>${escapeHtml(script.name)}</p>`);
    try {
      if (renew) await request('new-code');
      const { code } = await request('send', script);
      linked = true;
      told = describe(script); // o envio já conta qual script está aberto
      try { sessionStorage.setItem(LINKED, '1'); } catch { /* sem armazenamento */ }
      if (mine === turn) showSent(script.name, code);
    } catch (error) { if (mine === turn) fail(error); }
  }

  function close() { turn += 1; modal.hidden = true; modal.innerHTML = ''; button.focus(); }

  // Conta ao plugin qual script está aberto, para a pessoa escolher o lugar dele no Studio.
  // Só grava quando muda e só para quem já enviou algo: cada gravação conta no limite grátis.
  let linked = false;
  try { linked = sessionStorage.getItem(LINKED) === '1'; } catch { /* sem armazenamento */ }
  let told = '';
  let telling = false;
  const describe = ({ name, key, kind, source }) => JSON.stringify({ name, key, kind, needsParent: usesParent(source || ''), lang: readLanguage() });
  setInterval(async () => {
    if (!linked || document.hidden || telling || !modal.hidden) return;
    const script = readScript();
    const text = describe(script);
    if (text === told) return;
    telling = true;
    told = text;
    try { await request('open', JSON.parse(text)); } catch { /* é só um aviso: o envio mostra o problema */ }
    telling = false;
  }, TELL);

  button.onclick = () => start();
  modal.addEventListener('click', event => {
    const action = event.target.closest('[data-studio]')?.dataset.studio;
    if (action === 'close') close();
    if (action === 'new-code') start(true);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) close(); });
  return { start };
}
