// Dark acid house, slower and emptier: the bass leaves gaps, and a low sine
// hums under everything.
setcpm(120/4) // 120 BPM

stack(
  // drums: kick on every beat, one rimshot per bar, closed hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ ~ ~ rim").bank("RolandTR909").room(.4).gain(.4),
  s("[~ hh]*4").bank("RolandTR909").gain(.4),

  // bass: two bars that take turns; the rests (~) are where the riff breathes
  note(`<
    [c2 ~ c3 c2 ~ c2 eb2 ~ c2 c3 ~ c2 ~ bb1 ~ c2]
    [c2 ~ c3 c2 ~ c2 eb2 ~ c2 c3 ~ c2 ~ g2 f2 eb2]
  >`)
    .s("sawtooth").decay(.16).sustain(0)
    .lpf(sine.range(220, 650).slow(16)).lpq(14).lpenv(3).lpd(.2).gain(.6),

  // drone: a held fifth, plus the root two octaves down as a quiet sine
  note("[c3,g3]")
    .s("triangle").attack(.5).release(1).lpf(600).room(.8).gain(.2),
  note("c1").s("sine").attack(.3).release(.5).gain(.35)
)