// Flow state 3: both ideas on top of the Low tide formula.
// The slow sparse riff and low hum are what you already found satisfying; the
// drone is pulsed 16 times a second (Woods et al. 2024) and a quiet pink noise
// bed sits behind everything (Nigg et al. 2024).
setcpm(120/4) // 120 BPM, so 32 steps per bar is 16 per second

stack(
  // drums: kick, one rimshot per bar, off-beat hat
  s("bd*4").bank("RolandTR909"),
  s("~ ~ ~ rim").bank("RolandTR909").room(.4).gain(.35),
  s("[~ hh]*4").bank("RolandTR909").gain(.35),

  // noise: a quiet pink noise bed
  s("pink").slow(4).attack(.2).release(.4).lpf(5000).gain(.07),

  // bass: the Low tide riff, two bars that take turns
  note(`<
    [c2 ~ c3 c2 ~ c2 eb2 ~ c2 c3 ~ c2 ~ bb1 ~ c2]
    [c2 ~ c3 c2 ~ c2 eb2 ~ c2 c3 ~ c2 ~ g2 f2 eb2]
  >`)
    .s("sawtooth").decay(.16).sustain(0)
    .lpf(sine.range(220, 650).slow(16)).lpq(14).lpenv(3).lpd(.2).gain(.6),

  // pulse: the drone's fifth an octave up, chopped into 32 hits per bar and
  // kept between 200 and 1000 Hz
  note("[c4,g4]").struct("x*32")
    .s("sawtooth").attack(.005).decay(.04).sustain(0)
    .hpf(200).lpf(1000).room(.4).gain(.18),

  // hum: the root, low and steady (65 Hz, so it also plays on small speakers)
  note("c2").s("triangle").attack(.3).release(.5).lpf(400).gain(.28)
)