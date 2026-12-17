// Acid house, darker and slower: the bass filter takes sixteen bars to open and close.
setcpm(124/4) // 124 BPM

stack(
  // drums: kick on every beat, a rimshot in place of the clap, closed hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ rim ~ [rim rim]").bank("RolandTR909").gain(.4),
  s("[~ hh]*4").bank("RolandTR909").gain(.45),

  // bass: two bars that take turns; only the last four steps differ
  note(`<
    [d2 d2 d3 d2 ~ d2 f2 d2 d2 d3 d2 c2 ~ d2 a2 d2]
    [d2 d2 d3 d2 ~ d2 f2 d2 d2 d3 d2 c2 ~ eb2 c3 d2]
  >`)
    .s("sawtooth").decay(.14).sustain(0)
    .lpf(sine.range(220, 700).slow(16)).lpq(14).lpenv(3).lpd(.18).gain(.6),

  // drone: one held fifth per bar, far back in the room
  note("[d3,a3]")
    .s("triangle").attack(.4).release(.8).lpf(700).room(.7).gain(.2)
)