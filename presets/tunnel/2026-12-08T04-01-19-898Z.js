// Acid house, faster: a square wave bass whose filter wanders at random and never repeats.
setcpm(130/4) // 130 BPM

stack(
  // drums: kick on every beat, one clap per bar, open hat on the off-beats
  s("bd*4").bank("RolandTR909"),
  s("~ ~ ~ cp").bank("RolandTR909").gain(.5),
  s("[~ oh]*4").bank("RolandTR909").decay(.1).sustain(0).gain(.3),

  // bass: the f next to the e gives the dark, tense sound (the Phrygian mode);
  // perlin is smooth random movement, so the filter drifts without a fixed cycle
  note("e2 e2 e3 e2 f2 e2 ~ e2 e2 d3 e2 e2 ~ f2 e3 e2")
    .s("square").decay(.11).sustain(0)
    .lpf(350).lpq(12).lpenv(perlin.range(1.5, 6).slow(4)).lpd(.14).gain(.5),

  // blip: one high note per bar, repeated by a long delay
  note("~ ~ ~ [~ e5]")
    .s("triangle").decay(.08).sustain(0)
    .delay(.6).delaytime(.26).delayfeedback(.55).gain(.25)
)