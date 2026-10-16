import { useEffect, useState } from 'react'
import { generateQuestion } from './questions'

const ADVANCE_DELAY = 700
const QUESTION_TIME = 10000 // ms allowed per question
const TICK = 100 // ms per timer step
const MIN_POINTS = 10
const MAX_POINTS = 100
const LETTERS = ['A', 'B', 'C', 'D']

export default function App() {
  const [question, setQuestion] = useState(generateQuestion)
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('idle') // idle | correct | wrong | timeout
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [lastGain, setLastGain] = useState(null)
  const [gameOver, setGameOver] = useState(false)
  const [overReason, setOverReason] = useState(null) // 'wrong' | 'timeout'

  // countdown for the current question
  useEffect(() => {
    if (status !== 'idle' || gameOver) return
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= TICK) {
          clearInterval(interval)
          setStatus('timeout')
          return 0
        }
        return t - TICK
      })
    }, TICK)
    return () => clearInterval(interval)
  }, [status, gameOver, question])

  // advance to the next question, or end the game on a wrong answer / timeout
  useEffect(() => {
    if (status === 'idle') return
    const timer = setTimeout(() => {
      if (status === 'wrong' || status === 'timeout') {
        setOverReason(status)
        setGameOver(true)
        return
      }
      setQuestion(generateQuestion(streak))
      setSelected(null)
      setStatus('idle')
      setTimeLeft(QUESTION_TIME)
      setLastGain(null)
    }, ADVANCE_DELAY)
    return () => clearTimeout(timer)
  }, [status])

  function choose(value) {
    if (status !== 'idle') return
    setSelected(value)
    const correct = value === question.answer

    if (correct) {
      const ratio = timeLeft / QUESTION_TIME
      const points = Math.round(MIN_POINTS + (MAX_POINTS - MIN_POINTS) * ratio)
      setScore((s) => s + points)
      setStreak((s) => s + 1)
      setLastGain(points)
    } else {
      setStreak(0)
    }

    setStatus(correct ? 'correct' : 'wrong')
  }

  function restart() {
    setQuestion(generateQuestion())
    setSelected(null)
    setStatus('idle')
    setTimeLeft(QUESTION_TIME)
    setScore(0)
    setStreak(0)
    setLastGain(null)
    setGameOver(false)
    setOverReason(null)
  }

  const timeRatio = timeLeft / QUESTION_TIME
  const timerLevel = timeRatio > 0.5 ? 'ok' : timeRatio > 0.2 ? 'warn' : 'danger'

  return (
    <div className="shell">
      <div className="curtain left" />
      <div className="curtain right" />
      <div className="spotlight-beam beam-a" />
      <div className="spotlight-beam beam-b" />

      <div className="marquee">
        <span className="bulb" />
        <h1 className="marquee-title">Math Cards</h1>
        <span className="bulb" />
      </div>

      <div className="scoreboard">
        <div className="score">
          {score}
          {lastGain != null && <span className="gain"> +{lastGain}</span>}
        </div>
        <div className="streak">Streak {streak}</div>
      </div>

      {gameOver ? (
        <div className="scene gameover">
          <div className="gameover-title">
            {overReason === 'timeout' ? "Time's Up!" : 'Game Over!'}
          </div>
          <div className="gameover-score">Final score: {score}</div>
          <button className="restart" onClick={restart}>
            Play again
          </button>
        </div>
      ) : (
        <div className="scene">
          <div className={`timer-track ${timerLevel}`}>
            <div className="timer-fill" style={{ width: `${timeRatio * 100}%` }} />
          </div>

          <div className="question">{question.prompt}</div>

          <div className="options">
            {question.options.map((value, i) => {
              const isSelected = selected === value
              const isAnswer = status !== 'idle' && value === question.answer
              const classes = ['option']
              if (isSelected && status === 'correct') classes.push('correct')
              if (isSelected && status === 'wrong') classes.push('wrong')
              if (!isSelected && isAnswer && status !== 'idle') classes.push('reveal')

              return (
                <button
                  key={value}
                  className={classes.join(' ')}
                  onClick={() => choose(value)}
                  disabled={status !== 'idle'}
                >
                  <span className="option-letter">{LETTERS[i]}</span>
                  {value}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
