import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { CameraControls, ContactShadows, Loader } from '@react-three/drei';
import { Body, type Highlight } from './components/Body';
import { MuscleTree } from './components/MuscleTree';
import { HOME } from './components/useCameraFocus';
import { ExercisePanel } from './components/ExercisePanel';
import { ChallengePanel, type QuizQuestion } from './components/ChallengePanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { loadExercises, type Exercise } from './data/exercises';
import { MUSCLE_GROUPS } from './data/muscles';
import { GROUP_ORDER, type MuscleTarget, type TreeGroup } from './data/anatomy';
import { readUrl, urlFor } from './urlState';
import { SCENE_COLORS, useTheme } from './theme';
const cosmicLogo = `${import.meta.env.BASE_URL}cosmic-ai-logo.webp`;

const TARGET_Y = HOME.targetY;
type Vec3 = [number, number, number];
type Mode = 'home' | 'explore' | 'challenge' | 'about';
type QuizStatus = 'idle' | 'running' | 'finished';
type QuizReview = { question: QuizQuestion; answer: string | null };\ntype Difficulty = 'Easy' | 'Intermediate' | 'Hard';\ntype ChallengeQuestion = QuizQuestion & { difficulty: Difficulty };
const VIEWS: Record<'front' | 'back', Vec3> = {
  front: [0, TARGET_Y, HOME.distance],
  back: [0, TARGET_Y, -HOME.distance],
};

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [initialUrl] = useState(readUrl);
  const { theme, toggle: toggleTheme } = useTheme();
  const [mode, setMode] = useState<Mode>('home');
  const [selected, setSelected] = useState<MuscleTarget | null>(initialUrl.selected);
  const [hovered, setHovered] = useState<Required<MuscleTarget> | null>(null);
  const [treeHover, setTreeHover] = useState<MuscleTarget | null>(null);
  const [tree, setTree] = useState<TreeGroup[] | null>(null);
  const [modelFailed, setModelFailed] = useState(false);
  const shownTree = useMemo(
    () => tree ?? (modelFailed ? GROUP_ORDER.map((id) => ({ id, muscles: [] })) : null),
    [tree, modelFailed],
  );
  const [treeOpen, setTreeOpen] = useState(false);
  const [openExercise, setOpenExercise] = useState<Exercise | null>(null);
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<ChallengeQuestion[]>([]);\n  const [streak, setStreak] = useState(0);\n  const [bestStreak, setBestStreak] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(90);
  const [quizStatus, setQuizStatus] = useState<QuizStatus>('idle');
  const [reviewAnswers, setReviewAnswers] = useState<QuizReview[]>([]);
  const [showReview, setShowReview] = useState(false);
  const controls = useRef<CameraControls | null>(null);
  const pendingExercise = useRef(initialUrl.exerciseId);
  const exercisesRef = useRef<Exercise[] | null>(null);

  useEffect(() => {
    loadExercises().then((list) => {
      exercisesRef.current = list;
      setExercises(list);
      const id = pendingExercise.current;
      pendingExercise.current = null;
      if (id) setOpenExercise(list.find((e) => e.id === id) ?? null);
    }, (e: Error) => {
      pendingExercise.current = null;
      setError(e.message);
    });
  }, []);

  const urlSynced = useRef(false);
  useEffect(() => {
    if (pendingExercise.current) return;
    const url = urlFor({ selected, exerciseId: openExercise?.id ?? null });
    if (url !== window.location.pathname + window.location.search + window.location.hash) {
      window.history[urlSynced.current ? 'pushState' : 'replaceState'](null, '', url);
    }
    urlSynced.current = true;
  }, [selected, openExercise]);

  useEffect(() => {
    const onPop = () => {
      const { selected: s, exerciseId } = readUrl();
      setSelected(s);
      setOpenExercise(exerciseId ? exercisesRef.current?.find((e) => e.id === exerciseId) ?? null : null);
      setTreeOpen(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const currentQuestion = quizQuestions[questionIndex] ?? null;

  useEffect(() => {
    if (quizStatus !== 'running') return;
    if (secondsLeft <= 0) {
      if (currentQuestion) {
        setReviewAnswers((items) => [...items, { question: currentQuestion, answer }]);
        setSelected(currentQuestion.target);
      }
      setQuizStatus('finished');
      return;
    }
    const timer = window.setTimeout(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [quizStatus, secondsLeft, answer, currentQuestion]);

  const initControls = useCallback((c: CameraControls | null) => {
    if (c && !controls.current) c.setLookAt(...VIEWS.front, 0, TARGET_Y, 0, false);
    controls.current = c;
  }, []);

  const highlight = useMemo<Highlight>(() => {
    if (!openExercise) return {};
    const h: Highlight = {};
    for (const m of openExercise.secondaryMuscles) h[m] = 'secondary';
    for (const m of openExercise.primaryMuscles) h[m] = 'primary';
    return h;
  }, [openExercise]);

  const selectMuscle = (target: MuscleTarget | null) => {
    setSelected(target);
    setOpenExercise(null);
    setTreeOpen(false);
  };

  const startChallenge = () => {
    const pool = (tree ?? []).flatMap((group) =>
      group.muscles.map((muscle) => ({ group: group.id, label: muscle.label })),
    );
    const unique = [...new Map(pool.map((item) => [item.label, item])).values()];
    if (unique.length < 4) return;

    // Every question is sourced from a real selectable label in the loaded 3D model.
    const commonNames = /^(biceps brachii|triceps brachii|deltoid|pectoralis major|trapezius|latissimus dorsi|rectus abdominis|gluteus maximus|gastrocnemius|soleus|tibialis anterior|rectus femoris)$/i;
    const easyPool = unique.filter((item) => commonNames.test(item.label.trim()));
    const mediumPool = unique.filter((item) => !commonNames.test(item.label.trim()));
    const pick = (source: typeof unique, count: number, fallback: typeof unique) =>
      shuffled(source.length >= count ? source : [...source, ...fallback.filter((x) => !source.some((s) => s.label === x.label))]).slice(0, count);

    const easy = pick(easyPool, 3, unique);
    const used = new Set(easy.map((x) => x.label));
    const intermediate = pick(mediumPool.filter((x) => !used.has(x.label)), 3, unique.filter((x) => !used.has(x.label)));
    intermediate.forEach((x) => used.add(x.label));
    const hard = pick(unique.filter((x) => !used.has(x.label)), 4, unique.filter((x) => !used.has(x.label)));
    const tiers = [...easy.map((target) => ({ target, difficulty: 'Easy' as const })),
      ...intermediate.map((target) => ({ target, difficulty: 'Intermediate' as const })),
      ...hard.map((target) => ({ target, difficulty: 'Hard' as const }))];

    const questions: ChallengeQuestion[] = tiers.map(({ target, difficulty }) => {
      const sameGroup = unique.filter((item) => item.group === target.group && item.label !== target.label);
      const otherMuscles = unique.filter((item) => item.label !== target.label && item.group !== target.group);
      const distractors = shuffled(difficulty === 'Hard' && sameGroup.length >= 3 ? sameGroup :
        difficulty === 'Easy' ? otherMuscles : [...sameGroup, ...otherMuscles]).slice(0, 3).map((item) => item.label);
      return { target, difficulty, options: shuffled([target.label, ...distractors]) };
    }).filter((question) => question.options.length === 4);

    if (questions.length < 4) return;
    setQuizQuestions(questions);
    setQuestionIndex(0);
    setAnswer(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setReviewAnswers([]);
    setShowReview(false);
    setSecondsLeft(120);
    setSelected(questions[0].target);
    setOpenExercise(null);
    setQuizStatus('running');
    setMode('challenge');
  };

  const chooseAnswer = (choice: string) => {
    if (quizStatus !== 'running' || answer !== null) return;
    setAnswer(choice);
    const question = quizQuestions[questionIndex];
    if (question) setSelected(question.target);
    if (choice === question?.target.label) {\n      setScore((value) => value + (question.difficulty === 'Easy' ? 5 : question.difficulty === 'Intermediate' ? 10 : 15));\n      const nextStreak = streak + 1;\n      setStreak(nextStreak);\n      setBestStreak((best) => Math.max(best, nextStreak));\n    } else {\n      setStreak(0);\n    }
  };

  const nextQuestion = () => {
    if (currentQuestion) setReviewAnswers((items) => [...items, { question: currentQuestion, answer }]);
    if (questionIndex >= quizQuestions.length - 1) {
      setQuizStatus('finished');
      return;
    }
    const next = questionIndex + 1;
    setQuestionIndex(next);
    setAnswer(null);
    setSelected(quizQuestions[next].target);
  };

  const goTo = (view: keyof typeof VIEWS) => {
    const [x, y, z] = VIEWS[view];
    controls.current?.setLookAt(x, y, z, 0, TARGET_Y, 0, true);
  };

  return (
    <div className="app">
      <header className="brandbar">
        <div className="brand-lockup">
          <img className="brand-logo" src={cosmicLogo} alt="Cosmic AI original logo" />
          <div className="brand-copy">
            <span className="brand-name">COSMIC ANATOMY</span>
            <span className="brand-tagline">See Every Fiber. Master Every Move.</span>
          </div>
        </div>
        <nav className="mode-nav" aria-label="Main navigation">
          <button className={mode === 'home' ? 'mode-tab active' : 'mode-tab'} onClick={() => setMode('home')}>Home</button>
          <button className={mode === 'explore' ? 'mode-tab active' : 'mode-tab'} onClick={() => setMode('explore')}>Muscle Explorer</button>
          <button className={mode === 'challenge' ? 'mode-tab active' : 'mode-tab'} onClick={() => setMode('challenge')}>Muscle Challenge</button>
          <button className={mode === 'about' ? 'mode-tab active' : 'mode-tab'} onClick={() => setMode('about')}>About</button>
        </nav>
      </header>

      {mode === 'home' ? (
        <main className="landing-page">
          <section className="hero">
            <div className="hero-copy">
              <span className="hero-kicker">INTERACTIVE 3D ANATOMY LEARNING</span>
              <h1>Explore Human Anatomy. <em>Understand Muscles.</em> Master Movement.</h1>
              <p>Interactive 3D muscular exploration, targeted exercise guides, and real-time muscle identification challenges for DPT, rehab, and anatomy learners.</p>
              <div className="hero-actions">
                <button className="primary-action" onClick={() => setMode('explore')}>Explore Muscle Anatomy</button>
                <button className="secondary-action" onClick={() => setMode('challenge')}>Start Muscle Challenge</button>
              </div>
            </div>
            <div className="hero-visual">
              <img src={cosmicLogo} alt="Cosmic AI logo" />
              <span>See Every Fiber. Master Every Move.</span>
            </div>
          </section>
          <section className="home-about">
            <span className="hero-kicker">ABOUT COSMIC ANATOMY</span>
            <h2>Learn anatomy through structure, movement and practice.</h2>
            <p>Cosmic Anatomy is an interactive 3D musculoskeletal learning platform built to connect anatomical structure, movement mechanics, and exercise guidance in one clean workspace.</p>
            <button className="link-action" onClick={() => setMode('about')}>Discover the platform →</button>
          </section>
          <footer className="site-footer">© Cosmic Anatomy — Built by Hafiz Muhammed Anas (Cosmic AI)</footer>
        </main>
      ) : mode === 'about' ? (
        <main className="about-page">
          <span className="hero-kicker">ABOUT THE PLATFORM</span>
          <h1>Cosmic Anatomy</h1>
          <p>Cosmic Anatomy is an interactive 3D musculoskeletal learning platform built to connect anatomical structure, movement mechanics, and exercise guidance in one clean workspace.</p>
          <div className="about-actions">
            <button className="primary-action" onClick={() => setMode('explore')}>Open Muscle Explorer</button>
            <button className="secondary-action" onClick={() => setMode('challenge')}>Try Muscle Challenge</button>
          </div>
          <footer className="site-footer">© Cosmic Anatomy — Built by Hafiz Muhammed Anas (Cosmic AI)</footer>
        </main>
      ) : (
      <main className={selected ? 'workspace has-selection' : 'workspace'}>
        {mode === 'explore' && (
          <MuscleTree
            tree={shownTree}
            selected={selected}
            open={treeOpen}
            onSelect={selectMuscle}
            onHover={setTreeHover}
            onClose={() => setTreeOpen(false)}
          />
        )}
        <section className="viewport" aria-label="Interactive 3D anatomy model">
          <ErrorBoundary fallback={(e) => <ViewportError error={e} />} onError={() => setModelFailed(true)}>
            <Canvas camera={{ position: VIEWS.front, fov: 35 }} dpr={[1, 2]}>
              <color attach="background" args={[SCENE_COLORS[theme].background]} />
              <ambientLight intensity={0.4} />
              <directionalLight position={[2, 4, 3]} intensity={1.4} />
              <directionalLight position={[-2, 2, -3]} intensity={0.6} />
              <hemisphereLight args={['#ffffff', SCENE_COLORS[theme].ground, 0.6]} />
              <Suspense fallback={null}>
                <Body
                  selected={selected}
                  highlight={highlight}
                  externalHover={mode === 'explore' ? treeHover : null}
                  allowHoverHighlight={mode === 'explore'}
                  onSelect={mode === 'explore' ? selectMuscle : () => undefined}
                  onHover={setHovered}
                  onTree={setTree}
                />
              </Suspense>
              <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={3} blur={2.5} />
              <CameraControls
                ref={initControls}
                makeDefault
                minDistance={0.4}
                maxDistance={5}
                minPolarAngle={0.2}
                maxPolarAngle={Math.PI / 2 + 0.2}
              />
            </Canvas>
          </ErrorBoundary>

          <div className="view-buttons">
            {mode === 'explore' && <button className="tree-open" onClick={() => setTreeOpen(true)}>☰ Muscles</button>}
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>
            {!modelFailed && (
              <>
                <button onClick={() => goTo('front')}>Front</button>
                <button onClick={() => goTo('back')}>Back</button>
              </>
            )}
          </div>
          {hovered && mode === 'explore' && (
            <div className="hover-label">
              <strong>{MUSCLE_GROUPS[hovered.group].name}</strong> · {hovered.label}
            </div>
          )}
          {mode === 'challenge' && quizStatus === 'running' && (
            <div className="challenge-hint">Identify the highlighted muscle</div>
          )}
          <Loader />
          <a className="credit" href="https://www.z-anatomy.com/" target="_blank" rel="noreferrer">
            3D model: Z-Anatomy, CC BY-SA 4.0
          </a>
        </section>

        {mode === 'explore' ? (
          <ExercisePanel
            muscle={selected?.group ?? null}
            muscleLabel={selected?.label ?? null}
            exercises={exercises}
            error={error}
            openExercise={openExercise}
            onSelectMuscle={(id) => selectMuscle(id && { group: id })}
            onOpenExercise={setOpenExercise}
          />
        ) : (
          <ChallengePanel
            status={quizStatus}
            question={currentQuestion}
            questionNumber={questionIndex + 1}
            totalQuestions={quizQuestions.length || 10}
            secondsLeft={secondsLeft}
            score={score}
            answer={answer}
            onStart={startChallenge}
            onChoose={chooseAnswer}
            onNext={nextQuestion}
            onExplore={() => setMode('explore')}
            canStart={tree !== null && tree.reduce((count, group) => count + group.muscles.length, 0) >= 4}
            reviewAnswers={reviewAnswers}
            showReview={showReview}
            onReview={() => setShowReview((value) => !value)}
          />
        )}
      </main>
      )}
    </div>
  );
}

function ViewportError({ error }: { error: Error }) {
  const noWebGl = /webgl|context/i.test(error.message);
  return (
    <div className="viewport-error" role="alert">
      <h2>{noWebGl ? 'This device can\'t show the 3D body' : 'The 3D body failed to load'}</h2>
      <p className="muted">
        {noWebGl
          ? 'Your browser or device has WebGL turned off or unsupported.'
          : 'Check your connection and reload the page.'}{' '}
        You can still pick muscles from the muscle list and browse every exercise.
      </p>
      {!noWebGl && <button className="icon-btn" onClick={() => window.location.reload()}>Reload</button>}
    </div>
  );
}
