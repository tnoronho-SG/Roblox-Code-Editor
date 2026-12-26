// Tutoriais do professor: scripts completos, montados em blocos e explicados em etapas.
// Cada etapa é [título, texto, blocos que aparecem nela].
import { block, HERE, pause, variable, change, connect, exists, scriptPlace, me, parentOf, option, vector, find, findHumanoid } from './tutorialBlocks.js';
import { levels } from '../core/tutorialLevels.js';
import { moreTutorials } from './moreTutorials.js';

function minefield() {
  const list = variable('children', block('object_get_children', { object: `${HERE}.ExplodeParts` }));
  const first = pause(2);
  const color = block('local_property_get', { variable: 'brickcolor', object: 'child', property: 'BrickColor' });
  const show = [change('child', 'BrickColor', block('advanced_brickcolor_new', { color: '"Really red"' })), change('child', 'Transparency', '0'), change('child', 'CanCollide', 'true'), pause('0.5')];
  const boom = block('create_explosion', { position: 'child.Position', radius: '4' });
  const hide = [change('child', 'BrickColor', 'brickcolor'), change('child', 'Transparency', '1'), change('child', 'CanCollide', 'false'), pause(2)];
  const each = block('for_each_block', { value: 'child', table: 'children' }, [color, ...show, boom, ...hide]);
  const loop = block('every_second', {}, [first, each]);
  return {
    id: 'minefield', level: 'Intermediário', title: 'Campo minado', words: 'campo minado mina minas explodir', about: 'Blocos vermelhos piscam, explodem e somem, um de cada vez, para sempre.',
    prepare: 'Crie uma pasta (Folder) com o nome **ExplodeParts** e ponha várias peças dentro dela, com o Anchored ligado. O **Script** fica ao lado da pasta, no mesmo lugar.',
    elements: [['ExplodeParts', 'a pasta com os blocos que explodem'], ['child', 'o bloco da vez']],
    parts: [{ name: '', tree: [list, loop] }],
    steps: [['A pasta ExplodeParts', 'O script começa pegando todos os blocos de dentro da pasta.', [list]], ['Repetir para sempre', 'Tudo o que vem depois se repete sem parar.', [loop]],
      ['Esperar 2 segundos', 'Antes de cada volta, o script espera um pouco.', [first]], ['Um bloco de cada vez', 'O script passa por todos os blocos da pasta e guarda a cor de cada um.', [each, color]],
      ['Ativar a explosão', 'O bloco fica vermelho e sólido. Meio segundo depois, explode.', [...show, boom]], ['O bloco desaparece', 'Ele volta para a cor antiga, fica invisível e deixa passar. Depois vem o próximo.', hide]],
    fix: 'Usei o tamanho 4 na explosão, para cada mina atingir só quem está perto.',
  };
}

function shipCamera() {
  const start = [variable('player', me()), variable('camera', block('workspace_current_camera'))];
  const mode = change('camera', 'CameraType', option('CameraType', 'Scriptable'));
  const where = [variable('playerPosition', block('world_object_position', { object: 'player.Character.HumanoidRootPart' })), variable('cameraOffset', vector(0, 60, 0)), variable('cameraPosition', 'playerPosition + cameraOffset')];
  const look = change('camera', 'CFrame', 'CFrame.lookAt(cameraPosition, playerPosition)');
  const check = exists('player.Character and player.Character:FindFirstChild("HumanoidRootPart")', [...where, look]);
  const action = block('function_block', { name: 'positionCamera' }, [check]);
  const bind = block('bind_render_step', { name: '"CameraDaNave"', priority: 'Enum.RenderPriority.Camera.Value', functionName: 'positionCamera' });
  return {
    id: 'ship-camera', level: 'Avançado', title: 'Câmera acima da nave', words: 'camera nave cima aerea topo visao', about: 'A câmera fica no alto e olha sempre para o jogador.',
    prepare: 'Crie um **LocalScript** em StarterPlayer, StarterPlayerScripts. Cada jogador tem a sua câmera, por isso não pode ser um Script comum.',
    elements: [['RunService', 'atualiza a câmera a cada quadro do jogo'], ['Players', 'encontra o jogador deste computador'], ['Scriptable', 'deixa o script mandar na câmera']],
    parts: [{ name: '', client: true, tree: [...start, mode, action, bind] }],
    steps: [['Quem joga e qual câmera', 'O script guarda o jogador e a câmera dele em variáveis.', start], ['Mandar na câmera', 'Com o tipo Scriptable, a câmera para de se mexer sozinha e obedece ao script.', [mode]],
      ['A função positionCamera', 'Ela só trabalha quando o personagem já apareceu.', [action, check]], ['Calcular o lugar', 'A câmera vai 60 para cima do jogador.', where],
      ['Olhar para a nave', 'CFrame.lookAt põe a câmera no lugar e vira ela para o jogador.', [look]], ['Atualizar sem parar', 'A função roda de novo a cada quadro. Assim a câmera acompanha a nave.', [bind]]],
    fix: 'O script também confere se o HumanoidRootPart existe. Sem isso, dá erro enquanto o personagem está nascendo.',
  };
}

function shipDeath() {
  const human = block('local_humanoid', { character: 'character' });
  const body = find('corpo', 'character', 'HumanoidRootPart');
  const boom = exists('corpo', [block('create_explosion', { position: 'corpo.Position', radius: '4' })]);
  const remove = block('object_destroy', { object: 'character' });
  const board = find('leaderstats', 'player', 'leaderstats');
  const points = find('pontos', 'leaderstats', 'Pontos');
  const zero = change('pontos', 'Value', '0');
  const ifPoints = exists('pontos', [zero]);
  const ifBoard = exists('leaderstats', [points, ifPoints]);
  const died = block('humanoid_died', { humanoid: 'humanoid' }, [body, boom, remove, board, ifBoard]);
  const spawned = block('when_character_spawned', { player: 'player' }, [human, died]);
  const joined = block('when_player_joined', {}, [spawned]);
  return {
    id: 'ship-death', level: 'Intermediário', title: 'Nave que explode e zera os pontos', words: 'nave morre explode zerar zera derrota', about: 'Quando a nave é destruída, ela explode e os pontos voltam para zero.',
    prepare: 'Crie um **Script** no ServerScriptService. O jogo precisa de um placar chamado **Pontos**: use a receita Placar de moedas e troque "Moedas" por "Pontos".',
    elements: [['Nave', 'o personagem do jogador'], ['Explosion', 'cria a explosão'], ['leaderstats', 'a pasta com o placar do jogador']],
    parts: [{ name: '', tree: [joined] }],
    steps: [['O jogador entra', 'O evento avisa quando alguém entra no jogo.', [joined]], ['A nave aparece', 'Quando o personagem nasce, o script espera o Humanoid dele ficar pronto.', [spawned, human]],
      ['A nave é destruída', 'O evento Died acontece quando a vida acaba.', [died]], ['Explosão no local', 'O script acha o corpo e cria uma explosão no mesmo lugar.', [body, boom, ...boom.children]],
      ['A nave some', 'O personagem é apagado do mapa. O Roblox cria outro logo depois.', [remove]], ['Pontuação zerada', 'O script procura o placar e os Pontos. Se achar, coloca 0.', [board, ifBoard, points, ifPoints, zero]]],
    fix: 'A explosão tem tamanho 4, para não atingir jogadores que estão longe.',
  };
}

function vanishing() {
  const object = variable('objeto', scriptPlace());
  const lock = change('objeto', 'CanTouch', 'false');
  const hide = [pause(2), change('objeto', 'CanCollide', 'false'), change('objeto', 'Transparency', '0.5')];
  const back = [pause(2), change('objeto', 'CanCollide', 'true'), change('objeto', 'Transparency', '0')];
  const unlock = change('objeto', 'CanTouch', 'true');
  const action = block('function_block', { name: 'desaparecer' }, [lock, ...hide, ...back, unlock]);
  const event = connect('objeto', 'Touched', 'desaparecer');
  return {
    id: 'vanishing', level: 'Iniciante', title: 'Plataforma que desaparece', words: 'plataforma desaparece desaparecer funcao', about: 'A plataforma some por um tempo depois que alguém pisa nela.',
    prepare: 'Crie uma peça, ligue o Anchored e ponha um **Script** dentro dela.',
    elements: [['objeto', 'a plataforma'], ['desaparecer', 'a função com tudo o que acontece'], ['Touched', 'o evento que percebe o toque']],
    parts: [{ name: '', tree: [object, action, event] }],
    steps: [['Guardar a plataforma', 'A variável objeto guarda a peça onde o script está.', [object]], ['Ligar o toque na função', 'Quando algo toca na plataforma, a função desaparecer roda.', [event, action]],
      ['Bloquear novos toques', 'Assim a função não começa duas vezes ao mesmo tempo.', [lock]], ['Ficar transparente', 'Depois de 2 segundos, dá para passar por ela.', hide],
      ['Voltar ao normal', 'Mais 2 segundos e ela fica sólida de novo.', back], ['Aceitar toques de novo', 'A plataforma está pronta para o próximo jogador.', [unlock]]],
  };
}

function dayCycle() {
  const light = variable('luz', 'game.Lighting');
  const wait = pause(1);
  const add = block('property_add_assign', { object: 'luz', property: 'ClockTime', value: '0.1' });
  const loop = block('every_second', {}, [wait, add]);
  return {
    id: 'day-cycle', level: 'Iniciante', title: 'Ciclo dia e noite', words: 'ciclo dia noite sol lua', about: 'O sol se põe, a noite chega e o dia volta, sem parar.',
    prepare: 'Crie um **Script** no ServerScriptService.',
    elements: [['luz', 'o Lighting, que cuida do céu'], ['para sempre', 'repete sem parar'], ['ClockTime', 'a hora do jogo, de 0 a 24']],
    parts: [{ name: '', tree: [light, loop] }],
    steps: [['Guardar a luz', 'A variável luz guarda o Lighting, que controla o sol e a lua.', [light]], ['Repetir para sempre', 'O que está dentro se repete enquanto o jogo roda.', [loop]],
      ['Esperar 1 segundo', 'Sem essa espera, o jogo travaria.', [wait]], ['Aumentar a hora', 'Cada volta soma 0.1 na hora. Aos poucos o sol se põe e nasce de novo.', [add]]],
  };
}

function laserGun() {
  const tool = variable('tool', scriptPlace());
  const equipped = [block('print_block', { value: 'tool.Name .. " equipada"' }), variable('player', me()), variable('humanoid', block('object_wait_for_child', { object: 'player.Character', name: '"Humanoid"' }))];
  const fire = [block('print_block', { value: '"Atirando..."' }), block('multiplayer_remote_event_fire_server', { remoteEvent: 'tool.FireLaser', arguments: 'mouse.Hit' })];
  const alive = block('if_block', { left: block('humanoid_health', { humanoid: 'humanoid' }), operator: '>', right: '0' }, fire);
  const click = block('advanced_local_function', { name: 'onClick', parameters: '' }, [alive]);
  const listen = connect('mouse', 'Button1Down', 'onClick');
  const action = block('function_one_parameter_block', { name: 'onEquipped', parameter: 'mouse' }, [...equipped, click, listen]);
  const event = connect('tool', 'Equipped', 'onEquipped');

  const ray = [variable('origem', block('world_object_position', { object: 'tool.Handle' })), variable('direcao', '(alvo.Position - origem).Unit * 300'),
    block('raycast_ignore', { result: 'resultado', origin: 'origem', direction: 'direcao', ignore: 'player.Character' }), variable('fim', 'origem + direcao')];
  const hit = exists('resultado', [block('set_variable', { name: 'fim', value: 'resultado.Position' }),
    findHumanoid('inimigo', 'resultado.Instance.Parent'),
    exists('inimigo', [block('humanoid_take_damage', { humanoid: 'inimigo', damage: '20' })])]);
  const beam = [block('create_part', { name: 'laser', width: '0.2', height: '0.2', length: '(fim - origem).Magnitude', position: 'origem', anchored: 'true' }), change('laser', 'CanCollide', 'false'),
    change('laser', 'CanQuery', 'false'), change('laser', 'CanTouch', 'false'), change('laser', 'Color', block('advanced_color3_rgb', { r: '0', g: '170', b: '255' })), change('laser', 'CFrame', 'CFrame.lookAt((origem + fim) / 2, fim)'), pause('0.1'), block('object_destroy', { object: 'laser' })];
  const holding = block('if_block', { left: 'typeof(alvo) == "CFrame" and tool.Parent', operator: '==', right: 'player.Character' }, [...ray, hit, ...beam]);
  const cooldown = block('cooldown_block', { key: 'player.UserId', seconds: '0.3' }, [holding]);
  const receive = block('multiplayer_when_remote_event_server', { remoteEvent: 'tool.FireLaser', player: 'player', arguments: 'alvo' }, [cooldown]);
  return {
    id: 'laser-gun', level: 'Avançado', title: 'Arma que dispara laser', words: 'arma disparo disparar atirar tiro laser pistola', about: 'O jogador clica e a arma dispara um laser onde o mouse aponta.',
    prepare: 'Crie uma **Tool** no StarterPack, com uma peça chamada **Handle**. Dentro da Tool, ponha um RemoteEvent chamado **FireLaser**, um **LocalScript** para a parte 1 e um **Script** para a parte 2.',
    elements: [['Tool', 'a arma'], ['mouse', 'mostra onde o jogador clicou'], ['FireLaser', 'o RemoteEvent que avisa o servidor']],
    parts: [{ name: 'Parte 1: clique (LocalScript)', client: true, tree: [tool, action, event] }, { name: 'Parte 2: tiro (Script)', tree: [variable('tool', scriptPlace()), receive] }],
    steps: [['A arma é equipada', 'Quando o jogador segura a arma, a função onEquipped roda e recebe o mouse.', [tool, event, action]], ['Quem está jogando', 'O script acha o jogador e o Humanoid, que guarda a vida.', equipped],
      ['Perceber o clique', 'Button1Down é o botão esquerdo do mouse. Ele chama a função onClick.', [click, listen]], ['Conferir a vida', 'Só atira quem tem mais de 0 de vida.', [alive]],
      ['Avisar o servidor', 'O computador do jogador manda para o servidor o lugar onde ele clicou.', fire], ['O servidor confere', 'Na parte 2, o servidor recebe o aviso. Ele limita a velocidade dos tiros e vê se o jogador está mesmo com a arma.', [receive, cooldown, holding]],
      ['Acertar o alvo', 'Um raio invisível descobre no que o tiro bateu. Se for um personagem, ele perde vida.', [...ray, hit, ...hit.children, ...hit.children[2].children]], ['Mostrar o laser', 'Uma peça azul bem fina aparece no caminho do tiro e some logo depois.', beam]],
    fix: 'A imagem só mostrava a parte do clique. Sem um script no servidor, nada acontece, então criei a parte 2.',
  };
}

// Começo igual nas duas granadas: copia o Handle e joga para a frente.
function throwing() {
  return {
    tool: variable('tool', scriptPlace()),
    who: [variable('character', parentOf('tool')), find('root', 'character', 'HumanoidRootPart')],
    copy: [block('method_call_result', { result: 'granada', object: 'tool.Handle', method: 'Clone' }), change('granada', 'Parent', block('workspace_ref')), change('granada', 'CFrame', block('world_object_cframe', { object: 'tool.Handle' })), change('granada', 'Anchored', 'false'), change('granada', 'CanCollide', 'true')],
    launch: [variable('direcao', 'root.CFrame.LookVector'), change('granada', 'AssemblyLinearVelocity', 'direcao * 50 + Vector3.new(0, 25, 0)')],
    shape: [pause('0.5'), change('granada', 'Shape', option('PartType', 'Block'))],
  };
}

function smokeBomb() {
  const { tool, who, copy, launch, shape } = throwing();
  const smoke = [block('create_instance', { name: 'fumaca', className: 'Smoke' }), change('fumaca', 'Color', block('advanced_color3_new', { r: '1', g: '1', b: '1' })), change('fumaca', 'Opacity', '0.8'), change('fumaca', 'Size', '30'), change('fumaca', 'RiseVelocity', '1'), change('fumaca', 'Parent', 'granada')];
  const end = [pause(8), block('object_destroy', { object: 'granada' })];
  const action = block('function_block', { name: 'granadaf' }, [...who, ...copy, ...launch, ...shape, ...smoke, ...end]);
  const event = connect('tool', 'Activated', 'granadaf');
  return {
    id: 'smoke-bomb', level: 'Avançado', title: 'Granada de fumaça', words: 'granada fumaca smokebomb smoke bomba', about: 'O jogador joga uma granada que solta uma nuvem de fumaça.',
    prepare: 'Crie uma **Tool** no StarterPack, com uma peça comum (Part) chamada **Handle**. Ponha um **Script** dentro da Tool.',
    elements: [['Tool', 'a granada na mão do jogador'], ['Smoke', 'a nuvem de fumaça'], ['RiseVelocity', 'a velocidade com que a fumaça sobe']],
    parts: [{ name: '', tree: [tool, action, event] }],
    steps: [['Usar a ferramenta', 'Quando o jogador clica com a granada na mão, a função granadaf roda.', [tool, event, action]], ['Criar a granada', 'O script acha o personagem e faz uma cópia do Handle no mapa.', [...who, ...copy]],
      ['Lançar', 'A cópia voa para onde o personagem olha, com um impulso para cima.', launch], ['Virar um bloco', 'Depois de meio segundo ela vira um bloco e para de rolar.', shape],
      ['Fazer a fumaça', 'A fumaça é branca, tem tamanho 30 e sobe devagar.', smoke], ['A fumaça some', 'Depois de 8 segundos, a granada é apagada e a fumaça vai junto.', end]],
    fix: 'O código da imagem estava cortado no fim. Completei com a fumaça que os quadros explicam e corrigi "AsemblyLinearVelocity", que tem dois "s".',
  };
}

function grenade() {
  const { tool, who, copy, launch, shape } = throwing();
  const say = block('print_block', { value: '"jogando bomba"' });
  const boom = [pause(2), block('create_explosion', { position: 'granada.Position', radius: '6' })];
  const remove = block('object_destroy', { object: 'granada' });
  const action = block('function_block', { name: 'granadaf' }, [say, ...who, ...copy, ...launch, ...shape, ...boom, remove]);
  const event = connect('tool', 'Activated', 'granadaf');
  return {
    id: 'grenade', level: 'Avançado', title: 'Granada que explode', words: 'granada explosiva bomba lancar jogar arremessar', about: 'O jogador joga uma granada que explode depois de um tempo.',
    prepare: 'Crie uma **Tool** no StarterPack, com uma peça comum (Part) chamada **Handle**. Ponha um **Script** dentro da Tool.',
    elements: [['Handle', 'a peça que é copiada e lançada'], ['LookVector', 'a direção para onde o personagem olha'], ['Explosion', 'a explosão, com tamanho 6']],
    parts: [{ name: '', tree: [tool, action, event] }],
    steps: [['Usar a ferramenta', 'Quando o jogador clica, a função granadaf roda.', [tool, event, action, say]], ['Criar a granada', 'O script faz uma cópia do Handle no mapa, na mão do jogador.', [...who, ...copy]],
      ['Lançar', 'A velocidade usa a direção do olhar vezes 50, mais 25 para cima.', launch], ['Mudar de forma', 'Depois de meio segundo ela vira um bloco.', shape],
      ['Explodir', 'Mais 2 segundos e a explosão aparece onde a granada está.', boom], ['Remover', 'No fim, a granada é apagada do jogo.', [remove]]],
    fix: 'Corrigi duas palavras da imagem: "CFreme" é CFrame e "AsemblyLinearVelocity" é AssemblyLinearVelocity.',
  };
}

function booster() {
  const object = variable('p', scriptPlace());
  const push = change('p', 'AssemblyLinearVelocity', block('attribute_get', { object: 'p', name: '"Vetor"' }));
  return {
    id: 'booster', level: 'Iniciante', title: 'Potencializador de velocidade', words: 'potencializador impulso inercia vetor powerup atributo', about: 'Uma peça parada que empurra quem pisa nela.',
    prepare: 'Crie uma peça e ligue o Anchored. Nas propriedades dela, em Attributes, clique no **+**, crie **Vetor** do tipo Vector3 e escreva 80, 0, 0. Depois ponha um **Script** dentro da peça.',
    elements: [['p', 'a peça que empurra'], ['Vetor', 'o atributo com a direção e a força']],
    parts: [{ name: '', tree: [object, push] }],
    steps: [['Pegar o objeto', 'A variável p guarda a peça onde o script está.', [object]], ['Aplicar a velocidade', 'O script lê o atributo Vetor e usa como velocidade. A peça não anda, porque está presa, mas empurra o jogador.', [push]]],
    fix: 'Troquei Velocity, que é antiga, por AssemblyLinearVelocity, que o Roblox recomenda hoje.',
  };
}

function sword() {
  const start = [variable('blade', scriptPlace()), variable('canAttack', 'true'), variable('canDamage', 'false')];
  const load = block('method_call_result_args', { result: 'attack', object: 'blade.Parent.Humanoid.Animator', method: 'LoadAnimation', args: block('object_wait_for_child', { object: 'script', name: '"SwordSwing"' }) });
  const block1 = block('set_variable', { name: 'canAttack', value: 'false' });
  const play = [load, block('print_block', { value: '"Atacando..."' }), change('attack', 'Priority', option('AnimationPriority', 'Action')), block('method_call', { object: 'attack', method: 'Play' })];
  const on = [block('set_variable', { name: 'canDamage', value: 'true' }), pause('0.5')];
  const off = [block('set_variable', { name: 'canDamage', value: 'false' }), pause('0.2'), block('set_variable', { name: 'canAttack', value: 'true' })];
  const check = block('if_block', { left: 'canAttack', operator: '==', right: 'true' }, [block1, ...play, ...on, ...off]);
  const action = block('function_block', { name: 'Attack' }, [check]);
  const event = connect('blade', 'Activated', 'Attack');
  const enemy = findHumanoid('inimigo', 'otherPart.Parent');
  const hurt = exists('inimigo', [block('set_variable', { name: 'canDamage', value: 'false' }), block('humanoid_take_damage', { humanoid: 'inimigo', damage: '20' })]);
  const other = block('if_block', { left: 'otherPart.Parent', operator: '~=', right: 'blade.Parent' }, [enemy, hurt]);
  const allowed = block('if_block', { left: 'canDamage', operator: '==', right: 'true' }, [other]);
  const touch = block('when_object_touched', { part: 'blade.Handle' }, [allowed]);
  return {
    id: 'sword', level: 'Avançado', title: 'Espada com animação', words: 'espada animacao atacar ataque golpe lamina', about: 'A espada faz o movimento de ataque quando o jogador clica.',
    prepare: 'Crie uma **Tool** no StarterPack, com uma peça chamada **Handle**, e ponha um **Script** dentro da Tool. Dentro do Script, crie um Animation chamado **SwordSwing** e escreva nele o número da sua animação.',
    elements: [['blade', 'a espada'], ['canAttack', 'impede dois ataques seguidos'], ['canDamage', 'diz se o golpe machuca agora'], ['Attack', 'a função do ataque']],
    parts: [{ name: '', tree: [...start, action, event, touch] }],
    steps: [['Preparar as variáveis', 'O jogador começa podendo atacar, mas a espada ainda não machuca.', start], ['Clicar com a espada', 'O evento Activated chama a função Attack.', [event, action]],
      ['Verificar se pode atacar', 'Se canAttack for verdadeiro, o ataque começa e bloqueia o próximo.', [check, block1]], ['Tocar a animação', 'A prioridade Action faz o golpe aparecer por cima do movimento de andar.', play],
      ['Ativar o dano', 'Durante meio segundo, a espada pode machucar.', on], ['Liberar o próximo ataque', 'O dano desliga e, depois de 0.2 segundo, dá para atacar de novo.', off],
      ['Acertar o inimigo', 'Se a lâmina tocar em outro personagem nesse tempo, ele perde 20 de vida.', [touch, allowed, other, enemy, hurt, ...hurt.children]]],
    fix: 'Corrigi "attack:Priority", que usa ponto, e troquei o LoadAnimation antigo pelo do Animator. Na imagem a espada não tirava vida de ninguém, então criei o último passo.',
  };
}

function clickDoor() {
  const start = [variable('Door', `${HERE}.Door`), variable('Detector', `${HERE}.Door.ClickDetector`)];
  const lock = change('Detector', 'MaxActivationDistance', '0');
  const move = kind => block('for_block', { variable: 'count', start: '1', finish: '10' }, [block(kind, { object: 'Door', property: 'Position', value: vector(0, 1, 0) }), pause('0.1')]);
  const [up, down] = [move('property_add_assign'), move('property_sub_assign')];
  const wait = pause(5);
  const unlock = change('Detector', 'MaxActivationDistance', '32');
  const action = block('advanced_local_function', { name: 'OpenClose', parameters: '' }, [lock, up, wait, down, unlock]);
  const event = connect('Detector', 'MouseClick', 'OpenClose');
  return {
    id: 'click-door', level: 'Intermediário', title: 'Porta que abre com clique', words: 'porta clique clicar abre fecha subir', about: 'A porta sobe quando alguém clica nela e desce sozinha.',
    prepare: 'Crie um Model e ponha nele uma peça chamada **Door**, com o Anchored ligado. Dentro da Door, ponha um ClickDetector. O **Script** fica dentro do Model, ao lado da Door.',
    elements: [['Door', 'a porta'], ['Detector', 'o ClickDetector, que percebe o clique']],
    parts: [{ name: '', tree: [...start, action, event] }],
    steps: [['Clicar na porta', 'O ClickDetector avisa o clique e a função OpenClose roda.', [...start, event, action]], ['Desligar o clique', 'Com distância 0, ninguém consegue clicar enquanto a porta se mexe.', [lock]],
      ['Abrir', 'A porta sobe 1 de cada vez, 10 vezes.', [up, ...up.children]], ['Esperar', 'Ela fica aberta por 5 segundos.', [wait]],
      ['Fechar', 'A porta desce 1 de cada vez, 10 vezes.', [down, ...down.children]], ['Ligar o clique', 'Agora dá para clicar de novo, de até 32 de distância.', [unlock]]],
    fix: 'Na imagem a conta ia de 0 a 10, que são 11 voltas. Aqui vai de 1 a 10, como o texto explica.',
  };
}

// Coração e velocidade começam do mesmo jeito: descobrem quem encostou.
function collecting(children) {
  const start = variable('collec', scriptPlace());
  const who = [variable('character', parentOf('objeto')), variable('player', block('players_get_player_from_character', { character: 'character' })), find('humanoid', 'character', 'Humanoid')];
  const check = exists('player and humanoid', children);
  const action = block('function_one_parameter_block', { name: 'encostou', parameter: 'objeto' }, [...who, check]);
  const event = connect('collec', 'Touched', 'encostou');
  return { start, who, check, action, event, tree: [start, action, event] };
}

function heart() {
  const heal = block('property_add_assign', { object: 'humanoid', property: 'Health', value: '25' });
  const remove = block('object_destroy', { object: 'collec' });
  const { start, who, check, action, event, tree } = collecting([heal, remove]);
  return {
    id: 'heart', level: 'Intermediário', title: 'Coração que dá vida', words: 'coracao vida coletar coletavel', about: 'O jogador encosta no coração e ganha 25 de vida.',
    prepare: 'Crie uma peça ou um coração (MeshPart), ligue o Anchored e ponha um **Script** dentro dele.',
    elements: [['collec', 'o coração'], ['Players', 'descobre qual jogador encostou']],
    parts: [{ name: '', tree }],
    steps: [['O coração', 'A variável collec guarda o coração.', [start]], ['O jogador encosta', 'O evento Touched chama a função encostou e conta o que encostou.', [event, action]],
      ['Descobrir quem é', 'O script pega o personagem, o jogador e o Humanoid.', who], ['É um jogador?', 'Só continua se quem encostou for mesmo um jogador.', [check]],
      ['A vida aumenta', 'Soma 25 na vida. Ela não passa do máximo, que costuma ser 100.', [heal]], ['O coração some', 'O coração é apagado, para não ser usado de novo.', [remove]]],
    fix: 'Corrigi "Haalth", que é Health. A imagem mostra a vida indo de 100 para 125, mas o Roblox não passa do máximo (MaxHealth).',
  };
}

function speedPickup() {
  const hide = [change('collec', 'CanTouch', 'false'), change('collec', 'CanCollide', 'false'), change('collec', 'Transparency', '1')];
  const fast = change('humanoid', 'WalkSpeed', '64');
  const back = [pause(5), change('humanoid', 'WalkSpeed', '16')];
  const remove = block('object_destroy', { object: 'collec' });
  const { start, who, check, action, event, tree } = collecting([...hide, fast, ...back, remove]);
  return {
    id: 'speed-pickup', level: 'Intermediário', title: 'Coletável de velocidade', words: 'coletavel velocidade correr powerup', about: 'O jogador pega o item e corre muito por 5 segundos.',
    prepare: 'Crie uma peça para ser o item, ligue o Anchored e ponha um **Script** dentro dela.',
    elements: [['collec', 'o item'], ['Players', 'descobre qual jogador encostou'], ['WalkSpeed', 'a velocidade, que normalmente é 16']],
    parts: [{ name: '', tree }],
    steps: [['O item', 'A variável collec guarda o item.', [start]], ['O jogador encosta', 'O evento Touched chama a função encostou.', [event, action]], ['Descobrir quem é', 'O script pega o personagem, o jogador e o Humanoid.', [...who, check]],
      ['O item some', 'Ele fica invisível e não pode ser tocado de novo.', hide], ['A velocidade aumenta', 'O jogador passa a correr a 64.', [fast]], ['Volta ao normal', 'Depois de 5 segundos a velocidade volta para 16 e o item é apagado.', [...back, remove]]],
    fix: 'Na imagem o item era apagado antes da espera. Como o script mora dentro dele, podia parar ali e o jogador ficaria rápido para sempre. Agora o item só fica escondido e é apagado no fim.',
  };
}

const all = [dayCycle, booster, vanishing, heart, speedPickup, clickDoor, minefield, shipDeath, grenade, smokeBomb, shipCamera, sword, laserGun, ...moreTutorials].map(build => build());
// Do nível mais fácil para o mais difícil. No Iniciante, os que têm mais de 4 etapas ficam por último.
const order = tutorial => levels.indexOf(tutorial.level) * 100 + (tutorial.level === 'Iniciante' && tutorial.steps.length > 4 ? 50 : 0);
export const tutorials = all.sort((a, b) => order(a) - order(b));
