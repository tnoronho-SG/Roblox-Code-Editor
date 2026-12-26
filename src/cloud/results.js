// Notas calculadas a partir das respostas. O aluno grava só o que respondeu, nunca a nota.
// work: { steps: { tutorial: etapas }, log: [{ t: tutorial, a: [opção escolhida], at: horário }], done: [tutorial] }
export const emptyWork = () => ({ steps: {}, log: [], done: [] });

export const countRight = (answers, right) => right.filter((option, index) => answers[index] === option).length;
export const gradeOf = (answers, right) => Math.round((countRight(answers, right) / right.length) * 100) / 10;

// keys: tutorial → { right: [opção certa], step: [etapa que ensina] }. Sem a chave, a nota ainda não aparece.
export function resultOf(work, keys, id) {
  const tries = (work?.log ?? []).filter(item => item.t === id);
  const right = keys.get(id)?.right;
  const grades = right ? tries.map(item => gradeOf(item.a, right)) : [];
  return {
    stepsDone: work?.steps?.[id] ?? 0,
    best: grades.length ? Math.max(...grades) : null,
    first: grades[0] ?? null,
    attempts: tries.length,
    last: tries.at(-1)?.at ?? null,
  };
}

// Arquivo de avaliações que o admin envia pelo painel. Devolve o problema, ou '' quando está certo.
export function checkQuizFile(file, tutorials) {
  if (!file?.quizzes || !file?.keys) return 'Esse arquivo não é de avaliações do CodeGator.';
  for (const { id, title, steps } of tutorials) {
    const [quiz, key] = [file.quizzes[id], file.keys[id]];
    const count = key?.right?.length;
    const complete = count && key.step?.length === count && ['pt', 'en'].every(language => quiz?.[language]?.length === count
      && quiz[language].every(({ ask, options }, index) => typeof ask === 'string' && ask && new Set(options).size === options.length && options.length > 1 && key.right[index] in options));
    if (!complete || !key.step.every(step => step >= 1 && step <= steps.length)) return `Falta algo na avaliação de "${title}".`;
  }
  return '';
}
