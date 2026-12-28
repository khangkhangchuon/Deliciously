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
  temptable: 50,      // below this, an offer might work
  certain: 20,        // below this, it always does
  refusal: 5,         // Faith regained by turning you down
  calmAfter: 10, recover: 0.15,      // left in peace, Faith creeps back
  reach: 3, frameRange: 4, ownerRange: 45, witnessRange: 10, bellRange: 70, gossipCooldown: 12,
};

// The priest. One touch and the run is over.
export const PRIEST = {
  stroll: 3, hurry: 5.6, chase: 8.4,  // you trot at 5.5 and gallop at 11
  anger: 0.22,                        // how much faster he gets by the time the village has fallen
  sight: 28,                          // how far he can see
  notice: 0.3, noticeSuspicion: 1,  // how fast he spots you, plus extra when the town is suspicious
  warning: 1.2,                       // seconds he spends shouting before he charges
  giveUp: 6,                          // seconds out of sight before he loses you
  touch: 1.15,
  sermon: 6, sermonRange: 9, sermonFaith: 3.5, redeems: 0, // souls won back per sermon: 1, plus up to this many more as the village falls
};
export const MISCHIEF = {
  breath: 6, breathBack: 0.7,                      // seconds of gallop, and how fast it returns
  unseen: 1.35, seen: 6,                           // bonus for unseen crimes; Suspicion per witness
  calm: 0.5, calmInnocent: 6, alarmed: 65,         // Suspicion lost per second; when villagers start shouting
  mess: 11, hatTime: 60, jumpTime: 14, fireTime: 14, gasTime: 5, tow: 4,
};

// Orders for the souls you own.
export const ORDERS = {
  rest: 30,           // seconds before the same soul can be sent again
  babble: 7,          // how long they can keep the priest talking
  tempt: 21,          // Faith a neighbour loses to them
  confess: 45,        // Suspicion they take off you
  riot: 9,            // seconds of smashing things up
};

export const DAY = { part: 150, sleepers: 0.65, lantern: 13 }; // seconds per part of the day, share who sleep at night, how far the priest's lantern shows you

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
