// Piano house: seventh chords on a piano, in the 3-3-2 rhythm.
setcpm(124/4) // 124 BPM

stack(
  // drums: the hat gain pattern accents every second hit
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.7),
  s("hh*8").bank("RolandTR909").gain("[.3 .6]*4"),

  // bass: follows the chord roots, on the off-beats only
  note("<c2 a1 f1 g1>").struct("~ x ~ x ~ x ~ x")
    .s("sawtooth").lpf(500).decay(.15).sustain(0),

  // piano: "x ~ ~ x ~ ~ x ~" spaces the hits 3, 3, and 2 steps apart
  note("<[c4,e4,g4,b4] [a3,c4,e4,g4] [f3,a3,c4,e4] [g3,b3,d4,f4]>")
    .struct("x ~ ~ x ~ ~ x ~")
    .s("piano").room(.3).gain(.7)
)