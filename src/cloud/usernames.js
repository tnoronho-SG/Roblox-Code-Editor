// O usuário é escrito em minúsculas e sem acento, para o aluno não errar na hora de entrar.
const LIMIT = 30;

export const cleanUsername = text => (typeof text === 'string' ? text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase() : '');
// Vira parte de um e-mail interno: não pode ter dois sinais seguidos nem terminar com sinal.
export const isUsername = text => text.length >= 2 && text.length <= LIMIT && /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/.test(text);

// "Ana Lima" vira ana.lima; se já existir, ana.lima2, ana.lima3…
export function suggestUsername(name, taken) {
  const words = cleanUsername(name).split(/\s+/).map(word => word.replace(/[^a-z0-9]/g, '')).filter(Boolean);
  const base = [...new Set([words[0] ?? 'usuario', words.at(-1) ?? 'usuario'])].join('.').slice(0, LIMIT - 4).replace(/\.$/, '');
  let username = base;
  for (let number = base.length > 1 ? 2 : 1; taken.has(username) || !isUsername(username); number += 1) username = `${base}${number}`;
  return username;
}

const LONGEST = 200;
export const shortestPassword = role => (role === 'student' ? 6 : 8);
export const isValidPassword = (password, role) => typeof password === 'string' && password.length >= shortestPassword(role) && password.length <= LONGEST;
