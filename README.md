# CodeGator

Este projeto estabelece a base de uma arquitetura profissional para um editor visual de programação para Roblox, inspirado em Scratch, com produção de Luau.

## Editor online

Acesse o editor publicado no [GitHub Pages](https://tnoronho-sg.github.io/Roblox-Code-Editor/).

## Visão geral

A biblioteca foi estruturada em fases, começando pela Fase 1:

- arquitetura central
- registro de blocos
- sistema de tipos
- sistema de referências
- sistema de contexto
- sistema de escopo
- CodeBuilder
- gerador inicial de Luau
- testes automatizados

Para o mapa completo da interface, do fluxo de dados e da estrutura atual do repositorio, consulte [Documentação do site](docs/estrutura-do-site.md). O manifesto estruturado para planejar a integracao MCP esta em [docs/mcp-site-map.json](docs/mcp-site-map.json).

O editor usa React para renderizar cada bloco e o painel de código, mantendo a árvore visual, o catálogo e os geradores modulares em `src/`. Não há servidor: o GitHub Pages entrega as páginas, montadas com esbuild, e o Firebase cuida do login e do banco.

```bash
npm install
npm run demo    # testa tudo com um banco de mentira, só no seu navegador
npm start       # usa o seu Firebase
npm test
```

Abra `http://localhost:3000`. Precisa do Node.js 22.13 ou mais novo.

## Ligar o Firebase

O plano gratuito (Spark) basta e não pede cartão.

1. No [Console do Firebase](https://console.firebase.google.com), crie um projeto.
2. Em **Authentication > Método de login**, ative **E-mail/senha** (só a primeira opção).
3. Em **Firestore Database**, crie o banco: edição Standard, nome `(default)`, região `southamerica-east1` (São Paulo; não dá para mudar depois) e **modo de produção**.
4. Na aba **Regras** do Firestore, apague o que estiver lá, cole todo o conteúdo de `firestore.rules` e clique em **Publicar**. São elas que protegem os dados.
5. Em **Configurações do projeto > Geral > Seus apps**, crie um app da Web (`</>`), sem marcar o Hosting. Copie `apiKey`, `authDomain`, `projectId` e `appId` para `src/cloud/config.js`. Esses dados são públicos. **Nunca** use aqui a chave privada de uma conta de serviço.
6. Rode `npm start`, abra o site e crie a conta do admin **logo depois de publicar as regras**: a primeira pessoa que abrir o site é quem cria essa conta.
7. No painel, em **Avaliações**, envie o arquivo `privado/avaliacoes.json`.
8. Cadastre um segundo admin. Se um esquecer a senha, o outro define uma nova.

Mudou `firestore.rules`? Cole de novo no console: publicar o site não muda as regras. Antes, rode `npm run test-rules`, que testa as regras em um simulador neste PC, sem usar o banco de verdade. Ele precisa da pasta `~/simulador-firebase`, com o `firestore.jar` do Google e o Java 25 dentro de `java`.

### Publicar

Cada envio para a `main` testa e publica o site no GitHub Pages. A pasta `privado/`, com o gabarito, nunca vai para o GitHub: guarde uma cópia dela.

## Contas, tutoriais e notas

O site só abre com usuário e senha.

| | Aluno | Professor | Admin |
|---|---|---|---|
| Usar o editor | Sim | Sim | Sim |
| Salvar projetos na conta | Sim | Sim | Sim |
| Ver tutoriais | Só os liberados | Todos | Todos |
| Ver as notas | Só as suas | Dos alunos dele | De todos os alunos |
| Liberar tutoriais | Não | Para os alunos dele | Para todos |
| Cadastrar, trocar senhas, pausar e escolher turma e professor | Não | Não | Sim |

1. Na primeira vez, crie a conta do admin.
2. No painel, cadastre primeiro os professores e depois os alunos, escolhendo a turma e o professor deles. Você define a senha de cada uma, e o site cria o usuário a partir do nome. Anote: a senha aparece uma vez só.
3. O admin ou o professor do aluno libera os tutoriais dele. No editor, o aluno escolhe **Passo a passo**: uma camada destaca onde clicar e avança quando ele acerta. No fim de um tutorial ele faz uma avaliação de 4 perguntas, e a nota aparece no painel.

### Modo aula

O botão **Modo aula** do painel abre uma tela para o professor projetar, com cronômetro e música. Os alunos não têm acesso, e tudo roda só no computador do professor.

- A música vem de uma playlist pública ou não listada do YouTube. **Trocar playlist** vale para aquele navegador; a padrão está em `DEFAULT_PLAYLIST`, em `pages/aula.js`.
- O player precisa ficar visível na página: é regra do YouTube.

### Projetos na conta

- **Salvar** (ou Ctrl+S) guarda o script aberto na conta de quem entrou. **Meus projetos** lista, abre, exclui e começa um novo. Cada pessoa vê só os seus, em qualquer computador que abra o site.
- O navegador também guarda o script aberto a cada mudança, mas a conta só muda ao clicar em Salvar. O rodapé diz onde está salvo.
- Se o mesmo projeto foi salvo em outro computador depois, o daqui vira uma cópia: nada é perdido.
- São até 50 projetos por pessoa (`PROJECT_LIMIT` em `src/cloud/school.js`). Excluir a conta apaga os projetos dela.
- **Baixar arquivo** e **Abrir arquivo**, na mesma janela, usam arquivos `.lua` com os blocos dentro.

### Como fica no banco

| Coleção | O que guarda |
|---|---|
| `users` | Nome, tipo, turma, professor e tutoriais liberados. Dentro dela ficam `projects` e `trees` (os blocos) |
| `work` | Etapas feitas e respostas das avaliações. A nota é calculada na tela a partir das respostas |
| `quizzes` e `keys` | Perguntas e gabarito. O aluno só abre o gabarito depois de entregar a primeira resposta |
| `accounts` e `logins` | Ligam o usuário ao login do Firebase |
| `studio` e `studioCodes` | O último script enviado e o código de cada pessoa |

- O Firebase pede e-mail, então o site monta um endereço interno, que nunca recebe mensagens. A senha fica só no Firebase Authentication.
- Quando o admin troca uma senha, o site cria outro login para a mesma pessoa, e o antigo perde o acesso. Os logins antigos aparecem em **Authentication** e podem ser apagados.
- O Firebase limita a criação de contas por hora. Turmas grandes: cadastre em partes.
- Todos os admins esqueceram a senha? No console, apague o documento `config/setup`, abra o site e crie outro admin, com um usuário novo. Faça isso rápido: enquanto o documento não existe, qualquer visitante pode criar essa conta.

**Limites de um site sem servidor:** os textos dos tutoriais bloqueados ficam no código público; o aluno pode marcar etapas sem fazer; e, depois da primeira tentativa, um aluno que entende de programação consegue ver o gabarito. O painel mostra a melhor nota, e o banco guarda todas as tentativas.

## ByteGator, o ajudante

Com **Ler em voz alta** ligado, o ByteGator toca as falas gravadas da pasta `voz/`, com voz gerada por computador (Supertonic 3, licença OpenRAIL-M). O que não foi gravado, como valores do script do aluno, usa a voz do navegador; no Microsoft Edge, esse texto vai para a Microsoft.

Mudou algum texto do ajudante? Grave só o que falta (o Supertonic fica fora do projeto, em `vozes-bytegator`):

```powershell
node scripts/list-voice-lines.js "$HOME/vozes-bytegator/falas.json"
& "$HOME/vozes-bytegator/venv/Scripts/python" scripts/record_voice.py "$HOME/vozes-bytegator/falas.json" "$HOME/vozes-bytegator/modelo" voz
```

O botão **ByteGator** abre o ajudante do site, que explica o script, os erros e os blocos, ensina 35 receitas e 25 tutoriais em três níveis (Iniciante, Intermediário e Avançado), planeja jogos inteiros em etapas e confere 8 desafios. Ele usa respostas prontas de `src/helper/`: é grátis e não envia nada para fora.

Para incluir uma receita, acrescente um item em `src/helper/recipes.js` e ajuste o total em `tests/local-tutor.test.js`; os testes conferem se ela não tem erro.

## Enviar para o Studio

O botão **Enviar para o Studio** coloca o script direto no jogo aberto no Roblox Studio, por meio de um plugin.

### Instalar o plugin (uma vez em cada computador)

Baixe pela janela **Enviar para o Studio**, em "O CodeGator não aparece na aba Plugins", e coloque em **Plugins > Pasta de plug-ins** no Studio. Na pasta do projeto, com o Studio fechado, também dá para usar `npm run install-plugin`.

### Usar

1. No editor, clique em **Enviar para o Studio**. A janela mostra o código da pessoa.
2. No Studio, abra o jogo, clique em **CodeGator**, na aba Plugins, e digite o código. Se o Studio pedir permissão, permita.
3. Scripts que usam `script.Parent` pedem que a pessoa escolha o objeto no Explorer. Os outros vão para ServerScriptService (Script) ou StarterPlayerScripts (LocalScript).
4. Para escolher outro lugar, use o campo **Local do script** na janela do plugin. A escolha vale só para o script aberto no editor, até fechar o Studio.

- Enviar de novo atualiza o mesmo script. Se ele foi mudado no Studio, a versão de lá é guardada, desligada, com "(antigo)" no nome. Ctrl+Z desfaz.
- O plugin procura a cada 8 segundos, e a cada 40 depois de 5 minutos sem novidade. **Buscar agora** procura na hora. É assim para não gastar o limite grátis do Firebase.
- O código é sempre o mesmo para cada pessoa, até ela clicar em **Trocar o código**. Quem tem o código consegue ler o último script enviado.
- O caminho é só de ida: mudanças feitas no Studio não voltam para os blocos.

O plugin está em `studio-plugin/CodeGator.lua`. O projeto do Firebase entra nele em `scripts/build.js`. Depois de mudar o plugin, instale de novo.

## Estrutura

```text
src/
  blocks/
    movement/
      moveObjectBy.js
  core/
    BlockRegistry.js
    TypeSystem.js
    ContextSystem.js
    ReferenceSystem.js
    ScopeSystem.js
    CodeBuilder.js
  generators/
    luau/
      movement/
        moveObjectBy.js

tests/
  framework.test.js
```

## Componentes criados

### BlockRegistry
Registra blocos de forma centralizada e reutilizável.

### TypeSystem
Valida compatibilidade entre tipos e regras de conversão seguras.

### ContextSystem
Controla compatibilidade entre client/server/shared/both.

### ReferenceSystem
Centraliza referências globais do Roblox, como Player, Workspace e Character.

### ScopeSystem
Controla visibilidade e escopo de variáveis.

### CodeBuilder
Cria código Luau indentado e legível sem concatenação caótica de strings.

### Generator da categoria movement
Inclui geração para mover objetos por distância.

## Como testar

```bash
npm test
```

## Fase 2 planejada

- Eventos
- Aparência
- Controle
- Lógica
- Variáveis
- Matemática

## Observação

Esta base foi criada de forma modular para crescer para 100+ blocos sem exigir reescrita da arquitetura.

## Textos em inglês

O botão **EN/PT** troca também o ByteGator, as receitas, os tutoriais, o passo a passo e as avaliações. Ao criar ou mudar um texto em português, mude também o inglês:

- receitas, planos, desafios e tutoriais: `src/helper/english.js`
- blocos: `src/catalog/blockEnglish.js`
- perguntas das avaliações: `privado/avaliacoes.json` (depois, envie o arquivo no painel)

`npm test` avisa quando falta uma tradução.
