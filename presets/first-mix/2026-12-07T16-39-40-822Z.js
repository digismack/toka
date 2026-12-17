// A track made from saved beats.
// beat('name') is the latest saved version of that beat. .onlyDrums() keeps
// just its drum layers, and .onlyNotes() keeps just its bass and chords.
setcpm(124/4) // everything plays at this tempo, whatever each beat's own setcpm says

const drums = beat('Night bus').onlyDrums()
const firstBeat = beat('First beat').onlyNotes() // in A minor
const piano = beat('Sunday service').onlyNotes() // in C major, which uses the same notes

arrange(
  // [how many bars, what plays]
  [4, drums],                   // intro: drums alone
  [8, stack(drums, firstBeat)], // bass and chords come in
  [4, piano.lpf(1200)],         // breakdown: no drums, piano filtered darker
  [8, stack(drums, piano)],     // drums return under the piano
)