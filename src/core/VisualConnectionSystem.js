import { VISUAL_BLOCK_KINDS } from './VisualBlockDefinition.js';
import { VisualTypeSystem } from './VisualTypeSystem.js';

// Comandos, estruturas e chamadas que também funcionam sozinhas (ex.: WaitForChild).
const isStatement = definition => definition?.kind === VISUAL_BLOCK_KINDS.COMMAND
  || definition?.kind === VISUAL_BLOCK_KINDS.STRUCTURE
  || definition?.statement === true;

export class VisualConnectionSystem {
  static canConnectSequence(sourceDefinition, targetDefinition) {
    return isStatement(sourceDefinition) && isStatement(targetDefinition);
  }

  static canConnectValue(sourceDefinition, inputDefinition) {
    if (!sourceDefinition || !inputDefinition) return false;
    const sourceKind = sourceDefinition.kind;
    if (sourceKind !== VISUAL_BLOCK_KINDS.VALUE && sourceKind !== VISUAL_BLOCK_KINDS.EXPRESSION) return false;
    if (inputDefinition.accepts && !inputDefinition.accepts.includes(sourceKind)) return false;
    return VisualTypeSystem.isAssignable(inputDefinition.type, VisualTypeSystem.outputType(sourceDefinition));
  }

  static canConnectBody(sourceDefinition, bodyDefinition) {
    return isStatement(sourceDefinition) && bodyDefinition?.accepts === VISUAL_BLOCK_KINDS.COMMAND;
  }

  static validate(kind, sourceDefinition, targetDefinition) {
    if (kind === 'sequence') return this.canConnectSequence(sourceDefinition, targetDefinition);
    if (kind === 'value') return this.canConnectValue(sourceDefinition, targetDefinition);
    if (kind === 'body') return this.canConnectBody(sourceDefinition, targetDefinition);
    return false;
  }
}

export default VisualConnectionSystem;