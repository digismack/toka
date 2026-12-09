// Sleep 2: no drums. Slow waves, a soft chord, a few far-off notes.
// One wave lasts ten seconds: it rises for four and falls for six. If you
// breathe in as it rises and out as it falls, that is six slow breaths a minute.
setcpm(48/4) // one bar lasts five seconds

stack(
  // waves: brown noise that swells (attack) and then dies away (decay), once every two bars
  s("brown").slow(2).attack(4).decay(6).sustain(0).lpf(900).gain(.3),

  // pad: four chords in D minor, each held for two bars with slow fades in and out
  note("<[d3,a3,f4] [bb2,f3,d4] [g2,d3,bb3] [a2,e3,c4]>").slow(2)
    .s("triangle").attack(3).release(4).lpf(600).room(.8).gain(.18),

  // notes: one soft sine tone every other bar, drifting downward, with a long echo
  note("<[~ a4 ~ ~] ~ [~ ~ f4 ~] ~ [d4 ~ ~ ~] ~ [~ ~ c4 ~] ~>")
    .s("sine").attack(.4).decay(2).sustain(0).release(2)
    .room(.9).delay(.5).delaytime(.625).delayfeedback(.5).gain(.14)
)
