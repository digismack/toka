// Flow state 1: the sixteen-per-second pulse.
// Based on Woods et al. 2024 (Communications Biology): music whose loudness was
// pulsed 16 times a second, in the 200 to 1000 Hz range only, helped listeners
// with more ADHD symptoms hold attention longer than the same music without it.
setcpm(120/4) // 120 BPM: one bar lasts two seconds, so 32 steps per bar is 16 per second

stack(
  // drums: kick and off-beat hat only, nothing that jumps out
  s("bd*4").bank("RolandTR909").gain(.9),
  s("[~ hh]*4").bank("RolandTR909").gain(.35),

  // bass: a sparse riff, two bars that take turns, with a slow sixteen-bar filter sweep
  note(`<
    [d2 ~ d3 d2 ~ d2 f2 ~ d2 d3 ~ d2 ~ c2 ~ d2]
    [d2 ~ d3 d2 ~ d2 f2 ~ d2 d3 ~ d2 ~ a2 g2 f2]
  >`)
    .s("sawtooth").decay(.16).sustain(0)
    .lpf(sine.range(220, 650).slow(16)).lpq(12).lpenv(3).lpd(.2).gain(.55),

  // the pulse: one chord chopped into 32 short hits per bar (16 a second).
  // hpf and lpf keep it between 200 and 1000 Hz, the range the study pulsed
  note("<[d4,a4]!8 [c4,g4]!4 [f4,c5]!4>").struct("x*32")
    .s("sawtooth").attack(.005).decay(.04).sustain(0)
    .hpf(200).lpf(1000).room(.3).gain(.22),

  // the same chord held underneath, so the pulse reads as a shimmer, not a stutter
  note("<[d4,a4]!8 [c4,g4]!4 [f4,c5]!4>")
    .s("triangle").attack(.3).release(.6).lpf(900).room(.6).gain(.12)
)