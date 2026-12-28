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
  theft: 20,          // stealing someone's prized possession
  pilfer: 7,          // being seen taking other things
  framed: 32,         // being blamed for a theft
  accuser: 18,        // believing your neighbour robbed you
  quarrel: 9,         // watching neighbours fight
  whisper: 10,        // hearing gossip from a ram
  rumour: 13,         // hearing it from a neighbour
  slandered: 26,      // hearing it about yourself
  hops: 4,            // how many people a rumour reaches
  food: 22,           // feeding the hungry (they're weak to it)
  wreckage: 5,        // watching things get smashed
  weakness: 1.8,      // multiplier for the crime a person can't bear
  repeat: 0.75,       // each repeat on the same person is this much weaker
  floor: 5,           // crimes alone can't take the last of someone's Faith: only an offer can
  temptable: 50,      // below this, an offer might work
  certain: 15,        // below this, it always does
  refusal: 5,         // Faith regained by turning you down
  calmAfter: 10, recover: 0.4,      // left in peace, Faith creeps back
  aura: 2, auraRange: 5,            // your dancers wear people down, per second
  reach: 3, frameRange: 4, ownerRange: 45, witnessRange: 10, bellRange: 70, gossipCooldown: 12, lineLength: 10,
};
