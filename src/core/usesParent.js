// Script que usa script.Parent precisa ficar dentro de um objeto do jogo.
export const usesParent = source => /\bscript\s*\.\s*Parent\b/.test(source);
