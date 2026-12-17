// Sleep 3: the last one before sleep. No beat, no melody, almost nothing happens.
// Two nearly identical low tones drift against each other, which makes the hum
// swell and fade by itself about once every three seconds.
setcpm(60/4) // only sets how long the notes below last: one bar is four seconds

stack(
  // hum: two notes a hair apart (50 is D below middle C; 50.04 is a touch sharper).
  // Each note lasts eight bars and overlaps the next
  note("[50,50.04]").slow(8)
    .s("sine").attack(4).release(6).gain(.3),

  // the fifth above, quieter, so the hum has some warmth
  note("57").slow(8)
    .s("triangle").attack(6).release(6).lpf(400).gain(.1),

  // noise: a steady bed of brown noise, filtered dark
  s("brown").slow(4).attack(3).release(4).lpf(500).gain(.18),

  // one very quiet note every eight bars, stepping down
  note("<d4 ~ ~ ~ ~ ~ ~ ~ a3 ~ ~ ~ ~ ~ ~ ~>")
    .s("sine").attack(1).decay(4).sustain(0).release(4).room(.9).gain(.07)
)
