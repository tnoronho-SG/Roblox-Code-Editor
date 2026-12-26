// Divide o que o ByteGator fala em pedaços curtos. Cada pedaço pode ter um áudio gravado em voz/.
export const speechText = text => String(text).replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/[*`•✅⬜🎉]/gu, '').trim();

// Uma frase por pedaço. "1." no começo da linha não termina uma frase.
export const speechParts = text => speechText(text).split(/\n+/)
  .flatMap(line => line.trim().split(/(?<=[^\d\s][.!?…])\s+(?=["“(]?[\p{Lu}\d])/u))
  .map(part => part.replace(/\s+/g, ' ').trim()).filter(part => /[\p{L}\d]/u.test(part));

// Nome do arquivo de áudio: depende só do texto. Se o texto mudar, o áudio antigo deixa de ser usado.
export function speechKey(part) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const letter of part) {
    const code = letter.codePointAt(0);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}

const NUMBERS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
// Como a voz deve ler: nomes e símbolos que ela erraria.
export const spokenText = part => part
  .replace(/ByteGator/g, 'Baite Guêitor').replace(/CodeGator/g, 'Code Guêitor')
  .replace(/^(\d+)\.\s/, (_, number) => `${NUMBERS[number] ?? number}: `)
  .replace(/Ctrl\s*\+\s*/g, 'Control ').replace(/\s*(?:→|>)\s*/g, ', ').replace(/\s\/\s/g, ' ou ').replace(/\s\.\.\s/g, ' mais ').replace(/\s=\s/g, ' igual a ')
  .replace(/(?<=[\p{L}\d])[.:](?=\p{L})/gu, ' ponto ').replace(/_/g, ' ').replace(/\(\)/g, '')
  .replace(/(?<=\p{Ll})(?=\p{Lu})/gu, ' ').replace(/\s*\(/g, ', ').replace(/["“”)[\]{}]/g, ' ').replace(/\s+(?=[.,:;!?])/g, '').replace(/,(?=[.:!?])/g, '').replace(/\s+/g, ' ').trim();
