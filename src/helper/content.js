// Receitas, planos e desafios no idioma escolhido.
// "key" é sempre o nome em português: os botões usam ele por dentro, nos dois idiomas.
import { blockTitle } from '../catalog/blockGroups.js';
import * as english from './english.js';
import { gamePlans } from './gamePlans.js';
import { missions } from './missions.js';
import { recipeOptions } from './recipeOptions.js';
import { recipeGroups, recipes } from './recipes.js';

const isNode = value => Boolean(value) && typeof value === 'object';
// Devolve uma função que traduz blocos e lembra os já traduzidos: as etapas apontam para os mesmos blocos da árvore.
export function nodeTranslator() {
  const done = new Map();
  const translate = node => {
    if (!done.has(node)) {
      done.set(node, {
        ...node,
        properties: Object.fromEntries(Object.entries(node.properties).map(([key, value]) => [key, isNode(value) ? translate(value) : typeof value === 'string' ? english.translateCode(value) : value])),
        children: node.children.map(translate),
      });
    }
    return done.get(node);
  };
  return translate;
}

const withNames = text => text.replace(/\{(\w+)\}/g, (_all, key) => `"${blockTitle(key, 'en')}"`);

const portuguese = {
  recipes: recipes.map(recipe => ({ ...recipe, key: recipe.title })),
  recipeGroups: recipeGroups.map(([name, ids]) => ({ key: name, name, ids })),
  recipeOptions,
  gamePlans: gamePlans.map(plan => ({ ...plan, key: plan.title, questions: plan.questions.map(question => ({ ...question, choices: question.choices.map(choice => ({ ...choice, key: choice.label })) })) })),
  missions,
};
const translated = {
  recipes: portuguese.recipes.map(recipe => {
    const [title, prepare, tip] = english.recipes[recipe.id];
    return { ...recipe, title, prepare, tip, tree: recipe.tree.map(nodeTranslator()) };
  }),
  recipeGroups: portuguese.recipeGroups.map(group => ({ ...group, name: english.recipeGroups[group.key] })),
  recipeOptions: Object.fromEntries(Object.entries(recipeOptions).map(([id, options]) => [id, options.map((option, index) => {
    const [ask, ...choices] = english.recipeOptions[id][index];
    return { ...option, ask, choices: option.text ? choices : option.choices, from: english.translateCode(option.from), parts: option.parts.map(([type, key, template]) => [type, key, english.translateCode(template)]) };
  })])),
  gamePlans: portuguese.gamePlans.map(plan => {
    const [title, about, ...questions] = english.gamePlans[plan.id];
    return { ...plan, title, about, questions: plan.questions.map((question, index) => ({ ask: questions[index][0], choices: question.choices.map((choice, number) => ({ ...choice, label: questions[index][number + 1] })) })) };
  }),
  missions: missions.map(mission => {
    const [title, goal, ...steps] = english.missions[mission.id];
    return { ...mission, title, goal, steps: mission.steps.map(([, test], index) => [withNames(steps[index]), test]) };
  }),
};

export const contentIn = language => (language === 'en' ? translated : portuguese);
export const levelName = (level, language) => (language === 'en' ? english.levels[level] : level);
