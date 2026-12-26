// Sugestões dos campos em que dá para escolher na lista ou escrever outro valor.
import { ROBLOX_ENUM_OPTIONS } from '../core/RobloxEnumOptions.js';
import { ROBLOX_INSTANCE_CLASS_OPTIONS } from '../core/RobloxInstanceClassOptions.js';

// Propriedade: valor de exemplo usado quando ela é escolhida na lista.
const PROPERTIES = {
  'Peça': { Transparency: '0.5', Color: 'Color3.fromRGB(255, 0, 0)', BrickColor: 'BrickColor.new("Bright red")', Material: 'Enum.Material.Neon', Size: 'Vector3.new(4, 1, 4)', Position: 'Vector3.new(0, 5, 0)', Orientation: 'Vector3.new(0, 90, 0)', CFrame: 'CFrame.new(0, 5, 0)', Anchored: 'true', CanCollide: 'false', CanTouch: 'false', CanQuery: 'false', CastShadow: 'false', Reflectance: '0.5', Shape: 'Enum.PartType.Ball', AssemblyLinearVelocity: 'Vector3.new(0, 50, 0)' },
  'Personagem': { Health: '100', MaxHealth: '200', WalkSpeed: '16', JumpHeight: '7.2', JumpPower: '50', HipHeight: '2', AutoRotate: 'true', Sit: 'true', PlatformStand: 'true', DisplayName: '"Herói"' },
  'Tela': { Text: '"Oi!"', TextColor3: 'Color3.fromRGB(255, 255, 255)', TextSize: '24', TextScaled: 'true', BackgroundColor3: 'Color3.fromRGB(0, 120, 255)', BackgroundTransparency: '0.5', Visible: 'true', Enabled: 'true', Image: '"rbxassetid://0"', ZIndex: '2' },
  'Som': { SoundId: '"rbxassetid://0"', Volume: '0.5', PlaybackSpeed: '1', Looped: 'true', TimePosition: '0' },
  'Luz e efeitos': { Brightness: '2', Range: '16', ClockTime: '14', FogEnd: '500', FogColor: 'Color3.fromRGB(200, 200, 200)', Ambient: 'Color3.fromRGB(120, 120, 120)', Rate: '20', Opacity: '0.8', RiseVelocity: '1' },
  'Outros': { Name: '"Novo"', Parent: 'workspace', Value: '0', Archivable: 'true', Priority: 'Enum.AnimationPriority.Action', CameraType: 'Enum.CameraType.Scriptable', FieldOfView: '70', Gravity: '196.2', MaxActivationDistance: '10' },
};
const NUMBERS_ONLY = /^-?\d+(\.\d+)?$/;
const PROPERTY_ENUM = { Material: 'Material', Shape: 'PartType', CameraType: 'CameraType', Priority: 'AnimationPriority' };

// Evento: valores que ele entrega para a função.
const EVENTS = {
  'Peça': { Touched: 'otherPart', TouchEnded: 'otherPart' },
  'Clique e aviso': { MouseClick: 'player', RightMouseClick: 'player', MouseHoverEnter: 'player', MouseHoverLeave: 'player', Triggered: 'player' },
  'Tela': { Activated: '', MouseEnter: '', MouseLeave: '', FocusLost: 'enterPressed' },
  'Jogador': { PlayerAdded: 'player', PlayerRemoving: 'player', CharacterAdded: 'character', CharacterRemoving: 'character', Chatted: 'message' },
  'Personagem': { Died: '', HealthChanged: 'health', StateChanged: 'oldState, newState', MoveToFinished: 'reached', Seated: 'isSeated, seat', Jumping: 'isJumping', Running: 'speed' },
  'Mouse da ferramenta': { Button1Down: '', Button1Up: '', Button2Down: '', Move: '' },
  'Ferramenta': { Equipped: 'mouse', Unequipped: '', Deactivated: '' },
  'Outros': { Changed: 'value', ChildAdded: 'child', ChildRemoved: 'child', Destroying: '', Ended: '', Completed: 'playbackState', OnServerEvent: 'player, ...', OnClientEvent: '...', Event: '...' },
};
const METHODS = {
  none: ['GetChildren', 'GetDescendants', 'Clone', 'Destroy', 'ClearAllChildren', 'GetPivot', 'GetAttributes', 'GetFullName', 'GetPlayers', 'GetState', 'GetMass', 'GetTouchingParts', 'Play', 'Stop', 'Pause', 'Resume', 'Cancel', 'Activate', 'UnequipTools', 'LoadCharacter', 'GetMouse'],
  some: ['FindFirstChild', 'WaitForChild', 'FindFirstChildOfClass', 'FindFirstChildWhichIsA', 'FindFirstAncestor', 'IsA', 'IsDescendantOf', 'GetAttribute', 'SetAttribute', 'PivotTo', 'MoveTo', 'TakeDamage', 'EquipTool', 'LoadAnimation', 'ApplyImpulse', 'GetPlayerFromCharacter', 'GetService', 'Emit', 'Kick'],
};
const CLASSES = [...new Set(['BasePart', 'Humanoid', 'Model', 'Tool', 'GuiObject', ...ROBLOX_INSTANCE_CLASS_OPTIONS])];
const BRICK_COLORS = ['Bright red', 'Really red', 'Bright orange', 'Bright yellow', 'New Yeller', 'Bright green', 'Lime green', 'Bright blue', 'Really blue', 'Cyan', 'Bright violet', 'Hot pink', 'Reddish brown', 'White', 'Medium stone grey', 'Really black'];
const TYPES = ['string', 'number', 'boolean', 'any', 'Instance', 'Player', 'Model', 'BasePart', 'Humanoid', 'Vector3', 'CFrame', 'Color3', '{ [string]: any }', '{ string }', '{ number }'];

const flat = groups => Object.assign({}, ...Object.values(groups));
const EVENT_VALUES = flat(EVENTS);
const PROPERTY_VALUES = flat(PROPERTIES);
const grouped = groups => Object.entries(groups).map(([label, items]) => ({ label, values: Object.keys(items) }));
const list = values => [{ label: '', values }];
const enumValues = name => list(ROBLOX_ENUM_OPTIONS[name].filter(value => value !== 'None').map(value => `Enum.${name}.${value}`));
const onlyNumbers = Object.fromEntries(Object.entries(PROPERTIES).map(([label, items]) => [label, Object.fromEntries(Object.entries(items).filter(([, value]) => NUMBERS_ONLY.test(value) || value.startsWith('Vector3')))]).filter(([, items]) => Object.keys(items).length));

const FIELDS = {
  'humanoid_change_state.state': enumValues('HumanoidStateType'),
  'input_is_key_down.key': enumValues('KeyCode'),
  'context_action_bind_action_priority.keys': enumValues('KeyCode'),
  'input_is_mouse_button_pressed.button': list(['MouseButton1', 'MouseButton2', 'MouseButton3'].map(value => `Enum.UserInputType.${value}`)),
  'bind_render_step.priority': list(ROBLOX_ENUM_OPTIONS.RenderPriority.map(value => `Enum.RenderPriority.${value}.Value`)),
  'advanced_brickcolor_new.color': list(BRICK_COLORS),
};

// Devolve [{ label, values }] ou null quando o campo é livre.
export function suggestionsFor(type, key, definition, properties = {}) {
  const fixed = FIELDS[`${type}.${key}`];
  if (fixed) return fixed;
  const name = definition.propsMeta[key][0];
  if (name === 'Property') return grouped(/^property_(add|sub|mul|div)_assign$/.test(type) ? onlyNumbers : PROPERTIES);
  if (name === 'Event') return grouped(EVENTS);
  if (name === 'Method') return type === 'method_exists_check' ? list([...METHODS.none, ...METHODS.some]) : list(/args?$/.test(type) ? METHODS.some : METHODS.none);
  if (key === 'className') return list(CLASSES);
  if (key === 'typeName') return list(TYPES);
  if (key === 'value' && definition.propsMeta.property && typeof properties.property === 'string') {
    const property = properties.property;
    if (PROPERTY_ENUM[property]) return enumValues(PROPERTY_ENUM[property]);
    if (/^(true|false)$/.test(PROPERTY_VALUES[property])) return list(['true', 'false']);
  }
  return null;
}

// Outros campos que mudam junto quando a pessoa escolhe na lista.
export function linkedFields(definition, key, value) {
  const name = definition.propsMeta[key][0];
  if (name === 'Event' && definition.propsMeta.parameters && value in EVENT_VALUES) return { parameters: EVENT_VALUES[value] };
  if (name === 'Property' && definition.propsMeta.value?.[1] === 'any' && value in PROPERTY_VALUES) return { value: PROPERTY_VALUES[value] };
  return {};
}
