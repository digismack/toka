// Dark acid house, in the same key as Undertow. The filter takes thirty-two bars
// to open and close, and the drone drops to a second chord halfway through.
setcpm(124/4) // 124 BPM

stack(
  // drums: kick on every beat, rimshots late in the bar, closed hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ ~ rim [~ rim]").bank("RolandTR909").gain(.4),
  s("[~ hh]*4").bank("RolandTR909").gain(.45),

  // bass: four bars in rotation; the first three are the same and the fourth climbs
  note(`<
    [d2 d2 d3 d2 ~ d2 d2 c2 d2 d3 d2 d2 ~ f2 d2 a2]!3
    [d2 d2 d3 d2 ~ d2 d2 c2 d2 d3 d2 f2 ~ g2 a2 c3]
  >`)
    .s("sawtooth").decay(.14).sustain(0)
    .lpf(sine.range(200, 750).slow(32)).lpq(14).lpenv(3).lpd(.18).gain(.6),

  // drone: sixteen bars on D, then sixteen on Bb, far back in the room
  note("<[d3,a3]!16 [bb2,f3]!16>")
    .s("triangle").attack(.4).release(.8).lpf(700).room(.7).gain(.2)
)