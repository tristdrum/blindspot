// Keep the same playful examples without calling a provider from the browser.
const examples = [
  { email: 'mirror.mirror.on.the.wall@truthhurts.io', password: 'denial.is.my.superpower123' },
  { email: 'your.blindspot.is.showing@oops.com', password: 'cant-see-me123' },
  { email: 'feedback.ninja@sneaky.truth', password: 'ouch-that-hurts' },
  { email: 'reality.check.bounced@denied.lol', password: 'truth-serum-404' },
  { email: 'self.awareness.exe@not.found', password: 'delusion-loading' },
]

export const getRandomPlaceholder = () => examples[Math.floor(Math.random() * examples.length)]
