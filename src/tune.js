// Every number that changes how the ram feels. Save the file and the game reloads.
export const TUNE = {
  trot: 5.5,          // metres per second
  gallop: 11,
  trotTurn: 11,       // radians per second
  gallopTurn: 4.5,    // lower = wider, wilder turns
  grip: 9,            // lower = more sliding about
  airGrip: 2,
  jump: 8,
  gravity: -20,
  buttLunge: 5,       // extra speed during a headbutt
  buttPower: 9,       // how hard things are launched
  buttLift: 4.5,      // how high things are launched
  buttCooldown: 0.5,
  ploughSpeed: 7.5,    // fast enough to run straight through a fence
  cameraDistance: 6.5,
  mouse: 0.0024,
};

// How the village loses its Faith.
export const FAITH = {
  theft: 24,          // stealing someone's prized possession
  pilfer: 7,          // being seen taking other things
  framed: 42,         // being blamed for a theft
  accuser: 28,        // believing your neighbour robbed you
  quarrel: 12,         // watching neighbours fight
  whisper: 10,        // hearing gossip from a ram
  rumour: 16,         // hearing it from a neighbour
  slandered: 20,      // hearing it about yourself
  hops: 4,            // how many people a rumour reaches
  food: 17,           // feeding the hungry (they're weak to it)
  wreckage: 5,        // watching things get smashed
  weakness: 1.6,      // multiplier for the crime a person can't bear
  repeat: 0.85,       // each repeat on the same person is this much weaker
  floor: 5,           // crimes alone can't take the last of someone's Faith: only an offer can
  panic: 1.6,         // how much harder crimes hit by the time the village has fallen
  tide: 8,            // with this few faithful left, the priests can't win anybody back
  temptable: 50,      // below this, an offer might work
  certain: 20,        // below this, it always does
  refusal: 5,         // Faith regained by turning you down
  calmAfter: 10, recover: 0.15,      // left in peace, Faith creeps back
  reach: 3, frameRange: 4, ownerRange: 45, witnessRange: 10, bellRange: 70, gossipCooldown: 12,
};

// The priest. One touch and the run is over.
export const PRIEST = {
  stroll: 3, hurry: 5.6, chase: 8.2,  // you trot at 5.5 and gallop at 11
  anger: 0.22,                        // how much faster he gets by the time the village has fallen
  sight: 22,                          // how far he can see
  notice: 0.22, noticeSuspicion: 0.4,  // how fast he spots you, plus extra when the town is suspicious
  warning: 1.4,                       // seconds he spends shouting before he charges
  giveUp: 6,                          // seconds out of sight before he loses you
  touch: 1.15,
  sermon: 6, sermonRange: 9, sermonFaith: 2, redeems: 0, // souls won back per sermon: 1, plus up to this many more as the village falls
};
export const MISCHIEF = {
  breath: 6, breathBack: 0.7,                      // seconds of gallop, and how fast it returns
  unseen: 1.35, seen: 3,                           // bonus for unseen crimes; Suspicion per witness
  calm: 0.1, calmInnocent: 2, alarmed: 85,         // Suspicion lost per second; when villagers start shouting
  mess: 11, hatTime: 60, jumpTime: 14, fireTime: 14, gasTime: 5, tow: 4,
};

// Orders for the souls you own.
export const ORDERS = {
  rest: 24,           // seconds before the same soul can be sent again
  babble: 7,          // how long they can keep the priest talking
  tempt: 26,          // Faith a neighbour loses to them
  confess: 22,        // Suspicion they take off you, at the cost of their soul
  riot: 9,            // seconds of smashing things up
};

export const DAY = { part: 150, lantern: 13 }; // seconds per part of the day, how far the priest's lantern shows you
export const NIGHT = {
  listen: 4.5, murmur: 2.2,           // how near a window you must stand, and for how long, to hear what they dream of
  dream: 30,                          // Faith lost to the right dream
  scream: 6, wakes: 22,               // Suspicion for the wrong one, and how far off it wakes people
  open: 2.4, look: 9, again: 40,      // seconds until a knock is answered, how long they stand there, how soon it works again
  sight: 16, seen: 4,                 // how far they see from the step, and Suspicion if they see you
  knock: 16, blamed: 16, neighbours: 32, // Faith lost by whoever answers and whoever gets the blame, and how far away that can be
  scandal: 1.6,                       // how much harder a secret about sweethearts hits
  morning: 3, morningMost: 14,        // Faith everybody loses at dawn for each night-time theft (two or more), and the most
};

// Losing things. The numbers under blame are out of 100.
export const THEFT = {
  unnoticed: 16, away: 8,             // seconds before the owner notices, plus extra if they're far off
  search: 40, lookFor: 9,             // seconds they investigate, and how long before they find where it lies
  sawRam: 40, caught: 75, thing: 75,  // blame for: a witness, seeing you do it, where it turned up
  enough: 30,                         // least blame that makes a verdict
  proof: 1.6,                         // how much worse a row is with both the thing and a rumour
  mystery: 9,                         // Faith lost when nobody can be blamed
};
export const GOSSIP = {
  earshot: 6, listen: 2.5, carry: 3,  // how near, how many seconds, how many secrets you can hold
  heartbreak: 38, debt: 28,           // Faith lost in a lovers' or a money row
  growth: 1.12, tooFar: 4,            // stronger with each telling, until it points back at you
  patience: 2,                        // whispers a person will take before they wonder about you
};

// All three are in town from the start. Anything not listed is the same as PRIEST above.
export const PRIESTS = {
  father: { at: [0, -30], home: [-45, -30], turf: 80 },
  friar: { at: [4, 12], home: [10, 60], turf: 75, stroll: 3.6, hurry: 7, chase: 10.4, sight: 17, giveUp: 3.5, wind: 5, pant: 3.6, sermon: 3, sermonRange: 5, sermonFaith: 0, redeems: -1 },     // wind: seconds he can sprint
  bishop: { at: [68, -58], home: [62, -40], turf: 75, stroll: 2, hurry: 4, chase: 6.2, sight: 26, notice: 0.17, giveUp: 9, sermon: 8, sermonRange: 12, sermonFaith: 2.5, feast: 9 },
};
export const SUSPICION = {
  notches: [25, 50, 75],              // once crossed, it never falls below
  again: 1.5,                         // the same trick twice in a row is this much more suspicious
  near: 24,                           // no calming down with an enemy this close
  convicted: 10, evidence: 6,         // taken off when a neighbour is blamed, and when you eat what you stole
  hue: 45,                            // seconds of Hue and Cry at 100
};
// What hangs on the collar.
export const GEAR = {
  fleece: 20,                         // seconds as a lamb
  smoke: 7, cloud: 4.6, smokeRange: 32, dazed: 4, // seconds the cloud lasts, its size, how near a hunter must be to lose you, and for how long
  throw: 16, bellRange: 60, wakes: 25, // how far the bell flies, how far enemies hear it, how far it wakes sleepers
  clank: 1.35,                        // how much sooner the priests notice you with a lid on your back
  notice: 22,                         // how near you must pass for the map to say what an item is
};
// How everyone is introduced, the first time thou comest near them in a run.
export const ENTRANCE = {
  near: { father: 25, friar: 22, bishop: 28, butcher: 22, wolf: 30, archer: 44, knight: 38, hound: 15, goose: 22 }, // how near
  first: 6.5, again: 3.8,             // seconds on their face: the first time ever, and in later runs
  sweep: 0.65, hush: 1, rest: 1.5,    // the camera's flight, the enemies' pause afterwards, and the least time between two entrances
  lens: 34, light: 5,
};
export const KILLERS = {
  butcher: { sight: 15, smell: 38, chase: 8.6, warning: 1, witness: 8 },             // smell: how far a grazing 'sheep' draws him
  wolf: { sight: 26, chase: 9.4, warning: 1.6, light: 6.5 },
  archer: { range: 42, aim: 3.6, commit: 0.6, rest: 5 },                             // commit: the aim stops following you this long before the shot
  knight: { sight: 34, charge: 15, warning: 1.4, steer: 0.35, down: 5 },
  hound: { behind: 9, speed: 5, sniff: 2.5, bark: 4, friend: 30 },                   // behind: seconds back along your trail
  goose: { turf: 17, speed: 6.4, honk: 1.8 },
};
