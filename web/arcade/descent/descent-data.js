/* Agent Alchemy Bestiary offices for The Descent. */
(function (root) {
  "use strict";
  const spirits = {
    Ophanim: {
      element: "air",
      office: "Turns the wayfarer aside from danger",
      ability: "gust",
    },
    "Dawn Cub": {
      element: "fire",
      office: "Lends courage to the faltering",
      ability: "surge",
    },
    "Crystal Seraph": {
      element: "fire",
      office: "Keeps the chamber flame",
      ability: "kindle",
    },
    "Owl Herald": {
      element: "air",
      office: "Reads the road ahead",
      ability: "sound",
    },
    "Eye Throne": {
      element: "earth",
      office: "Guards the traveler at the threshold",
      ability: "ward",
    },
    "Sun Swan": {
      element: "water",
      office: "Carries travelers over deep water",
      ability: "step",
    },
    "Brass Guardian": {
      element: "salt",
      office: "Holds intruders at the gate",
      ability: "still",
    },
    "Comet Cherub": {
      element: "mercury",
      office: "Finds paths through the dark",
      ability: "survey",
    },
    Paimon: {
      element: "salt",
      office: "Teaches arts and sciences",
      ability: "sound",
    },
    Buer: {
      element: "earth",
      office: "Heals and teaches the virtues of herbs",
      ability: "mend",
    },
    Astaroth: {
      element: "salt",
      office: "Teaches sciences and answers hidden questions",
      ability: "sound",
    },
    Orobas: {
      element: "water",
      office: "Answers questions truthfully and grants favor",
      ability: "truce",
    },
    "Eclipse Wheel": {
      element: "air",
      office: "Turns the wayfarer aside from danger",
      ability: "gust",
    },
    "Aurora Lion": {
      element: "fire",
      office: "Lends courage to the faltering",
      ability: "surge",
    },
    "Obsidian Seraph": {
      element: "fire",
      office: "Keeps the chamber flame",
      ability: "kindle",
    },
    "Midnight Oracle": {
      element: "air",
      office: "Reads the road ahead",
      ability: "sound",
    },
    "Violet Dominion": {
      element: "earth",
      office: "Guards the traveler at the threshold",
      ability: "ward",
    },
    "Lunar Swan": {
      element: "water",
      office: "Carries travelers over deep water",
      ability: "step",
    },
    "Jade Sentinel": {
      element: "salt",
      office: "Holds intruders at the gate",
      ability: "still",
    },
    "Nova Cherub": {
      element: "mercury",
      office: "Finds paths through the dark",
      ability: "survey",
    },
    "Ashen Paimon": {
      element: "salt",
      office: "Teaches arts and sciences",
      ability: "sound",
    },
    "Verdant Buer": {
      element: "earth",
      office: "Heals and teaches the virtues of herbs",
      ability: "mend",
    },
    "Crowned Astaroth": {
      element: "salt",
      office: "Teaches sciences and answers hidden questions",
      ability: "sound",
    },
    "Ember Orobas": {
      element: "water",
      office: "Answers questions truthfully and grants favor",
      ability: "truce",
    },
    Bael: {
      element: "mercury",
      office: "Conceals people from sight",
      ability: "veil",
    },
    Agares: {
      element: "water",
      office: "Calls back fugitives",
      ability: "pull",
    },
    Vassago: {
      element: "air",
      office: "Finds what has gone missing",
      ability: "survey",
    },
    Samigina: {
      element: "salt",
      office: "Speaks of the dead",
      ability: "sound",
    },
    Marbas: {
      element: "earth",
      office: "Brings and cures sickness",
      ability: "mend",
    },
    Valefor: {
      element: "mercury",
      office: "Encourages theft",
      ability: "veil",
    },
    Amon: { element: "water", office: "Reconciles disputes", ability: "truce" },
    Barbatos: {
      element: "air",
      office: "Finds hidden treasure",
      ability: "survey",
    },
    Gusion: {
      element: "water",
      office: "Settles quarrels and answers questions",
      ability: "truce",
    },
    Sitri: { element: "water", office: "Kindles desire", ability: "truce" },
    Beleth: { element: "water", office: "Stirs affection", ability: "truce" },
    Leraje: {
      element: "sulfur",
      office: "Makes arrow wounds fester",
      ability: "wither",
    },
    Eligos: {
      element: "salt",
      office: "Discloses the course of battles",
      ability: "sound",
    },
    Zepar: { element: "water", office: "Inspires affection", ability: "truce" },
    Botis: { element: "water", office: "Reconciles enemies", ability: "truce" },
    Bathin: {
      element: "mercury",
      office: "Carries people between lands",
      ability: "step",
    },
    Sallos: {
      element: "water",
      office: "Brings people into affection",
      ability: "truce",
    },
    Purson: {
      element: "air",
      office: "Uncovers buried treasures",
      ability: "survey",
    },
    Marax: {
      element: "earth",
      office: "Teaches astronomy and the virtues of herbs",
      ability: "mend",
    },
    Ipos: {
      element: "fire",
      office: "Makes people bold and witty",
      ability: "surge",
    },
    Aim: {
      element: "fire",
      office: "Sets towns and strongholds ablaze",
      ability: "kindle",
    },
    Naberius: {
      element: "earth",
      office: "Restores lost honors",
      ability: "ward",
    },
    "Glasya-Labolas": {
      element: "sulfur",
      office: "Foretells events and incites bloodshed",
      ability: "wither",
    },
    Bune: {
      element: "water",
      office: "Moves the dead and grants wealth",
      ability: "pull",
    },
    Ronove: {
      element: "water",
      office: "Teaches rhetoric and languages",
      ability: "truce",
    },
    Berith: {
      element: "salt",
      office: "Changes metals into gold",
      ability: "distill",
    },
    Forneus: {
      element: "water",
      office: "Teaches speech and wins goodwill",
      ability: "truce",
    },
    Foras: {
      element: "earth",
      office: "Reveals the virtues of stones and herbs",
      ability: "mend",
    },
    Asmoday: {
      element: "air",
      office: "Teaches geometry and reveals treasure",
      ability: "survey",
    },
    Gaap: {
      element: "mercury",
      office: "Carries people to distant places",
      ability: "step",
    },
    Furfur: {
      element: "fire",
      office: "Raises thunder and lightning",
      ability: "kindle",
    },
    Marchosias: {
      element: "fire",
      office: "Fights with courage",
      ability: "surge",
    },
    Stolas: {
      element: "air",
      office: "Teaches stars and the virtues of plants",
      ability: "survey",
    },
    Phenex: {
      element: "salt",
      office: "Teaches poetry and the sciences",
      ability: "sound",
    },
    Halphas: {
      element: "earth",
      office: "Builds towers and stocks them with arms",
      ability: "ward",
    },
    Malphas: {
      element: "earth",
      office: "Builds houses and reveals hostile designs",
      ability: "ward",
    },
    Raum: {
      element: "sulfur",
      office: "Steals treasures and tears down cities",
      ability: "wither",
    },
    Focalor: {
      element: "air",
      office: "Commands winds and seas",
      ability: "gust",
    },
    Vepar: {
      element: "sulfur",
      office: "Guides ships and causes wounds to fester",
      ability: "wither",
    },
    Sabnock: {
      element: "earth",
      office: "Builds fortified towers",
      ability: "ward",
    },
    Shax: {
      element: "mercury",
      office: "Takes away sight and hearing",
      ability: "veil",
    },
    Vine: {
      element: "air",
      office: "Finds hidden things and breaks walls",
      ability: "survey",
    },
    Bifrons: {
      element: "earth",
      office: "Teaches the virtues of stones and woods",
      ability: "ward",
    },
    Uvall: {
      element: "water",
      office: "Makes friends and answers questions",
      ability: "truce",
    },
    Haagenti: {
      element: "salt",
      office: "Transmutes metals and wine",
      ability: "distill",
    },
    Crocell: {
      element: "air",
      office: "Reveals hidden waters",
      ability: "survey",
    },
    Furcas: {
      element: "salt",
      office: "Teaches philosophy and the arts",
      ability: "sound",
    },
    Balam: {
      element: "mercury",
      office: "Makes people invisible and gives answers",
      ability: "veil",
    },
    Alloces: {
      element: "salt",
      office: "Teaches astronomy and liberal arts",
      ability: "sound",
    },
    Caim: {
      element: "salt",
      office: "Interprets the voices of animals",
      ability: "sound",
    },
    Murmur: {
      element: "salt",
      office: "Calls the dead to answer questions",
      ability: "sound",
    },
    Gremory: {
      element: "air",
      office: "Reveals hidden treasures and wins affection",
      ability: "survey",
    },
    Ose: {
      element: "mercury",
      office: "Changes a person's shape and understanding",
      ability: "veil",
    },
    Amy: {
      element: "air",
      office: "Teaches astronomy and reveals treasure",
      ability: "survey",
    },
    Orias: {
      element: "mercury",
      office: "Changes forms and grants favor",
      ability: "veil",
    },
    Vapula: {
      element: "salt",
      office: "Teaches crafts and philosophy",
      ability: "sound",
    },
    Zagan: {
      element: "salt",
      office: "Changes liquids and makes people wise",
      ability: "distill",
    },
    Valac: {
      element: "air",
      office: "Reveals treasures and secrets of serpents",
      ability: "survey",
    },
    Andras: { element: "sulfur", office: "Sows discord", ability: "wither" },
    Haures: {
      element: "fire",
      office: "Destroys enemies by fire",
      ability: "kindle",
    },
    Andrealphus: {
      element: "mercury",
      office: "Teaches geometry and changes people into birds",
      ability: "step",
    },
    Cimejes: {
      element: "air",
      office: "Finds lost things and teaches grammar",
      ability: "survey",
    },
    Amdusias: {
      element: "air",
      office: "Bends trees and produces music",
      ability: "gust",
    },
    Belial: {
      element: "water",
      office: "Grants offices and favor",
      ability: "truce",
    },
    Decarabia: {
      element: "air",
      office: "Reveals the properties of birds and stones",
      ability: "survey",
    },
    Seere: {
      element: "fire",
      office: "Travels swiftly and carries things abroad",
      ability: "surge",
    },
    Dantalion: {
      element: "water",
      office: "Reveals and changes thoughts",
      ability: "truce",
    },
    Andromalius: {
      element: "air",
      office: "Recovers stolen goods and exposes thieves",
      ability: "survey",
    },
    "Pearl Kite": {
      element: "salt",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Cinder Kite": {
      element: "sulfur",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Tide Kite": {
      element: "water",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Thorn Kite": {
      element: "earth",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Frost Kite": {
      element: "water",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Amber Kite": {
      element: "mercury",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Dusk Kite": {
      element: "air",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Star Kite": {
      element: "fire",
      office: "Marks passages from above",
      ability: "survey",
    },
    "Pearl Vigil": {
      element: "salt",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Cinder Vigil": {
      element: "sulfur",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Tide Vigil": {
      element: "water",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Thorn Vigil": {
      element: "earth",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Frost Vigil": {
      element: "water",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Amber Vigil": {
      element: "mercury",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Dusk Vigil": {
      element: "air",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Star Vigil": {
      element: "fire",
      office: "Keeps watch at the threshold",
      ability: "still",
    },
    "Pearl Chalice": {
      element: "salt",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Cinder Chalice": {
      element: "sulfur",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Tide Chalice": {
      element: "water",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Thorn Chalice": {
      element: "earth",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Frost Chalice": {
      element: "water",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Amber Chalice": {
      element: "mercury",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Dusk Chalice": {
      element: "air",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Star Chalice": {
      element: "fire",
      office: "Restores the traveler’s strength",
      ability: "mend",
    },
    "Pearl Moth": {
      element: "salt",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Cinder Moth": {
      element: "sulfur",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Tide Moth": {
      element: "water",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Thorn Moth": {
      element: "earth",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Frost Moth": {
      element: "water",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Amber Moth": {
      element: "mercury",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Dusk Moth": {
      element: "air",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Star Moth": {
      element: "fire",
      office: "Dims the seeker’s outline",
      ability: "veil",
    },
    "Pearl Hart": {
      element: "salt",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Cinder Hart": {
      element: "sulfur",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Tide Hart": {
      element: "water",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Thorn Hart": {
      element: "earth",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Frost Hart": {
      element: "water",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Amber Hart": {
      element: "mercury",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Dusk Hart": {
      element: "air",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Star Hart": {
      element: "fire",
      office: "Lends speed to tired feet",
      ability: "surge",
    },
    "Pearl Heron": {
      element: "salt",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Cinder Heron": {
      element: "sulfur",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Tide Heron": {
      element: "water",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Thorn Heron": {
      element: "earth",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Frost Heron": {
      element: "water",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Amber Heron": {
      element: "mercury",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Dusk Heron": {
      element: "air",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Star Heron": {
      element: "fire",
      office: "Ferries travelers across the gap",
      ability: "step",
    },
    "Pearl Throne": {
      element: "salt",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Cinder Throne": {
      element: "sulfur",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Tide Throne": {
      element: "water",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Thorn Throne": {
      element: "earth",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Frost Throne": {
      element: "water",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Amber Throne": {
      element: "mercury",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Dusk Throne": {
      element: "air",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Star Throne": {
      element: "fire",
      office: "Guards the bearer from blows",
      ability: "ward",
    },
    "Pearl Cantor": {
      element: "salt",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Cinder Cantor": {
      element: "sulfur",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Tide Cantor": {
      element: "water",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Thorn Cantor": {
      element: "earth",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Frost Cantor": {
      element: "water",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Amber Cantor": {
      element: "mercury",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Dusk Cantor": {
      element: "air",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Star Cantor": {
      element: "fire",
      office: "Sounds a path to deeper chambers",
      ability: "sound",
    },
    "Pearl Drake": {
      element: "salt",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Cinder Drake": {
      element: "sulfur",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Tide Drake": {
      element: "water",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Thorn Drake": {
      element: "earth",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Frost Drake": {
      element: "water",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Amber Drake": {
      element: "mercury",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Dusk Drake": {
      element: "air",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
    "Star Drake": {
      element: "fire",
      office: "Kindles flame in the deep",
      ability: "kindle",
    },
  };
  for (const spirit of Object.values(spirits)) Object.freeze(spirit);
  Object.freeze(spirits);
  if (typeof module === "object" && module.exports) module.exports = spirits;
  else root.OfficeDescentData = spirits;
})(globalThis);
