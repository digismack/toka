// Undertow and Overclock, mixed. Overclock's notes all belong to Undertow's key
// (D minor), so the two can be layered. Loops every 32 bars.
// .layer(n) picks one layer of a beat's stack, counting from 1 in the order written:
//   Undertow:  1 kick  2 rimshot  3 hat  4 bass  5 drone
//   Overclock: 1 kick  2 clap     3 hats 4 bass  5 pulse
setcpm(126/4) // halfway between Undertow (124) and Overclock (128)

const under = beat('Undertow')
const over = beat('Overclock')

arrange(
  // [how many bars, what plays]
  [8, under],                                   // Undertow as it is
  [8, stack(under, over.layer(5))],             // Overclock's pulse comes in over it
  [8, stack(over.layer(1, 2, 3, 5), under.layer(4, 5))], // Overclock's busier drums take over
  [8, stack(over.layer(1, 2, 3, 4), under.layer(5), over.layer(5).gain(.12))], // Overclock's bass under Undertow's drone
)