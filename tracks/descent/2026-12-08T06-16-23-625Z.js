// The five sleep beats in order, as one track.
// One bar lasts four seconds, so 75 bars is five minutes. Change the first
// number on a line to make that step longer or shorter.
// Nothing cuts off between steps: notes that are sounding fade out by
// themselves while the next step fades in.
setcpm(60/4)

arrange(
  // [how many bars, what plays]
  [75, beat('Slack water')],             // 5 minutes: heartbeat kick and soft bass
  [75, beat('Night shore').slow(1.25)],  // 5 minutes: waves and chords (.slow keeps its own slower speed)
  [75, beat('Lights out')],              // 5 minutes: hum, noise, a rare note
  [75, beat('Far below')],               // 5 minutes: lower hum, darker noise
  [7200, beat('Gone')],                  // 8 hours: stays here for the night
)
