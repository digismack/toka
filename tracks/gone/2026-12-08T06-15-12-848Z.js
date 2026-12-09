// Sleep 5: the bottom step. Mostly a dark, even noise bed, like air in a quiet
// room. Under it the hum is barely there and takes about ten seconds to swell
// and fade, slow enough that you should stop noticing it.
setcpm(60/4) // only sets how long the notes below last: one bar is four seconds

stack(
  // noise: the main sound now. Very dark, very quiet
  s("brown").slow(4).attack(5).release(6).lpf(250).gain(.1),

  // hum: the same low A, half as loud, with the two notes even closer together
  note("[45,45.015]").slow(16)
    .s("sine").attack(8).release(10).gain(.1)
)
