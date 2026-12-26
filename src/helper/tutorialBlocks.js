// Atalhos para escrever os blocos dos tutoriais.
export const block = (type, properties = {}, children = []) => ({ type, properties, children });
export const HERE = 'script.Parent';
export const pause = seconds => block('wait', { seconds: String(seconds) });
export const variable = (name, value) => block('local_set_variable', { name, value });
export const change = (object, property, value) => block('property_set', { object, property, value });
export const connect = (object, event, functionName) => block('event_connect', { object, event, functionName });
export const exists = (left, children) => block('if_block', { left, operator: '~=', right: 'nil' }, children);

// Valores escolhidos em blocos com lista, encaixados dentro de outros blocos.
export const scriptPlace = () => block('advanced_script_parent');
export const me = () => block('local_player');
export const parentOf = object => block('object_parent', { object });
export const option = (enumType, value) => block('advanced_enum', { enumType, value });
export const vector = (x, y, z) => block('advanced_vector3_new', { x: String(x), y: String(y), z: String(z) });
export const find = (result, object, name) => variable(result, block('object_find_first_child', { object, name: `"${name}"` }));
export const findHumanoid = (result, object) => variable(result, block('object_find_first_child_of_class', { object, className: '"Humanoid"' }));
