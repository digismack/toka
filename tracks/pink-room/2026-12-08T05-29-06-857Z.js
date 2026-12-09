// Flow state 2: a bed of pink noise.
// Based on Nigg et al. 2024 (a pooled analysis of 13 studies): steady white or
// pink noise gave people with ADHD a small boost on attention tasks, and made
// people without ADHD slightly worse. Keep the volume moderate; the authors
// warn that loud noise for hours can damage hearing.
setcpm(120/4) // 120 BPM

stack(
  // drums: kick, one rimshot per bar, off-beat hat
  s("bd*4").bank("RolandTR909"),
  s("~ ~ ~ rim").bank("RolandTR909").room(.4).gain(.35),
  s("[~ hh]*4").bank("RolandTR909").gain(.35),

  // noise: pink noise is a steady hiss with more low end than white noise.
  // One long note every four bars, softened with a filter. Raise or lower its
  // gain to taste: this is the layer the research is about
  s("pink").slow(4).attack(.2).release(.4).lpf(5000).gain(.12),

  // bass: two bars that take turns, slow sixteen-bar filter sweep
  note(`<
    [a1 ~ a2 a1 ~ a1 c2 ~ a1 a2 ~ a1 ~ g1 ~ a1]
    [a1 ~ a2 a1 ~ a1 c2 ~ a1 a2 ~ a1 ~ e2 d2 c2]
  >`)
    .s("sawtooth").decay(.16).sustain(0)
    .lpf(sine.range(240, 700).slow(16)).lpq(14).lpenv(3).lpd(.2).gain(.6),

  // drone: a held fifth, far back in the room
  note("[a2,e3]")
    .s("triangle").attack(.5).release(1).lpf(600).room(.8).gain(.2)
)