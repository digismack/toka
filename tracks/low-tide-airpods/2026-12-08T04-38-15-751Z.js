// Low tide, adjusted for AirPods. Small earbuds are weak below about 80 Hz, so
// the weight is moved up to where they can play it, and the stereo is wider
// because earbuds put each side straight into one ear.
setcpm(120/4) // 120 BPM

stack(
  // drums: the rimshot sits to the right, and the hat drifts slowly from side to side
  s("bd*4").bank("RolandTR909"),
  s("~ ~ ~ rim").bank("RolandTR909").room(.4).pan(.65).gain(.4),
  s("[~ hh]*4").bank("RolandTR909").pan(sine.range(.3, .7).slow(8)).gain(.4),

  // bass: same riff; the filter stays a little more open (260 to 800 instead of
  // 220 to 650), which lets through more of the part of the sound earbuds can play
  note(`<
    [c2 ~ c3 c2 ~ c2 eb2 ~ c2 c3 ~ c2 ~ bb1 ~ c2]
    [c2 ~ c3 c2 ~ c2 eb2 ~ c2 c3 ~ c2 ~ g2 f2 eb2]
  >`)
    .s("sawtooth").decay(.16).sustain(0)
    .lpf(sine.range(260, 800).slow(16)).lpq(14).lpenv(3).lpd(.2).gain(.6),

  // drone: unchanged
  note("[c3,g3]")
    .s("triangle").attack(.5).release(1).lpf(600).room(.8).gain(.2),

  // hum: an octave higher (65 Hz instead of 33), and a triangle instead of a sine.
  // A sine is one pure tone; a triangle adds quiet overtones above it, and the ear
  // hears those as bass even when the earbud cannot play the lowest tone itself
  note("c2").s("triangle").attack(.3).release(.5).lpf(400).gain(.3)
)