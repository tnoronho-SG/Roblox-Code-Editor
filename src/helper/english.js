// Receitas, planos, desafios e tutoriais em inglês, pelo mesmo id do português.
// Aqui ficam só os textos: blocos e números vêm da versão em português, para as duas nunca ficarem diferentes.
const SCRIPT_IN_SERVICE = 'Create a **Script** inside ServerScriptService.';
const PART_WITH_SCRIPT = 'Create a part, turn on Anchored and put a **Script** inside it.';

export const levels = { Iniciante: 'Beginner', Intermediário: 'Intermediate', Avançado: 'Advanced' };

export const recipeGroups = {
  'Moedas e prêmios': 'Coins and prizes', 'Caminhos e obstáculos': 'Paths and obstacles', 'Portas e botões': 'Doors and buttons',
  'Personagens e inimigos': 'Characters and enemies', Poderes: 'Powers', 'Mundo e avisos': 'World and messages',
};

// id: [título, o que preparar no Studio, dica]
export const recipes = {
  welcome: ['Welcome message', SCRIPT_IN_SERVICE, 'Swap the text between the quotes for your own message.'],
  scoreboard: ['Coin scoreboard', SCRIPT_IN_SERVICE, 'The name "Coins" must be the same in every script that uses this scoreboard.'],
  coin: ['Coin to collect', 'First, make the recipe **Coin scoreboard** (or **Save the player\'s coins**). Then create a part to be the coin, turn on Anchored and put a **Script** inside it.', 'Change the 1 to make the coin worth more.'],
  spawner: ['Coins that appear by themselves', 'Keep your finished coin inside ServerStorage, with the name **Coin**. Then create a **Script** in ServerScriptService.', 'The numbers -50 and 50 are how far away the coins can appear.'],
  shop: ['Shop that sells an item', 'First, make the **Coin scoreboard**. Keep a tool in ServerStorage with the name **Sword**. Then create a part, put a ProximityPrompt in it and a **Script** next to the prompt.', 'The 10 shows up twice: in the question and in the payment. Change both together.'],
  save: ['Save the player\'s coins', 'Create a **Script** in ServerScriptService. It already makes the scoreboard, so do not use it together with the Coin scoreboard recipe. In Studio, turn on API access in Game Settings, Security.', 'It only saves if it managed to load before. That way nobody loses coins when the internet fails.'],
  door: ['Door that opens with a button', 'Create a part to be the door and turn on Anchored. Inside it, put a ProximityPrompt and a **Script**.', 'Transparency 1 makes it invisible. CanCollide false lets players walk through.'],
  checkpoint: ['Checkpoint to respawn at', 'Create a part in Workspace with the name **Checkpoint**. Then create a **Script** in ServerScriptService.', 'To have another checkpoint, repeat only the first event with the name of the other part.'],
  lava: ['Lava that takes health', 'Create a part to be the lava, turn on Anchored and put a **Script** inside it.', 'Full health is 100. Use 100 damage to make the lava defeat players right away.'],
  heal: ['Part that heals', PART_WITH_SCRIPT, 'Change the 25 to heal more or less.'],
  speed: ['Part that makes you faster', PART_WITH_SCRIPT, 'The normal speed is 16.'],
  jump: ['Part that gives a super jump', PART_WITH_SCRIPT, 'The normal jump height is 7.2.'],
  teleport: ['Teleport to another place', 'Create two parts with Anchored turned on. Name the arrival part **Destination**. Put a **Script** inside the starting part.', 'The 5 makes the player arrive a little above the part, so they do not get stuck.'],
  platform: ['Platform that goes back and forth', PART_WITH_SCRIPT, 'Vector3.new(0, 0, 30) moves sideways. Change it to (0, 30, 0) and it becomes an elevator.'],
  spin: ['Part that spins nonstop', PART_WITH_SCRIPT, 'Increase the 5 to spin faster.'],
  npc: ['NPC that walks around', 'Put a character on the map, with Anchored turned off. Create two parts in Workspace with the names **PointA** and **PointB**. Put a **Script** inside the character.', 'The NPC goes around walls by itself.'],
  enemy: ['Enemy that chases you', 'Put a character on the map, with Anchored turned off, and a **Script** inside it.', 'The 40 is how close you must be for it to start chasing.'],
  bomb: ['Bomb that explodes', 'Create a part and put a ClickDetector and a **Script** inside it.', 'The radius is the size of the explosion. Anyone nearby is defeated!'],
  timer: ['Countdown on the wall', 'Create a part. Put a SurfaceGui inside it, and a TextLabel inside the SurfaceGui. Then put a **Script** in the part.', 'The first number is where the countdown starts.'],
  daynight: ['Day and night', SCRIPT_IN_SERVICE, 'Increase the 0.1 to make the day go by faster.'],
  finish: ['Finish line', 'Create a part at the end of the path, turn on Anchored and put a **Script** inside it.', 'All players see the message with the name of whoever finished.'],
  vanish: ['Platform that vanishes', PART_WITH_SCRIPT, 'It takes 1 second to vanish. That is the time the player has to jump to the next one.'],
  conveyor: ['Conveyor belt that pushes', 'Create a long part, turn on Anchored and put a **Script** inside it.', 'If it pushes the wrong way, use a number with a minus sign in front, like -20.'],
  light: ['Light that turns on and off', 'Create a part to be the lamp. Inside it, put a PointLight, a ClickDetector and a **Script**.', 'The word "not" swaps on and off.'],
  chest: ['Chest with a surprise prize', 'First, make the **Coin scoreboard**. Then create a part to be the chest and put a ProximityPrompt and a **Script** in it.', 'The prize is a random number from 5 to 20. Each player can open it again after 60 seconds.'],
  paydoor: ['Door that costs coins', 'First, make the **Coin scoreboard**. Then create a part to be the door, turn on Anchored and put a ProximityPrompt and a **Script** in it.', 'The door opens for everyone for 3 seconds.'],
  key: ['Key that opens the door', 'Create two parts in Workspace with Anchored turned on and the names **Key** and **Door**. Then create a **Script** in ServerScriptService.', 'Each player needs to get the key. The game remembers who already has it.'],
  laser: ['Laser that turns on and off', 'Create a thin part, turn on Anchored and turn off CanCollide. Put two **Scripts** in it: one with this recipe and another with **Lava that takes health**.', 'When it is almost invisible, the laser does not hurt.'],
  gravity: ['Moon gravity', SCRIPT_IN_SERVICE, 'Normal gravity is 196.2. A smaller number makes everyone lighter.'],
  rainbow: ['Rainbow part', 'Create a part and put a **Script** inside it.', 'Change both numbers 5 to 2 and the colors go by faster.'],
  startitem: ['Item for everyone who spawns', 'Keep a tool in ServerStorage with the name **Sword**. Then create a **Script** in ServerScriptService.', 'The player gets the item again every time they respawn.'],
  playtime: ['Coins for playing time', 'First, make the **Coin scoreboard**. Then create a **Script** in ServerScriptService.', 'The 60 is the time in seconds: one minute.'],
  round: ['Timed rounds', SCRIPT_IN_SERVICE, 'At the end of the round, everyone goes back to the start of the map.'],
  fog: ['Mystery fog', 'Create a **Script** in ServerScriptService. If there is an Atmosphere inside Lighting, delete it, because it hides the fog.', 'A smaller number makes the fog thicker.'],
  waves: ['Enemies that keep coming', 'Make the **Enemy that chases you** and keep the finished character in ServerStorage, with the name **Enemy**. Then create a **Script** in ServerScriptService.', 'It stops at 15 enemies, so the game does not get slow.'],
};

// id: uma pergunta por opção; nos textos, também as sugestões.
export const recipeOptions = {
  welcome: [['What should the message say after the player\'s name?', '! Welcome to my game', '! Good luck']],
  coin: [['How much is each coin worth?']],
  spawner: [['How many seconds between one coin and the next?']],
  shop: [['How many coins does the item cost?'], ['What message appears when someone buys it?', 'Nice choice!', 'Item unlocked!']],
  door: [['How many seconds does the door stay open?']],
  lava: [['How much health does the lava take? Full health is 100.']],
  heal: [['How much health does it give back?']],
  speed: [['What will the speed be? Normal is 16.'], ['For how many seconds?']],
  jump: [['How high will the jump be? Normal is 7.2.'], ['For how many seconds?']],
  spin: [['How many degrees does it turn each time? A bigger number spins faster.']],
  enemy: [['From how far away does it start chasing?']],
  bomb: [['How many seconds until it explodes?'], ['How big is the explosion?']],
  timer: [['What number does the countdown start from?']],
  finish: [['What does everyone read when someone finishes? The player\'s name comes first.', 'won the race!', 'beat the obby!']],
  vanish: [['How many seconds does it stay gone?']],
  conveyor: [['How hard does the conveyor belt push?']],
  paydoor: [['How many coins does it cost to open the door?']],
  gravity: [['What will the gravity be? Normal is 196.']],
  playtime: [['How many coins does each player get per minute?']],
  round: [['How many seconds does the round last?']],
  fog: [['How far can players see?']],
  waves: [['How many seconds between one enemy and the next?']],
};

// id: [título, sobre o jogo, [pergunta, respostas...], [pergunta, respostas...]]
export const gamePlans = {
  obby: ['Obby', 'The player jumps over obstacles until the end.', ['What special obstacle will your obby have?', 'Platform that vanishes', 'Platform that moves', 'Blinking laser'], ['Do you want to give the player a power?', 'Super jump', 'Run faster', 'No power']],
  collect: ['Coin collecting game', 'The player collects coins and spends them in the game.', ['What are the coins for?', 'Buying an item', 'Opening a door', 'Both things'], ['Are the coins saved when the player leaves?', 'Yes, save them', 'No need']],
  race: ['Race', 'Whoever arrives first wins.', ['What will get in the runners\' way?', 'Conveyor belt that pushes', 'Lava', 'Floor that vanishes'], ['Does the race have a time limit?', 'Yes, with rounds', 'No limit']],
  survival: ['Survival', 'The player runs away or fights to avoid being defeated.', ['How many enemies will appear?', 'Just one boss', 'More and more'], ['What helps the player?', 'A sword', 'A healing spot', 'Nothing, it is hard!']],
  adventure: ['Adventure with secrets', 'The player explores the map and finds secrets.', ['What is the secret of the map?', 'A hidden key', 'A chest with a prize'], ['What is the weather like?', 'Very foggy', 'With day and night', 'Normal']],
  city: ['City', 'Players live and work together in a city.', ['How do people in the city earn coins?', 'By staying in the game', 'By finding chests'], ['What else does the city have?', 'A shop', 'People walking around', 'Day and night']],
};

// id: [título, objetivo, um texto por passo]. {bloco} vira o nome do bloco.
export const missions = {
  hello: ['Say hi to whoever arrives', 'Show a message when someone joins the game.', 'Use {when_player_joined}', 'Inside it, use {screen_message} or {print_block}'],
  count: ['Count until it ends', 'Write numbers, one per second, without repeating blocks.', 'Use {repeat_block}, {for_block} or {for_step_block}', 'Inside it, use {print_block}', 'Inside it, use {wait}'],
  disco: ['Dance floor', 'Make a part change color forever.', 'Use {every_second}', 'Inside it, use {set_color} twice', 'Inside it, use {wait} twice, once after each color'],
  danger: ['Dangerous floor', 'Take health from anyone who steps on the part.', 'Use {when_player_touches}', 'Inside it, use {humanoid_take_damage}'],
  score: ['Who has more points?', 'Create a scoreboard that gains points when someone touches a part.', 'Inside {when_player_joined}, use {leaderstat_quick}', 'Inside {when_player_touches}, use {teams_change_statistic}'],
  secret: ['Secret passage', 'Make a wall let players through for a few seconds and then come back.', 'Use a touch, click or "Press E" event', 'Inside the event, change the CanCollide property twice', 'Use {wait} between the two changes'],
  fair: ['No cheating', 'Give points for touching, but only once every 5 seconds.', 'Inside {when_player_touches}, use {cooldown_block}', 'Inside the cooldown, use {teams_change_statistic}'],
  store: ['My little shop', 'Only sell if the player has coins. If not, tell them.', 'Use {if_block} or {if_else_block}', 'Inside the "if", use {teams_change_statistic} with a negative number', 'In the "else", tell the player they do not have enough coins'],
};

// id: { title, about, prepare, fix, parts, elements, steps } na mesma ordem do português.
export const tutorials = {
  'day-cycle': {
    title: 'Day and night cycle', about: 'The sun sets, night comes and the day returns, nonstop.', prepare: 'Create a **Script** in ServerScriptService.',
    elements: [['light', 'the Lighting, which takes care of the sky'], ['forever', 'repeats nonstop'], ['ClockTime', 'the time in the game, from 0 to 24']],
    steps: [['Keep the light', 'The variable light keeps the Lighting, which controls the sun and the moon.'], ['Repeat forever', 'Everything inside repeats while the game is running.'], ['Wait 1 second', 'Without this wait, the game would freeze.'], ['Move the time forward', 'Each turn adds 0.1 to the time. Little by little the sun sets and rises again.']],
  },
  booster: {
    title: 'Speed booster', about: 'A part that stays still and pushes anyone who steps on it.',
    prepare: 'Create a part and turn on Anchored. In its properties, under Attributes, click **+**, create **Push** of the type Vector3 and write 80, 0, 0. Then put a **Script** inside the part.',
    fix: 'I swapped Velocity, which is old, for AssemblyLinearVelocity, which Roblox recommends today.',
    elements: [['p', 'the part that pushes'], ['Push', 'the attribute with the direction and strength']],
    steps: [['Get the object', 'The variable p keeps the part the script is in.'], ['Apply the velocity', 'The script reads the Push attribute and uses it as the velocity. The part does not move, because it is locked in place, but it pushes the player.']],
  },
  welcome: {
    title: 'Welcome message', about: 'Anyone who joins the game gets a message with their own name.', prepare: 'Create a **Script** in ServerScriptService.',
    elements: [['player', 'the player who just joined'], ['player.Name', 'their name'], ['..', 'two dots that join pieces of text']],
    steps: [['The player joins', 'This event tells you when someone joins the game.'], ['Wait a little', 'It waits 2 seconds, so the player\'s screen can finish loading.'], ['Say hi with the name', 'The two dots join the text "Hi, " with the player\'s name.'], ['Send another message', 'After 4 seconds the second message appears. Change it to any text you like!']],
  },
  disco: {
    title: 'Party floor', about: 'The floor glows and changes color by itself, like a dance floor.', prepare: 'Create a big flat part, turn on Anchored and put a **Script** inside it.',
    elements: [['Neon', 'the material that glows'], ['red, green and blue', 'the three colors that mix to make all the others'], ['random', 'picks a number without you knowing which']],
    steps: [['Make the floor glow', 'The Neon material lights up the part.'], ['Repeat forever', 'Everything inside happens again and again.'], ['Pick a random color', 'Each color goes from 0 to 255. The script picks how much red, green and blue there will be.'], ['Wait half a second', 'This is how long each color stays on the floor. Without this wait, the game would freeze.']],
  },
  lava: {
    title: 'Dangerous lava', about: 'Anyone who steps on the lava loses health little by little.', prepare: 'Create a part to be the lava, turn on Anchored and put a **Script** inside it.',
    elements: [['CrackedLava', 'the material that looks like lava'], ['cooldown', 'stops the damage from happening too fast'], ['Humanoid', 'the part of the character that keeps the health']],
    steps: [['Make it look like lava', 'The script changes the material and paints the part orange.'], ['The player touches it', 'This event already finds out which player touched the lava.'], ['Cooldown', 'Each player can only get hurt once every half second.'], ['Take health', 'The player loses 20 health. Full health is 100.']],
  },
  'super-jump': {
    title: 'Super jump', about: 'Anyone who steps on the part jumps very high for 5 seconds.', prepare: PART_WITH_SCRIPT,
    elements: [['humanoid', 'the part of the character that takes care of jumping'], ['jump height', 'normal is 7.2']],
    steps: [['The player steps on it', 'The event tells the script which player touched the part. The cooldown stops the effect from starting twice.'], ['Get the Humanoid', 'It is the part of the character that walks, jumps and has health.'], ['Increase the jump', 'The height goes from 7.2 to 30.'], ['Back to normal', 'After 5 seconds, the jump goes back to 7.2.']],
  },
  teleport: {
    title: 'Teleport portal', about: 'The player touches the portal and appears somewhere else on the map.',
    prepare: 'Create two parts and turn on Anchored in both. The arrival part goes in Workspace, with the name **Destination**. Put a **Script** inside the other one, which is the portal.',
    elements: [['destination', 'the part where the player arrives'], ['CFrame', 'the place and direction of a part']],
    steps: [['Find the destination', 'The script looks for the part called Destination and keeps it in a variable.'], ['Enter the portal', 'The event tells you when a player touches it. The cooldown stops them from going many times in a row.'], ['Take the player', 'The character goes to the destination, 5 above the part, so it does not get stuck in it.'], ['Tell the player', 'A message appears on the screen of whoever used the portal.']],
  },
  vanishing: {
    title: 'Disappearing platform', about: 'The platform goes away for a while after someone steps on it.', prepare: PART_WITH_SCRIPT,
    elements: [['object', 'the platform'], ['disappear', 'the function with everything that happens'], ['Touched', 'the event that notices the touch']],
    steps: [['Keep the platform', 'The variable object keeps the part the script is in.'], ['Connect the touch to the function', 'When something touches the platform, the disappear function runs.'], ['Block new touches', 'This way the function does not start twice at the same time.'], ['Become see-through', 'After 2 seconds, players can fall through it.'], ['Back to normal', 'After 2 more seconds it is solid again.'], ['Accept touches again', 'The platform is ready for the next player.']],
  },
  heart: {
    title: 'Heart that gives health', about: 'The player touches the heart and gains 25 health.', prepare: 'Create a part or a heart (MeshPart), turn on Anchored and put a **Script** inside it.',
    fix: 'I corrected "Haalth", which is Health. The picture shows health going from 100 to 125, but Roblox does not go past the maximum (MaxHealth).',
    elements: [['collec', 'the heart'], ['Players', 'finds out which player touched it']],
    steps: [['The heart', 'The variable collec keeps the heart.'], ['The player touches it', 'The Touched event calls the onTouch function and tells it what touched the heart.'], ['Find out who it is', 'The script gets the character, the player and the Humanoid.'], ['Is it a player?', 'It only goes on if whatever touched the heart really is a player.'], ['Health goes up', 'It adds 25 to the health. It does not go past the maximum, which is usually 100.'], ['The heart goes away', 'The heart is deleted, so it cannot be used again.']],
  },
  'speed-pickup': {
    title: 'Speed pickup', about: 'The player gets the item and runs very fast for 5 seconds.', prepare: 'Create a part to be the item, turn on Anchored and put a **Script** inside it.',
    fix: 'In the picture the item was deleted before the wait. Since the script lives inside it, it could stop right there and the player would stay fast forever. Now the item is only hidden, and it is deleted at the end.',
    elements: [['collec', 'the item'], ['Players', 'finds out which player touched it'], ['WalkSpeed', 'the speed, which is normally 16']],
    steps: [['The item', 'The variable collec keeps the item.'], ['The player touches it', 'The Touched event calls the onTouch function.'], ['Find out who it is', 'The script gets the character, the player and the Humanoid.'], ['The item goes away', 'It becomes invisible and cannot be touched again.'], ['Speed goes up', 'The player now runs at 64.'], ['Back to normal', 'After 5 seconds the speed goes back to 16 and the item is deleted.']],
  },
  'click-door': {
    title: 'Door that opens with a click', about: 'The door goes up when someone clicks it and comes down by itself.',
    prepare: 'Create a Model and put a part called **Door** in it, with Anchored turned on. Inside Door, put a ClickDetector. The **Script** goes inside the Model, next to Door.',
    fix: 'In the picture the count went from 0 to 10, which is 11 turns. Here it goes from 1 to 10, as the text explains.',
    elements: [['Door', 'the door'], ['Detector', 'the ClickDetector, which notices the click']],
    steps: [['Click the door', 'The ClickDetector notices the click and the OpenClose function runs.'], ['Turn off clicking', 'With distance 0, nobody can click while the door is moving.'], ['Open', 'The door goes up 1 at a time, 10 times.'], ['Wait', 'It stays open for 5 seconds.'], ['Close', 'The door goes down 1 at a time, 10 times.'], ['Turn on clicking', 'Now it can be clicked again, from up to 32 away.']],
  },
  minefield: {
    title: 'Minefield', about: 'Red blocks flash, explode and vanish, one at a time, forever.',
    prepare: 'Create a folder (Folder) with the name **ExplodeParts** and put several parts inside it, with Anchored turned on. The **Script** goes next to the folder, in the same place.',
    fix: 'I used size 4 for the explosion, so each mine only hits whoever is close.',
    elements: [['ExplodeParts', 'the folder with the blocks that explode'], ['child', 'the current block']],
    steps: [['The ExplodeParts folder', 'The script starts by getting all the blocks inside the folder.'], ['Repeat forever', 'Everything that comes next repeats nonstop.'], ['Wait 2 seconds', 'Before each turn, the script waits a little.'], ['One block at a time', 'The script goes through all the blocks in the folder and keeps the color of each one.'], ['Set off the explosion', 'The block turns red and solid. Half a second later, it explodes.'], ['The block disappears', 'It goes back to its old color, becomes invisible and lets players through. Then comes the next one.']],
  },
  'ship-death': {
    title: 'Ship that explodes and resets points', about: 'When the ship is destroyed, it explodes and the points go back to zero.',
    prepare: 'Create a **Script** in ServerScriptService. The game needs a scoreboard called **Points**: use the Coin scoreboard recipe and change "Coins" to "Points".',
    fix: 'The explosion has size 4, so it does not hit players who are far away.',
    elements: [['Ship', 'the player\'s character'], ['Explosion', 'creates the explosion'], ['leaderstats', 'the folder with the player\'s scoreboard']],
    steps: [['The player joins', 'The event tells you when someone joins the game.'], ['The ship appears', 'When the character spawns, the script waits for its Humanoid to be ready.'], ['The ship is destroyed', 'The Died event happens when the health runs out.'], ['Explosion on the spot', 'The script finds the body and creates an explosion in the same place.'], ['The ship goes away', 'The character is deleted from the map. Roblox creates another one soon after.'], ['Points back to zero', 'The script looks for the scoreboard and the Points. If it finds them, it sets them to 0.']],
  },
  coins: {
    title: 'Coins with a scoreboard', about: 'The player gets coins, the scoreboard goes up and the coin comes back after a while.',
    prepare: 'For part 1, create a **Script** in ServerScriptService. For part 2, create a part to be the coin, turn on Anchored, turn off CanCollide and put another **Script** inside it.',
    parts: ['Part 1: scoreboard (Script)', 'Part 2: coin (Script)'],
    elements: [['leaderstats', 'the folder Roblox shows as a scoreboard'], ['Coins', 'the name that shows on the scoreboard'], ['CanTouch', 'says if the part notices touches']],
    steps: [['The player joins', 'The scoreboard has to be created for each player who arrives.'], ['Create the scoreboard', 'Everyone starts with 0 coins. The name Coins must be the same in both scripts.'], ['Touch the coin', 'In part 2, the script keeps the coin and notices when a player touches it.'], ['Add to the scoreboard', 'The player gets 1 coin.'], ['Hide the coin', 'It becomes invisible and stops noticing touches. That way nobody gets it twice.'], ['The coin comes back', 'After 5 seconds it appears again.']],
  },
  elevator: {
    title: 'Elevator that goes up and down', about: 'A platform goes up, waits and comes down by itself, with a smooth movement.', prepare: 'Create a wide flat part, turn on Anchored and put a **Script** inside it.',
    elements: [['bottom', 'the place where the elevator starts'], ['top', 'the highest place'], ['animate property', 'changes a value little by little, without a sudden jump']],
    steps: [['Keep the start', 'The script keeps the part and the place where it is.'], ['Work out the top', 'The top is the bottom plus 20 upwards. In Vector3, the middle number is the height.'], ['Repeat forever', 'The elevator never stops working.'], ['Go up', 'The animation takes 4 seconds. The script waits 6: 4 going up and 2 standing still.'], ['Go down', 'Now it goes back to the start, in the same way.']],
  },
  checkpoint: {
    title: 'Obby checkpoint', about: 'Anyone who passes the checkpoint respawns there, not at the start of the game.',
    prepare: 'Create a part in Workspace with the name **Checkpoint** and turn on Anchored. Then create a **Script** in ServerScriptService.',
    elements: [['Spot', 'an attribute, like a label stuck on the player'], ['CharacterAdded', 'the event for when the character spawns'], ['nil', 'means "nothing", empty']],
    steps: [['Pass the checkpoint', 'The event notices the player, and the cooldown stops the message from repeating.'], ['Keep the place', 'The script sticks a label with the checkpoint\'s place on the player and tells them.'], ['The character spawns', 'This happens when the player joins and every time they lose.'], ['Read the label', 'The script waits for the character to be ready and reads the saved place.'], ['Is there a saved place?', 'Anyone who has not passed the checkpoint yet has nil, which is nothing, and spawns at the start.'], ['Go to the checkpoint', 'The character appears 5 above the part.']],
  },
  shop: {
    title: 'Sword shop', about: 'The player trades 10 coins for a sword.',
    prepare: 'First, do the tutorial **Coins with a scoreboard**. Keep a Tool in ServerStorage with the name **Sword**. Then create a part to be the shop and put a ProximityPrompt and a **Script** in it.',
    elements: [['ProximityPrompt', 'shows the key to press when the player gets close'], ['price', 'how much the sword costs'], ['else', 'what to do when the answer is "no"']],
    steps: [['Set the price', 'The price is kept in a variable. To change it, you only need to change one number.'], ['Use the shop', 'The ProximityPrompt tells you when the player presses the key near the shop.'], ['Enough coins?', 'The script compares the player\'s coins with the price. The sign >= means "greater than or equal to".'], ['Pay', 'The minus sign takes the price away from the scoreboard.'], ['Hand over the sword', 'The player gets a copy of the sword, and the original stays in storage.'], ['If there are not enough coins', 'The "else" block runs when the player does not have enough.']],
  },
  grenade: {
    title: 'Exploding grenade', about: 'The player throws a grenade that explodes after a while.', prepare: 'Create a **Tool** in StarterPack, with a normal part (Part) called **Handle**. Put a **Script** inside the Tool.',
    fix: 'I corrected two words from the picture: "CFreme" is CFrame and "AsemblyLinearVelocity" is AssemblyLinearVelocity.',
    elements: [['Handle', 'the part that is copied and thrown'], ['LookVector', 'the direction the character is facing'], ['Explosion', 'the explosion, with size 6']],
    steps: [['Use the tool', 'When the player clicks, the throwGrenade function runs.'], ['Create the grenade', 'The script makes a copy of Handle on the map, at the player\'s hand.'], ['Throw it', 'The velocity uses the facing direction times 50, plus 25 upwards.'], ['Change shape', 'After half a second it turns into a block.'], ['Explode', '2 more seconds and the explosion appears where the grenade is.'], ['Remove it', 'At the end, the grenade is deleted from the game.']],
  },
  'smoke-bomb': {
    title: 'Smoke grenade', about: 'The player throws a grenade that lets out a cloud of smoke.', prepare: 'Create a **Tool** in StarterPack, with a normal part (Part) called **Handle**. Put a **Script** inside the Tool.',
    fix: 'The code in the picture was cut off at the end. I completed it with the smoke explained in the boxes and corrected "AsemblyLinearVelocity", which has a double "s".',
    elements: [['Tool', 'the grenade in the player\'s hand'], ['Smoke', 'the cloud of smoke'], ['RiseVelocity', 'how fast the smoke goes up']],
    steps: [['Use the tool', 'When the player clicks with the grenade in hand, the throwGrenade function runs.'], ['Create the grenade', 'The script finds the character and makes a copy of Handle on the map.'], ['Throw it', 'The copy flies to where the character is facing, with a push upwards.'], ['Turn into a block', 'After half a second it turns into a block and stops rolling.'], ['Make the smoke', 'The smoke is white, has size 30 and goes up slowly.'], ['The smoke goes away', 'After 8 seconds, the grenade is deleted and the smoke goes with it.']],
  },
  'ship-camera': {
    title: 'Camera above the ship', about: 'The camera stays up high and always looks at the player.', prepare: 'Create a **LocalScript** in StarterPlayer, StarterPlayerScripts. Each player has their own camera, so it cannot be a normal Script.',
    fix: 'The script also checks if the HumanoidRootPart exists. Without that, there is an error while the character is spawning.',
    elements: [['RunService', 'updates the camera on every frame of the game'], ['Players', 'finds the player on this computer'], ['Scriptable', 'lets the script control the camera']],
    steps: [['Who is playing and which camera', 'The script keeps the player and their camera in variables.'], ['Take control of the camera', 'With the type Scriptable, the camera stops moving by itself and obeys the script.'], ['The positionCamera function', 'It only works when the character has already appeared.'], ['Work out the place', 'The camera goes 60 above the player.'], ['Look at the ship', 'CFrame.lookAt puts the camera in place and turns it to the player.'], ['Update nonstop', 'The function runs again on every frame. That way the camera follows the ship.']],
  },
  sword: {
    title: 'Sword with animation', about: 'The sword does the attack move when the player clicks.',
    prepare: 'Create a **Tool** in StarterPack, with a part called **Handle**, and put a **Script** inside the Tool. Inside the Script, create an Animation called **SwordSwing** and write the number of your animation in it.',
    fix: 'I corrected "attack:Priority", which uses a dot, and swapped the old LoadAnimation for the Animator one. In the picture the sword did not take anyone\'s health, so I created the last step.',
    elements: [['blade', 'the sword'], ['canAttack', 'stops two attacks in a row'], ['canDamage', 'says if the hit hurts right now'], ['Attack', 'the attack function']],
    steps: [['Prepare the variables', 'The player starts out able to attack, but the sword does not hurt yet.'], ['Click with the sword', 'The Activated event calls the Attack function.'], ['Check if it can attack', 'If canAttack is true, the attack starts and blocks the next one.'], ['Play the animation', 'The Action priority makes the swing show on top of the walking movement.'], ['Turn on the damage', 'For half a second, the sword can hurt.'], ['Allow the next attack', 'The damage turns off and, after 0.2 seconds, the player can attack again.'], ['Hit the enemy', 'If the blade touches another character during that time, they lose 20 health.']],
  },
  'laser-gun': {
    title: 'Gun that shoots a laser', about: 'The player clicks and the gun shoots a laser where the mouse is pointing.',
    prepare: 'Create a **Tool** in StarterPack, with a part called **Handle**. Inside the Tool, put a RemoteEvent called **FireLaser**, a **LocalScript** for part 1 and a **Script** for part 2.',
    fix: 'The picture only showed the click part. Without a script on the server, nothing happens, so I created part 2.',
    parts: ['Part 1: click (LocalScript)', 'Part 2: shot (Script)'],
    elements: [['Tool', 'the gun'], ['mouse', 'shows where the player clicked'], ['FireLaser', 'the RemoteEvent that tells the server']],
    steps: [['The gun is equipped', 'When the player holds the gun, the onEquipped function runs and gets the mouse.'], ['Who is playing', 'The script finds the player and the Humanoid, which keeps the health.'], ['Notice the click', 'Button1Down is the left mouse button. It calls the onClick function.'], ['Check the health', 'Only players with more than 0 health can shoot.'], ['Tell the server', 'The player\'s computer sends the server the place where they clicked.'], ['The server checks', 'In part 2, the server gets the message. It limits how fast the shots are and checks if the player really has the gun.'], ['Hit the target', 'An invisible ray finds out what the shot hit. If it is a character, they lose health.'], ['Show the laser', 'A very thin blue part appears along the path of the shot and vanishes soon after.']],
  },
  'save-coins': {
    title: 'Save the coins', about: 'The player leaves the game and, when they come back, the coins are still there.',
    prepare: 'Create a **Script** in ServerScriptService. It already makes the scoreboard, so delete part 1 of the tutorial Coins with a scoreboard. In Studio, publish the game and turn on API access in Game Settings, Security.',
    elements: [['DataStore', 'the Roblox safe, which keeps data on the internet'], ['player.UserId', 'each player\'s number, which never changes'], ['Loaded', 'the label that says if the safe could be read']],
    steps: [['Open the safe', 'The script gets the DataStore called GameCoins.'], ['Create the scoreboard', 'When the player joins, the scoreboard starts at 0.'], ['Read what was saved', 'The internet can fail, so the block tries to read safely, without stopping the script.'], ['Put it on the scoreboard', 'If there were saved coins, they go back to the scoreboard.'], ['Mark if it worked', 'The Loaded label keeps whether the reading worked.'], ['Save on the way out', 'It only saves if it managed to read before. That way, a failure does not replace the player\'s coins with 0.'], ['Give it time to save', 'When the server closes, it waits 3 seconds to finish saving.']],
  },
  zombie: {
    title: 'Zombie that chases and attacks', about: 'The zombie runs after anyone who gets close and takes their health.', prepare: 'In Studio, create a character with the Rig Builder and leave its Anchored turned off. Put a **Script** inside the character.',
    elements: [['zombie', 'the character the script is in'], ['distance', 'how far away the player is'], ['Magnitude', 'the length of the path between two places']],
    steps: [['Keep the zombie', 'The variable zombie keeps the character.'], ['Look around nonstop', 'Every 0.3 seconds, the zombie searches again.'], ['Check each player', 'The script goes through all the players. It only goes on with those who have a character on the map.'], ['Measure the distance', 'One position minus the other gives the path, and Magnitude says how long it is.'], ['Chase', 'If the player is less than 40 away, the zombie walks to them.'], ['Close enough?', 'At less than 5, the script looks for the player\'s Humanoid, which keeps the health.'], ['Attack', 'The player loses 15 health. The cooldown only allows one attack per second.']],
  },
  rounds: {
    title: 'Rounds in an arena', about: 'The game counts down, takes everyone to the arena and brings them back when time is up.',
    prepare: 'Create a big part in Workspace with the name **Arena**, far from the start of the map, and turn on Anchored. Then create a **Script** in ServerScriptService.',
    elements: [['i', 'the number of the countdown'], ['Arena', 'the floor where the round happens'], ['LoadCharacter', 'makes the player spawn again']],
    steps: [['One round after another', 'When one round ends, the next one starts.'], ['Countdown', 'The step -1 makes the count go backwards: 5, 4, 3, 2, 1.'], ['Choose who goes', 'The script goes through all the players who have a character on the map.'], ['Take them to the arena', 'The random numbers spread the players out, so nobody lands on top of someone else.'], ['Play', 'The round lasts 60 seconds.'], ['End of the round', 'Everyone gets the message and spawns again at the start of the map.'], ['Rest', 'There is a 10-second break before the next countdown.']],
  },
};

// Textos e nomes que aparecem dentro dos scripts prontos.
const PHRASES = [
  ['"Oi, "', '"Hi, "'], ['Divirta-se no meu jogo!', 'Have fun in my game!'], ['Você foi teleportado!', 'You were teleported!'], ['Checkpoint salvo!', 'Checkpoint saved!'],
  ['Você comprou a espada!', 'You bought the sword!'], ['Faltam moedas.', 'Not enough coins.'], ['jogando bomba', 'throwing bomb'], ['Atacando...', 'Attacking...'], [' equipada"', ' equipped"'],
  ['Atirando...', 'Shooting...'], ['Começa em ', 'Starts in '], ['Valendo!', 'Go!'], ['O tempo acabou!', 'Time is up!'], ['chegou ao fim!', 'reached the end!'], ['Você ganhou ', 'You won '], [' moedas!"', ' coins!"'],
  ['Você achou a chave!', 'You found the key!'], ['A rodada começou!', 'The round has started!'],
];
const WORDS = {
  luz: 'light', Vetor: 'Push', destino: 'destination', Destino: 'Destination', objeto: 'object', desaparecer: 'disappear', encostou: 'onTouch', corpo: 'body', pontos: 'points', Pontos: 'Points',
  moedas: 'coins', Moedas: 'Coins', moeda: 'coin', Moeda: 'Coin', elevador: 'elevator', embaixo: 'bottom', emcima: 'top', lugar: 'spot', Lugar: 'Spot', preco: 'price', Espada: 'Sword',
  granadaf: 'throwGrenade', granada: 'grenade', direcao: 'direction', fumaca: 'smoke', CameraDaNave: 'ShipCamera', inimigo: 'enemy', Inimigo: 'Enemy', Inimigos: 'Enemies', alvo: 'target',
  origem: 'origin', resultado: 'result', fim: 'finish', cofre: 'store', MoedasDoJogo: 'GameCoins', salvas: 'savedCoins', Carregou: 'Loaded', zumbi: 'zombie', distancia: 'distance', ataque: 'attack',
  PontoA: 'PointA', PontoB: 'PointB', Chave: 'Key', Porta: 'Door', TemChave: 'HasKey',
};
export function translateCode(value) {
  const text = PHRASES.reduce((result, [pt, en]) => result.replaceAll(pt, en), String(value));
  return text.replace(/[A-Za-z_]\w*/g, word => (Object.hasOwn(WORDS, word) ? WORDS[word] : word));
}
