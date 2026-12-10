// The four wind-down beats in order, as one track: the hour before Descent.
// It starts at a walking pace and steps down every five minutes:
// 96, 88, 80, then 72 BPM. Nothing here is as fast as the house beats or as
// still as the sleep ones. It loops; when you are ready to sleep, play Descent.
// One bar lasts two and a half seconds, so 120 bars is five minutes. Change the
// first number on a line to make that section longer or shorter.
setcpm(96/4)

arrange(
  // [how many bars, what plays]
  [120, beat('Golden hour')],                  // 5 minutes at 96 BPM: broken kick, warm chords, a little melody
  [120, beat('Long shadows').slow(96/88)],     // 5 minutes at 88: half the kick, one echoing chord (.slow keeps its own slower speed)
  [120, beat('Blue hour').slow(96/80)],        // 5 minutes at 80: no hats, slow chords
  [120, beat('Harbor lights').slow(96/72)],    // 5 minutes at 72: a muffled pulse, hum and noise
)
