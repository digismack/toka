// Sleep 4: one step below Lights out. The warm fifth and the falling notes are
// gone. What is left is one low hum and a darker, quieter noise bed.
// The hum is lower than before and swells more slowly, about once every five seconds.
setcpm(60/4) // only sets how long the notes below last: one bar is four seconds

stack(
  // hum: two notes a hair apart (45 is the A two octaves below the tuning A).
  // The closer the two numbers, the slower the swell
  note("[45,45.03]").slow(8)
    .s("sine").attack(5).release(7).gain(.2),

  // noise: brown noise with more of the top filtered off than in Lights out
  s("brown").slow(4).attack(4).release(5).lpf(350).gain(.14)
)
