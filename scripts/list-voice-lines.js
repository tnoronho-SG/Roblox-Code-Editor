// Lista tudo o que o ByteGator fala com respostas prontas: conversa com ele seguindo todos os botões.
// Uso: node scripts/list-voice-lines.js falas.json
import { writeFileSync } from 'node:fs';
import { blockDefinitions } from '../src/catalog/blockDefinitions.js';
import { blockTitle } from '../src/catalog/blockGroups.js';
import { retiredBlocks } from '../src/catalog/retiredBlocks.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { validateProject } from '../src/core/ProjectValidator.js';
import { normalizeVisualProjectTree } from '../src/core/VisualProjectFile.js';
import { createLocalTutor, prepareTutorial } from '../src/helper/localTutor.js';
import { recipes } from '../src/helper/recipes.js';
import { speechKey, speechParts, spokenText } from '../src/helper/speechParts.js';
import { tutorials } from '../src/helper/tutorials.js';

const generator = createLuauGenerator(blockDefinitions);
function project(tree = []) {
  const full = normalizeVisualProjectTree(tree, blockDefinitions);
  return { tree: full, selected: null, validation: validateProject(full, blockDefinitions, generator.generate(full)) };
}
const empty = project();
const lessons = tutorials.map(prepareTutorial);
const lines = new Map();
const add = text => speechParts(text).forEach(part => lines.set(speechKey(part), { text: part, spoken: spokenText(part) }));
const hello = 'Oi! Eu sou o ByteGator. Vejo os blocos do seu script e ajudo você a criar jogos. O que vamos fazer?';

// Refaz a conversa desde o começo, porque a resposta depende do que veio antes.
function talk(path, current = empty) {
  const tutor = createLocalTutor();
  tutor.setTutorials(lessons);
  let result = null;
  path.forEach(question => { result = tutor.reply(question, current); });
  return result ?? tutor.unknown();
}
const seen = new Set();
function follow(start, depth, current) {
  let level = [start];
  for (let step = 0; step <= depth; step += 1) {
    const next = [];
    level.forEach(path => {
      const result = talk(path, current);
      add(result.content);
      (result.actions || []).forEach(action => {
        if (!action.ask) return;
        const mark = `${path.at(-1)}>${action.ask}`;
        if (seen.has(mark)) return;
        seen.add(mark);
        next.push([...path, action.ask]);
      });
    });
    level = next;
  }
}
add(hello);
add(talk(['xyzwq kkk zzz']).content);
['Quero criar algo', 'Tutoriais', 'Me dê um desafio', 'O que está errado?', 'Explique meu script', 'Oi', 'Obrigado', 'Tchau', 'Quem é você?', 'O que você sabe fazer?', 'Não entendi', 'Onde colo o código?',
  'Quero criar um jogo', 'Como publicar o jogo?', 'Por que meu jogo trava?', 'Quero Robux grátis', 'Como apagar um bloco?', 'Estou triste', 'Alguém me bateu',
  ...['variável', 'evento', 'função', 'repetição', 'condição', 'Script', 'LocalScript', 'ServerStorage', 'RemoteEvent', 'tabela', 'propriedade', 'Humanoid', 'CFrame', 'Vector3', 'atributo', 'parâmetro', 'servidor'].map(word => `O que é ${word}?`)]
  .forEach(question => follow([question], 4));
recipes.forEach(recipe => {
  follow([recipe.title], 2);
  add(talk(['Explique meu script'], project(recipe.tree)).content);
});
lessons.forEach(lesson => {
  const path = [`Tutorial ${lesson.title}`];
  for (let step = 0; step < 12; step += 1) { add(talk(path).content); path.push('Próxima etapa'); }
});
Object.keys(blockDefinitions).filter(key => !retiredBlocks.has(key)).forEach(key => add(talk([`O que faz o bloco ${blockTitle(key)}?`]).content));

const list = [...lines].map(([key, line]) => ({ key, ...line }));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(list, null, 1));
console.log(`${list.length} falas, ${list.reduce((sum, line) => sum + line.spoken.length, 0)} letras`);
