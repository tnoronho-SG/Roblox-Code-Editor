// ByteGator sem IA: reconhece a pergunta por palavras e monta a resposta com textos prontos.
import { markSteps } from './guide.js';
import { blockDefinitions } from '../catalog/blockDefinitions.js';
import { describeBlock } from '../catalog/blockDescriptions.js';
import { categories } from '../catalog/blockCategories.js';
import { englishLabels, portugueseCategories, portugueseLabels } from '../catalog/blockLabels.js';
import { retiredBlocks } from '../catalog/retiredBlocks.js';
import { blockCategory, blockTitle, groupOf, optionLabel } from '../catalog/blockGroups.js';
import { createLuauGenerator } from '../core/LuauGenerator.js';
import { walkProject } from '../core/ProjectValidator.js';
import { explainScript } from './explainScript.js';
import { contentIn, levelName } from './content.js';
import { askedName, englishWords, toPortuguese } from './englishQuestions.js';
import { language, say, setLanguage } from './language.js';
import { checkMission } from './missions.js';
import { planSteps } from './gamePlans.js';
import { applyOption, readOption } from './recipeOptions.js';
import { recipes } from './recipes.js';

const generator = createLuauGenerator(blockDefinitions);
const STOP = new Set('a o eu coloco coloca boto as os um uma de do da dos das e ou em no na nos nas para pra pro por com que se me meu minha eu voce vc é eh ser tem ter isso esse essa este esta como faco faz fazer faria quero queria criar crio monto montar colocar por ponho botar jogo roblox bloco blocos script qual quais serve usar uso ajuda ajude pode poderia preciso quando mais'.split(' '));

export const normalize = text => String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_ ]+/g, ' ').replace(/\s+/g, ' ').trim();
// moedas -> moeda, lojinha -> loja, botõezinhos -> botão
const singular = word => (word.length > 4 ? word.replace(/s$/, '').replace(/(?<=\w{3})zinh[ao]$/, '').replace(/(?<=\w{3})inh([ao])$/, '$1').replace(/oe$/, 'ao') : word);
const wordsOf = text => normalize(text).split(' ').filter(word => word && !STOP.has(word)).map(singular);

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// Aceita um erro de digitação em palavras médias e dois em palavras longas.
export function similar(a, b) {
  if (a === b) return true;
  const size = Math.min(a.length, b.length);
  if (size < 5 || Math.abs(a.length - b.length) > 2) return false;
  // Em palavra curta, uma letra trocada costuma ser outra palavra: carro e cargo, escada e espada.
  if (size <= 6 && [...a].sort().join('') === [...b].sort().join('')) return true;
  if (size === 5 && a.length === b.length) return [...a].sort().join('') === [...b].sort().join('');
  if (a[0] === b[0] && !(size === 6 && a.length === b.length && a.at(-1) === b.at(-1)) && distance(a, b) <= (size >= 8 ? 2 : 1)) return true;
  // abrir / abre / abrindo: mesmo começo, final diferente.
  return size >= 6 && a.slice(0, size - 2) === b.slice(0, size - 2);
}
const matches = (word, list) => list.some(other => similar(word, other));

const content = () => contentIn(language());
const titleOf = key => blockTitle(key, language());
const askBlock = key => `O que faz o bloco ${blockTitle(key)}?`;
const ownName = key => (portugueseLabels[key] || blockDefinitions[key].label).replace(/[[\]]/g, '');
const categoryOf = key => say(portugueseCategories[blockCategory(key)], categories[blockCategory(key)].label);
const library = Object.keys(blockDefinitions).filter(key => !retiredBlocks.has(key)).map(key => ({
  key, names: [blockTitle(key), ownName(key), englishLabels[key] || ''].map(normalize), words: [ownName(key), blockTitle(key), ...(groupOf(key) ? [optionLabel(key)] : [])].map(wordsOf),
  english: [blockTitle(key, 'en'), ...(groupOf(key) ? [optionLabel(key, 'en')] : [])],
}));
const recipeWords = recipes.map(recipe => ({ recipe, title: wordsOf(recipe.title), words: recipe.words.split(' ').map(singular) }));

function findRecipes(words) {
  return recipeWords.map(({ recipe, title, words: keys }) => ({
    recipe: recipeById(recipe.id), score: words.reduce((sum, word) => sum + (matches(word, keys) ? 2 : 0) + (matches(word, title) ? 1 : 0), 0),
  })).filter(item => item.score >= 2).sort((a, b) => b.score - a.score);
}

function findBlocks(phrase) {
  const name = normalize(phrase);
  const compare = (words, lists) => lists.filter(list => list.length && words.length).map(list => (2 * words.filter(word => matches(word, list)).length) / (words.length + list.length));
  const words = wordsOf(phrase);
  const inEnglish = language() === 'en' ? englishWords(phrase) : [];
  return library.map(item => {
    if (name && (item.names.includes(name) || (language() === 'en' && item.english.some(text => normalize(text) === name)))) return { key: item.key, score: 2 };
    const scores = [...compare(words, item.words), ...(inEnglish.length ? compare(inEnglish, item.english.map(englishWords)) : [])];
    return { key: item.key, score: Math.max(0, ...scores) };
  }).filter(item => item.score >= 0.5).sort((a, b) => b.score - a.score);
}

function searchTutorials(tutorials, words) {
  const list = tutorials.map(tutorial => ({ tutorial, keys: [...wordsOf(tutorial.key ?? tutorial.title), ...(tutorial.words ?? '').split(' ').map(singular)] }))
    .map(({ tutorial, keys }) => ({ tutorial, score: words.filter(word => matches(word, keys)).length })).sort((a, b) => b.score - a.score);
  return list.filter(item => item.score && item.score === list[0].score).map(item => item.tutorial);
}

// Código de uma etapa: as linhas do script pronto que pertencem aos blocos dela.
export function stepCode(tutorial, nodes) {
  return tutorial.parts.flatMap(part => {
    let last = 0;
    const picked = new Set();
    const number = list => list.map(node => {
      const id = `n${last += 1}`;
      if (nodes.includes(node)) picked.add(id);
      return { ...node, id, children: number(node.children) };
    });
    const { code, owners } = generator.generate(number(part.tree));
    const lines = code.split('\n').filter((line, index) => picked.has(owners[index]));
    const margin = Math.min(...lines.filter(Boolean).map(line => /^ */.exec(line)[0].length));
    return lines.map(line => line.slice(margin));
  }).join('\n');
}

// Blocos de uma etapa, com o que escolher na lista de cada um.
function stepBlocks(nodes) {
  const names = new Map();
  const add = node => {
    const { type, properties } = node;
    const { propsMeta = {}, props = {} } = blockDefinitions[type];
    const group = groupOf(type);
    const name = (group ? group.label[language()] : titleOf(type)).replace(/[,:]$/, '');
    if (!names.has(name)) names.set(name, new Set());
    if (group) names.get(name).add(optionLabel(type, language()));
    else if (type === 'advanced_enum') names.get(name).add(`${properties.enumType}, ${properties.value}`);
    else Object.keys(propsMeta).filter(key => /^(Property|Event|Method)$/.test(propsMeta[key][0])).forEach(key => names.get(name).add(properties[key] ?? props[key]));
    Object.values(properties).filter(value => value && typeof value === 'object').forEach(add);
  };
  nodes.forEach(add);
  return [...names].map(([name, choices]) => `• ${name}${choices.size ? ` → **${[...choices].join('**, **')}**` : ''}`).join('\n');
}

// Versão enviada ao aluno: cada etapa já leva o código e os nomes dos blocos.
// key: o nome em português, usado pelos botões nos dois idiomas.
export function prepareTutorial(original, inLanguage = 'pt') {
  setLanguage(inLanguage);
  const tutorial = { key: original.title, ...original };
  return { ...tutorial, parts: tutorial.parts.map(part => ({ ...part, tree: markSteps(part.tree, tutorial.steps) })), steps: tutorial.steps.map(([title, text, nodes]) => ({ title, text, blocks: stepBlocks(nodes), code: stepCode(tutorial, nodes) })) };
}

const CONCEPTS = [
  ['variavel', 'Variável', 'É uma caixinha com nome que guarda um valor, como as moedas do jogador. Você pode olhar o que tem nela ou trocar o valor.',
    'Variable', 'It is a box with a name that keeps a value, like the player\'s coins. You can look at what is in it or change the value.', 'local_set_variable'],
  ['loop laco repeticao', 'Repetição', 'Faz os mesmos blocos várias vezes, sem você montar tudo de novo. Sempre ponha um **esperar** dentro de "para sempre", para o jogo não travar.',
    'Loop', 'It does the same blocks many times, without you building everything again. Always put a **wait** inside "forever", so the game does not freeze.', 'repeat_block'],
  ['evento', 'Evento', 'É algo que acontece no jogo, como alguém entrar ou tocar em uma peça. Os blocos de dentro só rodam quando ele acontece.',
    'Event', 'It is something that happens in the game, like someone joining or touching a part. The blocks inside only run when it happens.', 'when_player_joined'],
  ['condicao', 'Condição', 'É uma pergunta de sim ou não, como "tem 10 moedas?". Os blocos de dentro do **se** só rodam quando a resposta é sim.',
    'Condition', 'It is a yes-or-no question, like "do they have 10 coins?". The blocks inside the **if** only run when the answer is yes.', 'if_block'],
  ['funcao', 'Função', 'É um grupo de blocos com nome. Você monta uma vez e chama pelo nome sempre que precisar.',
    'Function', 'It is a group of blocks with a name. You build it once and call it by name whenever you need it.', 'function_block'],
  ['parametro argumento', 'Parâmetro', 'É uma informação que você entrega para a função na hora de chamar, como quantas moedas dar.',
    'Parameter', 'It is information you hand to the function when you call it, like how many coins to give.', 'function_one_parameter_block'],
  ['propriedade', 'Propriedade', 'É uma característica de um objeto, como a cor, o tamanho ou a transparência.',
    'Property', 'It is something about an object, like its color, size or transparency.', 'property_set'],
  ['tabela lista', 'Tabela', 'É uma lista que guarda vários valores juntos, como os nomes de todas as fases.',
    'Table', 'It is a list that keeps many values together, like the names of all the levels.', 'table_list'],
  ['humanoid', 'Humanoid', 'É a parte do personagem que cuida da vida, da velocidade e do pulo.',
    'Humanoid', 'It is the part of the character that takes care of health, speed and jumping.', 'local_humanoid'],
  ['localscript servidor cliente', 'Script e LocalScript', '**Script** roda no servidor e vale para todo mundo: moedas, dano, portas. **LocalScript** roda só no computador de um jogador: teclas e botões da tela. O editor avisa qual usar, em cima do código.',
    'Script and LocalScript', '**Script** runs on the server and counts for everyone: coins, damage, doors. **LocalScript** runs only on one player\'s computer: keys and buttons on the screen. The editor tells you which one to use, above the code.'],
  ['anchored', 'Anchored', 'Quando está ligado, a peça fica presa no lugar e não cai.',
    'Anchored', 'When it is on, the part stays locked in place and does not fall.'],
  ['serverscriptservice', 'ServerScriptService', 'É a pasta do Studio onde ficam os Scripts que valem para o jogo inteiro. Ela aparece na janela **Explorer**. Passe o mouse nela, clique no **+** e escolha Script.',
    'ServerScriptService', 'It is the folder in Studio for Scripts that count for the whole game. It shows in the **Explorer** window. Move the mouse over it, click **+** and choose Script.'],
  ['serverstorage', 'ServerStorage', 'É um depósito. O que fica nele não aparece no mapa, até um script fazer uma cópia.',
    'ServerStorage', 'It is a storage room. What is in it does not appear on the map until a script makes a copy.'],
  ['workspace', 'Workspace', 'É o mapa do jogo. Tudo o que está nele aparece no mundo.',
    'Workspace', 'It is the map of the game. Everything in it appears in the world.'],
  ['proximityprompt', 'ProximityPrompt', 'É o aviso "Aperte E" que aparece quando o jogador chega perto. No **Explorer**, passe o mouse na peça, clique no **+** e procure por ProximityPrompt.',
    'ProximityPrompt', 'It is the "Press E" sign that appears when the player gets close. In the **Explorer**, move the mouse over the part, click **+** and look for ProximityPrompt.', 'when_proximity_prompt'],
  ['clickdetector', 'ClickDetector', 'Deixa uma peça ser clicada com o mouse. No **Explorer**, passe o mouse na peça, clique no **+** e procure por ClickDetector.',
    'ClickDetector', 'It lets a part be clicked with the mouse. In the **Explorer**, move the mouse over the part, click **+** and look for ClickDetector.', 'when_mouse_click'],
  ['vector3', 'Vector3', 'São três números que dizem um lugar ou tamanho: para o lado, para cima e para a frente.',
    'Vector3', 'It is three numbers that say a place or a size: sideways, up and forward.'],
  ['cframe', 'CFrame', 'Guarda duas coisas juntas: o lugar da peça e para onde ela está virada.',
    'CFrame', 'It keeps two things together: where the part is and which way it is facing.'],
  ['leaderstats', 'leaderstats', 'É a pasta do jogador que o Roblox mostra como placar, no canto da tela.',
    'leaderstats', 'It is the player\'s folder that Roblox shows as a scoreboard, in the corner of the screen.', 'leaderstat_quick'],
  ['cancollide', 'CanCollide', 'Verdadeiro: a peça é sólida. Falso: dá para passar através dela.',
    'CanCollide', 'True: the part is solid. False: players can go through it.', 'property_set'],
];

// Dúvidas comuns que não são sobre um bloco.
const FAQ = [
  [/\brobux\b/, '**Não existe Robux grátis.** Site, vídeo ou pessoa que promete isso quer roubar a sua conta. Nunca passe a sua senha.\n\nPara comprar ou ganhar Robux com um jogo, converse com um adulto da família.',
    '**There is no free Robux.** A site, video or person that promises it wants to steal your account. Never give anyone your password.\n\nTo buy Robux or earn them with a game, talk to an adult in your family.'],
  [/\b(public\w*|lanc\w*|post\w*)\b.*\b(jogo|mapa|roblox)\b/, 'No Roblox Studio, abra o menu **File** e escolha **Publish to Roblox**. Dê um nome para o jogo e confirme.\n\nAntes de deixar o jogo público, mostre para um adulto da família.',
    'In Roblox Studio, open the **File** menu and choose **Publish to Roblox**. Give the game a name and confirm.\n\nBefore making the game public, show it to an adult in your family.'],
  [/\b(salv\w*|guard\w*|perd\w*)\b.*\b(projeto|trabalho|script|blocos?)\b/, 'Clique em **Salvar**, no topo, para guardar o projeto na sua conta.\n\nPara continuar em outro computador, entre com o seu usuário e clique em **Meus projetos**.',
    'Click **Save**, at the top, to keep the project in your account.\n\nTo continue on another computer, sign in with your username and click **My projects**.'],
  [/\b(output|onde vejo o erro)\b/, 'A janela **Output** mostra as mensagens e os erros do jogo. No Roblox Studio, procure por **Output** no menu das janelas. Os erros aparecem em vermelho.',
    'The **Output** window shows the messages and errors of the game. In Roblox Studio, look for **Output** in the windows menu. Errors show in red.'],
  [/\b(lag|lagado|lagando|trav\w*|lento)\b/, 'Um jogo costuma travar quando um **para sempre** ou **enquanto** não tem um **esperar** dentro. Confira os seus.\n\nMuitas peças ou cópias no mapa também deixam o jogo lento.',
    'A game usually freezes when a **forever** or **while** does not have a **wait** inside. Check yours.\n\nToo many parts or copies on the map also make the game slow.'],
  [/\b(explorer|(coloc\w*|por|ponho|cri\w*|inser\w*) .*\b(dentro da peca|na peca|no studio))\b/, 'No Roblox Studio, a janela **Explorer** mostra tudo o que há no jogo. Passe o mouse em uma peça, clique no **+** ao lado do nome e escolha o que quer colocar dentro dela.',
    'In Roblox Studio, the **Explorer** window shows everything in the game. Move the mouse over a part, click the **+** next to its name and choose what you want to put inside it.'],
];

// Jeitos comuns de pedir um bloco sem usar o nome dele.
const HINTS = [
  [/\b(quando|se|depois que) .*\b(morre|morrer|morreu)\b/, 'when_player_died'],
  [/\b(musica|som|barulho)\b/, 'play_sound'],
  [/\b(cor|cores|pintar|colorir)\b/, 'set_color'],
  [/\b(invisivel|transparente|transparencia|tween|animar)\b/, 'tween_property'],
  [/\b(tecla|teclado)\b/, 'when_key_pressed'],
  [/\b(clicar|clique|clicarem)\b/, 'when_mouse_click'],
  [/\b(sortear|sorteio|sorte|aleatorio)\b/, 'math_random_range_block'],
  [/\b(admin|adm|administrador)\b/, 'admin_if_is_administrator'],
  [/\b(gamepass|game pass)\b/, 'gamepass_owns'],
  [/\b(apagar|destruir|sumir|remover) (a |o |uma |um )?(peca|parte|objeto|item)\b/, 'object_destroy'],
];

const DISTRESS = /\b(quero morrer|me matar|me mato|suicidio|me (bate|batem|bateu|bateram|machuca|machucam|machucou|toca|tocou|ameaca|ameacou)|(estou|to|tou) (muito )?(triste|sozinh[oa]|com medo(?! d[eoa]s? (?:zumbi|monstro|inimigo|boss|chefe|jogo|errar)))|(pediu|pede|quer|mandou|mandar)( uma| minha| a minha)* foto|(pediu|pede) segredo|quer me encontrar|bullying)\b/;
// O pedido por dentro é sempre em português; o nome do botão segue o idioma.
const button = (pt, en) => ({ label: say(pt, en), ask: pt });
const wantToCreate = () => button('Quero criar algo', 'I want to make something');
const giveChallenge = () => button('Me dê um desafio', 'Give me a challenge');
const explainMine = () => button('Explique meu script', 'Explain my script');
const whatIsWrong = () => button('O que está errado?', 'What is wrong?');
const next = () => [wantToCreate(), giveChallenge()];
const buildForMe = tree => ({ label: say('Montar para mim', 'Build it for me'), tree });
const answer = (content, actions = []) => ({ content, actions });

const recipeById = id => content().recipes.find(item => item.id === id);

function recipeAnswer(recipe, tree) {
  const steps = explainRecipe(recipe);
  const together = tree.length ? say('\n\nSe o editor já tem o script de outra peça, salve e limpe antes de começar este.', '\n\nIf the editor already has the script of another part, save it and clear the editor before starting this one.') : '';
  return answer(`**${recipe.title}**\n\n**${say('No Roblox Studio', 'In Roblox Studio')}:** ${recipe.prepare}\n\n**${say('No editor, monte assim', 'In the editor, build it like this')}:**\n${steps}\n\n**${say('Dica', 'Tip')}:** ${recipe.tip}${together}`,
    [buildForMe(recipe.tree),
      ...(content().recipeOptions[recipe.id] ? [{ label: say('Mudar do meu jeito', 'Change it my way'), ask: `Mudar a receita ${recipe.key}` }] : []),
      { label: say('O que cada parte faz?', 'What does each part do?'), ask: `Explique a receita ${recipe.key}` }]);
}

// Nomes dos blocos e os valores que mudam em relação ao padrão.
function explainRecipe(recipe) {
  const lines = [];
  const visit = (list, depth) => list.forEach(node => {
    const defaults = blockDefinitions[node.type].props || {};
    const values = Object.entries(node.properties).filter(([key, value]) => String(defaults[key]) !== value).map(([, value]) => `\`${value}\``);
    lines.push(`${'    '.repeat(depth)}• **${titleOf(node.type)}** (${categoryOf(node.type)})${values.length ? `: ${values.join(', ')}` : ''}`);
    visit(node.children, depth + 1);
  });
  visit(recipe.tree, 0);
  return lines.join('\n');
}

function conceptAnswer([, name, text, nameInEnglish, textInEnglish, block]) {
  return answer(`**${say(name, nameInEnglish)}**\n\n${say(text, textInEnglish)}`, block ? [{ label: `${say('Ver o bloco', 'See the block')} ${titleOf(block)}`, ask: askBlock(block) }] : []);
}

function blockAnswer(key, others = []) {
  const group = groupOf(key);
  const definition = blockDefinitions[key];
  const isValue = ['VALUE', 'EXPRESSION'].includes(definition.kind);
  const sample = { id: 'x', type: key, properties: { ...definition.props }, children: [], bodies: {} };
  const code = isValue ? generator.expression(sample) : generator.nodeCode(sample);
  return answer(`**${titleOf(key)}**\n\n${describeBlock(key, language())}\n\n${say('Fica na categoria', 'It is in the category')} **${categoryOf(key)}**${group ? `${say(', no bloco', ', in the block')} **${group.label[language()].replace(/[,:]$/, '')}**. ${say('Na lista dele, escolha', 'In its list, choose')} **${optionLabel(key, language())}**` : ''}. ${say('O código é', 'The code is')}:\n\`\`\`lua\n${code}\n\`\`\``,
    [{ label: say('Adicionar este bloco', 'Add this block'), block: key }, ...others.slice(0, 3).map(item => ({ label: titleOf(item.key), ask: askBlock(item.key) }))]);
}

function problemsAnswer({ tree, validation }) {
  if (!tree.length) return answer(say('O editor está vazio, então ainda não tem erro nenhum! Comece por um evento, como **quando o jogador entrar no jogo**.', 'The editor is empty, so there are no mistakes yet! Start with an event, like **when the player joins the game**.'), next());
  const types = new Map();
  let emptyAsset = null;
  walkProject(tree, node => {
    types.set(node.id, node.type);
    if (Object.values(node.properties || {}).some(value => typeof value === 'string' && value.includes('rbxassetid://0'))) emptyAsset ??= node.id;
  });
  const items = [...validation.errors, ...validation.warnings];
  if (emptyAsset) items.push({ id: emptyAsset, msg: say('O número do som ou da animação ainda é 0. Troque pelo número do que você escolheu no Roblox', 'The sound or animation number is still 0. Change it to the number of the one you chose on Roblox') });
  if (items.length) {
    const shown = items.slice(0, 3);
    const lines = shown.map((item, index) => `${index + 1}. ${types.has(item.id) ? `${say('No bloco', 'In the block')} **${titleOf(types.get(item.id))}**: ` : ''}${item.msg}${/[.?!]$/.test(item.msg) ? '' : '.'}`);
    const more = items.length > 3 ? say(`\n\nTem mais ${items.length - 3}. Arrume estes primeiro e me pergunte de novo.`, `\n\nThere are ${items.length - 3} more. Fix these first and ask me again.`) : '';
    return answer(`${say(`Achei ${items.length === 1 ? 'uma coisa' : `${items.length} coisas`} para arrumar`, `I found ${items.length === 1 ? 'one thing' : `${items.length} things`} to fix`)}:\n${lines.join('\n')}${more}`,
      shown.filter(item => types.has(item.id)).map((item, index) => ({ label: `${say('Mostrar o bloco', 'Show the block')} ${shown.length > 1 ? index + 1 : ''}`.trim(), select: item.id })));
  }
  const place = `${say('em um', 'in a')} ${validation.side === 'client' ? '**LocalScript**' : '**Script**'}`;
  return answer(say(`Não achei erro nos blocos. Se no jogo não funciona, confira:\n1. O código está ${place}, no lugar certo?\n2. Os nomes das peças no Studio estão iguais aos dos blocos? Maiúscula e minúscula contam.\n3. Abra a janela **Output** no Studio. A linha vermelha diz onde está o problema.\n4. Peças paradas precisam do Anchored ligado.`,
    `I found no mistakes in the blocks. If it does not work in the game, check:\n1. Is the code ${place}, in the right place?\n2. Are the names of the parts in Studio the same as in the blocks? Capital letters count.\n3. Open the **Output** window in Studio. The red line says where the problem is.\n4. Parts that stay still need Anchored turned on.`),
    [explainMine()]);
}

export function createLocalTutor(progress = { done: [], current: null }, readLanguage = () => 'pt') {
  const currentMission = () => content().missions.find(mission => mission.id === progress.current);

  function newMission() {
    const { missions } = content();
    const open = missions.filter(mission => !progress.done.includes(mission.id));
    const list = open.length ? open : missions;
    // Pedir outro desafio passa para o próximo da lista.
    const mission = list[(list.findIndex(item => item.id === progress.current) + 1) % list.length];
    progress.current = mission.id;
    return answer(`**${say('Desafio', 'Challenge')}: ${mission.title}**\n\n${mission.goal}\n\n${mission.steps.map(([text], index) => `${index + 1}. ${text}`).join('\n')}\n\n${say('Quando terminar, clique em Conferir.', 'When you finish, click Check.')}`,
      [checkButton(), { label: say('Outro desafio', 'Another challenge'), ask: 'Me dê outro desafio' }]);
  }

  const checkButton = () => ({ label: say('Conferir', 'Check'), ask: 'Conferir desafio' });
  function reviewMission({ tree, validation }) {
    const mission = currentMission();
    if (!mission) return newMission();
    const steps = checkMission(mission, tree);
    const list = steps.map(step => `${step.done ? '✅' : '⬜'} ${step.text}`).join('\n');
    if (steps.some(step => !step.done)) return answer(`**${mission.title}**\n${list}\n\n${say('Faça o que está sem ✅ e confira de novo.', 'Do the ones without a ✅ and check again.')}`, [checkButton()]);
    if (validation.errors.length) return answer(`**${mission.title}**\n${list}\n\n${say('Os blocos estão certos, mas ainda há um erro para arrumar.', 'The blocks are right, but there is still a mistake to fix.')}`, [whatIsWrong(), checkButton()]);
    if (!progress.done.includes(mission.id)) progress.done.push(mission.id);
    progress.current = null;
    return answer(`**${mission.title}**\n${list}\n\n${say(`Você conseguiu! 🎉 Já são ${progress.done.length} de ${content().missions.length} desafios.`, `You did it! 🎉 That is ${progress.done.length} of ${content().missions.length} challenges.`)}`, [{ label: say('Próximo desafio', 'Next challenge'), ask: 'Me dê um desafio' }]);
  }

  // Conversa em etapas aberta agora: um jogo sendo planejado ou uma receita sendo ajustada.
  let dialog = null;
  let lastRecipe = null;
  let tutorials = []; // liberados para quem está usando
  let locked = []; // só o título
  const findTutorials = words => searchTutorials(tutorials, words);
  let lesson = null; // tutorial aberto: { tutorial, step }, com step -1 na apresentação
  const cancel = () => button('Cancelar', 'Cancel');
  const finishedStep = () => button('Terminei este passo', 'I finished this step');
  const otherTutorials = () => ({ label: say('Outros tutoriais', 'Other tutorials'), ask: 'Tutoriais' });
  const goBack = () => ({ label: say('Voltar', 'Back'), ask: 'Etapa anterior' });
  const onScreen = tutorial => ({ label: say('Passo a passo na tela', 'Step by step on screen'), guide: tutorial.id });
  const otherGame = () => ({ label: say('Planejar outro jogo', 'Plan another game'), ask: 'Quero criar um jogo' });
  const guided = result => ({ ...result, own: true });

  function showRecipe(recipe, tree) {
    lesson = null;
    lastRecipe = recipe;
    const result = recipeAnswer(recipe, tree);
    if (progress.plan && progress.plan.steps[progress.plan.done] === recipe.id) result.actions.push(finishedStep());
    return result;
  }

  const buildButtons = tutorial => tutorial.parts.map(part => ({ label: part.name ? `${say('Montar', 'Build')} ${part.name.toLowerCase().split(':')[0]}` : say('Montar nos blocos', 'Build with blocks'), tree: part.tree }));
  const tutorialButton = tutorial => ({ label: `Tutorial: ${tutorial.title}`, ask: `Tutorial ${tutorial.key}` });
  const lockedText = list => (list.length ? `\n\n🔒 **${say('O professor ainda vai liberar', 'Your teacher will unlock these later')}:** ${list.map(item => item.title).join(', ')}.` : '');
  const titleButtons = list => list.map(({ title, key }) => ({ label: title, ask: `Tutorial ${key}` }));
  const inLevel = (list, level) => list.filter(item => item.level === level);
  // Só mostra os níveis que têm algum tutorial liberado. Com um nível só, vai direto para os tutoriais dele.
  function tutorialList() {
    const open = [...new Set(tutorials.map(item => item.level))];
    if (!open.length) return guided(answer(`${say('Você ainda não tem nenhum tutorial liberado. Peça para o professor.', 'You do not have any unlocked tutorials yet. Ask your teacher.')}${lockedText(locked)}`));
    if (open.length === 1) return tutorialLevel(open[0]);
    return guided(answer(say(`Escolha o nível. Se você está começando, vá pelo **${open[0]}**:`, `Choose the level. If you are just starting, go with **${levelName(open[0], 'en')}**:`), open.map(level => ({ label: `${levelName(level, language())} (${inLevel(tutorials, level).length})`, ask: `Tutoriais ${level}` }))));
  }
  function tutorialLevel(level) {
    const list = inLevel(tutorials, level);
    const others = tutorials.length > list.length ? [{ label: say('Outros níveis', 'Other levels'), ask: 'Tutoriais' }] : [];
    const text = list.length ? say('Escolha um tutorial. Você pode montar com o passo a passo na tela ou ler as etapas aqui, e no fim tem uma avaliação:', 'Choose a tutorial. You can build it with the step by step on screen or read the steps here, and there is a quiz at the end:')
      : say('Você ainda não tem nenhum tutorial liberado neste nível.', 'You do not have any unlocked tutorials at this level yet.');
    return guided(answer(`**${say('Nível', 'Level')} ${levelName(level, language())}**\n\n${text}${lockedText(inLevel(locked, level))}`, [...titleButtons(list), ...others]));
  }

  function openTutorial(tutorial) {
    lesson = { tutorial, step: -1 };
    const elements = tutorial.elements.map(([name, text]) => `• **${name}**: ${text}`).join('\n');
    return guided(answer(`**Tutorial: ${tutorial.title}**\n\n${tutorial.about}\n\n**${say('Peças principais', 'Main pieces')}:**\n${elements}\n\n**${say('No Roblox Studio', 'In Roblox Studio')}:** ${tutorial.prepare}`,
      [onScreen(tutorial), { label: say('Ler as etapas', 'Read the steps'), ask: 'Próxima etapa' }, ...buildButtons(tutorial), otherTutorials()]));
  }

  function chooseTutorial(list) {
    if (list.length < 2) return list.length ? openTutorial(list[0]) : null;
    return list.length > 5 ? null : guided(answer(say('Achei mais de um tutorial. Qual você quer?', 'I found more than one tutorial. Which one do you want?'), list.map(tutorialButton)));
  }

  function showStep(step) {
    const { tutorial } = lesson;
    if (step < 0) return openTutorial(tutorial);
    if (step >= tutorial.steps.length) {
      lesson.step = tutorial.steps.length;
      const fix = tutorial.fix ? `\n\n**${say('O que mudou em relação à imagem da aula', 'What changed from the picture in class')}:** ${tutorial.fix}` : '';
      const parts = tutorial.parts.length > 1 ? say(' São dois scripts separados: monte um, copie o código, limpe o editor e monte o outro.', ' These are two separate scripts: build one, copy the code, clear the editor and build the other.') : '';
      return guided(answer(`**${tutorial.title}**: ${say('você viu todas as etapas! Agora monte nos blocos, copie o código e teste no Studio.', 'you have seen all the steps! Now build it with blocks, copy the code and test it in Studio.')}${parts}\n\n${say('Depois, faça a **avaliação** para ganhar a sua nota.', 'Then take the **quiz** to get your grade.')}${fix}`,
        [{ label: say('Fazer avaliação', 'Take the quiz'), evaluation: tutorial.id }, onScreen(tutorial), ...buildButtons(tutorial), goBack(), otherTutorials()]));
    }
    lesson.step = step;
    const { title, text, blocks, code } = tutorial.steps[step];
    return guided(answer(`**${step + 1} ${say('de', 'of')} ${tutorial.steps.length}: ${title}**\n\n${text}\n\n${say('**Blocos** (depois da → está o que escolher na lista)', '**Blocks** (after the → is what to choose in the list)')}:\n${blocks}\n\`\`\`lua\n${code}\n\`\`\``,
      [{ label: step + 1 < tutorial.steps.length ? say('Próxima etapa', 'Next step') : say('Terminar', 'Finish'), ask: 'Próxima etapa' }, goBack(), otherTutorials()]));
  }

  function askGame() {
    dialog = { kind: 'game', plan: null, picked: [] };
    return guided(answer(say('Vamos planejar juntos! Eu faço duas perguntas e monto o passo a passo.\n\nQue tipo de jogo você quer criar?', 'Let\'s plan it together! I ask two questions and make the list of steps.\n\nWhat kind of game do you want to make?'), [...content().gamePlans.map(plan => ({ label: plan.title, ask: plan.key })), cancel()]));
  }

  function askGameQuestion(before = '') {
    const question = dialog.plan.questions[dialog.picked.length];
    return guided(answer(`${before}${question.ask}`, [...question.choices.map(item => ({ label: item.label, ask: item.key })), cancel()]));
  }

  function startGame(plan) {
    dialog = { kind: 'game', plan, picked: [] };
    return askGameQuestion(`**${plan.title}**: ${plan.about}\n\n`);
  }

  function showPlan(before = '') {
    const { plan } = progress;
    const title = content().gamePlans.find(item => item.id === plan.game).title;
    const list = plan.steps.map((id, index) => `${index < plan.done ? '✅' : '⬜'} ${index + 1}. ${recipeById(id).title}`).join('\n');
    const step = recipeById(plan.steps[plan.done]);
    if (!step) return guided(answer(`${before}**${say('Seu plano', 'Your plan')}: ${title}**\n${list}\n\n${say('Você terminou todos os passos! 🎉 Aperte **Play** no Studio, jogue e veja o que dá para melhorar.', 'You finished all the steps! 🎉 Press **Play** in Studio, play it and see what can be better.')}`, [otherGame(), giveChallenge()]));
    return guided(answer(`${before}**${say('Seu plano', 'Your plan')}: ${title}**\n${list}\n\n${say('Faça um passo de cada vez e teste no Studio antes do próximo. Cada receita é um script separado.', 'Do one step at a time and test it in Studio before the next one. Each recipe is a separate script.')}`,
      [{ label: `${say('Passo', 'Step')} ${plan.done + 1}: ${step.title}`, ask: `Como faço ${step.key}?` }, finishedStep(), otherGame()]));
  }

  function askOption(before = '') {
    const option = content().recipeOptions[dialog.recipe.id][dialog.index];
    return guided(answer(`${before}${option.ask}\n\n${say(`Escolha ou escreva ${option.text ? 'o seu texto' : 'outro número'}.`, `Choose or write ${option.text ? 'your own text' : 'another number'}.`)}`,
      [...option.choices.map(item => ({ label: item, ask: item })), button('Deixar como está', 'Leave it as it is'), cancel()]));
  }

  function startOptions(recipe) {
    dialog = { kind: 'options', recipe, index: 0, tree: recipe.tree };
    return askOption(`**${recipe.title}** ${say('do seu jeito', 'your way')}!\n\n`);
  }

  // Devolve null quando a mensagem não responde à pergunta da etapa.
  function continueDialog(question, text) {
    if (/^(cancela\w*|parar?|sair|deixa pra la)$/.test(text)) { dialog = null; return guided(answer(say('Tudo bem, cancelei. O que vamos fazer?', 'All right, cancelled. What shall we do?'), next())); }
    if (dialog.kind === 'game') {
      const words = [text, ...text.split(' ')].map(singular);
      const pick = (list, name) => list.find(item => normalize(item.key) === text || normalize(item[name]) === normalize(question)) || list.find(item => item.words.split(' ').some(word => words.includes(singular(word))));
      if (!dialog.plan) {
        const plan = pick(content().gamePlans, 'title');
        return plan ? startGame(plan) : null;
      }
      const found = pick(dialog.plan.questions[dialog.picked.length].choices, 'label');
      if (!found) return null;
      dialog.picked.push(found);
      if (dialog.picked.length < dialog.plan.questions.length) return askGameQuestion();
      progress.plan = { game: dialog.plan.id, steps: planSteps(dialog.plan, dialog.picked), done: 0 };
      dialog = null;
      return showPlan(say('Pronto! ', 'Done! '));
    }
    const options = content().recipeOptions[dialog.recipe.id];
    const option = options[dialog.index];
    if (!/^(deixar? (como esta|assim)|pular?|tanto faz)$/.test(text)) {
      const value = readOption(option, question);
      if (value === null) return option.text || !/\d/.test(question) ? null : askOption(say(`Esse número não serve aqui. Use um de ${option.min} até ${option.max}.\n\n`, `That number does not work here. Use one from ${option.min} to ${option.max}.\n\n`));
      dialog.tree = applyOption(dialog.tree, option, value);
    }
    dialog.index += 1;
    if (dialog.index < options.length) return askOption();
    const { recipe, tree } = dialog;
    dialog = null;
    lastRecipe = recipe;
    return guided(answer(`**${recipe.title}**, ${say('do seu jeito', 'your way')}:\n${explainScript(tree, generator.expression)}\n\n**${say('No Roblox Studio', 'In Roblox Studio')}:** ${recipe.prepare}`,
      [buildForMe(tree), { label: say('Mudar de novo', 'Change it again'), ask: `Mudar a receita ${recipe.key}` },
        ...(progress.plan?.steps[progress.plan.done] === recipe.id ? [finishedStep()] : [])]));
  }

  const recipeList = (text, list) => answer(text, list.map(recipe => ({ label: recipe.title, ask: `Como faço ${recipe.key}?` })));

  // O que estava aberto, refeito no idioma de agora. Nulo quando não havia nada.
  function resume() {
    setLanguage(readLanguage());
    const open = dialog;
    dialog = null;
    if (open) return open.kind === 'options' ? startOptions(recipeById(open.recipe.id)) : askGame();
    if (lesson) return showStep(lesson.step);
    return lastRecipe && showRecipe(recipeById(lastRecipe.id), []);
  }

  // Devolve null quando não reconhece a pergunta.
  // typed: a pessoa escreveu. Os botões já trazem o pedido em português.
  function reply(question, project, typed = false) {
    setLanguage(readLanguage());
    const open = dialog;
    const english = typed && language() === 'en';
    const text = normalize(english ? toPortuguese(question) : question);
    if (!open || DISTRESS.test(text) || DISTRESS.test(normalize(question))) return answerQuestion(question, project, english);
    const step = continueDialog(question, text);
    if (step) return step;
    // Mudou de assunto: responde e encerra a etapa. Se não entendeu, repete a pergunta.
    const other = answerQuestion(question, project, english);
    if (other) { if (dialog === open) dialog = null; return other; }
    if (open.kind === 'options') return askOption(say('Não entendi. ', 'I did not understand. '));
    return open.plan ? askGameQuestion(say('Não entendi essa. ', 'I did not understand that one. ')) : askGame();
  }

  function answerQuestion(question, project, english) {
    const { tree, selected } = project;
    const { recipes: allRecipes, recipeGroups, recipeOptions, gamePlans } = content();
    const wanted = english ? toPortuguese(question) : question;
    const text = normalize(wanted);
    const words = wordsOf(wanted);
    const says = pattern => pattern.test(text);

    if (says(DISTRESS) || DISTRESS.test(normalize(question))) {
      return { ...answer(say('Sinto muito que você esteja passando por isso. A culpa não é sua.\n\nEu sou só um programa e não consigo ajudar com isso, mas um adulto consegue. **Conte agora para um adulto em quem você confia**, na família ou na escola.\n\nVocê também pode ligar de graça: **Disque 100** se alguém machuca você ou pede segredo, **188** (CVV) para conversar, e **190** se estiver em perigo agora.',
        'I am so sorry you are going through this. It is not your fault.\n\nI am only a program and I cannot help with this, but an adult can. **Tell an adult you trust now**, in your family or at school.\n\nIn Brazil, you can also call for free: **Disque 100** if someone hurts you or asks you to keep a secret, **188** (CVV) to talk, and **190** if you are in danger right now. In another country, ask an adult for the emergency number.')), urgent: true };
    }
    if (says(/^explique a receita /)) {
      const recipe = allRecipes.find(item => text.endsWith(normalize(item.key)));
      if (recipe) return answer(`**${recipe.title}**, ${say('passo a passo', 'step by step')}:\n${explainScript(recipe.tree, generator.expression)}`, [buildForMe(recipe.tree)]);
    }
    if (says(/^mudar a receita /)) {
      const recipe = allRecipes.find(item => text.endsWith(normalize(item.key)));
      if (recipe && recipeOptions[recipe.id]) return startOptions(recipe);
    }
    const asked = allRecipes.find(item => text.includes(`como faco ${normalize(item.key)}`) || (english && normalize(question).includes(normalize(item.title))));
    if (asked) return showRecipe(asked, tree);
    if (lesson && says(/^(proxim[oa]( etapa| passo)?|continu\w*|avanc\w*|comecar|terminar)$/)) return showStep(lesson.step + 1);
    if (lesson && says(/^(volta\w*|(etapa |passo )?anterior)$/)) return showStep(Math.max(lesson.step - 1, -1));
    if (says(/\b(tutorial|tutoriais|aulas?)\b/)) {
      const exact = tutorials.find(tutorial => text === normalize(`Tutorial ${tutorial.key}`) || (english && normalize(question).includes(normalize(tutorial.title))));
      if (exact) return openTutorial(exact);
      const level = [...tutorials, ...locked].map(item => item.level).find(name => text.split(' ').includes(normalize(name)));
      if (level) return tutorialLevel(level);
      const topic = words.filter(word => !/^(tutorial|tutoriai|aula)$/.test(word));
      const [closed] = searchTutorials(locked, topic);
      return chooseTutorial(findTutorials(topic)) || (closed ? answer(say(`🔒 O tutorial **${closed.title}** ainda está bloqueado. Peça para o professor liberar.`, `🔒 The tutorial **${closed.title}** is still locked. Ask your teacher to unlock it.`), [{ label: say('Ver os tutoriais', 'See the tutorials'), ask: 'Tutoriais' }]) : tutorialList());
    }
    const group = recipeGroups.find(({ key }) => text === `receitas de ${normalize(key)}`);
    if (group) return guided(recipeList(`**${group.name}**: ${say('qual você quer?', 'which one do you want?')}`, group.ids.map(recipeById)));

    // Jogo inteiro, em etapas.
    if (says(/\b(terminei|acabei|fiz|pronto) (este |esse |o )?passo\b|\bpasso pronto\b|\b(proximo|outro) passo\b/)) {
      if (!progress.plan) return askGame();
      progress.plan.done = Math.min(progress.plan.done + 1, progress.plan.steps.length);
      return showPlan();
    }
    if (says(/\b(meu|o) plano\b/)) return progress.plan ? showPlan() : askGame();
    const game = /\b(?:cri\w*|faz\w*|faco|montar|planejar) (?:um |meu |outro )?(?:novo )?(?:jogo|game)(?: (?:de|do|da|com) (.+)| (.+))?$/.exec(text);
    const genre = /\b(?:cri\w*|faz\w*|faco|montar|quero) (?:um|meu) (obby|parkour|simulador|simulator|tycoon|rpg|roleplay|brookhaven)\b/.exec(text);
    if (genre) return startGame(gamePlans.find(item => item.words.split(' ').includes(genre[1])));
    if (game) {
      const topic = wordsOf(game[1] || game[2] || '');
      const plan = gamePlans.find(item => topic.some(word => matches(word, item.words.split(' ').map(singular))));
      return plan ? startGame(plan) : askGame();
    }

    // Continuação da última receita.
    if (lastRecipe) {
      if (says(/\bnao entendi\b|\bcomo assim\b|^(me )?(explica|explique)( melhor| isso| de novo| essa receita)?$/)) return answer(`${say(`Vamos por partes. A receita **${lastRecipe.title}** faz isto`, `Let's take it bit by bit. The recipe **${lastRecipe.title}** does this`)}:\n${explainScript(lastRecipe.tree, generator.expression)}\n\n**${say('Antes, no Studio', 'First, in Studio')}:** ${lastRecipe.prepare}`, [buildForMe(lastRecipe.tree)]);
      if (says(/^(sim|pode|quero|monta|monte|montar|pode montar|quero essa|faz ai)( (para|pra) mim| isso| ai| sim)?$/)) return answer(say(`Clique no botão e eu monto **${lastRecipe.title}** no editor.`, `Click the button and I will build **${lastRecipe.title}** in the editor.`), [buildForMe(lastRecipe.tree)]);
      if (says(/^(e )?(onde|aonde) (eu )?(coloco|ponho|colo|vai|fica)\b/) && words.length < 3) return answer(`**${lastRecipe.title}**\n\n${lastRecipe.prepare}\n\n${say('Depois clique em **Copiar**, em cima do código, e cole no lugar do que vier escrito no Script.', 'Then click **Copy**, above the code, and paste it over whatever is already written in the Script.')}`);
      if (recipeOptions[lastRecipe.id] && !HINTS.some(([pattern]) => says(pattern)) && says(/\b(mudar?|mudo|trocar?|troco|aument\w*|diminu\w*|personaliz\w*|mais (forte|fraco|fraca|alto|tempo|caro|cara|barato|barata|longe|perto)|(maior|menor))\b/)) {
        const others = findRecipes(words);
        if (!others.length || others[0].recipe.id === lastRecipe.id) return startOptions(lastRecipe);
      }
    }
    const faq = FAQ.find(([pattern]) => says(pattern));
    if (faq) return answer(say(faq[1], faq[2]), next());

    if (says(/\b(conferir|confere|confira|terminei|acabei|consegui)\b/)) return { ...reviewMission(project), own: true };
    if (says(/\b(desafios?|missao|missoes)\b/)) return { ...newMission(), own: true };
    if (says(/\b(explica|explique|explicar|entender|entendi|o que (o )?(meu|esse|este) (script|codigo|projeto)|faz (o )?(meu|esse|este) (script|codigo|projeto))\b/) && says(/\b(script|codigo|projeto|tudo|isso)\b/)) {
      if (!tree.length) return answer(say('O editor ainda está vazio. Coloque alguns blocos e eu explico cada um.', 'The editor is still empty. Add some blocks and I will explain each one.'), next());
      return answer(`${say('Seu script faz isto', 'Your script does this')}:\n${explainScript(tree, generator.expression)}`, [whatIsWrong()]);
    }
    if (selected && says(/\b(esse|este|desse|deste|nesse|neste) bloco\b/)) return blockAnswer(selected.type);
    if (says(/\b(err(o|os|ado|ada|ei)|bug|bugou|bugado|problemas?|conserta\w*|arruma\w*|corrig\w*)\b|nao (ta |esta )?(funciona\w*|da certo|deu certo|vai|roda\w*|aparece)|deu ruim/)) return problemsAnswer(project);
    if (says(/\b(onde|aonde)\b.*\b(cola|colo|colar|coloco|ponho|fica|vai)\b.*\b(codigo|script)\b|\bcomo (eu )?(testo|testar|uso o codigo)\b/)) {
      const client = project.validation.side === 'client';
      return answer(say(`1. Clique em **Copiar**, em cima do código.\n2. No Roblox Studio, crie um ${client ? '**LocalScript** em StarterPlayer, StarterPlayerScripts' : '**Script**. Se ele usa a "peça do script", crie dentro da peça. Se não, crie no ServerScriptService'}.\n3. Apague o que vier escrito nele, cole o código e aperte **Play**.`,
        `1. Click **Copy**, above the code.\n2. In Roblox Studio, create a ${client ? '**LocalScript** in StarterPlayer, StarterPlayerScripts' : '**Script**. If it uses "the script\'s part", create it inside the part. If not, create it in ServerScriptService'}.\n3. Delete whatever is written in it, paste the code and press **Play**.`), [whatIsWrong()]);
    }
    if (says(/\b(quem e voce|quem e vc|(voce|vc) e (uma )?(ia|robo|pessoa|humano|real)|seu nome|qual o seu nome)\b/)) return answer(say('Eu sou o ByteGator, o ajudante do editor. Sou um programa, não uma pessoa. Eu conheço os blocos, algumas receitas de jogo e desafios.', 'I am ByteGator, the editor\'s helper. I am a program, not a person. I know the blocks, some game recipes and challenges.'), next());
    if (says(/^(quero|queria) (criar|fazer) (algo|alguma coisa)$|\b(receitas?|ideias?|o que (voce|vc) (sabe|faz)|o que (eu )?posso (fazer|criar|perguntar))\b|^(me )?(ajuda|ajude|help)( ai)?$/)) {
      return guided(answer(say('Posso planejar um jogo inteiro com você ou mostrar uma receita pronta. O que você quer criar?', 'I can plan a whole game with you or show you a ready-made recipe. What do you want to make?'),
        [{ label: say('Um jogo inteiro', 'A whole game'), ask: 'Quero criar um jogo' }, button('Tutoriais', 'Tutorials'), ...(progress.plan ? [{ label: say('Continuar meu plano', 'Continue my plan'), ask: 'Meu plano' }] : []), ...recipeGroups.map(({ key, name }) => ({ label: name, ask: `Receitas de ${key}` }))]));
    }
    if (says(/^(oi|ola|oie|eai|e ai|opa|hey|hello|bom dia|boa tarde|boa noite)\b/) && words.length < 3) return answer(say('Oi! Vamos criar um jogo? Escolha por onde começar:', 'Hi! Shall we make a game? Choose where to start:'), next());
    if (says(/^(obrigad[oa]|valeu|vlw|brigad[oa]|legal|show|top|entendi|ok|beleza)\b/) && words.length < 3) return answer(say('Por nada! O que vamos fazer agora?', 'You are welcome! What shall we do now?'), next());

    // "o que faz o bloco X", "para que serve X", "o que é X"
    const inEnglish = english && askedName(question);
    const named = (inEnglish && [null, inEnglish]) || /\bbloco (?:de |do |da )?(.+)$/.exec(text) || /\b(?:o que (?:e|eh|faz|significa)|(?:para|pra) que serve|como (?:eu )?(?:uso|usa|usar|funciona))(?: (?:o|a|um|uma|os|as))? (.+)$/.exec(text);
    const concept = CONCEPTS.find(([keys]) => words.some(word => matches(word, keys.split(' '))));
    // "what is a variable": em inglês o bloco e o conceito têm o mesmo nome; quem não diz "block" quer o conceito.
    const sameName = inEnglish && !/\bblock/i.test(question) && CONCEPTS.find(item => item[3].toLowerCase() === inEnglish);
    if (sameName) return conceptAnswer(sameName);
    if (named && /^(script|localscript|local script)$/.test(named[1])) return conceptAnswer(CONCEPTS.find(([keys]) => keys.startsWith('localscript')));
    if (says(/\b(apag\w*|exclu\w*|delet\w*|remov\w*|tir\w*|desfa\w*|volt\w*)\b.*\bblocos?\b|^(como )?desfaz\w*$/)) {
      return answer(say('Clique no bloco e aperte **Delete**, ou arraste ele de volta para a lista da esquerda.\n\nApagou sem querer? Aperte **Ctrl+Z** para desfazer.', 'Click the block and press **Delete**, or drag it back to the list on the left.\n\nDeleted it by accident? Press **Ctrl+Z** to undo.'));
    }
    const exact = named && findBlocks(named[1]);
    if (exact?.[0]?.score === 2) return blockAnswer(exact[0].key);
    const found = findRecipes(words);
    const hint = HINTS.find(([pattern]) => pattern.test(text));
    if (hint && (!found.length || hint === HINTS[0])) return blockAnswer(hint[1]);
    if (concept && (named || !found.length)) return conceptAnswer(concept);
    if (named && exact.length && exact[0].score >= 0.66) return blockAnswer(exact[0].key, exact.slice(1));

    if (found.length) {
      const best = found.filter(item => item.score === found[0].score);
      const result = best.length === 1 ? showRecipe(best[0].recipe, tree) : recipeList(say('Achei mais de uma receita parecida. Qual você quer?', 'I found more than one similar recipe. Which one do you want?'), best.slice(0, 5).map(item => item.recipe));
      result.actions.push(...findTutorials(words).slice(0, 2).map(tutorialButton));
      return result;
    }
    const lessons = chooseTutorial(findTutorials(words));
    if (lessons) return lessons;
    const blocks = findBlocks(question);
    if (blocks.length) {
      return blocks[0].score >= 1 || blocks.length === 1 ? blockAnswer(blocks[0].key)
        : answer(say('Talvez um destes blocos ajude:', 'Maybe one of these blocks helps:'), blocks.slice(0, 4).map(item => ({ label: titleOf(item.key), ask: askBlock(item.key) })));
    }
    return null;
  }

  function unknown() {
    setLanguage(readLanguage());
    return answer(say('Essa eu não sei responder. Tente com menos palavras, como "como faço uma porta" ou "o que faz o bloco esperar". Ou escolha:', 'I do not know how to answer that one. Try using fewer words, like "how do I make a door" or "what does the wait block do". Or choose:'),
      [wantToCreate(), explainMine(), whatIsWrong(), giveChallenge()]);
  }

  return { reply, unknown, resume, progress,
    setTutorials(open, closed = []) {
      tutorials = open;
      locked = closed;
      // Se o professor bloqueou o tutorial aberto, ele fecha.
      if (lesson) { const tutorial = open.find(item => item.id === lesson.tutorial.id); lesson = tutorial ? { ...lesson, tutorial } : null; }
    },
    get lesson() { return lesson && { id: lesson.tutorial.id, steps: Math.min(lesson.step + 1, lesson.tutorial.steps.length), finished: lesson.step >= lesson.tutorial.steps.length }; },
    reset() { dialog = null; lastRecipe = null; lesson = null; } };
}
