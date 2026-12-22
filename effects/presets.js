// Money Battle V4.0 — character-specific original visual palettes and motifs.
// Add future characters here. No sprite/audio files or changes to character.json required.
// palette order: dark outline, saturated colour, highlight, pale core.
(() => {
  if (typeof window === 'undefined') return;
  const presets = {
    'ah-chye':        {name:'Cobalt interest spiral',     motif:'spiral',   palette:['#18336d','#377dff','#ffcb47','#fff4cb'], force:1.00},
    'penny':          {name:'Penny star rush',            motif:'stars',    palette:['#8f411d','#ff8c28','#ffe34f','#fffbd0'], force:.90},
    'boss-lim':       {name:'Crimson takeover',           motif:'heavy',    palette:['#5b142a','#f34848','#ffb533','#fff2bb'], force:1.07},
    'budget-queen':   {name:'Jade abacus',                motif:'abacus',   palette:['#144b49','#2ecf98','#a3f8c6','#fff1a9'], force:1.00},
    'scam-buster':    {name:'Cyber circuit strike',       motif:'circuit',  palette:['#173d72','#3bc6ff','#8bf3ff','#efffff'], force:1.00},
    'startup-kid':    {name:'Unicorn thruster',           motif:'thruster', palette:['#4b257f','#a75dff','#30f5f1','#eff7ff'], force:1.02},
    'rich-auntie':    {name:'Diamond handbag smash',      motif:'diamonds', palette:['#771e69','#f36ac4','#eab8ff','#fff9e8'], force:1.02},
    'boxing-kangaroo':{name:'Boxing burst combo',         motif:'combo',    palette:['#7e2518','#f75125','#ffc64d','#fff3ad'], force:1.02},
    'greedy-bear':    {name:'Grizzly ground slam',        motif:'quake',    palette:['#59391e','#be7e38','#efb862','#fff0c7'], force:1.13},
    'mr-worker':      {name:'Payday paper storm',         motif:'paper',    palette:['#435366','#8796af','#dbe9f6','#ffffff'], force:.97},
    'money-god':      {name:'Auspicious golden blessing', motif:'divine',   palette:['#9c4b18','#ffb823','#ffdc68','#fff8d5'], force:1.18},
    'mr-million':     {name:'Platinum spatial rupture',   motif:'rupture',  palette:['#806136','#e5c382','#f8eccd','#ffffff'], force:1.20}
  };
  for (const value of Object.values(presets)) { Object.freeze(value.palette); Object.freeze(value); }
  window.MoneyBattleVFXPresets = Object.freeze(presets);
})();
