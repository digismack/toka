// First beat: change anything, then press Ctrl+Enter to hear it.
setcpm(124/4) // 124 BPM, one cycle = one bar

stack(
  // drums: each string is one bar, split evenly between its steps
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.7),
  s("hh*8").bank("RolandTR909").gain("[.4 .7]*4"),

  // bass: <...> steps through one note per bar, struct sets the rhythm
  note("<a1 f1 c2 g1>").struct("x [~ x] x [~ x]")
    .s("sawtooth").decay(.2).sustain(0)
    .lpf(sine.range(300, 1500).slow(8)).lpq(8),

  // chords: commas inside [] play notes together
  note("<[a3,c4,e4] [f3,a3,c4] [c3,e3,g3] [g3,b3,d4]>")
    .s("triangle").attack(.05).release(.3).room(.5).gain(.4)
)