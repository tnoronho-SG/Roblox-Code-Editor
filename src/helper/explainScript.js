// Conta o que cada bloco do script faz, com os valores escolhidos, no idioma da resposta.
import { blockDescriptions, describeBlock } from '../catalog/blockDescriptions.js';
import { language, say } from './language.js';

const NAMES = {
  'script.Parent': 'a peça do script', player: 'o jogador', 'player.Character': 'o personagem do jogador', character: 'o personagem', humanoid: 'o personagem',
  workspace: 'o mapa', 'player.Character:FindFirstChildOfClass("Humanoid")': 'o personagem do jogador', 'script.Parent.ProximityPrompt': 'o aviso da peça',
  'script.Parent.ClickDetector': 'a peça do script', true: 'verdadeiro', false: 'falso', nil: 'vazio',
};
const COMPARE = { '==': 'for igual a', '~=': 'for diferente de', '>': 'for maior que', '<': 'for menor que', '>=': 'for pelo menos', '<=': 'for no máximo' };

const seconds = value => (value === '1' ? '1 segundo' : `${value} segundos`);
const condition = p => (p.left ? (p.operator === '~=' && p.right === 'nil' ? `${p.left} existir` : `${p.left} ${COMPARE[p.operator] || p.operator} ${p.right || '(vazio)'}`) : '(falta a condição)');

const SENTENCES = {
  when_game_starts: () => 'Quando o jogo começar:',
  when_player_joined: () => 'Quando alguém entrar no jogo:',
  when_player_left: () => 'Quando alguém sair do jogo:',
  when_player_died: () => 'Quando o jogador for derrotado:',
  when_character_spawned: () => 'Toda vez que o personagem nascer:',
  when_player_touches: p => `Quando um jogador tocar em ${p.object}:`,
  when_object_touched: p => `Quando algo tocar em ${p.part}:`,
  when_mouse_click: () => 'Quando alguém clicar na peça:',
  when_proximity_prompt: () => 'Quando alguém chegar perto e apertar o botão do aviso:',
  when_key_pressed: p => `Quando apertar a tecla ${p.inputName}:`,
  when_button_clicked: () => 'Quando clicar no botão da tela:',
  every_second: () => 'Para sempre, repete:',
  wait: p => `Espera ${seconds(p.seconds)}.`,
  if_block: p => `Se ${condition(p)}:`,
  if_else_block: p => `Se ${condition(p)}:`,
  else_if_block: p => `Senão, se ${condition(p)}:`,
  else_block: () => 'Senão:',
  while_block: p => `Enquanto ${condition(p)}, repete:`,
  repeat_until_block: p => `Repete até que ${condition(p)}:`,
  repeat_block: p => `Repete ${p.times} vezes:`,
  for_block: p => `Conta de ${p.start} até ${p.finish}, guardando o número em ${p.variable}:`,
  for_step_block: p => `Conta de ${p.start} até ${p.finish}, de ${p.step} em ${p.step}, guardando o número em ${p.variable}:`,
  for_each_player_in_players_get_players: () => 'Para cada jogador do jogo:',
  cooldown_block: p => `Só uma vez a cada ${seconds(p.seconds)}:`,
  delay_block: p => `Daqui a ${seconds(p.seconds)}:`,
  spawn_block: () => 'Ao mesmo tempo que o resto, faz:',
  print_block: p => `Escreve ${p.value} na janela Output.`,
  local_set_variable: p => `Cria a variável ${p.name} e guarda nela ${p.value}.`,
  set_variable: p => `Guarda ${p.value} na variável ${p.name}.`,
  change_variable: p => `Soma ${p.value} na variável ${p.name}.`,
  property_set: p => `Em ${p.object}, muda ${p.property} para ${p.value}.`,
  tween_property: p => `Em ${p.object}, muda ${p.property} aos poucos para ${p.value}, em ${seconds(p.time)}.`,
  set_color: p => `Muda a cor de ${p.target} (vermelho ${p.r}, verde ${p.g}, azul ${p.b}).`,
  object_destroy: p => `Apaga ${p.object} do jogo.`,
  move_object_to: p => `Leva ${p.target} para a posição ${p.x}, ${p.y}, ${p.z}.`,
  move_object_by: p => `Move ${p.target}: ${p.x} para o lado, ${p.y} para cima, ${p.z} para a frente ou para trás.`,
  rotate_object_by: p => `Gira ${p.target} (${p.x}, ${p.y}, ${p.z} graus).`,
  world_object_pivot_to: p => `Leva ${p.object} para ${p.cframe}.`,
  local_clone: p => `Faz uma cópia de ${p.object} e põe no mapa.`,
  set_walk_speed: p => `Muda a velocidade do personagem para ${p.speed}. O normal é 16.`,
  set_jump_height: p => `Muda a altura do pulo para ${p.height}. O normal é 7.2.`,
  humanoid_take_damage: p => `Tira ${p.damage} de vida do personagem.`,
  heal_humanoid: p => `Devolve ${p.amount} de vida, sem passar do máximo.`,
  local_humanoid: () => 'Pega o Humanoid, a parte do personagem que cuida da vida, da velocidade e do pulo.',
  humanoid_move_to: p => `Faz o personagem andar até ${p.position}.`,
  npc_walk_path: p => `Anda até ${p.position}, desviando das paredes.`,
  leaderstat_quick: p => `Cria no placar o valor ${p.name}, começando em ${p.value}.`,
  teams_change_statistic: p => (p.value.startsWith('`-') ? `Tira ${p.value.replace('-', '')} de ${p.name} no placar.` : `Soma ${p.value} em ${p.name} no placar.`),
  teams_set_statistic: p => `No placar, coloca ${p.value} em ${p.name}.`,
  apply_velocity: p => `Empurra quem está em ${p.target} (${p.x} para o lado, ${p.y} para cima, ${p.z} para a frente ou para trás).`,
  admin_send_message_all: p => `Mostra ${p.message} para todos os jogadores.`,
  player_load_character: () => 'Faz o jogador nascer de novo.',
  screen_message: p => `Mostra ${p.message} na tela do jogador.`,
  attribute_set: p => `Anota ${p.value} em ${p.object}, com o nome ${p.name}.`,
  tools_give_tool_to_player: p => `Dá ${p.tool} para o jogador.`,
  create_explosion: p => `Faz uma explosão de tamanho ${p.radius}.`,
  datastore_safe_load: () => 'Busca o que estava salvo deste jogador.',
  datastore_safe_save: p => `Salva ${p.value} para a próxima vez que ele jogar.`,
};
const secondsEn = value => (value === '1' ? '1 second' : `${value} seconds`);
const NAMES_EN = {
  'script.Parent': "the script's part", player: 'the player', 'player.Character': "the player's character", character: 'the character', humanoid: 'the character',
  workspace: 'the map', 'player.Character:FindFirstChildOfClass("Humanoid")': "the player's character", 'script.Parent.ProximityPrompt': "the part's prompt",
  'script.Parent.ClickDetector': "the script's part", true: 'true', false: 'false', nil: 'nothing',
};
const COMPARE_EN = { '==': 'is equal to', '~=': 'is different from', '>': 'is greater than', '<': 'is less than', '>=': 'is at least', '<=': 'is at most' };
const conditionEn = p => (p.left ? (p.operator === '~=' && p.right === 'nil' ? `${p.left} exists` : `${p.left} ${COMPARE_EN[p.operator] || p.operator} ${p.right || '(empty)'}`) : '(the condition is missing)');
const SENTENCES_EN = {
  when_game_starts: () => 'When the game starts:',
  when_player_joined: () => 'When someone joins the game:',
  when_player_left: () => 'When someone leaves the game:',
  when_player_died: () => 'When the player is defeated:',
  when_character_spawned: () => 'Every time the character spawns:',
  when_player_touches: p => `When a player touches ${p.object}:`,
  when_object_touched: p => `When something touches ${p.part}:`,
  when_mouse_click: () => 'When someone clicks the part:',
  when_proximity_prompt: () => 'When someone gets close and presses the prompt button:',
  when_key_pressed: p => `When the key ${p.inputName} is pressed:`,
  when_button_clicked: () => 'When the button on the screen is clicked:',
  every_second: () => 'Forever, repeats:',
  wait: p => `Waits ${secondsEn(p.seconds)}.`,
  if_block: p => `If ${conditionEn(p)}:`,
  if_else_block: p => `If ${conditionEn(p)}:`,
  else_if_block: p => `Or else, if ${conditionEn(p)}:`,
  else_block: () => 'Or else:',
  while_block: p => `While ${conditionEn(p)}, repeats:`,
  repeat_until_block: p => `Repeats until ${conditionEn(p)}:`,
  repeat_block: p => `Repeats ${p.times} times:`,
  for_block: p => `Counts from ${p.start} to ${p.finish}, keeping the number in ${p.variable}:`,
  for_step_block: p => `Counts from ${p.start} to ${p.finish}, in steps of ${p.step}, keeping the number in ${p.variable}:`,
  for_each_player_in_players_get_players: () => 'For each player in the game:',
  cooldown_block: p => `Only once every ${secondsEn(p.seconds)}:`,
  delay_block: p => `${secondsEn(p.seconds)} from now:`,
  spawn_block: () => 'At the same time as the rest, does:',
  print_block: p => `Writes ${p.value} in the Output window.`,
  local_set_variable: p => `Creates the variable ${p.name} and keeps ${p.value} in it.`,
  set_variable: p => `Keeps ${p.value} in the variable ${p.name}.`,
  change_variable: p => `Adds ${p.value} to the variable ${p.name}.`,
  property_set: p => `In ${p.object}, changes ${p.property} to ${p.value}.`,
  tween_property: p => `In ${p.object}, slowly changes ${p.property} to ${p.value}, in ${secondsEn(p.time)}.`,
  set_color: p => `Changes the color of ${p.target} (red ${p.r}, green ${p.g}, blue ${p.b}).`,
  object_destroy: p => `Deletes ${p.object} from the game.`,
  move_object_to: p => `Takes ${p.target} to the position ${p.x}, ${p.y}, ${p.z}.`,
  move_object_by: p => `Moves ${p.target}: ${p.x} sideways, ${p.y} up, ${p.z} forward or backward.`,
  rotate_object_by: p => `Turns ${p.target} (${p.x}, ${p.y}, ${p.z} degrees).`,
  world_object_pivot_to: p => `Takes ${p.object} to ${p.cframe}.`,
  local_clone: p => `Makes a copy of ${p.object} and puts it on the map.`,
  set_walk_speed: p => `Changes the character's speed to ${p.speed}. Normal is 16.`,
  set_jump_height: p => `Changes the jump height to ${p.height}. Normal is 7.2.`,
  humanoid_take_damage: p => `Takes ${p.damage} health from the character.`,
  heal_humanoid: p => `Gives back ${p.amount} health, without going past the maximum.`,
  local_humanoid: () => 'Gets the Humanoid, the part of the character that takes care of health, speed and jumping.',
  humanoid_move_to: p => `Makes the character walk to ${p.position}.`,
  npc_walk_path: p => `Walks to ${p.position}, going around walls.`,
  leaderstat_quick: p => `Creates the value ${p.name} on the scoreboard, starting at ${p.value}.`,
  teams_change_statistic: p => (p.value.startsWith('`-') ? `Takes ${p.value.replace('-', '')} from ${p.name} on the scoreboard.` : `Adds ${p.value} to ${p.name} on the scoreboard.`),
  teams_set_statistic: p => `On the scoreboard, sets ${p.name} to ${p.value}.`,
  apply_velocity: p => `Pushes whoever is in ${p.target} (${p.x} sideways, ${p.y} up, ${p.z} forward or backward).`,
  admin_send_message_all: p => `Shows ${p.message} to all players.`,
  player_load_character: () => 'Makes the player spawn again.',
  screen_message: p => `Shows ${p.message} on the player's screen.`,
  attribute_set: p => `Writes down ${p.value} in ${p.object}, with the name ${p.name}.`,
  tools_give_tool_to_player: p => `Gives ${p.tool} to the player.`,
  create_explosion: p => `Makes an explosion of size ${p.radius}.`,
  datastore_safe_load: () => 'Gets what was saved for this player.',
  datastore_safe_save: p => `Saves ${p.value} for the next time they play.`,
};
const NAME_FIELDS = new Set(['operator', 'seconds', 'time']);

const plain = value => {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (Object.hasOwn(NAMES, text)) return say(NAMES, NAMES_EN)[text];
  const string = /^"((?:[^"\\]|\\.)*)"$/.exec(text);
  return string ? `“${string[1]}”` : `\`${text.replace(/`/g, "'")}\``;
};

export function explainBlock(node, expression) {
  const sentence = say(SENTENCES, SENTENCES_EN)[node.type];
  if (!sentence && language() !== 'pt') return describeBlock(node.type, language()).split(/(?<=[.!?])\s/)[0];
  if (!sentence) return blockDescriptions[node.type]?.split(/(?<=[.!?])\s/)[0] || 'Faz uma parte do jogo funcionar.';
  const values = Object.fromEntries(Object.entries(node.properties || {}).map(([key, value]) => {
    const text = value && typeof value === 'object' ? expression(value) : String(value ?? '');
    return [key, NAME_FIELDS.has(key) || (key === 'right' && text === 'nil') ? text : plain(text)];
  }));
  return sentence(values);
}

// Lista numerada; o que fica dentro de um bloco aparece mais para a direita.
export function explainScript(tree, expression, limit = 30) {
  const lines = [];
  const visit = (list, depth) => (list || []).forEach((node, index) => {
    const mark = depth ? '•' : `${index + 1}.`;
    lines.push(`${'    '.repeat(depth)}${mark} ${explainBlock(node, expression)}`);
    visit(node.children, depth + 1);
    if (node.bodies?.else?.length) { lines.push(`${'    '.repeat(depth)}• ${say('Senão', 'Or else')}:`); visit(node.bodies.else, depth + 1); }
  });
  visit(tree, 0);
  const rest = lines.length - limit;
  return rest > 1 ? [...lines.slice(0, limit), say(`… e mais ${rest} passos.`, `… and ${rest} more steps.`)].join('\n') : lines.join('\n');
}
