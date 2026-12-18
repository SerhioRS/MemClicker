export const BOSS_TEMPLATES = [
  { id:'troll', name:'Тролль-Босс', emoji:'😈', hpMult:200, rewardMult:10 },
  { id:'skibidi', name:'Скибиди-Туалет', emoji:'🚽', hpMult:300, rewardMult:12 },
  { id:'brainrot', name:'Брейнрот', emoji:'🍕', hpMult:400, rewardMult:15 },
  { id:'sigma', name:'Сигма-Босс', emoji:'💀', hpMult:500, rewardMult:18 },
  { id:'floppa', name:'Флоппа', emoji:'🐈', hpMult:600, rewardMult:20 },
];

export const CHEST_RARITIES = [
  { id:'common', name:'Обычный', chance:0.60, mult:1.5, color:'#888', emoji:'📦' },
  { id:'rare', name:'Редкий', chance:0.25, mult:5, color:'#00aaff', emoji:'🎁' },
  { id:'epic', name:'Эпический', chance:0.12, mult:15, color:'#aa00ff', emoji:'💎' },
  { id:'legendary', name:'Легендарный', chance:0.03, mult:50, color:'#ffdd00', emoji:'👑' },
];

export const RUBY_SHOP = [
  { id:'boost_click', name:'x3 клик на 5 мин', emoji:'💪', cost:5, desc:'Буст клика', action:'boostClick' },
  { id:'boost_cps', name:'x3 /сек на 5 мин', emoji:'⚡', cost:5, desc:'Буст дохода', action:'boostCps' },
  { id:'boost_all', name:'x2 ко всему на 10 мин', emoji:'🌟', cost:15, desc:'Мега-буст', action:'boostAll' },
  { id:'chest_rare', name:'Редкий сундук', emoji:'🎁', cost:10, desc:'Гарантированно редкий', action:'chestRare' },
  { id:'chest_epic', name:'Эпический сундук', emoji:'💎', cost:25, desc:'Гарантированно эпик', action:'chestEpic' },
  { id:'chest_leg', name:'Легендарный сундук', emoji:'👑', cost:60, desc:'Гарантированно легенда', action:'chestLeg' },
];

export const EVENT_TYPES = [
  { id:'click_frenzy', name:'🔥 КЛИК-ЛИХОРАДКА', type:'click', mult:3, duration:60000 },
  { id:'cps_surge', name:'⚡ ПРИБЫЛЬНЫЙ ШТОРМ', type:'cps', mult:3, duration:60000 },
  { id:'golden_rain', name:'🌟 ЗОЛОТОЙ ДОЖДЬ', type:'golden', duration:30000 },
  { id:'crit_storm', name:'💥 КРИТ-ШТОРМ', type:'crit', duration:45000 },
];
