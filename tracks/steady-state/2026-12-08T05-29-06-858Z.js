// Flow state 4: the plain one, for comparison.
// No pulse and no noise. Everything here changes slowly or not at all, so there
// is nothing to pull your attention: no clap, no fills, one riff, and a filter
// that takes thirty-two bars to open and close. If the other four do not work
// better for you than this one, the research tricks are not doing much for you.
setcpm(120/4) // 120 BPM

stack(
  // drums: kick and off-beat hat only
  s("bd*4").bank("RolandTR909").gain(.9),
  s("[~ hh]*4").bank("RolandTR909").gain(.35),

  // bass: one bar, the same every time; only the filter moves
  note("e2 ~ e3 e2 ~ e2 g2 ~ e2 e3 ~ e2 ~ d2 ~ e2")
    .s("sawtooth").decay(.16).sustain(0)
    .lpf(sine.range(220, 700).slow(32)).lpq(12).lpenv(3).lpd(.2).gain(.6),

  // drone: a held fifth that never changes
  note("[e3,b3]")
    .s("triangle").attack(.5).release(1).lpf(650).room(.8).gain(.2),

  // hum: the root, low and steady
  note("e2").s("triangle").attack(.3).release(.5).lpf(400).gain(.25)
)