// Tech house: a dry groove with a rimshot pattern and a delayed stab.
setcpm(126/4) // 126 BPM

stack(
  // drums: sixteenth-note hats with one accent per beat, and a syncopated rimshot
  s("bd*4").bank("RolandTR909"),
  s("hh*16").bank("RolandTR909").gain("[.2 .1 .4 .1]*4"),
  s("~ rim ~ [rim ~ ~ rim]").bank("RolandTR909").gain(.5),

  // bass: a short square wave riff, the same every bar
  note("e1 ~ ~ e1 ~ e2 ~ d2")
    .s("square").lpf(400).decay(.1).sustain(0),

  // stab: plays on bars one and three; the delay fills the bars between
  note("<[e4,g4,b4] ~ [d4,f#4,a4] ~>").struct("~ ~ x ~ ~ ~ ~ x")
    .s("sawtooth").lpf(1500).decay(.08).sustain(0)
    .delay(.5).delaytime(.18).delayfeedback(.5).gain(.3)
)