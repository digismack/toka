// Wind-down 3: the beat starts to dissolve. 80 BPM. The hats are gone, the kick
// is a soft thud twice a bar, and slow chords take over from the rhythm.
setcpm(80/4) // 80 BPM, one bar lasts three seconds

stack(
  // kick: beat 1, and once more just after beat 3, filtered down to a thud
  s("bd ~ ~ ~ ~ bd ~ ~").bank("RolandTR909").lpf(350).gain(.6),

  // rimshot: one far-away tick every second bar, mostly reverb
  s("<~ [~ ~ ~ rim]>").bank("RolandTR909").gain(.12).room(.9),

  // bass: two soft sine notes a bar, the lowest and plainest wave there is
  note("<[c2 ~ ~ ~ g1 ~ ~ ~] [ab1 ~ ~ ~ eb2 ~ ~ ~] [f1 ~ ~ ~ c2 ~ ~ ~] [g1 ~ ~ ~ d2 ~ ~ ~]>")
    .s("sine").decay(1).sustain(0).gain(.55),

  // pad: the same four chords as Golden hour, now each held for two bars
  // with slow fades, so one melts into the next
  note("<[eb3,g3,bb3,d4] [eb3,g3,ab3,c4] [eb3,f3,ab3,c4] [d3,f3,g3,bb3]>").slow(2)
    .s("triangle").attack(1.5).release(3).lpf(700).room(.7).gain(.17),

  // notes: one sine tone every other bar, stepping downward, with a long echo
  note("<[~ g4 ~ ~] ~ [~ ~ eb4 ~] ~ [d4 ~ ~ ~] ~ [~ ~ c4 ~] ~>")
    .s("sine").attack(.2).decay(1.5).sustain(0).release(1.5)
    .delay(.5).delaytime(.56).delayfeedback(.5).room(.8).gain(.13)
)
