// difficulty ramps up with the player's streak — each tier widens the
// number ranges, and division only unlocks once the basics are earned
const TIERS = [
  { addRange: [10, 40], mulRange: [3, 12], divRange: [2, 9] },
  { addRange: [25, 75], mulRange: [6, 16], divRange: [3, 12] },
  { addRange: [50, 150], mulRange: [8, 20], divRange: [4, 16] },
  { addRange: [100, 300], mulRange: [12, 25], divRange: [6, 20] },
]

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(0, i)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function tierFor(level) {
  const idx = Math.min(Math.floor(level / 3), TIERS.length - 1)
  return TIERS[idx]
}

function buildOps(tier, level) {
  const ops = [
    {
      symbol: '+',
      fn: (a, b) => a + b,
      pick: () => [randInt(...tier.addRange), randInt(...tier.addRange)],
    },
    {
      symbol: '−',
      fn: (a, b) => a - b,
      pick: () => {
        let a = randInt(...tier.addRange)
        let b = randInt(...tier.addRange)
        if (b > a) [a, b] = [b, a] // keep it non-negative
        return [a, b]
      },
    },
    {
      symbol: '×',
      fn: (a, b) => a * b,
      pick: () => [randInt(...tier.mulRange), randInt(...tier.mulRange)],
    },
  ]

  if (level >= 3) {
    ops.push({
      symbol: '÷',
      fn: (a, b) => a / b,
      pick: () => {
        const divisor = randInt(...tier.divRange)
        const quotient = randInt(...tier.divRange)
        return [divisor * quotient, divisor]
      },
    })
  }

  return ops
}

export function generateQuestion(level = 0) {
  const tier = tierFor(level)
  const ops = buildOps(tier, level)
  const op = ops[randInt(0, ops.length - 1)]
  const [a, b] = op.pick()
  const answer = op.fn(a, b)

  // distractor spread scales with the size of the answer so wrong
  // options stay plausible instead of being trivially far off
  const spread = Math.max(3, Math.round(answer * 0.15))
  const distractors = new Set()
  while (distractors.size < 3) {
    const offset = randInt(-spread, spread) || 1
    const candidate = answer + offset
    if (candidate !== answer && candidate >= 0) distractors.add(candidate)
  }

  const options = shuffle([answer, ...distractors])

  return {
    prompt: `${a} ${op.symbol} ${b}`,
    answer,
    options,
  }
}
