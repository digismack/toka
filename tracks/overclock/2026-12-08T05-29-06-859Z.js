// Flow state 5: the stimulating one.
// In a 2024 survey of 434 young adults (Frontiers in Psychology), those who
// screened positive for ADHD chose more stimulating music than others, even
// for demanding work. This is faster and busier, in the style of Squelch, with
// the stab pulsed about 17 times a second.
setcpm(128/4) // 128 BPM: 32 steps per bar is about 17 per second

stack(
  // drums: kick, clap on 2 and 4, sixteenth-note hats with one accent per beat
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.45),
  s("hh*16").bank("RolandTR909").gain("[.15 .1 .35 .1]*4"),

  // bass: sixteen steps per bar; lpenv sets how far each note kicks the filter
  // open, and the sine sweeps that amount over eight bars
  note("a1 a1 a2 a1 ~ a1 c2 a1 a1 a2 a1 g1 ~ a1 e2 a1")
    .s("sawtooth").decay(.12).sustain(0)
    .lpf(300).lpq(12).lpenv(sine.range(2, 6).slow(8)).lpd(.15).gain(.55),

  // pulse: a chord chopped into 32 hits per bar, kept between 200 and 1000 Hz;
  // its loudness also swells and fades over four bars so it never sits still
  note("<[a3,e4]!4 [g3,d4]!2 [f3,c4]!2>").struct("x*32")
    .s("sawtooth").attack(.005).decay(.035).sustain(0)
    .hpf(200).lpf(1000).room(.3).gain(sine.range(.1, .24).slow(4))
)