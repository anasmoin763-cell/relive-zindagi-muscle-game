import { MUSCLE_GROUPS } from '../data/muscles';
import type { MuscleGroupId } from '../data/muscles';

export interface QuizQuestion { target: { group: MuscleGroupId; label: string }; options: string[] }
export interface QuizReview { question: QuizQuestion; answer: string | null }
interface Props {
  status: 'idle' | 'running' | 'finished';
  question: QuizQuestion | null;
  questionNumber: number;
  totalQuestions: number;
  secondsLeft: number;
  score: number;
  difficulty: 'Easy' | 'Intermediate' | 'Hard';
  streak: number;
  bestStreak: number;
  answer: string | null;
  canStart: boolean;
  reviewAnswers: QuizReview[];
  showReview: boolean;
  onStart: () => void;
  onChoose: (choice: string) => void;
  onNext: () => void;
  onExplore: () => void;
  onReview: () => void;
}

export function ChallengePanel(p: Props) {
  const { status, question, questionNumber, totalQuestions, secondsLeft, score, difficulty, streak, bestStreak, answer, canStart, reviewAnswers, showReview, onStart, onChoose, onNext, onExplore, onReview } = p;
  const correct = question?.target.label ?? '';
  const group = question ? MUSCLE_GROUPS[question.target.group] : null;
  const progress = totalQuestions ? Math.min(100, (questionNumber / totalQuestions) * 100) : 0;

  if (status === 'idle') return (
    <aside className="panel challenge-panel">
      <div className="challenge-eyebrow">COSMIC ANATOMY · MUSCLE LEARNING</div>
      <h1>Muscle Challenge</h1>
      <p className="muted">Put your anatomy knowledge to the test. Identify each muscle using the interactive 3D model.</p>
      <div className="challenge-stats"><div><strong>10</strong><span>Questions</span></div><div><strong>120 sec</strong><span>Time limit</span></div><div><strong>105</strong><span>Max points</span></div></div><div className="challenge-tiers"><span>LEVEL 1 · EASY</span><span>LEVEL 2 · INTERMEDIATE</span><span>LEVEL 3 · HARD</span></div><p className="challenge-note">Every level gets tougher. Hard questions use closer anatomical distractors and award more points.</p>
      <div className="challenge-instructions"><h2>How to play</h2><ol><li>Study the 3D body and identify the muscle being asked about.</li><li>Choose its correct anatomical name.</li><li>After you answer, the correct muscle will be highlighted for learning.</li></ol></div>
      <button className="primary-action" onClick={onStart} disabled={!canStart}>{canStart ? 'Start challenge →' : 'Loading muscle data…'}</button>
      {!canStart && <p className="challenge-note" role="status">The 3D muscle list is still loading. The challenge will become available when its selectable muscle targets are ready.</p>}
      <button className="secondary-action" onClick={onExplore}>Back to Explore Anatomy</button>
      <p className="challenge-note">Questions use individual muscle structures available in this 3D model.</p>
    </aside>
  );

  if (status === 'finished' && showReview) return (
    <aside className="panel challenge-panel">
      <div className="challenge-eyebrow">YOUR ANSWER REVIEW</div>
      <h1>Review answers</h1>
      <p className="muted">Check the correct anatomical names and revisit any questions you missed.</p>
      <div className="review-list">
        {reviewAnswers.map((item, index) => {
          const name = item.question.target.label;
          const details = MUSCLE_GROUPS[item.question.target.group];
          const isCorrect = item.answer === name;
          return <article className="review-item" key={index}>
            <div className="review-heading"><strong>Question {index + 1}</strong><span className={isCorrect ? 'review-result good' : 'review-result needs-work'}>{isCorrect ? 'Correct · 10 pts' : 'Incorrect · 0 pts'}</span></div>
            <p><b>Correct answer:</b> {name}</p>
            <p><b>Your answer:</b> {item.answer ?? 'Not answered (time expired)'}</p>
            <p className="muted">{details.name} · {details.anatomy}</p>
            <p className="muted">{details.description}</p>
          </article>;
        })}
      </div>
      <button className="secondary-action" onClick={onReview}>Back to result</button>
      <button className="primary-action" onClick={onStart}>Play again ↻</button>
    </aside>
  );

  if (status === 'finished') return (
    <aside className="panel challenge-panel">
      <div className="challenge-eyebrow">CHALLENGE COMPLETE</div>
      <h1>Your result</h1>
      <div className="score-ring"><strong>{score}</strong><span>/ 105</span></div><div className="result-streak">Best streak: <strong>{bestStreak} correct in a row</strong></div>
      <p className="result-title">{score >= 80 ? 'Excellent anatomy knowledge.' : score >= 50 ? 'Good effort. Keep practising.' : 'Keep learning. You can improve.'}</p>
      <p className="muted">You earned {score} out of 105 points. Easy answers earn 5 points, Intermediate 10, and Hard 15.</p>
      <button className="primary-action" onClick={onReview}>Review answers ({reviewAnswers.length})</button>
      <button className="secondary-action" onClick={onStart}>Play again ↻</button>
      <button className="secondary-action" onClick={onExplore}>Explore all muscles and exercises</button>
    </aside>
  );

  return (
    <aside className="panel challenge-panel">
      <div className="challenge-topline"><div className="challenge-eyebrow">MUSCLE CHALLENGE</div><div className={secondsLeft <= 15 ? 'timer urgent' : 'timer'}>◷ {secondsLeft}s</div></div>
      <div className="progress-meta"><span>QUESTION {questionNumber} OF {totalQuestions}</span><strong>{score} PTS</strong></div><div className="challenge-level-row"><span className={`level-chip ${difficulty.toLowerCase()}`}>LEVEL {difficulty === "Easy" ? 1 : difficulty === "Intermediate" ? 2 : 3} · {difficulty.toUpperCase()}</span><span className="streak-chip">🔥 {streak} streak</span></div>
      <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
      <h1>Which muscle is shown?</h1>
      <p className="muted">Identify the muscle on the 3D model, then select the correct anatomical name below.</p>
      <div className="answer-list">
        {question?.options.map((option, index) => {
          const isCorrect = option === correct;
          const isChosen = answer === option;
          const stateClass = answer === null ? '' : isCorrect ? ' correct' : isChosen ? ' incorrect' : ' dimmed';
          return <button key={option} className={`answer-option${stateClass}`} onClick={() => onChoose(option)} disabled={answer !== null}>
            <span className="answer-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>
            {answer !== null && isCorrect && <span className="answer-mark">✓</span>}
            {answer !== null && isChosen && !isCorrect && <span className="answer-mark">×</span>}
          </button>;
        })}
      </div>
      {answer !== null && group && <div className={answer === correct ? 'answer-feedback correct' : 'answer-feedback incorrect'}>
        <strong>{answer === correct ? 'Correct answer' : 'Not quite — correct answer:'} {correct}</strong>
        <p><b>{group.name}</b> · {group.anatomy}</p><p>{group.description}</p>
      </div>}
      {answer !== null && <button className="primary-action" onClick={onNext}>{questionNumber >= totalQuestions ? 'View result' : 'Next question'} →</button>}
      <p className="challenge-note">The 3D target stays highlighted. The muscle-name list is hidden during the challenge to keep it fair.</p>
    </aside>
  );
}
