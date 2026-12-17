// Dark acid house where two things drift: the filter opens over sixteen bars
// while its resonance (the squelch) rises and falls over twelve.
setcpm(122/4) // 122 BPM

stack(
  // drums: kick on every beat, rimshot before beats 3 and 1, closed hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ [~ rim] ~ [~ ~ ~ rim]").bank("RolandTR909").gain(.4),
  s("[~ hh]*4").bank("RolandTR909").gain(.45),

  // bass: two bars that take turns; lpq is the resonance, swept from mild to sharp
  note(`<
    [f2 f2 f3 f2 ~ f2 ab2 f2 f2 f3 f2 eb2 ~ f2 c3 f2]
    [f2 f2 f3 f2 ~ f2 ab2 f2 f2 f3 f2 eb2 ~ gb2 eb3 f2]
  >`)
    .s("sawtooth").decay(.14).sustain(0)
    .lpf(sine.range(220, 700).slow(16)).lpq(sine.range(8, 18).slow(12))
    .lpenv(3).lpd(.18).gain(.55),

  // drone: one held fifth per bar, far back in the room
  note("[f3,c4]")
    .s("triangle").attack(.4).release(.8).lpf(700).room(.7).gain(.2)
)