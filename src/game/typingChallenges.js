// Desafios montados com os blocos do editor: o código sai do mesmo gerador.
const block = (type, properties = {}, children = []) => ({ type, properties, children });
const text = value => `"${value}"`;

export const LEVELS = {
  easy: { name: 'Iniciante', goalWpm: 8 },
  medium: { name: 'Intermediário', goalWpm: 12 },
  hard: { name: 'Avançado', goalWpm: 16 },
};
export const OWN_CODE_GOAL = 12;

export const CHALLENGES = [
  { id: 'hello', level: 'easy', title: 'Olá, Roblox!', tree: [
    block('print_block', { value: text('Oi, Roblox!') }), block('wait', { seconds: '2' }), block('print_block', { value: text('Bora jogar!') }),
  ] },
  { id: 'paint', level: 'easy', title: 'Peça vermelha', tree: [
    block('set_color', { r: '255', g: '0', b: '0' }), block('wait', { seconds: '1' }), block('object_destroy', { object: 'script.Parent' }),
  ] },
  { id: 'countdown', level: 'easy', title: 'Contagem', tree: [
    block('for_block', { variable: 'i', start: '1', finish: '5' }, [block('print_block', { value: 'i' }), block('wait', { seconds: '1' })]),
  ] },
  { id: 'welcome', level: 'medium', title: 'Boas-vindas', tree: [
    block('when_player_joined', { variableName: 'player' }, [block('print_block', { value: 'player.Name' })]),
  ] },
  { id: 'coins', level: 'medium', title: 'Loja de moedas', tree: [
    block('local_set_variable', { name: 'coins', value: '50' }),
    block('if_block', { left: 'coins', operator: '>=', right: '10' }, [block('compound_variable', { name: 'coins', operator: '-', value: '10' }), block('print_block', { value: text('Comprou!') })]),
  ] },
  { id: 'runner', level: 'medium', title: 'Super velocidade', tree: [
    block('when_mouse_click', {}, [block('set_walk_speed', { speed: '32' }), block('wait', { seconds: '5' }), block('set_walk_speed', { speed: '16' })]),
  ] },
  { id: 'lava', level: 'hard', title: 'Chão de lava', tree: [
    block('when_player_touches', { object: 'script.Parent' }, [block('humanoid_take_damage', { damage: '20' })]),
  ] },
  { id: 'reward', level: 'hard', title: 'Prêmio para todos', tree: [
    block('function_one_parameter_block', { name: 'giveCoins', parameter: 'amount' }, [
      block('for_each_player_in_players_get_players', { player: 'player' }, [block('teams_change_statistic', { name: text('Coins'), value: 'amount' })]),
    ]),
    block('call_function_arguments_block', { name: 'giveCoins', arguments: '100' }),
  ] },
  { id: 'door', level: 'hard', title: 'Porta que some', tree: [
    block('when_proximity_prompt', { proximityPrompt: 'script.Parent.ProximityPrompt' }, [
      block('tween_property', { property: 'Transparency', value: '1', time: '2' }), block('wait', { seconds: '2' }),
      block('property_set', { object: 'script.Parent', property: 'CanCollide', value: 'false' }),
    ]),
  ] },
];

export function challengeTree(challenge, definitions) {
  let next = 0;
  const build = node => ({
    ...node, id: `${challenge.id}-${next++}`, properties: { ...definitions[node.type].props, ...node.properties }, children: node.children.map(build),
  });
  return challenge.tree.map(build);
}
