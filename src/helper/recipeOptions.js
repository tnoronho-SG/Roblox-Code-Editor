// Valores que a criança pode escolher em cada receita, conversando com o ByteGator.
// parts: [bloco, campo, modelo]. Só troca onde o campo é igual ao modelo com o valor "from".
const number = (ask, from, choices, parts, min = 0, max = 1000) => ({ ask, from: String(from), choices: choices.map(String), parts, min, max });
const text = (ask, from, choices, parts) => ({ ask, from, choices, parts, text: true });

export const recipeOptions = {
  welcome: [text('O que a mensagem deve dizer depois do nome do jogador?', '!', ['! Bem-vindo ao meu jogo', '! Boa sorte'], [['screen_message', 'message', '"Oi, " .. player.Name .. "{n}"']])],
  coin: [number('Quanto vale cada moeda?', 1, [1, 5, 10], [['teams_change_statistic', 'value', '{n}']], 1)],
  spawner: [number('De quantos em quantos segundos aparece uma moeda?', 5, [2, 5, 10], [['wait', 'seconds', '{n}']], 1)],
  shop: [number('Quantas moedas custa o item?', 10, [10, 50, 100], [['if_block', 'right', '{n}'], ['teams_change_statistic', 'value', '-{n}']], 1, 100000),
    text('Que mensagem aparece quando alguém compra?', 'Você comprou a espada!', ['Boa compra!', 'Item liberado!'], [['screen_message', 'message', '"{n}"']])],
  door: [number('Por quantos segundos a porta fica aberta?', 4, [2, 4, 10], [['wait', 'seconds', '{n}']], 1, 60)],
  lava: [number('Quanto de vida a lava tira? A vida cheia é 100.', 20, [10, 20, 100], [['humanoid_take_damage', 'damage', '{n}']], 1, 100)],
  heal: [number('Quanto de vida ela devolve?', 25, [10, 25, 100], [['heal_humanoid', 'amount', '{n}']], 1, 100)],
  speed: [number('Qual vai ser a velocidade? O normal é 16.', 32, [24, 32, 60], [['set_walk_speed', 'speed', '{n}']], 1, 200),
    number('Por quantos segundos?', 5, [3, 5, 10], [['wait', 'seconds', '{n}']], 1, 60)],
  jump: [number('Qual vai ser a altura do pulo? O normal é 7.2.', 25, [15, 25, 50], [['set_jump_height', 'height', '{n}']], 1, 200),
    number('Por quantos segundos?', 5, [3, 5, 10], [['wait', 'seconds', '{n}']], 1, 60)],
  spin: [number('Quantos graus ela gira de cada vez? Número maior gira mais depressa.', 5, [2, 5, 15], [['rotate_object_by', 'y', '{n}']], 1, 90)],
  enemy: [number('De que distância ele começa a perseguir?', 40, [20, 40, 80], [['if_block', 'right', '{n}']], 5, 500)],
  bomb: [number('Quantos segundos até explodir?', 3, [1, 3, 5], [['wait', 'seconds', '{n}']], 0, 60),
    number('Qual é o tamanho da explosão?', 8, [5, 8, 20], [['create_explosion', 'radius', '{n}']], 1, 100)],
  timer: [number('A contagem começa em que número?', 10, [10, 30, 60], [['for_step_block', 'start', '{n}']], 1, 3600)],
  finish: [text('O que todos leem quando alguém chega? O nome do jogador vem antes.', 'chegou ao fim!', ['ganhou a corrida!', 'venceu o obby!'], [['admin_send_message_all', 'message', 'player.Name .. " {n}"']])],
  vanish: [number('Quantos segundos ela fica sumida?', 3, [2, 3, 5], [['wait', 'seconds', '{n}']], 1, 60)],
  conveyor: [number('Com que força a esteira empurra?', 20, [10, 20, 50], [['apply_velocity', 'z', '{n}']], 1, 200)],
  paydoor: [number('Quantas moedas custa abrir a porta?', 10, [5, 10, 50], [['if_block', 'right', '{n}'], ['teams_change_statistic', 'value', '-{n}']], 1, 100000)],
  gravity: [number('Qual vai ser a gravidade? O normal é 196.', 50, [20, 50, 100], [['property_set', 'value', '{n}']], 1, 500)],
  playtime: [number('Quantas moedas cada jogador ganha por minuto?', 5, [1, 5, 10], [['teams_change_statistic', 'value', '{n}']], 1)],
  round: [number('Quantos segundos dura a rodada?', 60, [30, 60, 120], [['wait', 'seconds', '{n}']], 5, 3600)],
  fog: [number('Até que distância dá para enxergar?', 80, [40, 80, 200], [['property_set', 'value', '{n}']], 10)],
  waves: [number('De quantos em quantos segundos aparece um inimigo?', 10, [5, 10, 20], [['wait', 'seconds', '{n}']], 2, 600)],
};

const fill = (template, value) => template.replace('{n}', () => value);

// Lê a resposta da criança. Devolve null quando não serve.
export function readOption(option, reply) {
  if (option.text) {
    const clean = reply.replace(/["\\\r\n]/g, '').trim().slice(0, 80);
    return clean || null;
  }
  const found = /-?\d+(?:[.,]\d+)?/.exec(reply)?.[0].replace(',', '.');
  if (found === undefined) return null;
  return Number(found) >= option.min && Number(found) <= option.max ? String(Number(found)) : null;
}

export function applyOption(tree, option, value) {
  return tree.map(node => {
    const properties = { ...node.properties };
    option.parts.forEach(([type, key, template]) => {
      if (node.type === type && properties[key] === fill(template, option.from)) properties[key] = fill(template, value);
    });
    return { ...node, properties, children: applyOption(node.children, option, value) };
  });
}
