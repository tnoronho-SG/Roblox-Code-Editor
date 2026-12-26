// Blocos parecidos aparecem na biblioteca como um só, com uma lista para escolher a opção.
// No projeto cada opção continua sendo o seu próprio bloco, então arquivos antigos não mudam.
// Formato: [id, categoria, nome em português, nome em inglês, [[bloco, opção em português], ...]]
import { blockDefinitions } from './blockDefinitions.js';
import { categoryForType } from './blockCategories.js';
import { englishNames } from './blockEnglish.js';
import { englishLabels, portugueseLabels } from './blockLabels.js';
import { retiredBlocks } from './retiredBlocks.js';

const GROUPS = [
  // Eventos
  ['player_event', 'events', 'quando o jogador', 'when the player', [['when_player_joined', 'entrar no jogo'], ['when_player_left', 'sair do jogo'], ['when_player_died', 'morrer'], ['when_character_spawned', 'nascer no mapa'], ['when_character_removed', 'perder o personagem'], ['when_player_chatted', 'escrever no chat']]],
  ['touch_event', 'events', 'quando a peça', 'when the part', [['when_object_touched', 'for tocada'], ['when_player_touches', 'for tocada por um jogador'], ['when_object_stopped_touching', 'parar de ser tocada']]],
  ['click_event', 'events', 'quando o mouse, no objeto,', 'when the mouse, on the object,', [['when_mouse_click', 'clicar'], ['when_mouse_hover_enter', 'passar por cima'], ['when_mouse_hover_leave', 'sair de cima']]],
  ['button_event', 'events', 'quando o botão da tela', 'when the screen button', [['when_button_clicked', 'for clicado'], ['when_mouse_button_1_down', 'começar a ser apertado'], ['when_mouse_button_1_up', 'for solto'], ['when_mouse_enter', 'receber o mouse em cima'], ['when_mouse_leave', 'ficar sem o mouse em cima']]],
  ['key_event', 'events', 'quando a tecla', 'when the key', [['when_key_pressed', 'for apertada'], ['when_key_released', 'for solta']]],
  ['content_event', 'events', 'quando, na pasta ou objeto,', 'when the object', [['when_child_added', 'entrar um item'], ['when_child_removed', 'sair um item'], ['when_descendant_added', 'entrar algo em qualquer nível'], ['when_descendant_removed', 'sair algo de qualquer nível'], ['when_ancestry_changed', 'ele mudar de lugar (Parent)']]],
  ['frame_event', 'events', 'a cada quadro do jogo', 'every frame', [['every_frame', 'antes de desenhar (RenderStepped)'], ['when_stepped', 'antes da física (Stepped)'], ['when_heartbeat', 'depois da física (Heartbeat)']]],
  ['tool_event', 'tools', 'quando a ferramenta', 'when the tool', [['when_tool_used', 'for usada'], ['tools_tool_deactivated', 'parar de ser usada'], ['tools_when_equipped', 'for para a mão'], ['tools_when_unequipped', 'sair da mão']]],
  ['sound_event', 'sound', 'quando o som', 'when the sound', [['when_sound_finished', 'terminar'], ['sound_loaded', 'carregar'], ['sound_did_loop', 'recomeçar']]],
  ['humanoid_event', 'character', 'quando o humanoid', 'when the humanoid', [['humanoid_died', 'morrer'], ['humanoid_health_changed', 'mudar de vida'], ['humanoid_state_changed', 'mudar de estado'], ['humanoid_move_to_finished', 'chegar ao destino']]],
  ['team_event', 'teams', 'quando um time', 'when a team', [['teams_team_added', 'for criado'], ['teams_team_removed', 'for removido']]],
  ['statistic_event', 'teams', 'quando o placar', 'when the statistic', [['teams_statistic_changed', 'mudar (com o novo valor)'], ['teams_statistic_value_changed', 'mudar (sem o valor)']]],
  ['input_event', 'input', 'quando o controle', 'when the input', [['input_began', 'começar a ser usado'], ['input_ended', 'parar de ser usado'], ['when_input_changed', 'se mexer']]],
  ['data_event', 'datastore', 'quando os dados do jogador', 'when player data', [['datastore_when_loaded', 'carregarem'], ['datastore_when_saved', 'forem salvos']]],

  // Controle, funções, variáveis e operadores
  ['loop_control', 'control', 'na repetição', 'in the loop', [['break_block', 'parar tudo'], ['continue_block', 'pular para a próxima volta']]],
  ['make_function', 'functions', 'criar função', 'create function', [['function_block', 'sem valores'], ['function_one_parameter_block', 'com 1 valor'], ['function_two_parameters_block', 'com 2 valores']]],
  ['variable_action', 'variables', 'variável', 'variable', [['local_variable', 'criar vazia'], ['global_variable', 'criar para todos os scripts (_G)'], ['nil_variable', 'esvaziar'], ['rename_variable', 'mudar o nome']]],
  ['shared_value', 'advanced', 'valor de todos os scripts', 'shared value', [['advanced_global', '_G'], ['advanced_shared', 'shared']]],
  ['and_or', 'operators', 'juntar condições', 'combine conditions', [['and_block', 'as duas (and)'], ['or_block', 'uma ou outra (or)']]],
  ['math_function', 'operators', 'função math', 'math function', [['math_unary_block', 'com 1 número'], ['math_binary_block', 'com 2 números']]],
  ['random_number', 'operators', 'número sorteado', 'random number', [['math_random_range_block', 'entre dois números'], ['math_random_block', 'entre 0 e 1']]],

  // Jogador e personagem
  ['player_info', 'players', 'do jogador, pegar', 'from the player, get', [['player_name', 'nome (Name)'], ['player_display_name', 'nome de exibição (DisplayName)'], ['player_user_id', 'número da conta (UserId)'], ['player_account_age', 'idade da conta em dias (AccountAge)'], ['player_character', 'personagem (Character)'], ['player_team', 'time (Team)'], ['player_team_color', 'cor do time (TeamColor)'], ['player_neutral', 'está sem time? (Neutral)'], ['tools_player_backpack', 'mochila (Backpack)'], ['tools_get_equipped_tool', 'ferramenta na mão'], ['teams_player_leaderstats', 'placar (leaderstats)'], ['player_membership', 'tipo de conta (MembershipType)'], ['player_locale', 'idioma (LocaleId)']]],
  ['player_list', 'players', 'jogadores: pegar', 'players: get', [['local_player', 'este jogador (LocalPlayer)'], ['players_get_players', 'todos (GetPlayers)']]],
  ['player_find', 'players', 'achar jogador', 'find player', [['players_get_player_from_character', 'pelo personagem'], ['players_get_player_by_user_id', 'pelo número da conta']]],
  ['player_action', 'players', 'com o jogador', 'with the player', [['player_load_character', 'recriar o personagem'], ['player_kick', 'tirar do jogo (Kick)']]],
  ['character_part', 'character', 'do personagem, pegar', 'from the character, get', [['character_humanoid', 'Humanoid'], ['character_humanoid_root_part', 'centro do corpo (HumanoidRootPart)'], ['character_head', 'cabeça (Head)'], ['character_primary_part', 'peça principal (PrimaryPart)']]],
  ['humanoid_info', 'character', 'do humanoid, pegar', 'from the humanoid, get', [['humanoid_health', 'vida (Health)'], ['humanoid_max_health', 'vida máxima (MaxHealth)'], ['humanoid_walk_speed', 'velocidade (WalkSpeed)'], ['humanoid_jump_power', 'força do pulo (JumpPower)'], ['humanoid_jump_height', 'altura do pulo (JumpHeight)'], ['humanoid_hip_height', 'altura do quadril (HipHeight)'], ['humanoid_auto_rotate', 'vira sozinho? (AutoRotate)'], ['humanoid_sit', 'está sentado? (Sit)'], ['humanoid_platform_stand', 'está sem controle? (PlatformStand)'], ['humanoid_floor_material', 'material do chão (FloorMaterial)'], ['humanoid_move_direction', 'direção do movimento (MoveDirection)'], ['humanoid_root_part', 'centro do corpo (RootPart)'], ['humanoid_rig_type', 'tipo de corpo (RigType)'], ['humanoid_get_state', 'estado (GetState)']]],
  ['humanoid_action', 'character', 'com o humanoid', 'with the humanoid', [['humanoid_take_damage', 'tirar vida'], ['heal_humanoid', 'curar'], ['humanoid_move_to', 'andar até'], ['humanoid_move', 'andar na direção'], ['set_jump_height', 'mudar a altura do pulo'], ['humanoid_change_state', 'mudar o estado'], ['humanoid_equip_tool', 'segurar ferramenta'], ['humanoid_unequip_tools', 'guardar ferramentas']]],

  // Objetos e mundo
  ['move_object', 'objects', 'mover objeto:', 'move object:', [['move_object_to', 'ir para (teleporta)'], ['move_object_by', 'andar'], ['walk_steps', 'dar passos para a frente'], ['rotate_object_by', 'girar'], ['point_object_to', 'virar para'], ['follow', 'chegar aos poucos em'], ['push', 'empurrar'], ['apply_velocity', 'mudar a velocidade'], ['stop_motion', 'parar']]],
  ['shortcut', 'objects', 'atalho', 'shortcut', [['workspace_ref', 'workspace (mapa)'], ['game_ref', 'game (jogo)'], ['workspace_current_camera', 'câmera (CurrentCamera)'], ['world_terrain', 'terreno (Terrain)'], ['advanced_script', 'este script'], ['advanced_script_parent', 'onde o script está (script.Parent)'], ['advanced_script_name', 'nome do script'], ['advanced_script_full_name', 'caminho do script'], ['game_get_children', 'serviços do jogo (GetChildren)'], ['game_get_descendants', 'tudo do jogo (GetDescendants)'], ['game_is_loaded', 'o jogo carregou? (IsLoaded)']]],
  ['object_info', 'objects', 'do objeto, pegar', 'from the object, get', [['object_name', 'nome (Name)'], ['object_parent', 'onde ele está (Parent)'], ['object_class_name', 'classe (ClassName)'], ['object_get_children', 'itens de dentro (GetChildren)'], ['object_get_descendants', 'tudo de dentro (GetDescendants)'], ['object_get_full_name', 'caminho completo (GetFullName)'], ['object_get_attributes', 'atributos (GetAttributes)'], ['object_archivable', 'pode ser copiado? (Archivable)'], ['object_get_network_owner', 'quem controla a física (GetNetworkOwner)']]],
  ['object_find', 'objects', 'procurar dentro do objeto', 'find inside the object', [['object_find_first_child', 'pelo nome'], ['object_find_first_child_recursive', 'pelo nome, em todos os níveis'], ['object_find_first_child_of_class', 'pela classe'], ['object_find_first_child_which_is_a', 'pelo tipo (IsA)']]],
  ['object_check', 'objects', 'o objeto', 'the object', [['object_is_a', 'é do tipo? (IsA)'], ['object_is_descendant_of', 'está dentro de?'], ['object_is_property_modified', 'teve a propriedade mudada?']]],
  ['object_delete', 'objects', 'apagar', 'delete', [['object_destroy', 'o objeto (Destroy)'], ['object_clear_all_children', 'tudo dentro do objeto (ClearAllChildren)']]],
  ['place_info', 'world', 'lugar e tamanho: pegar', 'place and size: get', [['world_object_position', 'posição (Position)'], ['world_object_cframe', 'posição e giro (CFrame)'], ['world_object_orientation', 'giro (Orientation)'], ['world_object_size', 'tamanho (Size)'], ['world_object_get_pivot', 'ponto de apoio (GetPivot)'], ['world_object_pivot_offset', 'ajuste do ponto de apoio (PivotOffset)'], ['world_object_get_extents_size', 'tamanho do modelo (GetExtentsSize)'], ['world_object_get_bounding_box', 'caixa em volta (GetBoundingBox)'], ['world_object_velocity', 'velocidade (AssemblyLinearVelocity)'], ['world_object_mass', 'massa (AssemblyMass)']]],
  ['parts_search', 'world', 'procurar peças', 'find parts', [['world_get_part_bounds_in_radius', 'em volta de um ponto'], ['world_get_part_bounds_in_box', 'dentro de uma caixa'], ['world_get_parts_in_part', 'encostadas em uma peça']]],
  ['world_info', 'world', 'do mapa, pegar', 'from the world, get', [['world_gravity', 'gravidade (Gravity)'], ['world_fallen_parts_destroy_height', 'altura em que tudo some'], ['world_server_time', 'hora do servidor (GetServerTimeNow)'], ['world_terrain_water_color', 'cor da água'], ['world_terrain_water_transparency', 'transparência da água'], ['world_terrain_water_wave_size', 'tamanho das ondas'], ['world_terrain_water_wave_speed', 'velocidade das ondas'], ['world_streaming_enabled', 'carrega aos poucos? (StreamingEnabled)'], ['world_streaming_min_radius', 'raio mínimo carregado'], ['world_streaming_target_radius', 'raio ideal carregado']]],

  // Propriedades e métodos
  ['property_math', 'properties', 'na propriedade,', 'on the property,', [['property_add_assign', 'somar'], ['property_sub_assign', 'tirar'], ['property_mul_assign', 'multiplicar por'], ['property_div_assign', 'dividir por']]],
  ['attribute_change', 'properties', 'atributo:', 'attribute:', [['attribute_set', 'mudar'], ['attribute_remove', 'apagar']]],
  ['method_run', 'methods', 'usar método', 'use method', [['method_call', 'sem valores'], ['method_call_with_arg', 'com 1 valor'], ['method_call_with_args', 'com 2 valores']]],
  ['method_store', 'methods', 'guardar resultado do método', 'store method result', [['method_call_result', 'sem valores'], ['method_call_result_args', 'com valores']]],
  ['method_return', 'methods', 'devolver resultado do método', 'return method result', [['method_return_value', 'sem valores'], ['method_return_value_args', 'com valores']]],

  // Som, ferramentas e times
  ['sound_action', 'sound', 'som:', 'sound:', [['sound_play', 'tocar'], ['sound_stop', 'parar'], ['sound_pause', 'pausar'], ['sound_resume', 'continuar'], ['sound_service_play_local_sound', 'tocar só para este jogador']]],
  ['sound_info', 'sound', 'do som, pegar', 'from the sound, get', [['sound_volume', 'volume (Volume)'], ['sound_playing', 'está tocando? (Playing)'], ['sound_looped', 'repete? (Looped)'], ['sound_playback_speed', 'velocidade (PlaybackSpeed)'], ['sound_time_position', 'segundo atual (TimePosition)'], ['sound_time_length', 'duração (TimeLength)'], ['sound_loudness', 'força do som agora (PlaybackLoudness)'], ['sound_sound_id', 'número do som (SoundId)'], ['sound_rolloff_max_distance', 'distância máxima'], ['sound_rolloff_min_distance', 'distância mínima'], ['sound_rolloff_mode', 'como some de longe (RollOffMode)']]],
  ['sound_settings', 'sound', 'ajuste geral de som', 'sound settings', [['sound_service_ambient_reverb', 'eco do ambiente'], ['sound_service_respect_filtering_enabled', 'sons só para quem tocou?']]],
  ['tool_info', 'tools', 'da ferramenta, pegar', 'from the tool, get', [['tools_tool_handle', 'cabo (Handle)'], ['tools_tool_enabled', 'pode ser usada? (Enabled)'], ['tools_tool_can_be_dropped', 'pode ser largada? (CanBeDropped)'], ['tools_tool_requires_handle', 'precisa de cabo? (RequiresHandle)'], ['tools_tool_grip', 'jeito de segurar (Grip)'], ['tools_tool_grip_pos', 'posição na mão (GripPos)'], ['tools_tool_grip_forward', 'frente na mão (GripForward)'], ['tools_tool_grip_right', 'direita na mão (GripRight)'], ['tools_tool_grip_up', 'cima na mão (GripUp)']]],
  ['tool_action', 'tools', 'ferramenta:', 'tool:', [['tools_tool_activate', 'usar (Activate)'], ['tools_tool_deactivate', 'parar de usar (Deactivate)'], ['tools_give_tool_to_player', 'dar para o jogador'], ['tools_remove_tool_from_player', 'tirar do jogador']]],
  ['team_list', 'teams', 'times: pegar', 'teams: get', [['teams_get_teams', 'só os times (GetTeams)'], ['teams_get_children', 'tudo da pasta Teams']]],
  ['team_info', 'teams', 'do time, pegar', 'from the team, get', [['teams_get_team_players', 'jogadores (GetPlayers)'], ['teams_team_color', 'cor (TeamColor)'], ['teams_team_auto_assignable', 'recebe jogadores sozinho?']]],
  ['team_change', 'teams', 'jogador e time:', 'player and team:', [['teams_set_player_team', 'colocar no time'], ['teams_set_player_neutral', 'deixar sem time']]],
  ['statistic_change', 'teams', 'placar do jogador:', 'player statistic:', [['teams_change_statistic', 'somar'], ['teams_set_statistic', 'mudar para']]],

  // Controles
  ['input_state', 'input', 'está apertado?', 'is pressed?', [['input_is_key_down', 'tecla'], ['input_is_mouse_button_pressed', 'botão do mouse']]],
  ['input_device', 'input', 'do aparelho, pegar', 'from the device, get', [['input_get_mouse_location', 'lugar do mouse'], ['input_mouse_behavior', 'jeito do mouse (MouseBehavior)'], ['input_mouse_icon_enabled', 'o ponteiro aparece?'], ['input_keyboard_enabled', 'tem teclado?'], ['input_mouse_enabled', 'tem mouse?'], ['input_gamepad_enabled', 'tem controle?'], ['input_touch_enabled', 'tem tela de toque?'], ['input_preferred', 'controle mais usado (PreferredInput)']]],
  ['input_info', 'input', 'da entrada, pegar', 'from the input, get', [['input_key_code', 'tecla (KeyCode)'], ['input_user_input_type', 'tipo (UserInputType)'], ['input_position', 'posição (Position)'], ['input_delta', 'quanto mexeu (Delta)']]],
  ['action_bind', 'input', 'ligar ação', 'bind action', [['context_action_bind_action', 'às teclas'], ['context_action_bind_action_priority', 'às teclas, com prioridade']]],
  ['action_unbind', 'input', 'desligar', 'unbind', [['context_action_unbind_action', 'uma ação'], ['context_action_unbind_all_actions', 'todas as ações']]],
  ['action_button', 'input', 'botão da ação no celular:', 'touch action button:', [['context_action_set_title', 'mudar o texto'], ['context_action_set_position', 'mudar o lugar']]],

  // Rede e administração
  ['remote_fire', 'multiplayer', 'enviar aviso', 'fire remote event', [['multiplayer_remote_event_fire_server', 'para o servidor'], ['multiplayer_remote_event_fire_client', 'para um jogador'], ['multiplayer_remote_event_fire_all_clients', 'para todos os jogadores']]],
  ['remote_event', 'multiplayer', 'quando o aviso chegar', 'when remote event arrives', [['multiplayer_when_remote_event_server', 'no servidor'], ['multiplayer_when_remote_event_client', 'no jogador']]],
  ['remote_invoke', 'multiplayer', 'perguntar e esperar resposta', 'invoke remote function', [['multiplayer_remote_function_invoke_server', 'do servidor'], ['multiplayer_remote_function_invoke_client', 'do jogador']]],
  ['remote_answer', 'multiplayer', 'responder pergunta', 'answer remote function', [['multiplayer_when_remote_function_server', 'no servidor'], ['multiplayer_when_remote_function_client', 'no jogador'], ['multiplayer_remote_function_on_server_invoke', 'no servidor, com vários valores (...)'], ['multiplayer_remote_function_on_client_invoke', 'no jogador, com vários valores (...)']]],
  ['admin_check', 'admin', 'o jogador', 'the player', [['admin_is_administrator', 'é administrador?'], ['admin_is_moderator', 'é moderador?'], ['admin_check_permission', 'tem a permissão?'], ['admin_get_role', 'tem qual cargo?']]],
  ['admin_if', 'admin', 'se o jogador', 'if the player', [['admin_if_is_administrator', 'for administrador'], ['admin_if_is_moderator', 'for moderador'], ['admin_if_has_permission', 'tiver a permissão']]],
  ['admin_list', 'admin', 'equipe:', 'staff:', [['admin_add_administrator', 'adicionar administrador'], ['admin_remove_administrator', 'tirar administrador'], ['admin_add_moderator', 'adicionar moderador'], ['admin_remove_moderator', 'tirar moderador']]],
  ['admin_player', 'admin', 'administrar jogador:', 'manage player:', [['admin_set_role', 'mudar o cargo'], ['admin_set_permission', 'mudar a permissão'], ['admin_teleport_player', 'teleportar'], ['admin_ban_player', 'banir'], ['admin_unban_user', 'tirar o banimento']]],

  // Dados e serviços
  ['data_open', 'datastore', 'abrir dados salvos', 'open data store', [['datastore_get_data_store', 'comuns'], ['datastore_get_ordered_data_store', 'para ranking'], ['datastore_get_data_store_scope', 'comuns, com escopo'], ['datastore_get_ordered_data_store_scope', 'para ranking, com escopo']]],
  ['data_player', 'datastore', 'dados do jogador:', 'player data:', [['datastore_save_player', 'salvar'], ['datastore_load_player', 'carregar']]],
  ['data_safe', 'datastore', 'com segurança,', 'safely', [['datastore_safe_load', 'carregar'], ['datastore_safe_save', 'salvar']]],
  ['data_read', 'datastore', 'dos dados salvos, ler', 'from the data store, read', [['datastore_get_async', 'o valor (GetAsync)'], ['datastore_list_versions_async', 'a lista de versões'], ['datastore_get_version_async', 'uma versão antiga']]],
  ['data_use', 'datastore', 'nos dados salvos,', 'in the data store,', [['datastore_increment_async', 'somar (IncrementAsync)'], ['datastore_update_async', 'atualizar com função (UpdateAsync)'], ['datastore_remove_async', 'apagar (RemoveAsync)']]],
  ['data_write', 'datastore', 'nos dados salvos, gravar:', 'in the data store, write:', [['datastore_set_async', 'salvar valor (SetAsync)'], ['datastore_remove_version_async', 'apagar uma versão']]],
  ['tag_change', 'services', 'etiqueta no objeto:', 'object tag:', [['services_collection_add_tag', 'colocar'], ['services_collection_remove_tag', 'tirar']]],
  ['tag_info', 'services', 'etiqueta:', 'tag:', [['services_collection_has_tag', 'o objeto tem?'], ['services_collection_get_tagged', 'pegar todos que têm']]],
  ['run_place', 'services', 'o script está rodando', 'the script runs', [['services_run_is_server', 'no servidor?'], ['services_run_is_client', 'no jogador?'], ['services_run_is_studio', 'no Studio?']]],
  ['text_data', 'services', 'dados em texto', 'data as text', [['services_http_json_encode', 'virar texto (JSON)'], ['services_http_json_decode', 'ler o texto (JSON)'], ['services_http_generate_guid', 'criar código único']]],
  ['shop_prompt', 'services', 'oferecer compra de', 'offer purchase of', [['services_marketplace_prompt_product_purchase', 'produto'], ['gamepass_prompt', 'Game Pass']]],

  // Avançado
  ['make_value', 'advanced', 'criar valor', 'create value', [['advanced_vector3_new', 'Vector3 (posição ou tamanho)'], ['advanced_vector2_new', 'Vector2 (lugar na tela)'], ['advanced_cframe_new', 'CFrame (posição)'], ['advanced_cframe_angles', 'CFrame (giro)'], ['advanced_color3_rgb', 'cor RGB, de 0 a 255'], ['advanced_color3_new', 'cor, de 0 a 1'], ['advanced_color3_hsv', 'cor do arco-íris (HSV)'], ['advanced_brickcolor_new', 'BrickColor (cor por nome)'], ['advanced_udim2_new', 'UDim2 (tamanho na tela)'], ['advanced_udim2_scale', 'UDim2 por porcentagem'], ['advanced_number_range_new', 'NumberRange (faixa)'], ['advanced_number_sequence_new', 'NumberSequence'], ['advanced_tween_info_new', 'TweenInfo (animação)'], ['advanced_raycast_params_new', 'RaycastParams (filtro do raio)'], ['advanced_overlap_params_new', 'OverlapParams (filtro de busca)']]],
  ['text_tools', 'advanced', 'com o texto,', 'with the text,', [['advanced_string_upper', 'deixar maiúsculo (upper)'], ['advanced_string_lower', 'deixar minúsculo (lower)'], ['advanced_string_len', 'contar letras (len)'], ['advanced_string_reverse', 'inverter (reverse)'], ['advanced_string_rep', 'repetir (rep)'], ['advanced_string_sub', 'cortar um pedaço (sub)'], ['advanced_string_find', 'achar a posição (find)'], ['advanced_string_match', 'pegar o que combina (match)'], ['advanced_string_gsub', 'trocar (gsub)'], ['advanced_string_split', 'separar em lista (split)'], ['advanced_string_format', 'montar com formato (format)']]],
  ['table_change', 'advanced', 'na tabela,', 'in the table,', [['advanced_table_insert', 'colocar no fim (insert)'], ['advanced_table_sort', 'ordenar (sort)'], ['advanced_table_clear', 'esvaziar (clear)']]],
  ['table_info', 'advanced', 'da tabela, pegar', 'from the table, get', [['advanced_table_find', 'posição de um item (find)'], ['advanced_table_concat', 'itens em um texto (concat)'], ['advanced_table_clone', 'uma cópia (clone)'], ['advanced_unpack', 'os itens separados (unpack)']]],
  ['task_action', 'advanced', 'função:', 'function:', [['advanced_task_spawn', 'rodar agora (spawn)'], ['advanced_task_defer', 'rodar no fim do quadro (defer)'], ['advanced_task_delay', 'rodar depois (delay)'], ['advanced_task_cancel', 'cancelar (cancel)']]],
  ['coroutine_action', 'advanced', 'corrotina:', 'coroutine:', [['advanced_coroutine_create', 'criar (create)'], ['advanced_coroutine_wrap', 'virar função (wrap)'], ['advanced_coroutine_status', 'ver o estado (status)']]],
  ['safe_call', 'advanced', 'tentar função', 'try function', [['advanced_pcall', 'sem travar (pcall)'], ['advanced_xpcall', 'e avisar outra se der erro (xpcall)']]],
  ['message_action', 'advanced', 'mensagem no Output:', 'Output message:', [['advanced_warn', 'aviso (warn)'], ['advanced_error', 'erro, e parar (error)'], ['advanced_assert', 'erro se for falso (assert)']]],
  ['convert_value', 'advanced', 'transformar em', 'convert to', [['advanced_tostring', 'texto (tostring)'], ['advanced_tonumber', 'número (tonumber)']]],
  ['time_info', 'advanced', 'tempo: pegar', 'time: get', [['advanced_os_time', 'data em segundos (os.time)'], ['advanced_os_clock', 'cronômetro preciso (os.clock)'], ['advanced_time', 'tempo de jogo (time)'], ['advanced_os_date', 'data escrita (os.date)'], ['advanced_datetime_now', 'agora (DateTime)']]],
  ['type_action', 'advanced', 'tipo novo', 'new type', [['advanced_type_alias', 'só neste script'], ['advanced_export_type', 'para outros scripts (export)']]],
  ['profile', 'advanced', 'medir desempenho:', 'measure performance:', [['advanced_profile_begin', 'começar'], ['advanced_profile_end', 'terminar']]],
];

export const blockGroups = GROUPS.map(([id, category, pt, en, options]) => ({ id, category, label: { pt, en }, options: options.map(([key, text]) => ({ key, text })) }));

const membership = new Map(blockGroups.flatMap(group => group.options.map(option => [option.key, { group, option }])));
const plain = text => text.replace(/[[\]]/g, '');

export const groupOf = key => membership.get(key)?.group || null;
export const optionLabel = (key, language = 'pt') => (language === 'pt' ? membership.get(key).option.text : englishNames[key] ?? plain(blockDefinitions[key].label));

// Nome que a pessoa vê: "do som, pegar volume (Volume)".
export function blockTitle(key, language = 'pt') {
  const group = groupOf(key);
  if (group) return `${group.label[language]} ${optionLabel(key, language)}`;
  return plain((language === 'pt' ? portugueseLabels[key] : englishNames[key] || englishLabels[key]) || blockDefinitions[key]?.label || key);
}

export const blockCategory = key => groupOf(key)?.category || categoryForType(blockDefinitions[key].type);

// Um item por grupo, mais os blocos que ficaram sozinhos.
export const libraryKeys = Object.keys(blockDefinitions).filter(key => !retiredBlocks.has(key) && (!groupOf(key) || groupOf(key).options[0].key === key));
