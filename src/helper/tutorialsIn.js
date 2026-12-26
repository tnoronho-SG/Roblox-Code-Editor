// Tutoriais prontos para mostrar, no idioma pedido. Só o servidor usa: assim o texto dos
// tutoriais bloqueados não vai para o navegador do aluno.
import * as english from './english.js';
import { nodeTranslator } from './content.js';
import { prepareTutorial } from './localTutor.js';
import { tutorials } from './tutorials.js';

export function translateTutorial(tutorial) {
  const text = english.tutorials[tutorial.id];
  const translate = nodeTranslator();
  return {
    ...tutorial, key: tutorial.title, title: text.title, about: text.about, prepare: text.prepare, fix: text.fix, elements: text.elements,
    parts: tutorial.parts.map((part, index) => ({ ...part, name: text.parts?.[index] ?? '', tree: part.tree.map(translate) })),
    steps: tutorial.steps.map(([, , nodes], index) => [...text.steps[index], nodes.map(translate)]),
  };
}

export const tutorialsIn = language => tutorials.map(tutorial => prepareTutorial(language === 'en' ? translateTutorial(tutorial) : tutorial, language));
