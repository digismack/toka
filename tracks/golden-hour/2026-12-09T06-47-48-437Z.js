// Wind-down 1: the first step off the dance floor. Same key as Low tide and
// Slack water (C minor), but at 96 BPM, a walking pace, and with a broken kick
// instead of four-on-the-floor so it sways rather than drives.
setcpm(96/4) // 96 BPM, one cycle = one bar

stack(
  // kick: on beat 1, just before beat 3, and on beat 3. Leaving out beats 2 and 4
  // is what makes it downtempo and not house. The filter takes the click off the top
  s("bd ~ ~ bd bd ~ ~ ~").bank("RolandTR909").lpf(900).gain(.7),

  // rimshot: a soft tick on beats 2 and 4, where a house beat would have a clap
  s("~ rim ~ rim").bank("RolandTR909").gain(.25).room(.4),

  // hats: eight to the bar, very quiet, every second one a little louder
  s("hh*8").bank("RolandTR909").gain("[.08 .18]*4"),

  // bass: a round triangle wave following the chords, three notes a bar
  note("<c2 ab1 f1 g1>").struct("x ~ ~ x ~ ~ x ~")
    .s("triangle").decay(.4).sustain(0).lpf(500).gain(.6),

  // chords: four-note chords, one per bar, played twice. The top notes barely
  // move from chord to chord, which is what makes the changes feel smooth.
  // The filter opens and closes slowly over 16 bars
  note("<[eb3,g3,bb3,d4] [eb3,g3,ab3,c4] [eb3,f3,ab3,c4] [d3,f3,g3,bb3]>")
    .struct("~ x ~ ~ x ~ ~ ~")
    .s("triangle").attack(.02).decay(.5).sustain(.2).release(.4)
    .lpf(sine.range(700, 1400).slow(16)).room(.5).gain(.3),

  // melody: a few sine notes every other bar, with an echo that answers them
  note("<[~ ~ g4 ~ bb4 ~ ~ ~] ~ [~ c5 ~ ~ ~ g4 ~ ~] ~>")
    .s("sine").decay(.5).sustain(0)
    .delay(.4).delaytime(.47).delayfeedback(.4).room(.6).gain(.18)
)
