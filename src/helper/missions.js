// Desafios do ByteGator. Cada passo é conferido nos blocos que estão no editor.
import { blockTitle } from '../catalog/blockGroups.js';
import { walkProject } from '../core/ProjectValidator.js';

// O nome vem do catálogo, então acompanha qualquer mudança na biblioteca.
const name = key => `"${blockTitle(key)}"`;

const TOUCH = ['when_player_touches', 'when_object_touched'];
const LOOPS = ['repeat_block', 'for_block', 'for_step_block'];

function find(tree, types) {
  const found = [];
  walkProject(tree, node => { if (types.includes(node.type)) found.push(node); });
  return found;
}
const has = (...types) => tree => find(tree, types).length > 0;
const inside = (outer, inner, times = 1) => tree => find(tree, outer).some(node => find(node.children, inner).length >= times);

export const missions = [
  { id: 'hello', title: 'Dê oi para quem chega', goal: 'Mostre uma mensagem quando alguém entrar no jogo.', steps: [
    [`Usar ${name('when_player_joined')}`, has('when_player_joined')],
    [`Dentro dele, usar ${name('screen_message')} ou "imprimir"`, inside(['when_player_joined'], ['screen_message', 'print_block'])]] },
  { id: 'count', title: 'Conte até acabar', goal: 'Escreva números, um por segundo, sem repetir blocos.', steps: [
    [`Usar ${name('repeat_block')}, "para" ou ${name('for_step_block')}`, has(...LOOPS)],
    ['Dentro dele, usar "imprimir"', inside(LOOPS, ['print_block'])],
    ['Dentro dele, usar "esperar"', inside(LOOPS, ['wait'])]] },
  { id: 'disco', title: 'Pista de dança', goal: 'Faça uma peça trocar de cor para sempre.', steps: [
    ['Usar "para sempre"', has('every_second')],
    [`Dentro dele, usar ${name('set_color')} duas vezes`, inside(['every_second'], ['set_color'], 2)],
    ['Dentro dele, usar "esperar" duas vezes, uma depois de cada cor', inside(['every_second'], ['wait'], 2)]] },
  { id: 'danger', title: 'Chão perigoso', goal: 'Tire vida de quem pisar na peça.', steps: [
    [`Usar ${name('when_player_touches')}`, has(...TOUCH)],
    [`Dentro dele, usar ${name('humanoid_take_damage')}`, inside(TOUCH, ['humanoid_take_damage'])]] },
  { id: 'score', title: 'Quem tem mais pontos?', goal: 'Crie um placar que ganha pontos quando alguém toca em uma peça.', steps: [
    [`Dentro de ${name('when_player_joined')}, usar ${name('leaderstat_quick')}`, inside(['when_player_joined'], ['leaderstat_quick'])],
    [`Dentro de ${name('when_player_touches')}, usar ${name('teams_change_statistic')}`, inside(TOUCH, ['teams_change_statistic'])]] },
  { id: 'secret', title: 'Passagem secreta', goal: 'Faça uma parede deixar passar por alguns segundos e depois voltar.', steps: [
    ['Usar um evento de tocar, de clicar ou de "Aperte E"', has('when_mouse_click', 'when_proximity_prompt', ...TOUCH)],
    ['Dentro do evento, mudar a propriedade CanCollide duas vezes', tree => find(tree, ['when_mouse_click', 'when_proximity_prompt', ...TOUCH]).some(node => find(node.children, ['property_set']).filter(item => item.properties.property === 'CanCollide').length >= 2)],
    ['Usar "esperar" entre as duas mudanças', inside(['when_mouse_click', 'when_proximity_prompt', ...TOUCH], ['wait'])]] },
  { id: 'fair', title: 'Sem trapaça', goal: 'Dê pontos ao tocar, mas só uma vez a cada 5 segundos.', steps: [
    [`Dentro de ${name('when_player_touches')}, usar ${name('cooldown_block')}`, inside(TOUCH, ['cooldown_block'])],
    [`Dentro da espera, usar ${name('teams_change_statistic')}`, inside(['cooldown_block'], ['teams_change_statistic'])]] },
  { id: 'store', title: 'Minha lojinha', goal: 'Só venda se o jogador tiver moedas. Senão, avise.', steps: [
    ['Usar "se" ou "se / senão"', has('if_block', 'if_else_block')],
    [`Dentro do "se", usar ${name('teams_change_statistic')} com um número negativo`, inside(['if_block', 'if_else_block'], ['teams_change_statistic'])],
    ['Avisar no "senão" quem não tem moedas', tree => inside(['else_block'], ['screen_message', 'print_block'])(tree) || find(tree, ['if_else_block']).some(node => find(node.bodies?.else, ['screen_message', 'print_block']).length > 0)]] },
];

export const checkMission = (mission, tree) => mission.steps.map(([text, test]) => ({ text, done: test(tree) }));
