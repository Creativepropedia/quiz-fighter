// Money Battle V4.1 — character-specific original visual palettes and motifs.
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
    // Secret fighters use the two arena-wide boss sequences in vfx-engine.js.
    'money-god':      {name:'Auspicious golden blessing', motif:'divine',   palette:['#9c4b18','#ffb823','#ffdc68','#fff8d5'], force:1.18},
    'mr-million':     {name:'Platinum spatial rupture',   motif:'rupture',  palette:['#806136','#e5c382','#f8eccd','#ffffff'], force:1.20}
  };
  for (const value of Object.values(presets)) { Object.freeze(value.palette); Object.freeze(value); }
  window.MoneyBattleVFXPresets = Object.freeze(presets);
})();

// V5.0 atlas manifest. Storage paths are relative to effects/v5/.
window.MoneyBattleVFXAssets=Object.freeze({
  "version": "5.1",
  "assetSource": "V5.0 original painted art + Patch PixelFX MIT pre-rendered particles; V5.1 adds original ordinary attack keyframes and character-tinted contact particles",
  "roles": {
    "ah-chye": {
      "name": "Cobalt Savings Strike",
      "style": "fist",
      "ratio": 1.15,
      "scale": 0.83,
      "dark": "#122c55",
      "glow": "rgba(45,139,255,.31)",
      "normal": {
        "punch": {
          "name": "Cobalt coin strike",
          "glow": "rgba(64,165,255,.36)",
          "size": 0.46,
          "ratio": 1.06,
          "x": -0.025,
          "y": 0,
          "spark": 0.67,
          "dust": false
        },
        "kick": {
          "name": "Blue-gold crescent",
          "glow": "rgba(64,165,255,.36)",
          "size": 0.55,
          "ratio": 1.04,
          "x": 0.015,
          "y": -0.04,
          "spark": 0.64,
          "dust": false
        }
      }
    },
    "penny": {
      "name": "Lucky Star Rush",
      "style": "stars",
      "ratio": 1.05,
      "scale": 0.78,
      "dark": "#5a2b0f",
      "glow": "rgba(255,173,41,.32)",
      "normal": {
        "punch": {
          "name": "Copper star impact",
          "glow": "rgba(255,193,57,.38)",
          "size": 0.43,
          "ratio": 1.02,
          "x": 0,
          "y": -0.02,
          "spark": 0.58,
          "dust": false
        },
        "kick": {
          "name": "Lucky comet sweep",
          "glow": "rgba(255,193,57,.38)",
          "size": 0.51,
          "ratio": 1.06,
          "x": 0.01,
          "y": -0.035,
          "spark": 0.58,
          "dust": false
        }
      }
    },
    "boss-lim": {
      "name": "Tycoon Palm Wave",
      "style": "pressure",
      "ratio": 1.32,
      "scale": 0.82,
      "dark": "#501421",
      "glow": "rgba(255,82,34,.32)",
      "ground": true,
      "normal": {
        "punch": {
          "name": "Tycoon crimson palm",
          "glow": "rgba(255,71,42,.38)",
          "size": 0.5,
          "ratio": 1.09,
          "x": -0.015,
          "y": -0.01,
          "spark": 0.73,
          "dust": false
        },
        "kick": {
          "name": "Heavy ember cleave",
          "glow": "rgba(255,71,42,.38)",
          "size": 0.57,
          "ratio": 1.05,
          "x": 0.005,
          "y": 0.025,
          "spark": 0.75,
          "dust": true
        }
      }
    },
    "budget-queen": {
      "name": "Jade Abacus Cyclone",
      "style": "jade",
      "ratio": 1.1,
      "scale": 0.84,
      "dark": "#0b443e",
      "glow": "rgba(37,255,140,.31)",
      "normal": {
        "punch": {
          "name": "Jade bead thrust",
          "glow": "rgba(77,242,157,.35)",
          "size": 0.45,
          "ratio": 1.08,
          "x": -0.02,
          "y": 0,
          "spark": 0.62,
          "dust": false
        },
        "kick": {
          "name": "Jade abacus crescent",
          "glow": "rgba(77,242,157,.35)",
          "size": 0.55,
          "ratio": 1.02,
          "x": 0.01,
          "y": -0.03,
          "spark": 0.64,
          "dust": false
        }
      }
    },
    "scam-buster": {
      "name": "Cyber Shield Break",
      "style": "cyber",
      "ratio": 1.2,
      "scale": 0.84,
      "dark": "#102c59",
      "glow": "rgba(56,211,255,.34)",
      "normal": {
        "punch": {
          "name": "Digital breaker",
          "glow": "rgba(52,202,255,.38)",
          "size": 0.45,
          "ratio": 1.07,
          "x": -0.02,
          "y": 0,
          "spark": 0.65,
          "dust": false
        },
        "kick": {
          "name": "Circuit blade kick",
          "glow": "rgba(52,202,255,.38)",
          "size": 0.54,
          "ratio": 1.02,
          "x": 0.005,
          "y": -0.03,
          "spark": 0.65,
          "dust": false
        }
      }
    },
    "startup-kid": {
      "name": "Hyper Startup Launch",
      "style": "thrust",
      "ratio": 1.4,
      "scale": 0.75,
      "dark": "#3a135d",
      "glow": "rgba(173,70,255,.34)",
      "normal": {
        "punch": {
          "name": "Neon launch punch",
          "glow": "rgba(155,92,255,.37)",
          "size": 0.46,
          "ratio": 1.1,
          "x": -0.015,
          "y": 0,
          "spark": 0.65,
          "dust": false
        },
        "kick": {
          "name": "Boosted propulsion arc",
          "glow": "rgba(155,92,255,.37)",
          "size": 0.54,
          "ratio": 1.07,
          "x": 0.01,
          "y": -0.03,
          "spark": 0.65,
          "dust": false
        }
      }
    },
    "rich-auntie": {
      "name": "Diamond Handbag Storm",
      "style": "gem",
      "ratio": 1.12,
      "scale": 0.82,
      "dark": "#5e1846",
      "glow": "rgba(255,98,208,.38)",
      "normal": {
        "punch": {
          "name": "Diamond handbag strike",
          "glow": "rgba(255,87,190,.37)",
          "size": 0.46,
          "ratio": 1.03,
          "x": -0.015,
          "y": 0,
          "spark": 0.63,
          "dust": false
        },
        "kick": {
          "name": "Gemstone crescent",
          "glow": "rgba(255,87,190,.37)",
          "size": 0.53,
          "ratio": 1.01,
          "x": 0.01,
          "y": -0.01,
          "spark": 0.64,
          "dust": false
        }
      }
    },
    "boxing-kangaroo": {
      "name": "Rapid Boxing Barrage",
      "style": "combo",
      "ratio": 1.22,
      "scale": 0.78,
      "dark": "#63230f",
      "glow": "rgba(255,109,37,.35)",
      "normal": {
        "punch": {
          "name": "Blazing glove impact",
          "glow": "rgba(255,126,42,.39)",
          "size": 0.48,
          "ratio": 1.08,
          "x": -0.008,
          "y": 0,
          "spark": 0.73,
          "dust": false
        },
        "kick": {
          "name": "Springfire kick",
          "glow": "rgba(255,126,42,.39)",
          "size": 0.56,
          "ratio": 1.03,
          "x": 0.01,
          "y": -0.018,
          "spark": 0.7,
          "dust": false
        }
      }
    },
    "greedy-bear": {
      "name": "Seismic Treasure Slam",
      "style": "quake",
      "ratio": 1.15,
      "scale": 0.91,
      "dark": "#47250e",
      "glow": "rgba(255,167,55,.38)",
      "ground": true,
      "normal": {
        "punch": {
          "name": "Grizzly claw shock",
          "glow": "rgba(255,172,73,.38)",
          "size": 0.51,
          "ratio": 1.08,
          "x": -0.015,
          "y": 0.005,
          "spark": 0.71,
          "dust": false
        },
        "kick": {
          "name": "Quake kick",
          "glow": "rgba(255,172,73,.38)",
          "size": 0.56,
          "ratio": 1.06,
          "x": 0,
          "y": 0.045,
          "spark": 0.73,
          "dust": true,
          "ground": true
        }
      }
    },
    "mr-worker": {
      "name": "Overtime Paper Cyclone",
      "style": "paper",
      "ratio": 1.25,
      "scale": 0.82,
      "dark": "#263951",
      "glow": "rgba(144,202,255,.33)",
      "normal": {
        "punch": {
          "name": "Overtime paper strike",
          "glow": "rgba(165,207,255,.37)",
          "size": 0.44,
          "ratio": 1.06,
          "x": -0.015,
          "y": 0,
          "spark": 0.61,
          "dust": false
        },
        "kick": {
          "name": "Paper wind crescent",
          "glow": "rgba(165,207,255,.37)",
          "size": 0.53,
          "ratio": 1.04,
          "x": 0.005,
          "y": -0.02,
          "spark": 0.63,
          "dust": false
        }
      }
    },
    "money-god": {
      "name": "Divine Golden Judgment",
      "style": "divine",
      "ratio": 1,
      "scale": 0.96,
      "dark": "#59300c",
      "glow": "rgba(255,207,73,.44)",
      "boss": true,
      "ground": true,
      "normal": {
        "punch": {
          "name": "Golden auspicious palm",
          "glow": "rgba(255,211,92,.43)",
          "size": 0.5,
          "ratio": 1.06,
          "x": -0.01,
          "y": -0.005,
          "spark": 0.72,
          "dust": false
        },
        "kick": {
          "name": "Divine cloud arc",
          "glow": "rgba(255,211,92,.43)",
          "size": 0.57,
          "ratio": 1.02,
          "x": 0.005,
          "y": -0.03,
          "spark": 0.71,
          "dust": false
        }
      }
    },
    "mr-million": {
      "name": "Platinum Spatial Rupture",
      "style": "rupture",
      "ratio": 1.38,
      "scale": 0.96,
      "dark": "#311153",
      "glow": "rgba(183,113,255,.46)",
      "boss": true,
      "normal": {
        "punch": {
          "name": "Platinum crack strike",
          "glow": "rgba(193,127,255,.40)",
          "size": 0.5,
          "ratio": 1.08,
          "x": -0.015,
          "y": 0,
          "spark": 0.74,
          "dust": false
        },
        "kick": {
          "name": "Spatial rupture kick",
          "glow": "rgba(193,127,255,.40)",
          "size": 0.58,
          "ratio": 1.08,
          "x": 0.008,
          "y": -0.025,
          "spark": 0.73,
          "dust": false
        }
      }
    }
  },
  "assets": {
    "common/hit": {
      "file": "common/hit.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "common/critical": {
      "file": "common/critical.webp",
      "w": 216,
      "h": 136,
      "n": 23,
      "cols": 4,
      "origin": [
        84,
        106
      ],
      "source": "impacts/crit-hit",
      "seconds": 0.9,
      "loop": false,
      "fps": 24
    },
    "common/slash": {
      "file": "common/slash.webp",
      "w": 136,
      "h": 104,
      "n": 19,
      "cols": 4,
      "origin": [
        44,
        92
      ],
      "source": "melee/sword-slash",
      "seconds": 0.75,
      "loop": false,
      "fps": 24
    },
    "common/dust": {
      "file": "common/dust.webp",
      "w": 176,
      "h": 80,
      "n": 33,
      "cols": 4,
      "origin": [
        88,
        60
      ],
      "source": "impacts/heavy-landing",
      "seconds": 1.6,
      "loop": false,
      "fps": 20
    },
    "common/coin": {
      "file": "common/coin.webp",
      "w": 160,
      "h": 88,
      "n": 61,
      "cols": 6,
      "origin": [
        80,
        78
      ],
      "source": "spawn/coin-drop",
      "seconds": 3,
      "loop": false,
      "fps": 20
    },
    "common/reward": {
      "file": "common/reward.webp",
      "w": 112,
      "h": 108,
      "n": 28,
      "cols": 6,
      "origin": [
        56,
        94
      ],
      "source": "pickups/collect-burst",
      "seconds": 1.35,
      "loop": false,
      "fps": 20
    },
    "common/transition-slash": {
      "file": "common/transition-slash.webp",
      "w": 320,
      "h": 180,
      "n": 35,
      "cols": 5,
      "origin": [
        0,
        0
      ],
      "source": "transitions/slash-wipe",
      "seconds": 1.7,
      "loop": false,
      "fps": 20
    },
    "common/transition-diamond": {
      "file": "common/transition-diamond.webp",
      "w": 320,
      "h": 180,
      "n": 41,
      "cols": 5,
      "origin": [
        0,
        0
      ],
      "source": "transitions/diamond-wipe",
      "seconds": 2,
      "loop": false,
      "fps": 20
    },
    "characters/ah-chye/secondary": {
      "file": "characters/ah-chye/secondary.webp",
      "w": 264,
      "h": 100,
      "n": 24,
      "cols": 4,
      "origin": [
        26,
        84
      ],
      "source": "arcane/arcane-beam",
      "seconds": 1.2,
      "loop": true,
      "fps": 20
    },
    "characters/penny/secondary": {
      "file": "characters/penny/secondary.webp",
      "w": 232,
      "h": 172,
      "n": 51,
      "cols": 7,
      "origin": [
        124,
        150
      ],
      "source": "arcane/star-fall",
      "seconds": 2.5,
      "loop": false,
      "fps": 20
    },
    "characters/boss-lim/secondary": {
      "file": "characters/boss-lim/secondary.webp",
      "w": 288,
      "h": 208,
      "n": 65,
      "cols": 7,
      "origin": [
        144,
        164
      ],
      "source": "impacts/ground-slam",
      "seconds": 3.2,
      "loop": false,
      "fps": 20
    },
    "characters/budget-queen/secondary": {
      "file": "characters/budget-queen/secondary.webp",
      "w": 208,
      "h": 150,
      "n": 37,
      "cols": 6,
      "origin": [
        104,
        124
      ],
      "source": "arcane/mana-burst",
      "seconds": 1.8,
      "loop": false,
      "fps": 20
    },
    "characters/scam-buster/secondary": {
      "file": "characters/scam-buster/secondary.webp",
      "w": 152,
      "h": 116,
      "n": 65,
      "cols": 8,
      "origin": [
        76,
        84
      ],
      "source": "scifi/emp-blast",
      "seconds": 3.2,
      "loop": false,
      "fps": 20
    },
    "characters/startup-kid/secondary": {
      "file": "characters/startup-kid/secondary.webp",
      "w": 144,
      "h": 60,
      "n": 19,
      "cols": 3,
      "origin": [
        108,
        30
      ],
      "source": "projectiles/plasma-shot",
      "seconds": 0.8,
      "loop": true,
      "fps": 24
    },
    "characters/rich-auntie/secondary": {
      "file": "characters/rich-auntie/secondary.webp",
      "w": 112,
      "h": 108,
      "n": 33,
      "cols": 6,
      "origin": [
        56,
        94
      ],
      "source": "pickups/collect-burst",
      "seconds": 1.35,
      "loop": false,
      "fps": 24
    },
    "characters/rich-auntie/gem": {
      "file": "characters/rich-auntie/gem.webp",
      "w": 64,
      "h": 64,
      "n": 48,
      "cols": 7,
      "origin": [
        32,
        56
      ],
      "source": "pickups/gem-spin",
      "seconds": 2.4,
      "loop": true,
      "fps": 20
    },
    "characters/boxing-kangaroo/secondary": {
      "file": "characters/boxing-kangaroo/secondary.webp",
      "w": 128,
      "h": 88,
      "n": 23,
      "cols": 4,
      "origin": [
        64,
        72
      ],
      "source": "impacts/blunt-hit",
      "seconds": 0.9,
      "loop": false,
      "fps": 24
    },
    "characters/greedy-bear/secondary": {
      "file": "characters/greedy-bear/secondary.webp",
      "w": 288,
      "h": 208,
      "n": 65,
      "cols": 7,
      "origin": [
        144,
        164
      ],
      "source": "impacts/ground-slam",
      "seconds": 3.2,
      "loop": false,
      "fps": 20
    },
    "characters/mr-worker/secondary": {
      "file": "characters/mr-worker/secondary.webp",
      "w": 200,
      "h": 140,
      "n": 69,
      "cols": 7,
      "origin": [
        100,
        126
      ],
      "source": "ui/confetti",
      "seconds": 3.4,
      "loop": false,
      "fps": 20
    },
    "characters/money-god/secondary": {
      "file": "characters/money-god/secondary.webp",
      "w": 192,
      "h": 232,
      "n": 85,
      "cols": 11,
      "origin": [
        96,
        204
      ],
      "source": "holy/holy-pillar",
      "seconds": 3.5,
      "loop": false,
      "fps": 24
    },
    "characters/money-god/smite": {
      "file": "characters/money-god/smite.webp",
      "w": 224,
      "h": 176,
      "n": 68,
      "cols": 8,
      "origin": [
        112,
        148
      ],
      "source": "holy/smite",
      "seconds": 2.8,
      "loop": false,
      "fps": 24
    },
    "characters/money-god/star": {
      "file": "characters/money-god/star.webp",
      "w": 232,
      "h": 172,
      "n": 51,
      "cols": 7,
      "origin": [
        124,
        150
      ],
      "source": "arcane/star-fall",
      "seconds": 2.5,
      "loop": false,
      "fps": 20
    },
    "characters/mr-million/secondary": {
      "file": "characters/mr-million/secondary.webp",
      "w": 280,
      "h": 248,
      "n": 92,
      "cols": 10,
      "origin": [
        140,
        206
      ],
      "source": "shadow/dark-explosion",
      "seconds": 3.8,
      "loop": false,
      "fps": 24
    },
    "characters/mr-million/slam": {
      "file": "characters/mr-million/slam.webp",
      "w": 288,
      "h": 208,
      "n": 65,
      "cols": 7,
      "origin": [
        144,
        164
      ],
      "source": "impacts/ground-slam",
      "seconds": 3.2,
      "loop": false,
      "fps": 20
    },
    "characters/mr-million/crit": {
      "file": "characters/mr-million/crit.webp",
      "w": 216,
      "h": 136,
      "n": 23,
      "cols": 4,
      "origin": [
        84,
        106
      ],
      "source": "impacts/crit-hit",
      "seconds": 0.9,
      "loop": false,
      "fps": 24
    },
    "characters/ah-chye/art": {
      "file": "characters/ah-chye/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/penny/art": {
      "file": "characters/penny/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/boss-lim/art": {
      "file": "characters/boss-lim/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/budget-queen/art": {
      "file": "characters/budget-queen/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/scam-buster/art": {
      "file": "characters/scam-buster/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/startup-kid/art": {
      "file": "characters/startup-kid/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/rich-auntie/art": {
      "file": "characters/rich-auntie/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/boxing-kangaroo/art": {
      "file": "characters/boxing-kangaroo/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/greedy-bear/art": {
      "file": "characters/greedy-bear/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/mr-worker/art": {
      "file": "characters/mr-worker/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "common/punch-art": {
      "file": "common/punch-art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "common/kick-art": {
      "file": "common/kick-art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/money-god/art": {
      "file": "characters/money-god/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/mr-million/art": {
      "file": "characters/mr-million/art.webp",
      "w": 244,
      "h": 244,
      "n": 5,
      "cols": 5,
      "origin": [
        122,
        122
      ],
      "source": "original generated painted keyframes",
      "fps": 0
    },
    "characters/ah-chye/normal-contact": {
      "file": "characters/ah-chye/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/penny/normal-contact": {
      "file": "characters/penny/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/boss-lim/normal-contact": {
      "file": "characters/boss-lim/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/budget-queen/normal-contact": {
      "file": "characters/budget-queen/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/scam-buster/normal-contact": {
      "file": "characters/scam-buster/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/startup-kid/normal-contact": {
      "file": "characters/startup-kid/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/rich-auntie/normal-contact": {
      "file": "characters/rich-auntie/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/boxing-kangaroo/normal-contact": {
      "file": "characters/boxing-kangaroo/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/greedy-bear/normal-contact": {
      "file": "characters/greedy-bear/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/mr-worker/normal-contact": {
      "file": "characters/mr-worker/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/money-god/normal-contact": {
      "file": "characters/money-god/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/mr-million/normal-contact": {
      "file": "characters/mr-million/normal-contact.webp",
      "w": 136,
      "h": 80,
      "n": 13,
      "cols": 3,
      "origin": [
        44,
        64
      ],
      "source": "impacts/hit-spark",
      "seconds": 0.5,
      "loop": false,
      "fps": 24
    },
    "characters/ah-chye/punch-art": {
      "file": "characters/ah-chye/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted ah-chye punch keyframes",
      "fps": 0
    },
    "characters/ah-chye/kick-art": {
      "file": "characters/ah-chye/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted ah-chye kick keyframes",
      "fps": 0
    },
    "characters/penny/punch-art": {
      "file": "characters/penny/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted penny punch keyframes",
      "fps": 0
    },
    "characters/penny/kick-art": {
      "file": "characters/penny/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted penny kick keyframes",
      "fps": 0
    },
    "characters/boss-lim/punch-art": {
      "file": "characters/boss-lim/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted boss-lim punch keyframes",
      "fps": 0
    },
    "characters/boss-lim/kick-art": {
      "file": "characters/boss-lim/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted boss-lim kick keyframes",
      "fps": 0
    },
    "characters/budget-queen/punch-art": {
      "file": "characters/budget-queen/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted budget-queen punch keyframes",
      "fps": 0
    },
    "characters/budget-queen/kick-art": {
      "file": "characters/budget-queen/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted budget-queen kick keyframes",
      "fps": 0
    },
    "characters/scam-buster/punch-art": {
      "file": "characters/scam-buster/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted scam-buster punch keyframes",
      "fps": 0
    },
    "characters/scam-buster/kick-art": {
      "file": "characters/scam-buster/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted scam-buster kick keyframes",
      "fps": 0
    },
    "characters/startup-kid/punch-art": {
      "file": "characters/startup-kid/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted startup-kid punch keyframes",
      "fps": 0
    },
    "characters/startup-kid/kick-art": {
      "file": "characters/startup-kid/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted startup-kid kick keyframes",
      "fps": 0
    },
    "characters/rich-auntie/punch-art": {
      "file": "characters/rich-auntie/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted rich-auntie punch keyframes",
      "fps": 0
    },
    "characters/rich-auntie/kick-art": {
      "file": "characters/rich-auntie/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted rich-auntie kick keyframes",
      "fps": 0
    },
    "characters/boxing-kangaroo/punch-art": {
      "file": "characters/boxing-kangaroo/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted boxing-kangaroo punch keyframes",
      "fps": 0
    },
    "characters/boxing-kangaroo/kick-art": {
      "file": "characters/boxing-kangaroo/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted boxing-kangaroo kick keyframes",
      "fps": 0
    },
    "characters/greedy-bear/punch-art": {
      "file": "characters/greedy-bear/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted greedy-bear punch keyframes",
      "fps": 0
    },
    "characters/greedy-bear/kick-art": {
      "file": "characters/greedy-bear/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted greedy-bear kick keyframes",
      "fps": 0
    },
    "characters/mr-worker/punch-art": {
      "file": "characters/mr-worker/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted mr-worker punch keyframes",
      "fps": 0
    },
    "characters/mr-worker/kick-art": {
      "file": "characters/mr-worker/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted mr-worker kick keyframes",
      "fps": 0
    },
    "characters/money-god/punch-art": {
      "file": "characters/money-god/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted money-god punch keyframes",
      "fps": 0
    },
    "characters/money-god/kick-art": {
      "file": "characters/money-god/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted money-god kick keyframes",
      "fps": 0
    },
    "characters/mr-million/punch-art": {
      "file": "characters/mr-million/punch-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted mr-million punch keyframes",
      "fps": 0
    },
    "characters/mr-million/kick-art": {
      "file": "characters/mr-million/kick-art.webp",
      "w": 200,
      "h": 200,
      "n": 5,
      "cols": 5,
      "origin": [
        100,
        100
      ],
      "source": "original V5.1 painted mr-million kick keyframes",
      "fps": 0
    }
  }
});
