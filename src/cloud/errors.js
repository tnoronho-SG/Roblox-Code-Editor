// Transforma os erros do Firebase em frases para a pessoa, com um número igual ao que o servidor usava.
const KNOWN = [
  [/invalid-credential|invalid-login|wrong-password|user-not-found|invalid-email/, 403, 'Usuário ou senha errados.'],
  [/too-many-requests/, 429, 'Muitas tentativas. Espere alguns minutos.'],
  [/operation-not-allowed|configuration-not-found/, 503, 'O login ainda não foi ligado no Firebase: ative "E-mail/senha" em Authentication.'],
  [/user-token-expired|user-disabled|requires-recent-login/, 401, 'Entre de novo para continuar.'],
  [/api-key|invalid-argument.*project/, 503, 'Os dados do Firebase em src/cloud/config.js não estão certos.'],
  [/permission-denied/, 403, 'Seu tipo de conta não pode fazer isso.'],
  [/unauthenticated/, 401, 'Entre com o seu usuário e senha para continuar.'],
  [/resource-exhausted|quota/, 503, 'O limite grátis do Firebase acabou por hoje. Tente de novo amanhã.'],
  [/not-found/, 404, 'Isso não está mais no banco.'],
];

export function friendly(error) {
  if (error.status) return error;
  const [, status, message] = KNOWN.find(([pattern]) => pattern.test(error.code ?? '')) ?? [null, 503, 'Não consegui falar com o banco de dados. Confira a internet e tente de novo.'];
  return Object.assign(new Error(message, { cause: error }), { status, code: error.code });
}
// Envolve cada função para que todo erro já saia com a frase pronta.
export const withFriendlyErrors = tools => Object.fromEntries(Object.entries(tools).map(([name, work]) => [name, async (...args) => { try { return await work(...args); } catch (error) { throw friendly(error); } }]));
