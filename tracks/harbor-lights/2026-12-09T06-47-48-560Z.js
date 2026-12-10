// Wind-down 4: the last one with a pulse you would call a beat. 72 BPM.
// It borrows the hum and the noise from Slack water, so playing Descent
// straight after this one is a small step, not a jump.
setcpm(72/4) // 72 BPM

stack(
  // kick: beats 1 and 3, muffled almost as far as Slack water's heartbeat
  s("bd ~ bd ~").bank("RolandTR909").lpf(220).gain(.5),

  // bass: one long soft note a bar; every second bar it dips down at the end
  note("<[c2 ~ ~ ~ ~ ~ ~ ~] [c2 ~ ~ ~ ~ ~ bb1 ~]>")
    .s("triangle").attack(.03).decay(1.2).sustain(0).lpf(380).gain(.5),

  // hum: a low fifth held under everything, the same one Slack water uses
  note("[c2,g2]").slow(4)
    .s("triangle").attack(2).release(3).lpf(320).gain(.22),

  // noise: brown noise swelling and fading like distant surf, quieter than in the sleep beats
  s("brown").slow(2).attack(3).release(3).lpf(700).gain(.1),

  // lights: one quiet high note every second bar, walking down to the home note
  note("<g4 ~ eb4 ~ d4 ~ c4 ~>")
    .s("sine").attack(.3).decay(2).sustain(0).release(2).room(.9).gain(.1)
)
