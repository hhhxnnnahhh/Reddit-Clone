import { useState } from 'react'

const questions = [
  { prompt: 'Which HTML element represents a self-contained post?', choices: ['<aside>', '<article>', '<nav>'], correct: '<article>' },
  { prompt: 'Which CSS layout is designed for rows and columns together?', choices: ['Grid', 'Float', 'Inline'], correct: 'Grid' },
  { prompt: 'Which React hook stores a value that can update a component?', choices: ['useId', 'useState', 'useRef'], correct: 'useState' },
]

const buttonClass = 'rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-surface-hover'

export default function GamesPage() {
  const [answers, setAnswers] = useState([])
  const question = questions[answers.length]
  const score = answers.filter((answer, index) => answer === questions[index].correct).length

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Games</h1>
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">Web development quiz</h2>
        {question ? (
          <>
            <p className="text-xs text-muted">Question {answers.length + 1} of {questions.length}</p>
            <p>{question.prompt}</p>
            <div className="flex flex-wrap gap-2">
              {question.choices.map((choice) => (
                <button key={choice} type="button" className={buttonClass} onClick={() => setAnswers([...answers, choice])}>{choice}</button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p role="status">Score {score} out of {questions.length}</p>
            <button type="button" className={buttonClass} onClick={() => setAnswers([])}>Play again</button>
          </>
        )}
      </div>
    </section>
  )
}
