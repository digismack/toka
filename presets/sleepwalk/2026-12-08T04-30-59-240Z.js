// Dark acid house with a three-bar bass riff over a sixteen-bar filter sweep.
// Three does not divide sixteen, so the two only line up every forty-eight bars.
setcpm(126/4) // 126 BPM

stack(
  // drums: kick on every beat, rimshot on 2 and a pair on 4, closed hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ rim ~ [rim rim]").bank("RolandTR909").gain(.4),
  s("[~ hh]*4").bank("RolandTR909").gain(.45),

  // bass: three bars in rotation
  note(`<
    [e2 e2 e3 e2 ~ e2 g2 e2 e2 e3 e2 d2 ~ e2 b2 e2]
    [e2 e2 e3 e2 ~ e2 g2 e2 e2 e3 e2 d2 ~ f2 d3 e2]
    [e2 e2 e3 e2 ~ e2 a2 e2 e2 d3 e2 b1 ~ e2 g2 e2]
  >`)
    .s("sawtooth").decay(.14).sustain(0)
    .lpf(sine.range(220, 700).slow(16)).lpq(14).lpenv(3).lpd(.18).gain(.6),

  // drone: a fifth with one more note stacked on top, for a hazier chord
  note("[e3,b3,f#4]")
    .s("triangle").attack(.4).release(.8).lpf(700).room(.7).gain(.17)
)