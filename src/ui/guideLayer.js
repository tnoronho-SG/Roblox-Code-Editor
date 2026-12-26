// Camada de aula: fica por cima do editor, destaca onde clicar e avança sozinha quando o aluno acerta.
import { changeValues, nextMove, stepsBuilt, valuesBetween } from '../helper/guide.js';
import { personalKey } from './account.js';
import { escapeHtml } from './highlightLuau.js';

const KEY = 'roblox-lua-builder:guide';
const GAP = 14;
const rich = text => escapeHtml(text).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

// editor: funções do app.js que leem e mudam os blocos e acham cada coisa na tela.
export function startGuideLayer({ layer, account, lessons, readLanguage, editor, onEvaluation, isCovered }) {
  const say = (pt, en) => (readLanguage() === 'en' ? en : pt);
  const key = personalKey(account, KEY);
  let session = null; // { id, part, begun, language }
  let mine = null; // script do aluno, guardado enquanto ele faz o tutorial
  let work = {}; // o que já foi montado em cada tutorial
  let tutorial = null;
  let lastMove = '';
  let timer = null;

  layer.innerHTML = '<div class="guide-spot"></div><div class="guide-place"></div><section class="guide-card" aria-label="Passo a passo" aria-live="polite"></section>';
  const [spot, place, card] = layer.children;

  function save() {
    try { localStorage.setItem(key, JSON.stringify({ session, mine, work })); } catch { /* sem armazenamento */ }
  }
  function keepWork() {
    if (session?.begun) work[session.id] = { part: session.part, tree: editor.readScript().tree, studioKey: editor.readScript().studioKey, language: session.language };
  }

  /* ---------- Abrir, continuar e sair ---------- */
  function openPart(part, tree = [], studioKey = undefined) {
    session = { ...session, part, begun: true, language: readLanguage() };
    const name = tutorial.parts[part].name.split(':')[0];
    editor.writeScript({ title: name ? `${tutorial.title} (${name})` : tutorial.title, tree, studioKey });
    save();
    update();
  }

  function start(id) {
    const found = lessons.open.find(item => item.id === id);
    if (!found) return;
    if (session) leave();
    tutorial = found;
    session = { id, part: 0, begun: false };
    layer.hidden = false;
    update();
  }

  // O que foi montado em outro idioma passa para o de agora.
  async function inThisLanguage(tree, id, from = 'pt') {
    if (from === readLanguage()) return tree;
    const before = (await lessons.readIn(from)).find(item => item.id === id);
    return before ? changeValues(tree, valuesBetween(before, tutorial)) : tree;
  }

  async function begin(again) {
    const { id } = session;
    const language = readLanguage();
    let saved = again ? null : work[id];
    if (saved) {
      try { saved = { ...saved, tree: await inThisLanguage(saved.tree, id, saved.language) }; } catch (error) { editor.say(error.message); return; }
      if (session?.id !== id || session.begun || language !== readLanguage()) return; // saiu ou trocou de idioma enquanto esperava
    }
    mine = editor.readScript();
    try { openPart(saved?.part ?? 0, saved?.tree, saved?.studioKey); } catch { openPart(0); }
  }

  function leave() {
    clearTimeout(timer);
    if (session?.begun) {
      keepWork();
      // Quem não tinha nada no editor fica com o que montou.
      if (mine?.tree.length) editor.writeScript(mine);
    }
    session = null; mine = null; tutorial = null; lastMove = '';
    layer.hidden = true;
    save();
  }

  // O botão de idioma mudou: troca os textos e o que já está montado.
  async function changeLanguage() {
    layer.querySelector('.guide-card').setAttribute('aria-label', say('Passo a passo', 'Step by step'));
    if (!session) return;
    const { id } = session;
    const language = readLanguage();
    try {
      await lessons.refresh();
      const found = lessons.open.find(item => item.id === id);
      if (session?.id !== id || language !== readLanguage()) return;
      if (!found) { leave(); return; }
      tutorial = found;
      if (session.begun && session.language !== language) {
        const from = session.language;
        const values = valuesBetween((await lessons.readIn(from || 'pt')).find(item => item.id === id), found);
        if (session?.id !== id || session.language !== from || language !== readLanguage()) return;
        openPart(session.part, changeValues(editor.readScript().tree, values), editor.readScript().studioKey); // lê os blocos só agora, já com o último clique
      }
    } catch (error) { editor.say(error.message); }
    update();
  }

  // Depois de recarregar a página, continua de onde parou.
  async function resume() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { return; }
    if (!saved) return;
    work = saved.work || {};
    if (!saved.session?.begun) return;
    ({ session, mine } = saved);
    try { await lessons.refresh(); } catch { session = null; return; } // sem servidor: tenta na próxima vez
    tutorial = lessons.open.find(item => item.id === session.id);
    if (!tutorial?.parts[session.part]) { leave(); editor.say(say('Esse tutorial foi bloqueado pelo professor', 'Your teacher locked this tutorial')); return; }
    layer.hidden = false;
    if ((session.language ?? 'pt') !== readLanguage()) await changeLanguage();
    update();
  }

  /* ---------- O que dizer em cada momento ---------- */
  const button = (action, text, main) => `<button type="button" class="${main ? 'primary-btn' : 'secondary-btn'}" data-guide="${action}">${text}</button>`;
  const head = (title, small = '') => `<div class="guide-head"><div>${small ? `<small>${small}</small>` : ''}<h2>${escapeHtml(title)}</h2></div><button type="button" class="icon-btn" data-guide="leave" title="${say('Sair do passo a passo', 'Leave the step by step')}" aria-label="${say('Sair do passo a passo', 'Leave the step by step')}">×</button></div>`;

  function describe(move) {
    const name = type => escapeHtml(editor.nameOf(type));
    if (move.kind === 'remove') return say('Este bloco não é usado aqui. Clique no **×** para tirar.', 'This block is not used here. Click the **×** to remove it.');
    if (move.kind === 'option') return `${say('Na lista deste bloco, escolha', 'In this block\'s list, choose')} **${name(move.type)}**.`;
    if (move.kind === 'fill') {
      const { label, text, list } = editor.describeField(move);
      const field = label ? ` ${say('em', 'in')} **${escapeHtml(label)}**` : '';
      if (!text) return `${say('Apague o que está escrito', 'Delete what is written')}${field}.`;
      return `${list ? say('Escolha', 'Choose') : say('Escreva', 'Write')}${field}: <code>${escapeHtml(text)}</code>`;
    }
    const where = move.target.type === 'socket' ? say('O bloco entra no espaço marcado.', 'The block goes in the marked space.') : move.target.beforeId ? say('Ele entra antes do bloco marcado.', 'It goes before the marked block.') : move.target.nodeId ? say('Ele entra dentro do bloco marcado.', 'It goes inside the marked block.') : '';
    const found = editor.findCard(move.type);
    return found.tab
      ? say(`Clique na categoria **${escapeHtml(found.name)}**. O próximo bloco está nela.`, `Click the category **${escapeHtml(found.name)}**. The next block is in it.`)
      : `${say('Clique no **+** do bloco', 'Click the **+** of the block')} **${name(found.type)}**. ${where}`;
  }

  const bold = text => text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  function drawIntro() {
    const saved = work[session.id];
    const busy = editor.readScript().tree.length > 0;
    card.innerHTML = `${head(tutorial.title, say('Passo a passo', 'Step by step'))}<p>${rich(tutorial.about)}</p><p><strong>${say('Antes, no Roblox Studio', 'First, in Roblox Studio')}:</strong> ${rich(tutorial.prepare)}</p>
      <p class="guide-note">${say('Siga o destaque na tela.', 'Follow the highlight on the screen.')} ${busy ? say('O script que está aberto fica guardado e volta quando você sair.', 'The script you have open is kept safe and comes back when you leave.') : ''}</p>
      <div class="guide-actions">${saved?.tree.length ? button('again', say('Do começo', 'Start over')) + button('begin', say('Continuar', 'Continue'), true) : button('begin', say('Começar', 'Start'), true)}</div>`;
  }

  function drawEnd() {
    const more = tutorial.parts[session.part + 1];
    const text = more ? say(`Clique em <strong>Copiar código</strong> e cole no Studio. Depois, monte a <strong>${escapeHtml(more.name)}</strong>.`, `Click <strong>Copy code</strong> and paste it in Studio. Then build <strong>${escapeHtml(more.name)}</strong>.`)
      : say('Copie o código e teste no Roblox Studio. Depois, faça a avaliação para ganhar a sua nota.', 'Copy the code and test it in Roblox Studio. Then take the quiz to get your grade.');
    card.innerHTML = `${head(more ? say('Primeira parte pronta! 🎉', 'First part done! 🎉') : say('Você montou tudo! 🎉', 'You built it all! 🎉'), escapeHtml(tutorial.title))}<p>${text}</p>
      <div class="guide-actions">${button('copy', say('Copiar código', 'Copy code'), false)}${button('send', say('Enviar para o Studio', 'Send to Studio'), false)}${more ? button('next', say('Próxima parte', 'Next part'), true) : button('evaluation', say('Fazer avaliação', 'Take the quiz'), true)}</div>`;
  }

  function drawMove({ move, step, done, total }) {
    const { title, text } = tutorial.steps[step];
    card.innerHTML = `${head(title, say(`Etapa ${step + 1} de ${tutorial.steps.length}`, `Step ${step + 1} of ${tutorial.steps.length}`))}<div class="guide-bar" role="progressbar" aria-label="${say('Blocos prontos', 'Finished blocks')}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${Math.round(done / total * 100)}%"></i></div>
      <p>${rich(text)}</p><p class="guide-do"><span aria-hidden="true">👉</span><span>${bold(describe(move))}</span></p>
      <div class="guide-actions">${button('do', say('Faça por mim', 'Do it for me'))}</div>`;
  }

  /* ---------- Destaque ---------- */
  const show = (element, box, room) => {
    element.hidden = !box;
    if (box) Object.assign(element.style, { left: `${box.left - room}px`, top: `${box.top - room}px`, width: `${box.width + room * 2}px`, height: `${box.height + room * 2}px` });
  };
  // Só a parte que aparece: o que rolou para fora da área não é destacado.
  function visibleBox(element) {
    const box = element?.getBoundingClientRect();
    if (!box?.width) return null;
    const area = element.closest('.canvas, .library-list, .category-tabs')?.getBoundingClientRect() ?? box;
    const [left, top] = [Math.max(box.left, area.left), Math.max(box.top, area.top)];
    const [right, bottom] = [Math.min(box.right, area.right), Math.min(box.bottom, area.bottom)];
    return right > left && bottom > top ? { left, top, right, bottom, width: right - left, height: bottom - top } : null;
  }

  function targets() {
    const move = session?.begun && currentMove().move;
    if (!move) return {};
    if (move.kind === 'add') {
      const { element, tab } = editor.findCard(move.type);
      return { main: element, second: tab ? null : editor.findPlace(move.target) };
    }
    return { main: editor.findPart(move) };
  }

  // O cartão fica ao lado do destaque, onde couber sem tampar o que é para clicar.
  function putCard(box, other) {
    const { offsetWidth: width, offsetHeight: height } = card;
    const limitX = innerWidth - width - GAP;
    const limitY = innerHeight - height - GAP;
    const clamp = (value, limit) => Math.max(GAP, Math.min(value, limit));
    if (!box) { Object.assign(card.style, { left: `${clamp((innerWidth - width) / 2, limitX)}px`, top: `${clamp((innerHeight - height) / 2, limitY)}px` }); return; }
    const spots = [
      [box.right + GAP * 2, clamp(box.top - GAP, limitY)], [clamp(box.left, limitX), box.bottom + GAP * 2],
      [box.left - width - GAP * 2, clamp(box.top - GAP, limitY)], [clamp(box.left, limitX), box.top - height - GAP * 2], [limitX, limitY], [GAP, limitY],
    ].map(([left, top]) => ({ left, top, right: left + width, bottom: top + height }));
    const fits = item => item.left >= GAP && item.top >= GAP && item.left <= limitX && item.top <= limitY;
    const covers = (item, area) => Boolean(area) && item.left < area.right + 6 && item.right > area.left - 6 && item.top < area.bottom + 6 && item.bottom > area.top - 6;
    const best = spots.find(item => fits(item) && !covers(item, box) && !covers(item, other)) || spots.find(item => fits(item) && !covers(item, box)) || spots[4];
    Object.assign(card.style, { left: `${best.left}px`, top: `${best.top}px` });
  }

  function position() {
    if (!session) return;
    layer.classList.toggle('is-covered', isCovered());
    const { main, second } = targets();
    const box = visibleBox(main);
    const other = visibleBox(second);
    show(spot, box, 6);
    show(place, other, 4);
    layer.classList.toggle('has-target', Boolean(box));
    putCard(box, other);
  }

  const currentMove = () => nextMove(tutorial.parts[session.part].tree, editor.readScript().tree);

  function redraw() {
    if (!session) return;
    if (!session.begun) { drawIntro(); position(); return; }
    const state = currentMove();
    lessons.saveStep({ id: session.id, steps: stepsBuilt(tutorial, session.part, state.ready) });
    keepWork();
    save();
    if (state.move) drawMove(state); else drawEnd();
    const now = JSON.stringify([state.move, state.move?.kind === 'add' && Boolean(editor.findCard(state.move.type).tab)]);
    if (now !== lastMove) {
      lastMove = now;
      const { main, second } = targets();
      [second, main].forEach(element => element?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    }
    position();
  }

  // O React desenha os blocos um instante depois da mudança.
  function update() { if (!session) return; clearTimeout(timer); timer = setTimeout(redraw, 40); }

  function act(action) {
    if (action === 'leave') leave();
    if (action === 'begin') begin(false);
    if (action === 'again') begin(true);
    if (action === 'copy') editor.copy();
    if (action === 'send') { editor.send(); return; }
    if (action === 'next') openPart(session.part + 1);
    if (action === 'evaluation') { const { id } = session; leave(); onEvaluation(id); }
    if (action === 'do') { const { move } = currentMove(); if (move) editor.doMove(move); }
  }

  card.addEventListener('click', event => {
    const target = event.target.closest('[data-guide]');
    if (!target) return;
    event.stopPropagation();
    act(target.dataset.guide);
    if (session && !isCovered()) setTimeout(() => card.querySelector(`[data-guide="${target.dataset.guide}"], .primary-btn`)?.focus({ preventScroll: true }), 90);
  });
  addEventListener('resize', position);
  document.addEventListener('scroll', position, true);

  return {
    start, resume, update, changeLanguage,
    leave() { if (session) leave(); },
    // Bloco que o "+" deve colocar no lugar certo, ou null fora do passo a passo.
    wanted(type) {
      const move = session?.begun ? currentMove().move : null;
      return move?.kind === 'add' && editor.findCard(move.type).type === type ? move : null;
    },
  };
}
