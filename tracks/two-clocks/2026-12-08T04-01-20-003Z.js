// Acid house with two acid lines whose filters sweep at different speeds,
// so the combination keeps changing. Same key as Squelch.
setcpm(128/4) // 128 BPM

stack(
  // drums: kick on every beat, clap on 2 and 4, sixteenth-note hats with one accent per beat
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.5),
  s("hh*16").bank("RolandTR909").gain("[.15 .1 .4 .1]*4"),

  // low line: sixteen steps, filter sweeps over eight bars
  note("a1 a1 a2 a1 ~ a1 a1 g1 a1 a2 a1 a1 ~ c2 a1 e2")
    .s("sawtooth").decay(.12).sustain(0)
    .lpf(300).lpq(12).lpenv(sine.range(2, 6).slow(8)).lpd(.15).gain(.55),

  // high line: a sparser riff an octave up, to the right, sweeping over six bars;
  // the two sweeps only line up again every twenty-four bars
  note("a2 ~ ~ c3 ~ ~ e3 ~ a2 ~ ~ g2 ~ ~ e3 ~")
    .s("square").decay(.15).sustain(0)
    .lpf(500).lpq(10).lpenv(sine.range(1, 5).slow(6)).lpd(.2)
    .pan(.7).delay(.3).delaytime(.18).delayfeedback(.4).gain(.3)
)