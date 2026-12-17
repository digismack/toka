// Acid house: a sixteen-step saw bass with a resonant filter that opens and closes.
setcpm(128/4) // 128 BPM

stack(
  // drums: kick on every beat, clap on 2 and 4, closed hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.6),
  s("[~ hh]*4").bank("RolandTR909").gain(.5),

  // bass: sixteen steps per bar; lpenv sets how far each note kicks the filter open,
  // and the sine sweeps that amount over eight bars
  note("a1 a1 a2 a1 ~ a1 c2 a1 a1 a2 a1 g1 ~ a1 e2 a1")
    .s("sawtooth").decay(.12).sustain(0)
    .lpf(300).lpq(12).lpenv(sine.range(2, 6).slow(8)).lpd(.15).gain(.6),

  // stab: one short chord per bar, repeated by a delay
  note("~ [a4,c5,e5] ~ ~")
    .s("square").lpf(2000).decay(.1).sustain(0)
    .delay(.4).delaytime(.19).delayfeedback(.4).gain(.25)
)