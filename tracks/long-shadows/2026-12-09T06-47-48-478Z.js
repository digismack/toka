// Wind-down 2: slower and emptier. 88 BPM. The kick only lands on beats 1 and 3,
// the melody is gone, and a single chord stab echoes away into the distance
// (the dub trick: one hit, many repeats).
setcpm(88/4) // 88 BPM

stack(
  // kick: beats 1 and 3 only, darker than before
  s("bd ~ bd ~").bank("RolandTR909").lpf(600).gain(.65),

  // rimshot: once a bar on beat 4, with an echo
  s("~ ~ ~ rim").bank("RolandTR909").gain(.2)
    .delay(.5).delaytime(.34).delayfeedback(.5).room(.5),

  // hats: only on the off-beats, barely there
  s("[~ hh]*4").bank("RolandTR909").gain(.1),

  // bass: one long note at the start of the bar and a short one near the end
  note("<[c2 ~ ~ ~ ~ ~ eb2 ~] [ab1 ~ ~ ~ ~ ~ g1 ~]>")
    .s("triangle").decay(.8).sustain(0).lpf(420).gain(.6),

  // stab: one short chord every two bars. delayfeedback(.6) sends each echo back
  // in at 60% of its level, so it repeats for a long time while fading
  note("<[c4,eb4,g4] ~ [bb3,eb4,g4] ~>").struct("~ ~ ~ x ~ ~ ~ ~")
    .s("sawtooth").lpf(1000).decay(.2).sustain(0)
    .delay(.6).delaytime(.51).delayfeedback(.6).room(.6).gain(.16),

  // pad: two low notes held for two bars at a time, fading in and out
  note("<[c3,g3] [ab2,eb3]>").slow(2)
    .s("triangle").attack(1.5).release(2.5).lpf(500).gain(.2)
)
