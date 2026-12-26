import test from 'node:test';
import assert from 'node:assert/strict';
import { blockDefinitions } from '../src/catalog/blockDefinitions.js';
import { retiredBlocks } from '../src/catalog/retiredBlocks.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { validateProject, walkProject } from '../src/core/ProjectValidator.js';
import { normalizeVisualProjectTree } from '../src/core/VisualProjectFile.js';
import { createLocalTutor as createTutor, prepareTutorial, stepCode } from '../src/helper/localTutor.js';
import { checkMission, missions } from '../src/helper/missions.js';
import { gamePlans, planSteps } from '../src/helper/gamePlans.js';
import { applyOption, recipeOptions } from '../src/helper/recipeOptions.js';
import { recipeGroups, recipes } from '../src/helper/recipes.js';
import { suggestionsFor } from '../src/catalog/fieldSuggestions.js';
import { normalizeVisualCatalog } from '../src/core/VisualBlockDefinition.js';
import { VisualConnectionSystem } from '../src/core/VisualConnectionSystem.js';
import { tutorials } from '../src/helper/tutorials.js';

const generator = createLuauGenerator(blockDefinitions);
const node = (type, properties = {}, children = []) => ({ type, properties, children });
function project(tree = [], selected = null) {
  const full = normalizeVisualProjectTree(tree, blockDefinitions);
  return { tree: full, selected, validation: validateProject(full, blockDefinitions, generator.generate(full)) };
}
const lessons = tutorials.map(prepareTutorial);
const createLocalTutor = progress => { const tutor = createTutor(progress); tutor.setTutorials(lessons); return tutor; };
const ask = (question, current = project(), tutor = createLocalTutor()) => tutor.reply(question, current);

test('as 35 receitas usam blocos da biblioteca, campos que existem e não têm erro nem aviso', () => {
  assert.equal(recipes.length, 35);
  recipes.forEach(recipe => {
    walkProject(recipe.tree, item => {
      assert.ok(blockDefinitions[item.type] && !retiredBlocks.has(item.type), `${recipe.id}: ${item.type}`);
      Object.keys(item.properties).forEach(key => assert.ok(key in blockDefinitions[item.type].props, `${recipe.id}: ${item.type}.${key}`));
    });
    const { validation } = project(recipe.tree);
    assert.deepEqual([...validation.errors, ...validation.warnings], [], recipe.id);
    assert.notEqual(validation.side, 'client', recipe.id);
  });
});

test('entende o jeito de uma criança perguntar', () => {
  const cases = {
    'como faço uma porta abrir?': 'Porta que abre', 'quero fazer uma lojinha q vende espada': 'Loja que vende', 'como faz a moéda': 'Moeda para coletar',
    'como eu coloco pontuaçao': 'Placar de moedas', 'quero um zumbi que persegue': 'Inimigo que persegue', 'como o jogador corre mais rapido': 'mais rápido',
    'telepote': 'Teleporte', 'como salvar os dados': 'Salvar as moedas', 'fazer elevador': 'Plataforma', 'lava que mata': 'Lava que tira vida',
    'o que faz o bloco esperar?': '**esperar**', 'bloco se': '**se**', 'para que serve o imprimir': '**imprimir**', 'o que é uma variável?': '**Variável**',
    'oque é variavel': '**Variável**', 'onde eu colo o codigo?': 'Copiar', 'vc é uma ia?': 'Sou um programa', 'oi': 'Vamos criar', 'como faço uma lojinha?': 'Loja que vende', 'moedinhas': 'Moeda para coletar',
    'como mudar a cor da peça': '**definir cor**', 'tocar musica': '**tocar som**', 'quando o jogador morrer': '**quando o jogador morrer**', 'como usa o se senao': '**se / senão**',
    'me ajuda': 'receita', 'para que serve o script': 'LocalScript', 'como apagar um bloco': 'Delete',
  };
  for (const [question, expected] of Object.entries(cases)) assert.ok(ask(question)?.content.includes(expected), `${question} -> ${ask(question)?.content.slice(0, 80)}`);
});

test('toda receita é encontrada pelo próprio título e todo botão tem resposta', () => {
  const tutor = createLocalTutor();
  recipes.forEach(recipe => {
    const result = ask(`Como faço ${recipe.title}?`, project(), tutor);
    assert.ok(result.content.startsWith(`**${recipe.title}**`), recipe.id);
    [...result.actions, ...tutor.unknown().actions].filter(action => action.ask).forEach(action => assert.ok(ask(action.ask, project(), tutor), action.ask));
  });
});

test('não inventa resposta para o que não conhece', () => {
  for (const question of ['qual a capital da frança', 'quem ganhou a copa', 'quero um carro', 'asdfgh', '?']) assert.equal(ask(question), null, question);
});

test('pedido de socorro vai para um adulto, mas morrer no jogo é programação', () => {
  assert.match(ask('meu tio me bate').content, /Disque 100/);
  assert.match(ask('um cara pediu minha foto').content, /adulto/);
  assert.doesNotMatch(ask('tô com medo do zumbi do jogo').content, /Disque/);
  assert.doesNotMatch(ask('o que acontece quando o jogador morrer na lava').content, /Disque/);
});

test('explica o script com os valores do aluno', () => {
  const current = project([node('when_player_joined', {}, [node('wait', { seconds: '2' }), node('print_block', { value: '"Olá"' })])]);
  assert.match(ask('Explique meu script', current).content, /1\. Quando alguém entrar no jogo:\n {4}• Espera 2 segundos\.\n {4}• Escreve “Olá” na janela Output\./);
  assert.match(ask('o que meu script faz?', current).content, /Espera 2/);
  assert.match(ask('explique meu script').content, /vazio/);
});

test('aponta o bloco com erro', () => {
  const current = project([node('if_block', {}, [node('print_block')])]);
  const result = ask('o que está errado?', current);
  assert.match(result.content, /No bloco \*\*se\*\*/);
  assert.equal(result.actions[0].select, current.tree[0].id);
  assert.match(ask('não funciona', project([node('print_block')])).content, /Não achei erro/);
});

test('desafio só fica pronto com os blocos no lugar certo', () => {
  const tutor = createLocalTutor();
  assert.match(ask('me dê um desafio', project(), tutor).content, /Dê oi/);
  const loose = project([node('when_player_joined'), node('print_block')]);
  assert.match(ask('conferir desafio', loose, tutor).content, /✅[^\n]*\n⬜/);
  assert.match(ask('terminei', project([node('when_player_joined', {}, [node('print_block')])]), tutor).content, /1 de 8/);
  assert.match(ask('me dê um desafio', project(), tutor).content, /Conte até/);
});

test('todo desafio pode ser vencido', () => {
  const coins = node('teams_change_statistic');
  const collide = value => node('property_set', { object: 'script.Parent', property: 'CanCollide', value });
  const solutions = {
    hello: [node('when_player_joined', {}, [node('screen_message')])], count: [node('repeat_block', {}, [node('print_block'), node('wait')])],
    disco: [node('every_second', {}, [node('set_color'), node('wait'), node('set_color'), node('wait')])], danger: [node('when_player_touches', {}, [node('humanoid_take_damage')])],
    score: [node('when_player_joined', {}, [node('leaderstat_quick')]), node('when_player_touches', {}, [coins])],
    secret: [node('when_mouse_click', {}, [collide('false'), node('wait'), collide('true')])], fair: [node('when_player_touches', {}, [node('cooldown_block', {}, [coins])])],
    store: [node('if_block', { left: '1', right: '0' }, [coins]), node('else_block', {}, [node('print_block')])],
  };
  missions.forEach(mission => {
    assert.ok(checkMission(mission, project(solutions[mission.id]).tree).every(step => step.done), mission.id);
    assert.ok(checkMission(mission, []).every(step => !step.done), mission.id);
  });
});

test('planeja um jogo inteiro em etapas e guarda o progresso', () => {
  const tutor = createLocalTutor();
  const say = question => ask(question, project(), tutor);
  assert.match(say('quero criar um jogo').content, /Que tipo de jogo/);
  assert.match(say('blablabla').content, /Que tipo de jogo/);
  assert.match(say('de zumbi').content, /Quantos inimigos/);
  assert.match(say('muitos').content, /ajuda o jogador/);
  const plan = say('uma espada').content;
  assert.match(plan, /Inimigo que persegue[\s\S]*Inimigos que aparecem[\s\S]*Item para quem nasce[\s\S]*Rodadas/);
  assert.ok(say('Como faço Inimigo que persegue?').actions.some(action => action.label === 'Terminei este passo'));
  assert.match(say('terminei este passo').content, /✅ 1\.[^\n]*\n⬜ 2\./);
  assert.match(createLocalTutor(tutor.progress).reply('meu plano', project()).content, /✅ 1\./);
  assert.match(ask('quero fazer um jogo de corrida').content, /atrapalhar/);
  assert.match(ask('me ajuda a criar um obby').content, /obstáculo especial/);
  assert.match(ask('como criar um jogo').content, /Que tipo/);
  assert.doesNotMatch(ask('como faço uma lava no meu jogo').content, /Que tipo/);
  assert.doesNotMatch(ask('fazer uma escada')?.content ?? '', /receita/);
});

test('todo caminho de todo plano leva a receitas que existem', () => {
  gamePlans.forEach(plan => plan.questions[0].choices.forEach(first => plan.questions[1].choices.forEach(second => {
    const tutor = createLocalTutor();
    [`quero criar um jogo`, plan.title, first.label, second.label].forEach(question => ask(question, project(), tutor));
    assert.deepEqual(tutor.progress.plan?.steps, planSteps(plan, [first, second]), `${plan.id}: ${first.label}, ${second.label}`);
    tutor.progress.plan.steps.forEach(id => assert.ok(recipes.some(recipe => recipe.id === id), id));
    assert.ok(!(tutor.progress.plan.steps.includes('save') && tutor.progress.plan.steps.includes('scoreboard')));
  })));
  assert.deepEqual(recipeGroups.flatMap(([, ids]) => ids).sort(), recipes.map(recipe => recipe.id).sort());
});

test('muda os valores da receita e o script continua sem erro', () => {
  Object.entries(recipeOptions).forEach(([id, options]) => options.forEach(option => {
    const { tree } = recipes.find(recipe => recipe.id === id);
    option.parts.forEach(part => assert.notDeepEqual(applyOption(tree, { ...option, parts: [part] }, option.choices.find(item => item !== option.from)), tree, `${id}: ${part}`));
    const { validation } = project(applyOption(tree, option, option.choices.at(-1)));
    assert.deepEqual([...validation.errors, ...validation.warnings], [], id);
  }));
  const tutor = createLocalTutor();
  const say = question => ask(question, project(), tutor);
  say('como faço uma loja');
  assert.match(say('quero mais caro').content, /Quantas moedas custa/);
  assert.match(say('0').content, /não serve/);
  say('acho que 75');
  const result = say('Oba"); destruir("tudo');
  assert.match(result.content, /75/);
  const { tree, validation } = project(result.actions[0].tree);
  assert.deepEqual(validation.errors, []);
  const { code } = generator.generate(tree);
  assert.match(code, />= 75/);
  assert.match(code, /\+= -75/);
  assert.match(code, /"Oba\); destruir\(tudo"/);
});

test('lembra da última receita e aceita mudar de assunto no meio', () => {
  const tutor = createLocalTutor();
  const say = question => ask(question, project(), tutor);
  say('como faço lava');
  assert.match(say('não entendi').content, /Tira `20` de vida/);
  assert.match(say('onde coloco?').content, /ponha um \*\*Script\*\* dentro/);
  assert.match(say('aumentar o dano').content, /Quanto de vida/);
  assert.match(say('como faço uma porta de botão').content, /Porta que abre|mais de uma/);
  assert.match(say('meu tio me bate').content, /Disque 100/);
  tutor.reset();
  assert.equal(say('aumentar'), null);
});

test('responde dúvidas comuns do Studio', () => {
  const cases = { 'como ganhar robux gratis': 'Não existe Robux', 'como publico meu jogo': 'Publish', 'como salvo meu projeto': 'sua conta', 'o que é serverstorage': 'depósito', 'meu jogo ta travando': 'esperar', 'o que é cframe': 'CFrame',
    'plataforma que some': 'Plataforma que some', 'quero uma chave pra porta': 'Chave que abre', 'como fazer neblina': 'Neblina', 'fazer um baú': 'Baú', 'como acender a luz': 'Luz que acende', 'linha de chegada': 'Linha de chegada', 'gravidade baixa': 'Gravidade' };
  for (const [question, expected] of Object.entries(cases)) assert.ok(ask(question)?.content.includes(expected), `${question} -> ${ask(question)?.content.slice(0, 80)}`);
});

const visual = normalizeVisualCatalog(blockDefinitions);

test('os 25 tutoriais são montados com blocos da biblioteca, sem erro nem aviso', () => {
  assert.equal(tutorials.length, 25);
  assert.equal(new Set(tutorials.map(item => item.id)).size, 25);
  assert.deepEqual([...new Set(tutorials.map(item => item.level))], ['Iniciante', 'Intermediário', 'Avançado']);
  tutorials.forEach(tutorial => {
    const all = [];
    tutorial.parts.forEach(part => {
      walkProject(part.tree, item => {
        all.push(item);
        assert.ok(blockDefinitions[item.type] && !retiredBlocks.has(item.type), `${tutorial.id}: ${item.type}`);
        Object.keys(item.properties).forEach(key => assert.ok(key in blockDefinitions[item.type].props, `${tutorial.id}: ${item.type}.${key}`));
      });
      const { validation } = project(part.tree);
      assert.deepEqual([...validation.errors, ...validation.warnings], [], tutorial.id);
      assert.equal(validation.side === 'client', Boolean(part.client), tutorial.id);
    });
    // Toda etapa mostra código e nenhum bloco fica sem explicação.
    const withValues = item => [item, ...Object.values(item.properties).filter(value => value && typeof value === 'object').flatMap(withValues)];
    const shown = new Set(tutorial.steps.flatMap(([, , nodes]) => nodes).flatMap(withValues));
    // Valores encaixados combinam com o espaço, e o que é de escolher está mesmo na lista.
    all.forEach(item => Object.entries(item.properties).forEach(([key, value]) => {
      const definition = blockDefinitions[item.type];
      const place = `${tutorial.id}: ${item.type}.${key}`;
      if (value && typeof value === 'object') assert.ok(VisualConnectionSystem.canConnectValue(visual[value.type], visual[item.type].inputs.find(input => input.id === key)), place);
      else if (/^(Property|Event|Method)$/.test(definition.propsMeta[key][0])) assert.ok(suggestionsFor(item.type, key, definition, item.properties).some(group => group.values.includes(value)), `${place} = ${value}`);
    }));
    tutorial.steps.forEach(([title, , nodes]) => { assert.ok(nodes.every(item => all.includes(item)), `${tutorial.id}: ${title}`); assert.ok(stepCode(tutorial, nodes).trim(), title); });
    assert.deepEqual(all.filter(item => !shown.has(item)).map(item => item.type + JSON.stringify(item.properties)).filter(item => !/"tool".*advanced_script_parent|^advanced_script_parent/.test(item)), [], tutorial.id);
  });
});

test('percorre um tutorial em etapas', () => {
  const tutor = createLocalTutor();
  const say = question => ask(question, project(), tutor);
  assert.deepEqual(say('tutoriais').actions.map(action => action.label), ['Iniciante (8)', 'Intermediário (9)', 'Avançado (8)']);
  assert.equal(say('Tutoriais Intermediário').actions.length, 10);
  assert.match(say('tutoriais avancado').content, /Nível Avançado/);
  tutorials.forEach(tutorial => assert.ok(say(`Tutorial ${tutorial.title}`).content.startsWith(`**Tutorial: ${tutorial.title}**`), tutorial.id));
  say('tutorial da granada de fumaça');
  assert.match(say('próxima etapa').content, /^\*\*1 de 6: Usar a ferramenta/);
  assert.match(say('próximo').content, /2 de 6[\s\S]*tool\.Handle:Clone\(\)/);
  assert.match(say('voltar').content, /1 de 6/);
  assert.match(ask('como faço um campo minado').content, /Tutorial: Campo minado/);
  assert.match(ask('câmera de cima').content, /Tutorial: Câmera/);
  assert.match(ask('como faço uma arma').content, /Tutorial: Arma/);
  assert.deepEqual(ask('granada').actions.length, 2);
  assert.ok(ask('espada').actions.some(action => action.label === 'Tutorial: Espada com animação'));
});

test('argumento de método usa a variável do aluno, e texto continua texto', () => {
  const code = tree => generator.generate(project(tree).tree).code;
  const call = args => node('method_call_result_args', { result: 'item', object: 'workspace', method: 'FindFirstChild', args });
  assert.match(code([node('local_set_variable', { name: 'alvo', value: '"Porta"' }), call('alvo')]), /FindFirstChild\(alvo\)/);
  assert.match(code([call('Porta')]), /FindFirstChild\("Porta"\)/);
  assert.match(code([call('script.Nome')]), /FindFirstChild\(script\.Nome\)/);
  assert.match(code([call('"alvo"')]), /FindFirstChild\("alvo"\)/);
});
