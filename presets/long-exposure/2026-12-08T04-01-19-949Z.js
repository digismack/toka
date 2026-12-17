// Acid house with a chord progression: the same bass riff moves to a new root every few bars.
setcpm(126/4) // 126 BPM

stack(
  // drums: kick on every beat, clap on 2 and 4, eighth-note hats with every second one louder
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.5),
  s("hh*8").bank("RolandTR909").gain("[.2 .45]*4"),

  // bass: .add shifts the whole riff by semitones, so four bars sit on G,
  // then two on Bb (up 3) and two on F (down 2)
  note("g1 g1 g2 g1 ~ g1 bb1 g1 g1 g2 g1 f1 ~ g1 d2 g1")
    .add(note("<0!4 3!2 -2!2>"))
    .s("sawtooth").decay(.12).sustain(0)
    .lpf(300).lpq(12).lpenv(sine.range(2, 5.5).slow(8)).lpd(.15).gain(.6),

  // stab: one short chord per bar that follows the bass, repeated by a delay
  note("<[g4,bb4,d5]!4 [bb4,d5,f5]!2 [a4,c5,f5]!2>").struct("~ x ~ ~")
    .s("square").lpf(1800).decay(.1).sustain(0)
    .delay(.4).delaytime(.2).delayfeedback(.45).gain(.22)
)