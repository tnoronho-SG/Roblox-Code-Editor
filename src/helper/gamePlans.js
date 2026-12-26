// Jogos inteiros que o ByteGator ajuda a planejar: duas perguntas e uma lista de receitas em ordem.
const choice = (label, words, ...add) => ({ label, words, add });
const no = label => choice(label, 'nao nada nenhum nenhuma');

export const gamePlans = [
  { id: 'obby', title: 'Obby', words: 'obby parkour obstaculo pular torre', about: 'O jogador pula obstáculos até o fim.', start: ['checkpoint', 'lava'], end: ['finish'],
    questions: [
      { ask: 'Que obstáculo especial o seu obby vai ter?', choices: [choice('Plataforma que some', 'some sumir desaparece', 'vanish'), choice('Plataforma que anda', 'anda mexe movel move', 'platform'), choice('Laser que pisca', 'laser pisca', 'laser')] },
      { ask: 'Quer dar um poder para o jogador?', choices: [choice('Super pulo', 'pulo pular alto', 'jump'), choice('Correr mais rápido', 'correr rapido velocidade', 'speed'), no('Sem poder')] }] },
  { id: 'collect', title: 'Jogo de coletar moedas', words: 'coletar moeda simulador simulator tycoon dinheiro', about: 'O jogador junta moedas e gasta no jogo.', start: ['scoreboard', 'coin', 'spawner'], end: [],
    questions: [
      { ask: 'Para que servem as moedas?', choices: [choice('Comprar um item', 'comprar item loja espada', 'shop'), choice('Abrir uma porta', 'abrir porta area', 'paydoor'), choice('As duas coisas', 'duas ambos ambas tudo', 'shop', 'paydoor')] },
      { ask: 'As moedas ficam guardadas quando o jogador sai?', choices: [choice('Sim, guardar', 'sim guardar salvar quero', 'save'), no('Não precisa')] }] },
  { id: 'race', title: 'Corrida', words: 'corrida correr carro pista', about: 'Quem chega primeiro ganha.', start: ['speed'], end: ['finish'],
    questions: [
      { ask: 'O que vai atrapalhar os corredores?', choices: [choice('Esteira que empurra', 'esteira empurra', 'conveyor'), choice('Lava', 'lava fogo', 'lava'), choice('Chão que some', 'some sumir chao', 'vanish')] },
      { ask: 'A corrida tem limite de tempo?', choices: [choice('Sim, com rodadas', 'sim rodada tempo', 'round'), no('Não tem')] }] },
  { id: 'survival', title: 'Sobrevivência', words: 'sobrevivencia sobreviver zumbi terror monstro lutar luta batalha', about: 'O jogador foge ou luta para não ser derrotado.', start: ['enemy'], end: ['round'],
    questions: [
      { ask: 'Quantos inimigos vão aparecer?', choices: [choice('Só um chefão', 'um chefe chefao boss so'), choice('Cada vez mais', 'mais muitos varios onda', 'waves')] },
      { ask: 'O que ajuda o jogador?', choices: [choice('Uma espada', 'espada arma item', 'startitem'), choice('Um lugar que cura', 'cura curar vida', 'heal'), no('Nada, é difícil!')] }] },
  { id: 'adventure', title: 'Aventura com segredos', words: 'aventura historia misterio explorar segredo rpg', about: 'O jogador explora o mapa e descobre segredos.', start: ['welcome', 'npc'], end: ['teleport'],
    questions: [
      { ask: 'Qual é o segredo do mapa?', choices: [choice('Uma chave escondida', 'chave porta', 'key'), choice('Um baú com prêmio', 'bau premio tesouro', 'scoreboard', 'chest')] },
      { ask: 'Como é o clima?', choices: [choice('Cheio de neblina', 'neblina nevoa misterioso', 'fog'), choice('Com dia e noite', 'dia noite', 'daynight'), no('Normal')] }] },
  { id: 'city', title: 'Cidade', words: 'cidade casa roleplay brookhaven vida', about: 'Os jogadores vivem e trabalham juntos em uma cidade.', start: ['door', 'light', 'scoreboard'], end: [],
    questions: [
      { ask: 'Como os moradores ganham moedas?', choices: [choice('Ficando no jogo', 'ficando tempo jogando', 'playtime'), choice('Achando baús', 'achando bau', 'chest')] },
      { ask: 'O que mais a cidade tem?', choices: [choice('Uma loja', 'loja comprar', 'shop'), choice('Pessoas andando', 'pessoa npc andando', 'npc'), choice('Dia e noite', 'dia noite', 'daynight')] }] },
];

// Junta as receitas na ordem. A receita de salvar já faz o placar, então entra no lugar dele.
export function planSteps(plan, picked) {
  const steps = [...new Set([...plan.start, ...picked.flatMap(item => item.add), ...plan.end])];
  if (!steps.includes('save')) return steps;
  return ['save', ...steps.filter(id => id !== 'save' && id !== 'scoreboard')];
}
