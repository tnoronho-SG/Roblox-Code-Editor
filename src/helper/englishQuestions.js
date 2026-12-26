// Pergunta escrita em inglês → a mesma pergunta em português, que é como o ajudante reconhece os pedidos.
// O que já está em português passa sem mudar.
const plain = text => String(text).toLowerCase().replace(/[’`]/g, "'").replace(/\b(\w+)'(s|m|re|ll|ve|d|t)\b/g, '$1 $2').replace(/[^a-z0-9_.:à-ú ]+/g, ' ').replace(/[.:]+(?= |$)/g, ' ').replace(/\s+/g, ' ').trim();

const STOP = new Set('a an the i you me my your it its is are am be do does did can could would should will to of in on at for from with that this these those and or how what which where who when why want need like make makes making create creating build add put have has get gets some any please there so then if they them their he she his her player players roblox game script block blocks part thing something someone as by up out into s m re ll ve d t about more'.split(' '));
const SURE = /\b(the|how|what|where|why|is|are|my|make|does|want|need|with|that|when|help|please|an|you|it|this|can|to)\b/;

const WORDS = {
  door: 'porta', doors: 'porta', gate: 'porta', open: 'abrir', opens: 'abrir', close: 'fechar', coin: 'moeda', coins: 'moeda', money: 'dinheiro', gem: 'gema', collect: 'coletar', collecting: 'coletar', pick: 'pegar', pickup: 'coletavel',
  score: 'placar', scoreboard: 'placar', leaderboard: 'placar', points: 'pontos', point: 'pontos', shop: 'loja', store: 'loja', buy: 'comprar', sell: 'vender', price: 'preco', sword: 'espada', tool: 'ferramenta', item: 'item',
  save: 'salvar', saving: 'salvar', saved: 'salvar', data: 'dados', progress: 'progresso', checkpoint: 'checkpoint', respawn: 'renascer', spawn: 'aparecer', spawns: 'aparecer', appear: 'aparecer', appears: 'aparecer', spawner: 'gerador',
  lava: 'lava', damage: 'dano', hurt: 'machucar', hurts: 'machucar', kill: 'matar', kills: 'matar', trap: 'armadilha', spike: 'espinho', heal: 'curar', heals: 'curar', healing: 'curar', health: 'vida', life: 'vida', heart: 'coracao',
  speed: 'velocidade', fast: 'rapido', faster: 'rapido', run: 'correr', running: 'correr', racing: 'corrida', race: 'corrida', jump: 'pulo', jumps: 'pulo', jumping: 'pulo', high: 'alto', higher: 'alto', trampoline: 'trampolim',
  teleport: 'teleporte', teleports: 'teleporte', teleporter: 'teleporte', portal: 'portal', platform: 'plataforma', moving: 'mover', move: 'mover', moves: 'mover', elevator: 'elevador', lift: 'elevador', spin: 'girar', spins: 'girar', spinning: 'girar', rotate: 'girar', rotates: 'girar',
  npc: 'npc', walk: 'caminhar', walks: 'caminhar', enemy: 'inimigo', enemies: 'inimigo', monster: 'monstro', monsters: 'monstro', zombie: 'zumbi', zombies: 'zumbi', boss: 'chefe', chase: 'perseguir', chases: 'perseguir', follow: 'seguir', attack: 'atacar', attacks: 'atacar',
  bomb: 'bomba', explode: 'explodir', explodes: 'explodir', explosion: 'explosao', timer: 'cronometro', countdown: 'contagem', clock: 'relogio', time: 'tempo', day: 'dia', night: 'noite', sun: 'sol', moon: 'lua', sky: 'ceu',
  finish: 'chegada', win: 'vencer', winner: 'vencedor', disappear: 'desaparecer', disappears: 'desaparecer', disappearing: 'desaparece', vanish: 'sumir', vanishes: 'sumir', vanishing: 'sumir', fall: 'cair', falling: 'cair', floor: 'chao', conveyor: 'esteira', push: 'empurrar', pushes: 'empurrar',
  light: 'luz', lamp: 'lampada', switch: 'interruptor', chest: 'bau', prize: 'premio', reward: 'recompensa', treasure: 'tesouro', surprise: 'surpresa', pay: 'pagar', costs: 'custa', cost: 'custa', key: 'chave', lock: 'trancar', locked: 'trancada', unlock: 'destrancar',
  laser: 'laser', blink: 'piscar', gravity: 'gravidade', float: 'flutuar', space: 'espaco', rainbow: 'arcoiris', colorful: 'colorida', backpack: 'mochila', inventory: 'inventario', playtime: 'jogando', minute: 'minuto', round: 'rodada', rounds: 'rodada', arena: 'arena', match: 'partida', minigame: 'minigame',
  fog: 'neblina', smoke: 'fumaca', scary: 'terror', horror: 'terror', mystery: 'misterio', wave: 'onda', waves: 'onda', horde: 'horda', many: 'muitos', message: 'mensagem', welcome: 'vindas', greeting: 'oi', text: 'texto', screen: 'tela',
  minefield: 'minado', mine: 'mina', mines: 'minas', camera: 'camera', ship: 'nave', gun: 'arma', weapon: 'arma', shoot: 'atirar', shoots: 'atirar', shot: 'tiro', grenade: 'granada', throw: 'lancar', booster: 'potencializador', animation: 'animacao', party: 'festa', disco: 'disco', dance: 'danca',
  click: 'clicar', clicks: 'clicar', clicked: 'clicar', button: 'botao', keyboard: 'tecla', music: 'musica', song: 'musica', sound: 'som', color: 'cor', colour: 'cor', colors: 'cores', paint: 'pintar', invisible: 'invisivel', transparent: 'transparente', random: 'sorteio', admin: 'admin', gamepass: 'gamepass',
  variable: 'variavel', variables: 'variavel', loop: 'loop', loops: 'loop', repeat: 'repeticao', event: 'evento', events: 'evento', condition: 'condicao', function: 'funcao', functions: 'funcao', parameter: 'parametro', argument: 'argumento', property: 'propriedade', properties: 'propriedade', table: 'tabela', list: 'lista', server: 'servidor', client: 'cliente',
  obby: 'obby', parkour: 'parkour', tycoon: 'tycoon', simulator: 'simulator', rpg: 'rpg', survival: 'sobrevivencia', survive: 'sobreviver', fight: 'luta', fighting: 'luta', adventure: 'aventura', explore: 'explorar', story: 'historia', city: 'cidade', town: 'cidade', house: 'casa', car: 'carro', cars: 'carro', roleplay: 'roleplay',
  yes: 'sim', yeah: 'sim', yep: 'sim', no: 'nao', nope: 'nao', none: 'nenhum', nothing: 'nada', both: 'ambos', beginner: 'iniciante', intermediate: 'intermediario', advanced: 'avancado', people: 'pessoa', hidden: 'chave', foggy: 'neblina', tutorial: 'tutorial', tutorials: 'tutoriais', lesson: 'aula', lessons: 'aulas', recipe: 'receita', recipes: 'receitas',
};
const translateWords = text => text.split(' ').filter(word => !STOP.has(word)).map(word => (Object.hasOwn(WORDS, word) ? WORDS[word] : word)).join(' ');

// A ordem importa: o primeiro que combinar vale.
const PHRASES = [
  [/\b(kill myself|want to die|wanna die|suicide|hurt myself|(hits?|hurts?|hurting|hitting|beats?|touch(es|ed)?|threatens?|threatened) me|bull(y|ied|ying)|(asked|asks|wants|told) (me )?(for|to send)( \w+){0,3} (photos?|pictures?|pics?)|keep (a|it|this) secret|wants to meet me|i (am|m|feel) (so |very |really )?(sad|alone|lonely|scared|depressed)(?! of (the )?(zombies?|monsters?|boss|enem\w+)))\b/, 'estou triste'],
  [/^(cancel|stop|quit|never ?mind|forget it)$/, 'cancelar'], [/^(skip|leave it( as it is| like that| as is)?|keep it( like that)?|does not matter|whatever)$/, 'deixar como esta'],
  [/\b(finished|done with|did|completed) (this |the |that )?step\b|\bstep (done|finished)\b/, 'terminei este passo'], [/\bnext step\b|^(next|continue|go on|keep going|start)$/, 'próxima etapa'], [/^(go )?back$|\bprevious( step)?\b/, 'etapa anterior'],
  [/\b(my|the) plan\b/, 'meu plano'], [/\brobux\b/, 'robux'], [/\b(publish|release|post|launch)\b.*\b(game|map|roblox)\b/, 'como publicar o jogo'],
  [/\b(save|keep|lose|lost|losing)\b.*\b(project|work|blocks?|script)\b/, 'como salvar o projeto'], [/\boutput\b/, 'output'], [/\b(lag|lags|laggy|lagging|freez\w*|slow|crash\w*)\b/, 'por que o jogo trava'], [/\bexplorer\b|\b(put|insert|create|add)\b.*\b(inside (the|a) part|in studio)\b/, 'explorer'],
  [/\b(another|different|new|next) (challenge|mission)\b/, 'me dê outro desafio'], [/\b(check|review)\b.*\b(it|challenge|mission|this)\b|^(check|i did it|i finished|finished|done)$/, 'conferir desafio'], [/\b(challenge|mission)s?\b/, 'me dê um desafio'],
  [/\b(explain|understand|what does)\b.*\b(script|code|project)\b/, 'explique meu script'], [/\bthis block\b/, 'o que faz esse bloco'],
  [/\bwhere\b.*\b(paste|put|goes?)\b.*\b(code|script)\b|\bhow (do|can) i (test|use the code)\b/, 'onde eu colo o codigo'],
  [/\b(error|errors|bug|bugs|bugged|broken|problem|wrong|fix)\b|\b(not|doesn|won|isn|don|nothing) ?(t )?(work\w*|happen\w*|run\w*|appear\w*)\b/, 'o que está errado'],
  [/\b(delete|remove|erase|undo)\b.*\bblocks?\b|^(how (do|can) i )?undo$/, 'como apagar um bloco'],
  [/\b(who are you|are you (an? )?(ai|robot|person|human|real|bot)|your name)\b/, 'quem é você'], [/\b(don t|do not|didn t|did not) (understand|get it)\b|^(what|explain|explain (it|that|again)( again)?)$/, 'não entendi'],
  [/^where (do|does|should) (i|it|this) (put|go|place)( (it|this|that))?$/, 'onde coloco'],
  [/^(yes |please |ok )?(build|make|do) (it|that|this)( for me)?$/, 'pode montar'], [/\b(change|customi[sz]e|increase|decrease|bigger|smaller|stronger|weaker|longer|shorter|cheaper)\b(?!.*\b(color|colour|team|name)\b)/, 'quero mudar'],
  [/\bi (want|would like|wanna) (to )?(make|create|build|do) something\b|\b(ideas?|recipes?|what can (you|i) (do|make|create|ask|build))\b|^(help|help me|i need help)$/, 'quero criar algo'],
  [/^(hi|hello|hey|good (morning|afternoon|evening|night))\b(?=.{0,14}$)/, 'oi'], [/^(thanks?|thank you|cool|great|awesome|nice|ok|okay|got it)\b(?=.{0,14}$)/, 'obrigado'],
  [/^(?:how (?:do|can|to)(?: i)? |i (?:want|wanna|would like) (?:to )?|let s |can (?:i|we) )?(?:make|create|build|plan) (?:an? |my |another |new )*(obby|parkour|simulator|tycoon|rpg|roleplay)\b.*$/, match => `quero criar um ${match[1]}`],
  [/\b(?:make|create|build|plan) (?:an? |my |another |new |whole )*((?:\w+ ){0,3})game\b(.*)$/, match => `quero criar um jogo de ${translateWords(`${match[1]} ${match[2]}`)}`],
  [/\b(died|dies|die|killed)\b/, 'quando o jogador morrer'], [/\b(press\w*|hit) (a |the )?(\w )?key\b/, 'quando apertar a tecla'],
  [/^(tutorials?|lessons?)$/, 'tutoriais'],
];

export function toPortuguese(question) {
  const text = plain(question).replace(/\b(in|for|to|on|of) (my|the|a|our) game\b/g, '').replace(/\s+/g, ' ').trim();
  const phrase = PHRASES.find(([pattern]) => pattern.test(text));
  if (phrase) return typeof phrase[1] === 'string' ? phrase[1] : phrase[1](phrase[0].exec(text));
  const known = text.split(' ').some(word => Object.hasOwn(WORDS, word));
  return SURE.test(text) || known ? translateWords(text) || 'oi' : question;
}

// "what does the wait block do", "what is a variable", "block repeat" → o nome perguntado.
export function askedName(question) {
  const text = plain(question);
  const found = /\bwhat (?:does|do) (?:the |an? )?(?:block )?(.+?)(?: blocks?)?(?: do| mean)$/.exec(text) || /\b(?:what (?:is|are|s)|how (?:does|do i use)|how to use)(?: the| an?)? (.+?)(?: blocks?)?(?: for| work| used for)?$/.exec(text) || /^(?:the )?block (.+)$/.exec(text) || /^(.+) block$/.exec(text);
  return found?.[1].replace(/^block /, '') ?? null;
}

export const englishWords = text => plain(text).split(' ').filter(word => word && !STOP.has(word));
