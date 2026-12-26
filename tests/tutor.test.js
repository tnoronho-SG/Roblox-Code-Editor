import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReply, pickVoice } from '../src/ui/tutorChat.js';
import { speechKey, speechParts, speechText, spokenText } from '../src/helper/speechParts.js';

test('resposta não vira HTML, e a voz pula o código', () => {
  const reply = '**Use** `wait` <img src=x onerror=alert(1)>\n```lua\nprint("<b>")\n```';
  const html = formatReply(reply);
  assert.doesNotMatch(html, /<img|<b>/);
  assert.match(html, /<strong>Use<\/strong> <code>wait<\/code>/);
  assert.match(html, /<pre>.*print/);
  assert.equal(speechText('Use **wait**\n```lua\nprint(1)\n```'), 'Use wait');
});

test('a voz natural vem primeiro; sem ela, a mais jovem do próprio computador', () => {
  const voice = (name, lang, localService = true) => ({ name, lang, localService });
  const list = [voice('Microsoft Daniel', 'pt-BR'), voice('Microsoft Zira', 'en-US'), voice('Google português do Brasil', 'pt-BR', false), voice('Microsoft Maria', 'pt-BR')];
  assert.equal(pickVoice(list, 'pt-BR').name, 'Microsoft Maria');
  assert.equal(pickVoice(list, 'en-US').name, 'Microsoft Zira');
  assert.equal(pickVoice([list[2]], 'pt-BR').name, 'Google português do Brasil');
  assert.equal(pickVoice([list[1]], 'pt-BR'), null);
  const edge = ['Francisca', 'Antônio', 'Thalita multilíngue'].map(name => voice(`Microsoft ${name} Online (Natural) - Portuguese (Brazil)`, 'pt-BR', false));
  assert.match(pickVoice([...list, ...edge], 'pt-BR').name, /Thalita/);
});

test('a fala é dividida em frases, com um nome de áudio fixo para cada uma', () => {
  assert.deepEqual(speechParts('Oi! Use **esperar**.\n1. Crie a peça. Depois teste.\n```lua\nprint(1)\n```'), ['Oi!', 'Use esperar.', '1. Crie a peça.', 'Depois teste.']);
  assert.equal(speechKey('Oi!'), speechKey('Oi!'));
  assert.notEqual(speechKey('Oi!'), speechKey('Oi?'));
  assert.equal(spokenText('1. Abra workspace.PontoB (Parent).'), 'um: Abra workspace ponto Ponto B, Parent.');
});
