export const QUEST_TEMPLATES = [
  { type:'clicks', target:50, reward:{coins:300, rubies:1}, name:'Клик-разминка', desc:'Сделай 50 кликов', emoji:'👆' },
  { type:'clicks', target:200, reward:{coins:1200, rubies:2}, name:'Клик-марафон', desc:'Сделай 200 кликов', emoji:'👋' },
  { type:'clicks', target:500, reward:{coins:4000, rubies:4}, name:'Клик-турнир', desc:'Сделай 500 кликов', emoji:'💪' },
  { type:'coins', target:5000, reward:{coins:2000, rubies:1}, name:'Первая касса', desc:'Заработай 5 000 монет', emoji:'🪙' },
  { type:'coins', target:20000, reward:{coins:8000, rubies:3}, name:'Богач дня', desc:'Заработай 20 000 монет', emoji:'💰' },
  { type:'crits', target:5, reward:{coins:5000, rubies:2}, name:'Крит-охотник', desc:'Поймай 5 критов', emoji:'💥' },
  { type:'crits', target:20, reward:{coins:15000, rubies:5}, name:'Крит-маньяк', desc:'Поймай 20 критов', emoji:'💯' },
  { type:'buy', target:3, reward:{coins:3000, rubies:2}, name:'Шопоголик', desc:'Купи 3 апгрейда', emoji:'🛒' },
  { type:'buy', target:10, reward:{coins:12000, rubies:4}, name:'Мем-шопер', desc:'Купи 10 апгрейдов', emoji:'🛍️' },
  { type:'combo', target:1, reward:{coins:2000, rubies:1}, name:'В потоке', desc:'Собери комбо x2', emoji:'🔥' },
  { type:'golden', target:1, reward:{coins:8000, rubies:3}, name:'Золотой ловец', desc:'Поймай золотой мем', emoji:'🌟' },
  { type:'combo', target:3, reward:{coins:10000, rubies:4}, name:'Максимальное комбо', desc:'Собери комбо x3', emoji:'⚡' },
];
