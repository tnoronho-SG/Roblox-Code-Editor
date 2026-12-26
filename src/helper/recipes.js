// Receitas do ByteGator: jogos pequenos montados com os blocos do editor.
// O passo a passo mostrado para a criança é montado a partir de "tree".
const block = (type, properties = {}, children = []) => ({ type, properties, children });
const HERE = 'script.Parent';
const COINS = '"Moedas"';
const touch = (...children) => block('when_player_touches', { object: HERE }, children);
const pause = seconds => block('wait', { seconds: String(seconds) });

export const recipes = [
  { id: 'welcome', title: 'Mensagem de boas-vindas', words: 'mensagem recado boas vindas bemvindo oi ola tela aviso texto',
    prepare: 'Crie um **Script** dentro do ServerScriptService.', tip: 'Troque o texto entre aspas pela sua mensagem.',
    tree: [block('when_player_joined', {}, [block('screen_message', { player: 'player', message: '"Oi, " .. player.Name .. "!"' })])] },
  { id: 'scoreboard', title: 'Placar de moedas', words: 'placar pontos pontuacao score leaderstats leaderboard ranking contar',
    prepare: 'Crie um **Script** dentro do ServerScriptService.', tip: 'O nome "Moedas" precisa ser igual em todos os scripts que usam esse placar.',
    tree: [block('when_player_joined', {}, [block('leaderstat_quick', { player: 'player', variable: 'coins', name: COINS, value: '0' })])] },
  { id: 'coin', title: 'Moeda para coletar', words: 'moeda dinheiro coletar pegar coin gema estrela item',
    prepare: 'Faça primeiro a receita **Placar de moedas** (ou **Salvar as moedas do jogador**). Depois crie uma peça para ser a moeda, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Mude o 1 para a moeda valer mais.',
    tree: [touch(block('cooldown_block', { key: '"coin"', seconds: '1' }, [block('teams_change_statistic', { player: 'player', name: COINS, value: '1' }), block('object_destroy', { object: HERE })]))] },
  { id: 'spawner', title: 'Moedas que aparecem sozinhas', words: 'aparecer sozinho gerar gerador spawn spawnar aleatorio surgir copia clonar chuva',
    prepare: 'Guarde a sua moeda pronta dentro do ServerStorage, com o nome **Moeda**. Depois crie um **Script** no ServerScriptService.', tip: 'Os números -50 e 50 são até onde as moedas podem aparecer.',
    tree: [block('every_second', {}, [pause(5), block('local_clone', { name: 'coinCopy', object: 'ServerStorage.Moeda', cframe: 'CFrame.new(math.random(-50, 50), 5, math.random(-50, 50))' })])] },
  { id: 'shop', title: 'Loja que vende um item', words: 'loja comprar vender compra venda item espada preco shop ferramenta',
    prepare: 'Faça primeiro o **Placar de moedas**. Guarde uma ferramenta no ServerStorage com o nome **Espada**. Depois crie uma peça, ponha um ProximityPrompt nela e um **Script** ao lado dele.', tip: 'O 10 aparece duas vezes: na pergunta e no desconto. Mude os dois juntos.',
    tree: [block('when_proximity_prompt', { proximityPrompt: `${HERE}.ProximityPrompt` }, [
      block('if_block', { left: 'player.leaderstats.Moedas.Value', operator: '>=', right: '10' }, [
        block('teams_change_statistic', { player: 'player', name: COINS, value: '-10' }),
        block('tools_give_tool_to_player', { tool: 'ServerStorage.Espada:Clone()', player: 'player' }),
        block('screen_message', { player: 'player', message: '"Você comprou a espada!"' })]),
      block('else_block', {}, [block('screen_message', { player: 'player', message: '"Faltam moedas."' })])])] },
  { id: 'save', title: 'Salvar as moedas do jogador', words: 'salvar guardar save datastore gravar progresso perder dados sair voltar',
    prepare: 'Crie um **Script** no ServerScriptService. Ele já faz o placar, então não use junto com a receita Placar de moedas. No Studio, ligue o acesso à API em Game Settings, Security.', tip: 'Ele só salva se conseguiu carregar antes. Assim ninguém perde moedas quando a internet falha.',
    tree: [block('local_set_variable', { name: 'coinStore', value: 'DataStoreService:GetDataStore("Moedas")' }),
      block('when_player_joined', {}, [
        block('leaderstat_quick', { player: 'player', variable: 'coins', name: COINS, value: '0' }),
        block('datastore_safe_load', { result: 'savedCoins', dataStore: 'coinStore', key: '"player_" .. player.UserId' }),
        block('if_block', { left: 'savedCoins', operator: '~=', right: 'nil' }, [block('teams_set_statistic', { player: 'player', name: COINS, value: 'savedCoins' })]),
        block('attribute_set', { object: 'player', name: '"Carregou"', value: 'success' })]),
      block('when_player_left', {}, [
        block('if_block', { left: 'player:GetAttribute("Carregou")', operator: '==', right: 'true' }, [
          block('datastore_safe_save', { dataStore: 'coinStore', key: '"player_" .. player.UserId', value: 'player.leaderstats.Moedas.Value' })])])] },
  { id: 'door', title: 'Porta que abre com um botão', words: 'porta abrir fechar portao entrada aperte proximityprompt passagem',
    prepare: 'Crie uma peça para ser a porta e ligue o Anchored. Dentro dela, ponha um ProximityPrompt e um **Script**.', tip: 'Transparency 1 deixa invisível. CanCollide falso deixa passar.',
    tree: [block('when_proximity_prompt', { proximityPrompt: `${HERE}.ProximityPrompt` }, [
      block('tween_property', { object: HERE, property: 'Transparency', value: '0.8', time: '1' }),
      block('property_set', { object: HERE, property: 'CanCollide', value: 'false' }), pause(4),
      block('property_set', { object: HERE, property: 'CanCollide', value: 'true' }),
      block('tween_property', { object: HERE, property: 'Transparency', value: '0', time: '1' })])] },
  { id: 'checkpoint', title: 'Checkpoint para renascer', words: 'checkpoint renascer nascer respawn voltar posicao fase obby parkour',
    prepare: 'Crie uma peça no Workspace com o nome **Checkpoint**. Depois crie um **Script** no ServerScriptService.', tip: 'Para ter outro checkpoint, repita só o primeiro evento com o nome da outra peça.',
    tree: [block('when_player_touches', { object: 'workspace.Checkpoint' }, [block('attribute_set', { object: 'player', name: '"Checkpoint"', value: 'workspace.Checkpoint.Position' })]),
      block('when_player_joined', {}, [block('when_character_spawned', { player: 'player' }, [pause('0.5'),
        block('if_block', { left: 'player:GetAttribute("Checkpoint")', operator: '~=', right: 'nil' }, [
          block('world_object_pivot_to', { object: 'character', cframe: 'CFrame.new(player:GetAttribute("Checkpoint") + Vector3.new(0, 5, 0))' })])])])] },
  { id: 'lava', title: 'Lava que tira vida', words: 'lava dano vida machucar matar morrer perigo espinho armadilha veneno',
    prepare: 'Crie uma peça para ser a lava, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'A vida cheia é 100. Use 100 no dano para a lava derrotar na hora.',
    tree: [touch(block('cooldown_block', { key: 'player.UserId', seconds: '0.5' }, [block('humanoid_take_damage', { damage: '20' })]))] },
  { id: 'heal', title: 'Peça que cura', words: 'curar cura vida saude recuperar kit medico',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Mude o 25 para curar mais ou menos.',
    tree: [touch(block('cooldown_block', { key: 'player.UserId', seconds: '2' }, [block('local_humanoid', { character: 'player.Character' }), block('heal_humanoid', { humanoid: 'humanoid', amount: '25' })]))] },
  { id: 'speed', title: 'Peça que deixa mais rápido', words: 'rapido velocidade correr speed turbo veloz corrida',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'A velocidade normal é 16.',
    tree: [touch(block('set_walk_speed', { character: 'player.Character', speed: '32' }), pause(5), block('set_walk_speed', { character: 'player.Character', speed: '16' }))] },
  { id: 'jump', title: 'Peça que dá super pulo', words: 'pulo pular alto salto saltar trampolim jump',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'A altura normal do pulo é 7.2. Em números com vírgula, use ponto.',
    tree: [touch(block('local_humanoid', { character: 'player.Character' }), block('set_jump_height', { humanoid: 'humanoid', height: '25' }), pause(5), block('set_jump_height', { humanoid: 'humanoid', height: '7.2' }))] },
  { id: 'teleport', title: 'Teleporte para outro lugar', words: 'teleporte teleportar teletransporte portal levar transportar',
    prepare: 'Crie duas peças com o Anchored ligado. Dê o nome **Destino** para a peça de chegada. Ponha um **Script** dentro da peça de saída.', tip: 'O 5 faz o jogador chegar um pouco acima da peça, sem ficar preso.',
    tree: [touch(block('world_object_pivot_to', { object: 'player.Character', cframe: 'workspace.Destino.CFrame + Vector3.new(0, 5, 0)' }))] },
  { id: 'platform', title: 'Plataforma que vai e volta', words: 'plataforma mover mexer andar elevador vai volta subir descer',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Vector3.new(0, 0, 30) anda para o lado. Troque para (0, 30, 0) e vira um elevador.',
    tree: [block('local_set_variable', { name: 'startPosition', value: `${HERE}.Position` }),
      block('every_second', {}, [
        block('tween_property', { object: HERE, property: 'Position', value: 'startPosition + Vector3.new(0, 0, 30)', time: '3' }), pause(4),
        block('tween_property', { object: HERE, property: 'Position', value: 'startPosition', time: '3' }), pause(4)])] },
  { id: 'spin', title: 'Peça que gira sem parar', words: 'girar gira rodar rotacao helice ventilador',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Aumente o 5 para girar mais depressa.',
    tree: [block('every_second', {}, [block('rotate_object_by', { target: HERE, x: '0', y: '5', z: '0' }), pause('0.03')])] },
  { id: 'npc', title: 'NPC que passeia', words: 'npc boneco passear patrulha caminhar guarda robo',
    prepare: 'Ponha um boneco no mapa, com o Anchored desligado. Crie duas peças no Workspace com os nomes **PontoA** e **PontoB**. Ponha um **Script** dentro do boneco.', tip: 'O NPC desvia das paredes sozinho.',
    tree: [block('every_second', {}, [
      block('npc_walk_path', { character: HERE, position: 'workspace.PontoA.Position' }), pause(2),
      block('npc_walk_path', { character: HERE, position: 'workspace.PontoB.Position' }), pause(2)])] },
  { id: 'enemy', title: 'Inimigo que persegue', words: 'inimigo perseguir seguir zumbi monstro vilao atacar chefe boss',
    prepare: 'Ponha um boneco no mapa, com o Anchored desligado, e um **Script** dentro dele.', tip: 'O 40 é a distância em que ele começa a perseguir.',
    tree: [block('every_second', {}, [pause('0.5'), block('for_each_player_in_players_get_players', { player: 'player' }, [
      block('if_block', { left: 'player.Character', operator: '~=', right: 'nil' }, [
        block('if_block', { left: `(player.Character:GetPivot().Position - ${HERE}:GetPivot().Position).Magnitude`, operator: '<', right: '40' }, [
          block('humanoid_move_to', { humanoid: `${HERE}.Humanoid`, position: 'player.Character:GetPivot().Position' })])])])])] },
  { id: 'bomb', title: 'Bomba que explode', words: 'bomba explodir explosao dinamite tnt',
    prepare: 'Crie uma peça e ponha dentro dela um ClickDetector e um **Script**.', tip: 'O raio é o tamanho da explosão. Quem estiver perto é derrotado!',
    tree: [block('when_mouse_click', { clickDetector: `${HERE}.ClickDetector` }, [
      block('set_color', { target: HERE, r: '255', g: '0', b: '0' }), pause(3),
      block('create_explosion', { position: `${HERE}.Position`, radius: '8' }), block('object_destroy', { object: HERE })])] },
  { id: 'timer', title: 'Contagem regressiva na parede', words: 'tempo cronometro contagem regressiva relogio timer segundos rodada',
    prepare: 'Crie uma peça. Dentro dela ponha um SurfaceGui, e dentro dele um TextLabel. Depois ponha um **Script** na peça.', tip: 'O primeiro número é onde a contagem começa.',
    tree: [block('for_step_block', { variable: 'i', start: '10', finish: '0', step: '-1' }, [
      block('property_set', { object: `${HERE}.SurfaceGui.TextLabel`, property: 'Text', value: 'tostring(i)' }), pause(1)])] },
  { id: 'daynight', title: 'Dia e noite', words: 'dia noite sol lua ceu escurecer amanhecer hora clima iluminacao',
    prepare: 'Crie um **Script** no ServerScriptService.', tip: 'Aumente o 0.1 para o dia passar mais depressa.',
    tree: [block('every_second', {}, [block('property_set', { object: 'Lighting', property: 'ClockTime', value: '(Lighting.ClockTime + 0.1) % 24' }), pause('0.1')])] },
  { id: 'finish', title: 'Linha de chegada', words: 'chegada chegar final vencer vencedor vitoria linha terminar trofeu',
    prepare: 'Crie uma peça no fim do caminho, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Todos os jogadores veem a mensagem com o nome de quem chegou.',
    tree: [touch(block('cooldown_block', { key: 'player.UserId', seconds: '10' }, [block('admin_send_message_all', { message: 'player.Name .. " chegou ao fim!"' })]))] },
  { id: 'vanish', title: 'Plataforma que some', words: 'sumir some desaparecer desaparece falsa quebrar cair chao',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Ela demora 1 segundo para sumir. É o tempo de o jogador pular para a próxima.',
    tree: [touch(block('cooldown_block', { key: '"vanish"', seconds: '1' }, [
      block('tween_property', { object: HERE, property: 'Transparency', value: '1', time: '1' }), pause(1),
      block('property_set', { object: HERE, property: 'CanCollide', value: 'false' }), pause(3),
      block('property_set', { object: HERE, property: 'CanCollide', value: 'true' }),
      block('property_set', { object: HERE, property: 'Transparency', value: '0' })]))] },
  { id: 'conveyor', title: 'Esteira que empurra', words: 'esteira empurrar empurra escorregar vento',
    prepare: 'Crie uma peça comprida, ligue o Anchored e ponha um **Script** dentro dela.', tip: 'Se ela empurrar para o lado errado, use um número com menos na frente, como -20.',
    tree: [block('apply_velocity', { target: HERE, x: '0', y: '0', z: '20' })] },
  { id: 'light', title: 'Luz que acende e apaga', words: 'luz lampada acender acende apagar apaga interruptor lanterna poste',
    prepare: 'Crie uma peça para ser a lâmpada. Dentro dela ponha um PointLight, um ClickDetector e um **Script**.', tip: 'A palavra "not" troca ligado por desligado.',
    tree: [block('when_mouse_click', { clickDetector: `${HERE}.ClickDetector` }, [block('property_set', { object: `${HERE}.PointLight`, property: 'Enabled', value: `not ${HERE}.PointLight.Enabled` })])] },
  { id: 'chest', title: 'Baú com prêmio surpresa', words: 'bau premio surpresa tesouro recompensa sortear presente',
    prepare: 'Faça primeiro o **Placar de moedas**. Depois crie uma peça para ser o baú e ponha nela um ProximityPrompt e um **Script**.', tip: 'O prêmio é um número sorteado de 5 a 20. Cada jogador abre de novo depois de 60 segundos.',
    tree: [block('when_proximity_prompt', { proximityPrompt: `${HERE}.ProximityPrompt` }, [block('cooldown_block', { key: 'player.UserId', seconds: '60' }, [
      block('local_set_variable', { name: 'prize', value: 'math.random(5, 20)' }),
      block('teams_change_statistic', { player: 'player', name: COINS, value: 'prize' }),
      block('screen_message', { player: 'player', message: '"Você ganhou " .. prize .. " moedas!"' })])])] },
  { id: 'paydoor', title: 'Porta que custa moedas', words: 'porta pagar custa area liberar desbloquear',
    prepare: 'Faça primeiro o **Placar de moedas**. Depois crie uma peça para ser a porta, ligue o Anchored e ponha nela um ProximityPrompt e um **Script**.', tip: 'A porta abre para todo mundo por 3 segundos.',
    tree: [block('when_proximity_prompt', { proximityPrompt: `${HERE}.ProximityPrompt` }, [
      block('if_block', { left: 'player.leaderstats.Moedas.Value', operator: '>=', right: '10' }, [
        block('teams_change_statistic', { player: 'player', name: COINS, value: '-10' }),
        block('property_set', { object: HERE, property: 'Transparency', value: '0.8' }),
        block('property_set', { object: HERE, property: 'CanCollide', value: 'false' }), pause(3),
        block('property_set', { object: HERE, property: 'CanCollide', value: 'true' }),
        block('property_set', { object: HERE, property: 'Transparency', value: '0' })]),
      block('else_block', {}, [block('screen_message', { player: 'player', message: '"Faltam moedas."' })])])] },
  { id: 'key', title: 'Chave que abre a porta', words: 'chave trancada trancar destrancar cadeado',
    prepare: 'Crie duas peças no Workspace com o Anchored ligado e os nomes **Chave** e **Porta**. Depois crie um **Script** no ServerScriptService.', tip: 'Cada jogador precisa pegar a chave. A porta anota quem já pegou.',
    tree: [block('when_player_touches', { object: 'workspace.Chave' }, [block('cooldown_block', { key: 'player.UserId', seconds: '3' }, [
      block('attribute_set', { object: 'player', name: '"TemChave"', value: 'true' }), block('screen_message', { player: 'player', message: '"Você achou a chave!"' })])]),
    block('when_player_touches', { object: 'workspace.Porta' }, [block('if_block', { left: 'player:GetAttribute("TemChave")', operator: '==', right: 'true' }, [
      block('property_set', { object: 'workspace.Porta', property: 'CanCollide', value: 'false' }), pause(3),
      block('property_set', { object: 'workspace.Porta', property: 'CanCollide', value: 'true' })])])] },
  { id: 'laser', title: 'Laser que liga e desliga', words: 'laser piscar pisca ligar desligar raio',
    prepare: 'Crie uma peça fina, ligue o Anchored e desligue o CanCollide. Ponha nela dois **Scripts**: um com esta receita e outro com a **Lava que tira vida**.', tip: 'Quando está quase invisível, o laser não machuca.',
    tree: [block('every_second', {}, [
      block('property_set', { object: HERE, property: 'Transparency', value: '0' }), block('property_set', { object: HERE, property: 'CanTouch', value: 'true' }), pause(2),
      block('property_set', { object: HERE, property: 'Transparency', value: '0.9' }), block('property_set', { object: HERE, property: 'CanTouch', value: 'false' }), pause(2)])] },
  { id: 'gravity', title: 'Gravidade de Lua', words: 'gravidade flutuar espaco leve astronauta',
    prepare: 'Crie um **Script** no ServerScriptService.', tip: 'A gravidade normal é 196.2. Número menor deixa todos mais leves.',
    tree: [block('property_set', { object: 'workspace', property: 'Gravity', value: '50' })] },
  { id: 'rainbow', title: 'Peça arco-íris', words: 'arco iris arcoiris colorida colorido rainbow neon',
    prepare: 'Crie uma peça e ponha um **Script** dentro dela.', tip: 'Troque os dois números 5 por 2 e as cores passam mais depressa.',
    tree: [block('every_second', {}, [block('property_set', { object: HERE, property: 'Color', value: 'Color3.fromHSV(os.clock() % 5 / 5, 1, 1)' }), pause('0.1')])] },
  { id: 'startitem', title: 'Item para quem nasce', words: 'espada comecar inicial inventario mochila ferramenta',
    prepare: 'Guarde uma ferramenta no ServerStorage com o nome **Espada**. Depois crie um **Script** no ServerScriptService.', tip: 'O jogador recebe o item de novo sempre que renasce.',
    tree: [block('when_player_joined', {}, [block('when_character_spawned', { player: 'player' }, [block('tools_give_tool_to_player', { tool: 'ServerStorage.Espada:Clone()', player: 'player' })])])] },
  { id: 'playtime', title: 'Moedas por tempo de jogo', words: 'minuto jogando salario tempo automatico',
    prepare: 'Faça primeiro o **Placar de moedas**. Depois crie um **Script** no ServerScriptService.', tip: 'O 60 é o tempo em segundos: um minuto.',
    tree: [block('every_second', {}, [pause(60), block('for_each_player_in_players_get_players', { player: 'player' }, [
      block('if_block', { left: 'player:FindFirstChild("leaderstats")', operator: '~=', right: 'nil' }, [block('teams_change_statistic', { player: 'player', name: COINS, value: '5' })])])])] },
  { id: 'round', title: 'Rodadas com tempo', words: 'rodada partida round reiniciar recomecar minigame',
    prepare: 'Crie um **Script** no ServerScriptService.', tip: 'No fim da rodada, todos voltam para o começo do mapa.',
    tree: [block('every_second', {}, [block('admin_send_message_all', { message: '"A rodada começou!"' }), pause(60),
      block('admin_send_message_all', { message: '"O tempo acabou!"' }), pause(4),
      block('for_each_player_in_players_get_players', { player: 'player' }, [block('player_load_character', { player: 'player' })]), pause(4)])] },
  { id: 'fog', title: 'Neblina de mistério', words: 'neblina nevoa fumaca misterio terror assustador',
    prepare: 'Crie um **Script** no ServerScriptService. Se dentro do Lighting houver um Atmosphere, apague, porque ele esconde a neblina.', tip: 'Número menor deixa a neblina mais fechada.',
    tree: [block('property_set', { object: 'Lighting', property: 'FogEnd', value: '80' })] },
  { id: 'waves', title: 'Inimigos que aparecem sempre', words: 'onda horda varios muitos inimigo zumbi',
    prepare: 'Faça o **Inimigo que persegue** e guarde o boneco pronto no ServerStorage, com o nome **Inimigo**. Depois crie um **Script** no ServerScriptService.', tip: 'Ele para em 15 inimigos, para o jogo não ficar lento.',
    tree: [block('every_second', {}, [pause(10), block('local_set_variable', { name: 'enemyFolder', value: 'workspace:FindFirstChild("Inimigos") or Instance.new("Folder")' }),
      block('property_set', { object: 'enemyFolder', property: 'Name', value: '"Inimigos"' }), block('property_set', { object: 'enemyFolder', property: 'Parent', value: 'workspace' }),
      block('if_block', { left: '#enemyFolder:GetChildren()', operator: '<', right: '15' }, [
        block('local_clone', { name: 'enemyCopy', object: 'ServerStorage.Inimigo', cframe: 'CFrame.new(math.random(-50, 50), 5, math.random(-50, 50))' }),
        block('property_set', { object: 'enemyCopy', property: 'Parent', value: 'enemyFolder' })])])] },
];

export const recipeGroups = [
  ['Moedas e prêmios', ['scoreboard', 'coin', 'spawner', 'chest', 'shop', 'playtime', 'save']],
  ['Caminhos e obstáculos', ['checkpoint', 'platform', 'vanish', 'conveyor', 'laser', 'lava', 'finish']],
  ['Portas e botões', ['door', 'paydoor', 'key', 'light', 'teleport', 'bomb']],
  ['Personagens e inimigos', ['npc', 'enemy', 'waves', 'startitem']],
  ['Poderes', ['speed', 'jump', 'heal', 'gravity']],
  ['Mundo e avisos', ['welcome', 'timer', 'round', 'daynight', 'fog', 'rainbow', 'spin']],
];
