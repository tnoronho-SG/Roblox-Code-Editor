import { VISUAL_BLOCK_KINDS } from './VisualBlockDefinition.js';

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `block-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export class VisualBlockTree {
  static createNode(definition, properties = {}) {
    const bodies = Object.fromEntries((definition.bodies || []).map(body => [body.id, []]));
    return {
      id: makeId(),
      type: definition.id,
      definitionId: definition.id,
      properties: { ...properties },
      inputs: { ...properties },
      next: null,
      bodies,
      children: bodies.body,
    };
  }

  static find(nodes, id, parent = null) {
    for (const node of nodes || []) {
      if (node.id === id) return { node, list: nodes, parent };
      const nested = this.find(node.children, id, node);
      if (nested) return nested;
      if (node.next) {
        const next = this.find([node.next], id, node);
        if (next) return next;
      }

      const connectedValues = {
        ...(node.properties || {}),
        ...(node.inputs || {}),
      };

      for (const [propertyId, value] of Object.entries(connectedValues)) {
        if (value && typeof value === 'object' && value.id) {
          if (value.id === id) return { node: value, list: [value], parent: node, propertyId };
          const found = this.find([value], id, node);
          if (found) return found;
        }
      }
      for (const body of Object.values(node.bodies || {})) {
        const found = this.find(body, id, node);
        if (found) return found;
      }
    }
    return null;
  }

  static appendToBody(parent, node, bodyId = 'body') {
    if (!parent.bodies) parent.bodies = { body: parent.children || [] };
    if (!parent.bodies[bodyId]) parent.bodies[bodyId] = [];
    parent.bodies[bodyId].push(node);
    if (bodyId === 'body') parent.children = parent.bodies[bodyId];
    return node;
  }

  static connectSequence(source, target) {
    source.next = target;
    return target;
  }

  static insertBefore(nodes, targetId, insertedNode) {
    const target = this.find(nodes, targetId);
    if (!target || target.node === insertedNode) return false;

    if (target.parent?.next === target.node) {
      let tail = insertedNode;
      while (tail.next) tail = tail.next;
      tail.next = target.node;
      target.parent.next = insertedNode;
      return true;
    }

    const index = target.list?.indexOf(target.node) ?? -1;
    if (index < 0) return false;
    target.list.splice(index, 0, insertedNode);
    return true;
  }

  static insertAfter(nodes, targetId, insertedNode) {
    const target = this.find(nodes, targetId);
    if (!target || target.node === insertedNode) return false;

    if (target.parent?.next === target.node) {
      let tail = insertedNode;
      while (tail.next) tail = tail.next;
      tail.next = target.node.next;
      target.node.next = insertedNode;
      return true;
    }

    const index = target.list?.indexOf(target.node) ?? -1;
    if (index < 0) return false;
    target.list.splice(index + 1, 0, insertedNode);
    return true;
  }

  static connectValue(node, inputId, valueNode) {
    node.properties[inputId] = valueNode;
    node.inputs[inputId] = valueNode;
    return valueNode;
  }

  static setProperty(nodes, nodeId, propertyId, value) {
    const found = this.find(nodes, nodeId);
    if (!found) return false;
    found.node.properties[propertyId] = value;
    found.node.inputs[propertyId] = value;
    return true;
  }

  // Troca o bloco por outro do mesmo grupo, sem perder os blocos de dentro.
  static changeType(node, definition, properties) {
    node.type = definition.id;
    node.definitionId = definition.id;
    node.properties = { ...properties };
    node.inputs = { ...properties };
  }

  static detach(nodes, id) {
    const found = this.find(nodes, id);
    if (!found) return null;

    const { node, list, parent, propertyId } = found;
    if (propertyId) {
      delete parent.properties[propertyId];
      delete parent.inputs[propertyId];
    } else if (parent?.next === node) {
      parent.next = node.next;
      node.next = null;
    } else if (list) {
      const index = list.indexOf(node);
      if (index !== -1) {
        list.splice(index, 1);
      }
    }

    return node;
  }

  static count(nodes) {
    return (nodes || []).reduce((count, node) => {
      const values = Object.values({
        ...(node.properties || {}),
        ...(node.inputs || {}),
      }).filter(value => value && typeof value === 'object' && value.id);
      const otherBodies = Object.entries(node.bodies || {}).filter(([id]) => id !== 'body').flatMap(([, body]) => body);
      return count + 1 + this.count(node.children) + this.count(otherBodies) + this.count(node.next ? [node.next] : []) + this.count(values);
    }, 0);
  }

  static kindOf(definition) {
    return definition?.kind || VISUAL_BLOCK_KINDS.COMMAND;
  }
}

export default VisualBlockTree;