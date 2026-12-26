export const categories={
  events:{label:'Events',color:'#B7791F',icon:'⚡'},
  control:{label:'Control',color:'#2F6FC4',icon:'↻'},
  operators:{label:'Operators',color:'#2E8540',icon:'∑'},
  variables:{label:'Variables',color:'#C8641B',icon:'◆'},
  functions:{label:'Functions',color:'#7E57C2',icon:'ƒ'},
  players:{label:'Players',color:'#C2407F',icon:'♙'},
  character:{label:'Character / Humanoid',color:'#D32F2F',icon:'♟'},
  objects:{label:'Instance / Objects',color:'#2468C8',icon:'◈'},
  properties:{label:'Properties',color:'#1976D2',icon:'⚙'},
  methods:{label:'Methods',color:'#6A1B9A',icon:'ƒ'},
  sound:{label:'Sound',color:'#7B1FA2',icon:'🔊'},
  world:{label:'Workspace / World',color:'#2E7D32',icon:'🌎'},
  input:{label:'UserInput / Controls',color:'#1565C0',icon:'🎮'},
  multiplayer:{label:'Multiplayer / RemoteEvents',color:'#00838F',icon:'🌐'},
  admin:{label:'Administration',color:'#8E0000',icon:'👑'},
  debug:{label:'Debug',color:'#455A64',icon:'⌕'},
  teams:{label:'Teams / Leaderstats',color:'#8F6A0A',icon:'🏆'},
  tools:{label:'Backpack / Tools',color:'#7A5244',icon:'🎒'},
  datastore:{label:'DataStore',color:'#3F6B5C',icon:'💾'},
  services:{label:'Roblox Services',color:'#546E7A',icon:'⚙'},
  advanced:{label:'Advanced / Luau',color:'#C62828',icon:'🔴'}
};
export const categoryAliases={logic:'operators',math:'operators',movement:'objects',appearance:'properties',audio:'sound',ui:'properties',teleport:'objects'};
export function categoryForType(type){return categoryAliases[type]||type}
Object.entries(categoryAliases).forEach(([legacy, current]) => Object.defineProperty(categories, legacy, {value: categories[current], enumerable: false}));
