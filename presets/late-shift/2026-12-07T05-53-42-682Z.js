// Deep house: a soft kick, off-beat open hats, and minor seventh chords.
setcpm(120/4) // 120 BPM

stack(
  // drums: the open hat sits between the kicks, the classic house off-beat
  s("bd*4").bank("RolandTR909").gain(.9),
  s("~ cp ~ cp").bank("RolandTR909").gain(.5).room(.3),
  s("[~ oh]*4").bank("RolandTR909").gain(.3).decay(.15).sustain(0),

  // bass: a round sine sub that plays between the kicks
  note("<d2 d2 bb1 c2>").struct("~ x ~ [x x]")
    .s("sine").decay(.25).sustain(0),

  // chords: four-note minor sevenths on a syncopated rhythm, filtered soft
  note("<[d3,f3,a3,c4] [d3,f3,a3,c4] [bb2,d3,f3,a3] [c3,e3,g3,bb3]>")
    .struct("~ x ~ ~ x ~ ~ x")
    .s("sawtooth").lpf(900).decay(.3).sustain(0).room(.6).gain(.35)
)