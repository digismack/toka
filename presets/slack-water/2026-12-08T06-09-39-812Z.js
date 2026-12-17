// Sleep 1: the step down. Start here if you are coming off Undertow or Low tide.
// The Low tide key and hum, at half the speed: 60 BPM, about a resting heartbeat.
// No hats, no rimshot, nothing bright. The riff is thinned to three notes a bar.
setcpm(60/4) // 60 BPM: one beat per second

stack(
  // heartbeat: the kick, muffled by a low filter so it is a thud with no click
  s("bd*4").bank("RolandTR909").lpf(180).gain(.5),

  // bass: three soft notes a bar, two bars that take turns. A triangle wave
  // is rounder than the sawtooth the acid beats use
  note("<[c2 ~ ~ c2 ~ ~ eb2 ~] [c2 ~ ~ c2 ~ ~ bb1 ~]>")
    .s("triangle").attack(.03).decay(.6).sustain(0)
    .lpf(sine.range(220, 420).slow(16)).gain(.5),

  // hum: a low fifth held under everything
  note("[c2,g2]").slow(4)
    .s("triangle").attack(2).release(3).lpf(320).gain(.25),

  // noise: brown noise is deeper than pink, closer to distant surf than hiss.
  // Each note swells for three seconds and fades into the next
  s("brown").slow(2).attack(3).release(3).lpf(700).gain(.14)
)
