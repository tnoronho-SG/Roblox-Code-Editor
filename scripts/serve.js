// Abre o site neste computador, igual ao GitHub Pages, para testar antes de publicar.
// npm start usa o seu Firebase. npm run demo usa um banco de mentira, só neste navegador.
import { context } from 'esbuild';
import { options, projectRoot, writeExtras } from './build.js';

const port = Number(process.env.PORT || 3000);
writeExtras();
const site = await context(options(process.argv.includes('--demo')));
try {
  // Os arquivos são montados de novo a cada visita: basta recarregar a página depois de mudar algo.
  const server = await site.serve({ servedir: projectRoot, port, host: '127.0.0.1' });
  if (server.port !== port) throw new Error(`a porta ${port} está ocupada`);
  console.log(`CodeGator: http://localhost:${port}\nPara desligar, aperte Ctrl+C.`);
} catch (error) {
  console.error(`O site NÃO foi iniciado: ${error.message}\nTalvez já exista outro aberto na porta ${port}. Feche o terminal dele (Ctrl+C) e tente de novo.`);
  process.exit(1);
}
