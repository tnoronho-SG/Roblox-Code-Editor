// Tutoriais criados para completar os níveis. Mesmo formato de tutorials.js.
import { HERE, block, change, exists, findHumanoid, option, pause, scriptPlace, variable, vector } from './tutorialBlocks.js';

const COINS = '"Moedas"';
const touched = children => block('when_player_touches', { object: scriptPlace() }, children);
const random = (minimum, maximum) => block('math_random_range_block', { minimum: String(minimum), maximum: String(maximum) });
const say = message => block('screen_message', { player: 'player', message });
const sayAll = message => block('admin_send_message_all', { message });
const giveCoins = value => block('teams_change_statistic', { player: 'player', name: COINS, value: String(value) });
const newBoard = () => block('leaderstat_quick', { player: 'player', variable: 'moedas', name: COINS, value: '0' });
const attribute = (object, name) => block('attribute_get', { object, name });
const eachPlayer = children => block('for_each_player_in_players_get_players', { player: 'player' }, children);

/* ---------- Iniciante ---------- */

function welcome() {
  const wait = pause(2);
  const hello = say('"Oi, " .. player.Name .. "!"');
  const second = [pause(4), say('"Divirta-se no meu jogo!"')];
  const joined = block('when_player_joined', {}, [wait, hello, ...second]);
  return {
    id: 'welcome', level: 'Iniciante', title: 'Mensagem de boas-vindas', words: 'mensagem boas vindas bemvindo oi ola', about: 'Quem entra no jogo recebe uma mensagem com o próprio nome.',
    prepare: 'Crie um **Script** no ServerScriptService.',
    elements: [['player', 'o jogador que acabou de entrar'], ['player.Name', 'o nome dele'], ['..', 'dois pontinhos que juntam textos']],
    parts: [{ name: '', tree: [joined] }],
    steps: [['O jogador entra', 'Este evento avisa quando alguém entra no jogo.', [joined]], ['Esperar um pouco', 'São 2 segundos, para a tela do jogador terminar de carregar.', [wait]],
      ['Dizer oi com o nome', 'Os dois pontinhos juntam o texto "Oi, " com o nome do jogador.', [hello]], ['Mandar outra mensagem', 'Depois de 4 segundos aparece a segunda mensagem. Troque pelo texto que quiser!', second]],
  };
}

function disco() {
  const neon = change(scriptPlace(), 'Material', option('Material', 'Neon'));
  const color = block('set_color', { target: scriptPlace(), r: random(0, 255), g: random(0, 255), b: random(0, 255) });
  const wait = pause('0.5');
  const loop = block('every_second', {}, [color, wait]);
  return {
    id: 'disco', level: 'Iniciante', title: 'Piso de festa', words: 'festa piso cor colorido disco danca neon sortear', about: 'O chão brilha e troca de cor sozinho, como em uma pista de dança.',
    prepare: 'Crie uma peça grande e baixa, ligue o Anchored e ponha um **Script** dentro dela.',
    elements: [['Neon', 'o material que brilha'], ['vermelho, verde e azul', 'as três cores que, misturadas, formam todas as outras'], ['sortear', 'escolhe um número sem você saber qual']],
    parts: [{ name: '', tree: [neon, loop] }],
    steps: [['Fazer o piso brilhar', 'O material Neon deixa a peça acesa.', [neon]], ['Repetir para sempre', 'O que está dentro acontece de novo e de novo.', [loop]],
      ['Sortear uma cor', 'Cada cor vai de 0 a 255. O script sorteia quanto vai ter de vermelho, de verde e de azul.', [color]], ['Esperar meio segundo', 'É o tempo que cada cor fica no piso. Sem essa espera, o jogo travaria.', [wait]]],
  };
}

function lava() {
  const hurt = block('humanoid_take_damage', { humanoid: 'player.Character.Humanoid', damage: '20' });
  const cooldown = block('cooldown_block', { key: 'player.UserId', seconds: '0.5' }, [hurt]);
  const touch = touched([cooldown]);
  const look = [change(scriptPlace(), 'Material', option('Material', 'CrackedLava')), block('set_color', { target: scriptPlace(), r: '255', g: '80', b: '0' })];
  return {
    id: 'lava', level: 'Iniciante', title: 'Lava perigosa', words: 'lava dano perder vida machucar', about: 'Quem pisa na lava perde vida aos poucos.',
    prepare: 'Crie uma peça para ser a lava, ligue o Anchored e ponha um **Script** dentro dela.',
    elements: [['CrackedLava', 'o material com cara de lava'], ['tempo de recarga', 'não deixa o dano acontecer rápido demais'], ['Humanoid', 'a parte do personagem que guarda a vida']],
    parts: [{ name: '', tree: [...look, touch] }],
    steps: [['Deixar com cara de lava', 'O script troca o material e pinta a peça de laranja.', look], ['O jogador encosta', 'Este evento já descobre qual jogador tocou na lava.', [touch]],
      ['Tempo de recarga', 'Cada jogador só pode se machucar uma vez a cada meio segundo.', [cooldown]], ['Tirar vida', 'O jogador perde 20 de vida. A vida cheia é 100.', [hurt]]],
  };
}

function superJump() {
  const human = block('local_humanoid', { character: 'player.Character' });
  const high = block('set_jump_height', { humanoid: 'humanoid', height: '30' });
  const back = [pause(5), block('set_jump_height', { humanoid: 'humanoid', height: '7.2' })];
  const cooldown = block('cooldown_block', { key: 'player.UserId', seconds: '5' }, [human, high, ...back]);
  const touch = touched([cooldown]);
  return {
    id: 'super-jump', level: 'Iniciante', title: 'Super pulo', words: 'pulo pular salto alto trampolim', about: 'Quem pisa na peça pula muito alto por 5 segundos.',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.',
    elements: [['humanoid', 'a parte do personagem que cuida do pulo'], ['altura do pulo', 'o normal é 7.2']],
    parts: [{ name: '', tree: [touch] }],
    steps: [['O jogador pisa', 'O evento conta para o script qual jogador encostou na peça. O tempo de recarga evita que o efeito comece duas vezes.', [touch, cooldown]], ['Pegar o Humanoid', 'Ele é a parte do personagem que anda, pula e tem vida.', [human]],
      ['Aumentar o pulo', 'A altura passa de 7.2 para 30.', [high]], ['Voltar ao normal', 'Depois de 5 segundos, o pulo volta a ser 7.2.', back]],
  };
}

function teleport() {
  const place = variable('destino', block('object_wait_for_child', { object: 'workspace', name: '"Destino"' }));
  const touch = touched([]);
  const go = block('world_object_pivot_to', { object: 'player.Character', cframe: 'destino.CFrame + Vector3.new(0, 5, 0)' });
  const message = say('"Você foi teleportado!"');
  const cooldown = block('cooldown_block', { key: 'player.UserId', seconds: '1' }, [go, message]);
  touch.children.push(cooldown);
  return {
    id: 'teleport', level: 'Iniciante', title: 'Portal de teleporte', words: 'portal teleporte teleportar teletransporte', about: 'O jogador encosta no portal e aparece em outro lugar do mapa.',
    prepare: 'Crie duas peças e ligue o Anchored nas duas. A de chegada fica no Workspace, com o nome **Destino**. Ponha um **Script** dentro da outra, que é o portal.',
    elements: [['destino', 'a peça onde o jogador chega'], ['CFrame', 'o lugar e a direção de uma peça']],
    parts: [{ name: '', tree: [place, touch] }],
    steps: [['Achar o destino', 'O script procura a peça chamada Destino e guarda em uma variável.', [place]], ['Entrar no portal', 'O evento avisa quando um jogador encosta. O tempo de recarga evita ir várias vezes seguidas.', [touch, cooldown]],
      ['Levar o jogador', 'O personagem vai para o destino, 5 acima da peça, para não ficar preso nela.', [go]], ['Avisar', 'Uma mensagem aparece na tela de quem usou o portal.', [message]]],
  };
}

/* ---------- Intermediário ---------- */

function coins() {
  const board = newBoard();
  const joined = block('when_player_joined', {}, [board]);
  const object = variable('moeda', scriptPlace());
  const give = giveCoins(1);
  const hide = [change('moeda', 'Transparency', '1'), change('moeda', 'CanTouch', 'false')];
  const back = [pause(5), change('moeda', 'Transparency', '0'), change('moeda', 'CanTouch', 'true')];
  const cooldown = block('cooldown_block', { key: '"moeda"', seconds: '1' }, [give, ...hide, ...back]);
  const touch = block('when_player_touches', { object: 'moeda' }, [cooldown]);
  return {
    id: 'coins', level: 'Intermediário', title: 'Moedas com placar', words: 'moeda placar pontos coletar leaderstats', about: 'O jogador pega moedas, o placar sobe e a moeda volta depois de um tempo.',
    prepare: 'Para a parte 1, crie um **Script** no ServerScriptService. Para a parte 2, crie uma peça para ser a moeda, ligue o Anchored, desligue o CanCollide e ponha outro **Script** dentro dela.',
    elements: [['leaderstats', 'a pasta que o Roblox mostra como placar'], ['Moedas', 'o nome que aparece no placar'], ['CanTouch', 'diz se a peça percebe toques']],
    parts: [{ name: 'Parte 1: placar (Script)', tree: [joined] }, { name: 'Parte 2: moeda (Script)', tree: [object, touch] }],
    steps: [['O jogador entra', 'O placar precisa ser criado para cada jogador que chega.', [joined]], ['Criar o placar', 'Todos começam com 0 moedas. O nome Moedas precisa ser igual nos dois scripts.', [board]],
      ['Tocar na moeda', 'Na parte 2, o script guarda a moeda e percebe quando um jogador encosta nela.', [object, touch, cooldown]], ['Somar no placar', 'O jogador ganha 1 moeda.', [give]],
      ['Esconder a moeda', 'Ela fica invisível e para de perceber toques. Assim ninguém pega duas vezes.', hide], ['A moeda volta', 'Depois de 5 segundos ela aparece de novo.', back]],
  };
}

function elevator() {
  const start = [variable('elevador', scriptPlace()), variable('embaixo', block('world_object_position', { object: 'elevador' }))];
  const top = variable('emcima', 'embaixo + Vector3.new(0, 20, 0)');
  const move = value => [block('tween_property', { object: 'elevador', property: 'Position', value, time: '4' }), pause(6)];
  const [up, down] = [move('emcima'), move('embaixo')];
  const loop = block('every_second', {}, [...up, ...down]);
  return {
    id: 'elevator', level: 'Intermediário', title: 'Elevador que sobe e desce', words: 'elevador plataforma subir descer animar mover', about: 'Uma plataforma sobe, espera e desce sozinha, com movimento suave.',
    prepare: 'Crie uma peça larga e baixa, ligue o Anchored e ponha um **Script** dentro dela.',
    elements: [['embaixo', 'o lugar onde o elevador começa'], ['emcima', 'o lugar mais alto'], ['animar propriedade', 'muda um valor aos poucos, sem dar um salto']],
    parts: [{ name: '', tree: [...start, top, loop] }],
    steps: [['Guardar o começo', 'O script guarda a peça e o lugar onde ela está.', start], ['Calcular o topo', 'O topo é o lugar de baixo mais 20 para cima. No Vector3, o número do meio é a altura.', [top]],
      ['Repetir para sempre', 'O elevador nunca para de trabalhar.', [loop]], ['Subir', 'A animação dura 4 segundos. O script espera 6: 4 da subida e 2 parado.', up], ['Descer', 'Agora ele volta para o começo, do mesmo jeito.', down]],
  };
}

function checkpoint() {
  const save = block('attribute_set', { object: 'player', name: '"Lugar"', value: block('world_object_position', { object: 'workspace.Checkpoint' }) });
  const message = say('"Checkpoint salvo!"');
  const cooldown = block('cooldown_block', { key: 'player.UserId', seconds: '3' }, [save, message]);
  const touch = block('when_player_touches', { object: 'workspace.Checkpoint' }, [cooldown]);
  const read = [pause('0.5'), variable('lugar', attribute('player', '"Lugar"'))];
  const go = block('world_object_pivot_to', { object: 'character', cframe: 'CFrame.new(lugar + Vector3.new(0, 5, 0))' });
  const check = exists('lugar', [go]);
  const spawned = block('when_character_spawned', { player: 'player' }, [...read, check]);
  const joined = block('when_player_joined', {}, [spawned]);
  return {
    id: 'checkpoint', level: 'Intermediário', title: 'Checkpoint do obby', words: 'checkpoint obby parkour renascer salvar lugar', about: 'Quem passa pelo checkpoint renasce nele, e não no começo do jogo.',
    prepare: 'Crie uma peça no Workspace com o nome **Checkpoint** e ligue o Anchored. Depois crie um **Script** no ServerScriptService.',
    elements: [['Lugar', 'um atributo, como uma etiqueta colada no jogador'], ['CharacterAdded', 'o evento de quando o personagem nasce'], ['nil', 'quer dizer "nada", vazio']],
    parts: [{ name: '', tree: [touch, joined] }],
    steps: [['Passar no checkpoint', 'O evento percebe o jogador, e o tempo de recarga evita repetir a mensagem.', [touch, cooldown]], ['Guardar o lugar', 'O script cola no jogador uma etiqueta com o lugar do checkpoint e avisa.', [save, message]],
      ['O personagem nasce', 'Isso acontece quando o jogador entra e toda vez que ele perde.', [joined, spawned]], ['Ler a etiqueta', 'O script espera o personagem ficar pronto e lê o lugar guardado.', read],
      ['Tem lugar guardado?', 'Quem ainda não passou no checkpoint tem nil, que é nada, e nasce no começo.', [check]], ['Ir para o checkpoint', 'O personagem aparece 5 acima da peça.', [go]]],
  };
}

function shop() {
  const price = variable('preco', '10');
  const pay = block('teams_change_statistic', { player: 'player', name: COINS, value: '-preco' });
  const deliver = [block('tools_give_tool_to_player', { tool: 'ServerStorage.Espada:Clone()', player: 'player' }), say('"Você comprou a espada!"')];
  const enough = block('if_block', { left: 'player.leaderstats.Moedas.Value', operator: '>=', right: 'preco' }, [pay, ...deliver]);
  const poor = say('"Faltam moedas."');
  const otherwise = block('else_block', {}, [poor]);
  const buy = block('when_proximity_prompt', { proximityPrompt: `${HERE}.ProximityPrompt` }, [enough, otherwise]);
  return {
    id: 'shop', level: 'Intermediário', title: 'Loja de espada', words: 'loja comprar vender espada preco', about: 'O jogador troca 10 moedas por uma espada.',
    prepare: 'Faça antes o tutorial **Moedas com placar**. Guarde uma Tool no ServerStorage com o nome **Espada**. Depois crie uma peça para ser a loja e ponha nela um ProximityPrompt e um **Script**.',
    elements: [['ProximityPrompt', 'mostra a tecla para apertar quando o jogador chega perto'], ['preco', 'quanto custa a espada'], ['senão', 'o que fazer quando a resposta é "não"']],
    parts: [{ name: '', tree: [price, buy] }],
    steps: [['Definir o preço', 'O preço fica em uma variável. Para mudar, basta trocar um número.', [price]], ['Usar a loja', 'O ProximityPrompt avisa quando o jogador aperta a tecla perto da loja.', [buy]],
      ['Tem moedas?', 'O script compara as moedas do jogador com o preço. O sinal >= quer dizer "maior ou igual".', [enough]], ['Pagar', 'O sinal de menos tira do placar o valor do preço.', [pay]],
      ['Entregar a espada', 'O jogador recebe uma cópia da espada, e a original continua guardada.', deliver], ['Se faltar moeda', 'O bloco "senão" roda quando o jogador não tem o bastante.', [otherwise, poor]]],
  };
}

/* ---------- Avançado ---------- */

function saveCoins() {
  const store = variable('cofre', block('datastore_get_data_store', { name: '"MoedasDoJogo"' }));
  const board = newBoard();
  const load = block('datastore_safe_load', { result: 'salvas', dataStore: 'cofre', key: '"player_" .. player.UserId' });
  const put = block('teams_set_statistic', { player: 'player', name: COINS, value: 'salvas' });
  const found = exists('salvas', [put]);
  const mark = block('attribute_set', { object: 'player', name: '"Carregou"', value: 'success' });
  const joined = block('when_player_joined', {}, [board, load, found, mark]);
  const write = block('datastore_safe_save', { dataStore: 'cofre', key: '"player_" .. player.UserId', value: 'player.leaderstats.Moedas.Value' });
  const check = block('if_block', { left: attribute('player', '"Carregou"'), operator: '==', right: 'true' }, [write]);
  const left = block('when_player_left', {}, [check]);
  const wait = pause(3);
  const close = block('datastore_save_on_server_close', {}, [wait]);
  return {
    id: 'save-coins', level: 'Avançado', title: 'Salvar as moedas', words: 'salvar guardar datastore moeda progresso', about: 'O jogador sai do jogo e, quando volta, as moedas ainda estão lá.',
    prepare: 'Crie um **Script** no ServerScriptService. Ele já faz o placar, então apague a parte 1 do tutorial Moedas com placar. No Studio, publique o jogo e ligue o acesso à API em Game Settings, Security.',
    elements: [['DataStore', 'o cofre do Roblox, que guarda dados na internet'], ['player.UserId', 'o número de cada jogador, que nunca muda'], ['Carregou', 'a etiqueta que diz se deu para ler o cofre']],
    parts: [{ name: '', tree: [store, joined, left, close] }],
    steps: [['Abrir o cofre', 'O script pega o DataStore chamado MoedasDoJogo.', [store]], ['Criar o placar', 'Quando o jogador entra, o placar começa com 0.', [joined, board]],
      ['Ler o que estava salvo', 'A internet pode falhar, por isso o bloco tenta ler com segurança, sem parar o script.', [load]], ['Colocar no placar', 'Se havia moedas guardadas, elas voltam para o placar.', [found, put]],
      ['Marcar se deu certo', 'A etiqueta Carregou guarda se a leitura funcionou.', [mark]], ['Salvar na saída', 'Só salva se conseguiu ler antes. Assim, uma falha não troca as moedas do jogador por 0.', [left, check, write]],
      ['Dar tempo de salvar', 'Quando o servidor fecha, ele espera 3 segundos para terminar de salvar.', [close, wait]]],
  };
}

function zombie() {
  const self = variable('zumbi', scriptPlace());
  const wait = pause('0.3');
  const each = eachPlayer([]);
  const loop = block('every_second', {}, [wait, each]);
  const measure = variable('distancia', '(player.Character:GetPivot().Position - zumbi:GetPivot().Position).Magnitude');
  const walk = block('humanoid_move_to', { humanoid: 'zumbi.Humanoid', position: 'player.Character:GetPivot().Position' });
  const near = block('if_block', { left: 'distancia', operator: '<', right: '40' }, [walk]);
  const target = findHumanoid('alvo', 'player.Character');
  const hurt = block('humanoid_take_damage', { humanoid: 'alvo', damage: '15' });
  const cooldown = block('cooldown_block', { key: '"ataque"', seconds: '1' }, [hurt]);
  const alive = exists('alvo', [cooldown]);
  const close = block('if_block', { left: 'distancia', operator: '<', right: '5' }, [target, alive]);
  const check = exists('player.Character', [measure, near, close]);
  each.children.push(check);
  return {
    id: 'zombie', level: 'Avançado', title: 'Zumbi que persegue e ataca', words: 'zumbi inimigo perseguir atacar monstro npc', about: 'O zumbi corre atrás de quem chega perto e tira vida.',
    prepare: 'No Studio, crie um boneco com o Rig Builder e deixe o Anchored dele desligado. Ponha um **Script** dentro do boneco.',
    elements: [['zumbi', 'o boneco onde o script está'], ['distancia', 'quanto falta para chegar no jogador'], ['Magnitude', 'o tamanho do caminho entre dois lugares']],
    parts: [{ name: '', tree: [self, loop] }],
    steps: [['Guardar o zumbi', 'A variável zumbi guarda o boneco.', [self]], ['Olhar em volta sem parar', 'A cada 0.3 segundo, o zumbi procura de novo.', [loop, wait]],
      ['Conferir cada jogador', 'O script passa por todos os jogadores. Só continua com quem tem personagem no mapa.', [each, check]], ['Medir a distância', 'Uma posição menos a outra dá o caminho, e Magnitude diz o tamanho dele.', [measure]],
      ['Perseguir', 'Se o jogador estiver a menos de 40, o zumbi anda até ele.', [near, walk]], ['Chegou perto?', 'A menos de 5, o script procura o Humanoid do jogador, que guarda a vida.', [close, target, alive]],
      ['Atacar', 'O jogador perde 15 de vida. O tempo de recarga deixa só um ataque por segundo.', [cooldown, hurt]]],
  };
}

function rounds() {
  const loop = block('every_second', {}, []);
  const count = sayAll('"Começa em " .. i');
  const second = pause(1);
  const countdown = block('for_step_block', { variable: 'i', start: '5', finish: '1', step: '-1' }, [count, second]);
  const go = block('world_object_pivot_to', { object: 'player.Character', cframe: 'workspace.Arena.CFrame + Vector3.new(math.random(-10, 10), 5, math.random(-10, 10))' });
  const check = exists('player.Character', [go]);
  const toArena = eachPlayer([check]);
  const play = [sayAll('"Valendo!"'), pause(60)];
  const end = sayAll('"O tempo acabou!"');
  const respawn = block('player_load_character', { player: 'player' });
  const back = eachPlayer([respawn]);
  const rest = pause(10);
  loop.children.push(countdown, toArena, ...play, end, back, rest);
  return {
    id: 'rounds', level: 'Avançado', title: 'Rodadas em uma arena', words: 'rodada partida arena minigame contagem regressiva', about: 'O jogo faz uma contagem, leva todos para a arena e traz de volta no fim do tempo.',
    prepare: 'Crie uma peça grande no Workspace com o nome **Arena**, longe do começo do mapa, e ligue o Anchored. Depois crie um **Script** no ServerScriptService.',
    elements: [['i', 'o número da contagem'], ['Arena', 'o chão onde a rodada acontece'], ['LoadCharacter', 'faz o jogador nascer de novo']],
    parts: [{ name: '', tree: [loop] }],
    steps: [['Uma rodada atrás da outra', 'Quando uma rodada acaba, começa a próxima.', [loop]], ['Contagem regressiva', 'O passo -1 faz a conta andar para trás: 5, 4, 3, 2, 1.', [countdown, count, second]],
      ['Escolher quem vai', 'O script passa por todos os jogadores que têm personagem no mapa.', [toArena, check]], ['Levar para a arena', 'Os números sorteados espalham os jogadores, para um não cair em cima do outro.', [go]],
      ['Jogar', 'A rodada dura 60 segundos.', play], ['Fim da rodada', 'Todos recebem o aviso e nascem de novo no começo do mapa.', [end, back, respawn]], ['Descansar', 'São 10 segundos de pausa antes da próxima contagem.', [rest]]],
  };
}

export const moreTutorials = [welcome, disco, lava, superJump, teleport, coins, elevator, checkpoint, shop, saveCoins, zombie, rounds];
