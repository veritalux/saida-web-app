import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  CircleDollarSign,
  Coffee,
  Landmark,
  MoonStar,
  PiggyBank,
  ReceiptText,
  Sparkles,
  SunMedium,
  Target,
  TrendingUp,
  Wallet,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react'
import './App.css'

type ThemeName = 'dark' | 'light' | 'sepia'
type AppView = 'dashboard' | 'challenges'
type ChallengeCategory = 'habit' | 'trend' | 'purchase'

type MoneyPlan = {
  weeklyIncome: number
  taxRate: number
  weeklyInvesting: number
  weeklyBudget: number
  spentSoFar: number
}

type CheckIn = {
  id: string
  amount: number
  note: string
  createdAt: string
}

type Challenge = {
  id: string
  templateId: ChallengeTemplate['id']
  category: ChallengeCategory
  title: string
  description: string
  destination: string
  goal: number
  saved: number
  durationDays: number
  incrementAmount: number
  createdAt: string
  whyNow?: string
  focusLabel: string
  checkIns: CheckIn[]
}

type ChallengeTemplate = {
  id: 'latte-flip' | 'inflation-buffer' | 'purchase-pocket'
  category: ChallengeCategory
  title: string
  kicker: string
  description: string
  whyNow: string
  accentLabel: string
  icon: LucideIcon
  defaultGoal: number
  defaultDuration: number
  defaultIncrement: number
  defaultDestination: string
  fields: Array<{
    id: string
    label: string
    placeholder: string
    helper: string
  }>
}

const storageKeys = {
  theme: 'bread-and-butter-theme',
  moneyPlan: 'bread-and-butter-money-plan',
  challenges: 'bread-and-butter-challenges',
} as const

const themeOptions: Array<{
  id: ThemeName
  label: string
  icon: LucideIcon
}> = [
  { id: 'dark', label: 'Dark', icon: MoonStar },
  { id: 'light', label: 'Light', icon: SunMedium },
  { id: 'sepia', label: 'Sepia', icon: BookOpenText },
]

const defaultMoneyPlan: MoneyPlan = {
  weeklyIncome: 1450,
  taxRate: 22,
  weeklyInvesting: 175,
  weeklyBudget: 650,
  spentSoFar: 292,
}

const challengeTemplates: ChallengeTemplate[] = [
  {
    id: 'latte-flip',
    category: 'habit',
    title: 'Latte Flip',
    kicker: 'Habit reset',
    description:
      'Turn a repeat spend into a repeat transfer so small skips actually stack.',
    whyNow:
      'Best when you have no active challenges yet: start with one familiar habit and make the win visible immediately.',
    accentLabel: 'Coffee-to-investing',
    icon: Coffee,
    defaultGoal: 60,
    defaultDuration: 30,
    defaultIncrement: 6,
    defaultDestination: 'Brokerage account',
    fields: [
      {
        id: 'habit',
        label: 'What will you cut back on?',
        placeholder: 'Coffee shop runs, delivery fees, vending snacks',
        helper: 'Name the exact habit you want to catch in the moment.',
      },
      {
        id: 'motivation',
        label: 'What makes this worth it?',
        placeholder: 'I want my spare cash to compound instead of disappearing',
        helper: 'This shows up inside the tracker as your reminder.',
      },
    ],
  },
  {
    id: 'inflation-buffer',
    category: 'trend',
    title: 'Inflation Buffer',
    kicker: 'Trending now',
    description:
      'Build a short-term cushion for an everyday cost category while household budgets stay tight.',
    whyNow:
      'As of April 15, 2026, the latest official U.S. releases show a 4.0% personal saving rate for February 2026 and food-at-home prices up 1.9% year over year in March 2026.',
    accentLabel: 'Current savings trend',
    icon: Wheat,
    defaultGoal: 150,
    defaultDuration: 21,
    defaultIncrement: 15,
    defaultDestination: 'High-yield savings',
    fields: [
      {
        id: 'focus',
        label: 'Which cost are you protecting first?',
        placeholder: 'Groceries, gas, school lunches, utilities',
        helper: 'Pick one pressure point so the challenge stays concrete.',
      },
      {
        id: 'tradeoff',
        label: 'What behavior will fund the buffer?',
        placeholder: 'Skip one takeout meal, reduce rideshares, meal prep lunches',
        helper: 'Every aligned action will log against this tradeoff.',
      },
    ],
  },
  {
    id: 'purchase-pocket',
    category: 'purchase',
    title: 'Purchase Pocket',
    kicker: 'Short-term goal',
    description:
      'Create a focused savings pocket for a specific purchase, idea, or near-term plan.',
    whyNow:
      'Use this when a goal is motivating on its own and you want each small choice to clearly move you closer to buying it.',
    accentLabel: 'Save for something specific',
    icon: PiggyBank,
    defaultGoal: 250,
    defaultDuration: 45,
    defaultIncrement: 25,
    defaultDestination: 'Sinking fund',
    fields: [
      {
        id: 'purchaseName',
        label: 'What are you saving for?',
        placeholder: 'Weekend trip, air fryer, class fee, birthday gift',
        helper: 'Make the goal feel real by naming the exact purchase.',
      },
      {
        id: 'reason',
        label: 'Why does this matter right now?',
        placeholder: 'I want to buy it without swiping a credit card',
        helper: 'This becomes the anchor line in the tracker popup.',
      },
    ],
  },
]

const templateById = Object.fromEntries(
  challengeTemplates.map((template) => [template.id, template]),
) as Record<ChallengeTemplate['id'], ChallengeTemplate>

function App() {
  const [theme, setTheme] = useState<ThemeName>(() =>
    readStoredValue(storageKeys.theme, 'dark'),
  )
  const [view, setView] = useState<AppView>('dashboard')
  const [moneyPlan, setMoneyPlan] = useState<MoneyPlan>(() =>
    readStoredValue(storageKeys.moneyPlan, defaultMoneyPlan),
  )
  const [challenges, setChallenges] = useState<Challenge[]>(() =>
    readStoredValue(storageKeys.challenges, []),
  )
  const [isMoneyModalOpen, setIsMoneyModalOpen] = useState(false)
  const [moneyDraft, setMoneyDraft] = useState(() =>
    planToDraft(readStoredValue(storageKeys.moneyPlan, defaultMoneyPlan)),
  )
  const [isLauncherOpen, setIsLauncherOpen] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<ChallengeTemplate['id'] | null>(null)
  const [setupValues, setSetupValues] = useState<Record<string, string>>({})
  const [trackerChallengeId, setTrackerChallengeId] = useState<string | null>(null)
  const [logAmount, setLogAmount] = useState('')
  const [logNote, setLogNote] = useState('')

  const selectedTemplate = selectedTemplateId
    ? templateById[selectedTemplateId]
    : null
  const trackerChallenge =
    trackerChallengeId === null
      ? null
      : challenges.find((challenge) => challenge.id === trackerChallengeId) ?? null
  const suggestedTemplates = getSuggestedTemplates(challenges)

  const completedChallenges = challenges.filter((challenge) =>
    isChallengeComplete(challenge),
  )
  const activeChallenges = challenges.filter(
    (challenge) => !isChallengeComplete(challenge),
  )
  const totalSaved = challenges.reduce((sum, challenge) => sum + challenge.saved, 0)
  const thisWeekRedirected = challenges.reduce(
    (sum, challenge) =>
      sum +
      challenge.checkIns
        .filter((checkIn) => isInLastSevenDays(checkIn.createdAt))
        .reduce((entrySum, checkIn) => entrySum + checkIn.amount, 0),
    0,
  )

  const taxesThisWeek = moneyPlan.weeklyIncome * (moneyPlan.taxRate / 100)
  const realWeeklyIncome =
    moneyPlan.weeklyIncome - taxesThisWeek - moneyPlan.weeklyInvesting
  const budgetLeft = moneyPlan.weeklyBudget - moneyPlan.spentSoFar

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(storageKeys.theme, JSON.stringify(theme))
    document.title = 'Bread & Butter'
  }, [theme])

  useEffect(() => {
    window.localStorage.setItem(storageKeys.moneyPlan, JSON.stringify(moneyPlan))
  }, [moneyPlan])

  useEffect(() => {
    window.localStorage.setItem(storageKeys.challenges, JSON.stringify(challenges))
  }, [challenges])

  function openLauncher(templateId?: ChallengeTemplate['id']) {
    if (templateId) {
      selectTemplate(templateId)
    } else {
      setSelectedTemplateId(null)
      setSetupValues({})
    }
    setIsLauncherOpen(true)
  }

  function closeLauncher() {
    setIsLauncherOpen(false)
    setSelectedTemplateId(null)
    setSetupValues({})
  }

  function selectTemplate(templateId: ChallengeTemplate['id']) {
    const template = templateById[templateId]
    setSelectedTemplateId(templateId)
    setSetupValues(createDefaultSetupValues(template))
  }

  function openTracker(challengeId: string) {
    const challenge = challenges.find((item) => item.id === challengeId)
    if (!challenge) return
    setView('challenges')
    setTrackerChallengeId(challengeId)
    setLogAmount(String(challenge.incrementAmount))
    setLogNote(defaultCheckInNote(challenge))
  }

  function closeTracker() {
    setTrackerChallengeId(null)
    setLogAmount('')
    setLogNote('')
  }

  function handleMoneyPlanSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMoneyPlan({
      weeklyIncome: parseMoneyInput(moneyDraft.weeklyIncome, defaultMoneyPlan.weeklyIncome),
      taxRate: Math.min(
        parseMoneyInput(moneyDraft.taxRate, defaultMoneyPlan.taxRate),
        100,
      ),
      weeklyInvesting: parseMoneyInput(
        moneyDraft.weeklyInvesting,
        defaultMoneyPlan.weeklyInvesting,
      ),
      weeklyBudget: parseMoneyInput(moneyDraft.weeklyBudget, defaultMoneyPlan.weeklyBudget),
      spentSoFar: parseMoneyInput(moneyDraft.spentSoFar, defaultMoneyPlan.spentSoFar),
    })
    setIsMoneyModalOpen(false)
  }

  function handleCreateChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedTemplate) return

    const newChallenge = buildChallengeFromTemplate(selectedTemplate, setupValues)
    setChallenges((currentChallenges) => [newChallenge, ...currentChallenges])
    closeLauncher()
    setView('challenges')
    setTrackerChallengeId(newChallenge.id)
    setLogAmount(String(newChallenge.incrementAmount))
    setLogNote(defaultCheckInNote(newChallenge))
  }

  function handleLogProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trackerChallenge) return

    const amount = parseMoneyInput(logAmount, trackerChallenge.incrementAmount)
    if (amount <= 0) return

    const nextCheckIn: CheckIn = {
      id: createId(),
      amount,
      note: logNote.trim() || defaultCheckInNote(trackerChallenge),
      createdAt: new Date().toISOString(),
    }

    setChallenges((currentChallenges) =>
      currentChallenges.map((challenge) => {
        if (challenge.id !== trackerChallenge.id) return challenge
        return {
          ...challenge,
          saved: Math.min(challenge.goal, challenge.saved + amount),
          checkIns: [nextCheckIn, ...challenge.checkIns],
        }
      }),
    )
    setLogAmount(String(trackerChallenge.incrementAmount))
    setLogNote(defaultCheckInNote(trackerChallenge))
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <header className="top-frame">
        <section className="money-strip panel">
          <div className="money-strip__intro">
            <p className="eyebrow">Bread & Butter</p>
            <h1>Short-term discipline for longer-term financial calm.</h1>
            <p className="lede">
              Turn small tradeoffs into investing momentum and near-term purchase
              wins without losing sight of your weekly spending reality.
            </p>
          </div>

          <div className="money-strip__cards">
            <MoneyCard
              icon={CircleDollarSign}
              label="Weekly income"
              value={formatCurrency(moneyPlan.weeklyIncome)}
              detail="Starting point"
            />
            <MoneyCard
              icon={ReceiptText}
              label="Tax rate"
              value={`${moneyPlan.taxRate}%`}
              detail={`${formatCurrency(taxesThisWeek)} set aside`}
            />
            <MoneyCard
              icon={Landmark}
              label="Invest this week"
              value={formatCurrency(moneyPlan.weeklyInvesting)}
              detail="Pay yourself first"
            />
            <MoneyCard
              icon={Wallet}
              label="Real weekly income"
              value={formatCurrency(realWeeklyIncome)}
              detail="Income minus tax and investing"
              featured
            />
            <MoneyCard
              icon={PiggyBank}
              label="Weekly budget"
              value={formatCurrency(moneyPlan.weeklyBudget)}
              detail={`${formatCurrency(budgetLeft)} left`}
            />
            <MoneyCard
              icon={TrendingUp}
              label="Spent so far"
              value={formatCurrency(moneyPlan.spentSoFar)}
              detail="Week-to-date"
            />
          </div>

          <div className="money-strip__footer">
            <div>
              <span className="footer-label">Formula</span>
              <p>
                {formatCurrency(moneyPlan.weeklyIncome)} - {formatCurrency(taxesThisWeek)} -{' '}
                {formatCurrency(moneyPlan.weeklyInvesting)} ={' '}
                <strong>{formatCurrency(realWeeklyIncome)}</strong>
              </p>
            </div>
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setMoneyDraft(planToDraft(moneyPlan))
                setIsMoneyModalOpen(true)
              }}
            >
              Edit weekly numbers
            </button>
          </div>
        </section>

        <nav className="nav-bar panel">
          <div className="brand-lockup">
            <span className="brand-mark">B&B</span>
            <div>
              <p className="eyebrow">Personal finance accountability</p>
              <strong>Bread & Butter</strong>
            </div>
          </div>

          <div className="nav-actions">
            <div className="view-toggle" role="tablist" aria-label="App sections">
              <button
                type="button"
                className={view === 'dashboard' ? 'active' : ''}
                onClick={() => setView('dashboard')}
              >
                Dashboard
              </button>
              <button
                type="button"
                className={view === 'challenges' ? 'active' : ''}
                onClick={() => setView('challenges')}
              >
                Challenges
              </button>
            </div>

            <div className="theme-toggle" role="group" aria-label="Theme switcher">
              {themeOptions.map((option) => {
                const Icon = option.icon
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={theme === option.id ? 'active' : ''}
                    onClick={() => setTheme(option.id)}
                    aria-pressed={theme === option.id}
                  >
                    <Icon size={16} />
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>
        </nav>
      </header>

      <main className="content">
        {view === 'dashboard' ? (
          <>
            <section className="hero panel">
              <div className="hero__copy">
                <p className="eyebrow">Micro goals, visible wins</p>
                <h2>Redirect the money you almost spent.</h2>
                <p className="lede">
                  Start with two challenge suggestions that fit your current mix,
                  then land in a tracker popup that keeps the goal alive every time
                  you report an aligned action.
                </p>

                <div className="hero__actions">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => openLauncher()}
                  >
                    Start a challenge
                    <ArrowRight size={18} />
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => setView('challenges')}
                  >
                    View challenge board
                  </button>
                </div>
              </div>

              <div className="hero__insight">
                <div className="mini-stat">
                  <span>Saved so far</span>
                  <strong>{formatCurrency(totalSaved)}</strong>
                </div>
                <div className="mini-stat">
                  <span>This week</span>
                  <strong>{formatCurrency(thisWeekRedirected)}</strong>
                </div>
                <div className="mini-stat">
                  <span>Active challenges</span>
                  <strong>{activeChallenges.length}</strong>
                </div>
                <div className="hero-callout">
                  <Sparkles size={18} />
                  <p>
                    Each completed check-in fills the tracker bar and logs the
                    redirected amount immediately.
                  </p>
                </div>
              </div>
            </section>

            <section className="stats-grid">
              <StatCard
                icon={Target}
                label="Active goals"
                value={String(activeChallenges.length)}
                detail="Open trackers with live progress"
              />
              <StatCard
                icon={CheckCircle2}
                label="Completed goals"
                value={String(completedChallenges.length)}
                detail="Goals that hit 100%"
              />
              <StatCard
                icon={CircleDollarSign}
                label="Total redirected"
                value={formatCurrency(totalSaved)}
                detail="Across all challenges"
              />
              <StatCard
                icon={Wallet}
                label="Budget left"
                value={formatCurrency(budgetLeft)}
                detail="Weekly budget minus spent so far"
              />
            </section>

            <section className="two-column">
              <div className="panel section-panel">
                <div className="section-header">
                  <div>
                    <p className="eyebrow">Suggested next</p>
                    <h3>Two challenge ideas based on what is already active</h3>
                  </div>
                </div>

                <div className="suggestion-grid">
                  {suggestedTemplates.map((template) => {
                    const Icon = template.icon
                    return (
                      <article key={template.id} className="suggestion-card">
                        <div className="suggestion-card__icon">
                          <Icon size={20} />
                        </div>
                        <div className="suggestion-card__body">
                          <div className="card-topline">
                            <span>{template.kicker}</span>
                            <span>{template.accentLabel}</span>
                          </div>
                          <h4>{template.title}</h4>
                          <p>{template.description}</p>
                          <small>{template.whyNow}</small>
                        </div>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => openLauncher(template.id)}
                        >
                          Use this setup
                        </button>
                      </article>
                    )
                  })}
                </div>
              </div>

              <div className="panel section-panel">
                <div className="section-header">
                  <div>
                    <p className="eyebrow">Challenge board</p>
                    <h3>Current snapshot</h3>
                  </div>
                </div>

                {challenges.length === 0 ? (
                  <div className="empty-state compact">
                    <p>
                      No challenges yet. Start with a habit flip or a specific
                      purchase fund and Bread & Butter will route you straight into
                      the tracker.
                    </p>
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => openLauncher()}
                    >
                      Create your first challenge
                    </button>
                  </div>
                ) : (
                  <div className="challenge-list compact">
                    {challenges.slice(0, 3).map((challenge) => (
                      <ChallengeCard
                        key={challenge.id}
                        challenge={challenge}
                        onOpen={() => openTracker(challenge.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        ) : (
          <section className="panel section-panel">
            <div className="section-header">
              <div>
                <p className="eyebrow">Challenges</p>
                <h2>Your active challenge trackers</h2>
                <p className="lede section-lede">
                  Every challenge opens as its own mini tracking app with current
                  numbers, goal progress, and recent aligned check-ins.
                </p>
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={() => openLauncher()}
              >
                Start a challenge
              </button>
            </div>

            {challenges.length === 0 ? (
              <div className="empty-state">
                <h3>Nothing is running yet.</h3>
                <p>
                  Bread & Butter will recommend two starting points here. When you
                  create one, you will land directly inside that challenge tracker.
                </p>
                <div className="suggestion-grid">
                  {suggestedTemplates.map((template) => {
                    const Icon = template.icon
                    return (
                      <article key={template.id} className="suggestion-card">
                        <div className="suggestion-card__icon">
                          <Icon size={20} />
                        </div>
                        <div className="suggestion-card__body">
                          <div className="card-topline">
                            <span>{template.kicker}</span>
                            <span>{template.accentLabel}</span>
                          </div>
                          <h4>{template.title}</h4>
                          <p>{template.description}</p>
                          <small>{template.whyNow}</small>
                        </div>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => openLauncher(template.id)}
                        >
                          Set it up
                        </button>
                      </article>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="challenge-list">
                {challenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onOpen={() => openTracker(challenge.id)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {isMoneyModalOpen ? (
        <div className="overlay" role="presentation" onClick={() => setIsMoneyModalOpen(false)}>
          <section
            className="modal panel"
            role="dialog"
            aria-modal="true"
            aria-label="Edit weekly money plan"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">Weekly money plan</p>
                <h3>Edit the top tally</h3>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setIsMoneyModalOpen(false)}
                aria-label="Close money plan editor"
              >
                <X size={18} />
              </button>
            </div>

            <form className="form-grid" onSubmit={handleMoneyPlanSave}>
              <label>
                Weekly income
                <input
                  type="number"
                  min="0"
                  value={moneyDraft.weeklyIncome}
                  onChange={(event) =>
                    setMoneyDraft((current) => ({
                      ...current,
                      weeklyIncome: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Tax rate (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={moneyDraft.taxRate}
                  onChange={(event) =>
                    setMoneyDraft((current) => ({
                      ...current,
                      taxRate: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Weekly investing
                <input
                  type="number"
                  min="0"
                  value={moneyDraft.weeklyInvesting}
                  onChange={(event) =>
                    setMoneyDraft((current) => ({
                      ...current,
                      weeklyInvesting: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Weekly budget
                <input
                  type="number"
                  min="0"
                  value={moneyDraft.weeklyBudget}
                  onChange={(event) =>
                    setMoneyDraft((current) => ({
                      ...current,
                      weeklyBudget: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Spent so far
                <input
                  type="number"
                  min="0"
                  value={moneyDraft.spentSoFar}
                  onChange={(event) =>
                    setMoneyDraft((current) => ({
                      ...current,
                      spentSoFar: event.target.value,
                    }))
                  }
                />
              </label>

              <div className="form-actions">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => setIsMoneyModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Save tally
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {isLauncherOpen ? (
        <div className="overlay" role="presentation" onClick={closeLauncher}>
          <section
            className="modal panel"
            role="dialog"
            aria-modal="true"
            aria-label="Start a challenge"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">Start a challenge</p>
                <h3>
                  {selectedTemplate ? selectedTemplate.title : 'Choose a suggested route'}
                </h3>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={closeLauncher}
                aria-label="Close challenge launcher"
              >
                <X size={18} />
              </button>
            </div>

            {selectedTemplate ? (
              <div className="launcher-detail">
                <button
                  type="button"
                  className="back-button"
                  onClick={() => {
                    setSelectedTemplateId(null)
                    setSetupValues({})
                  }}
                >
                  <ArrowLeft size={16} />
                  Back to suggestions
                </button>

                <div className="template-summary">
                  <p>{selectedTemplate.description}</p>
                  <small>{selectedTemplate.whyNow}</small>
                </div>

                <form className="form-grid" onSubmit={handleCreateChallenge}>
                  {selectedTemplate.fields.map((field) => (
                    <label key={field.id}>
                      {field.label}
                      <input
                        type="text"
                        value={setupValues[field.id] ?? ''}
                        placeholder={field.placeholder}
                        onChange={(event) =>
                          setSetupValues((current) => ({
                            ...current,
                            [field.id]: event.target.value,
                          }))
                        }
                      />
                      <small>{field.helper}</small>
                    </label>
                  ))}

                  <label>
                    Goal amount
                    <input
                      type="number"
                      min="1"
                      value={setupValues.goal ?? ''}
                      onChange={(event) =>
                        setSetupValues((current) => ({
                          ...current,
                          goal: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    Duration (days)
                    <input
                      type="number"
                      min="1"
                      value={setupValues.durationDays ?? ''}
                      onChange={(event) =>
                        setSetupValues((current) => ({
                          ...current,
                          durationDays: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    Amount per aligned action
                    <input
                      type="number"
                      min="1"
                      value={setupValues.incrementAmount ?? ''}
                      onChange={(event) =>
                        setSetupValues((current) => ({
                          ...current,
                          incrementAmount: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    Save or invest into
                    <input
                      type="text"
                      value={setupValues.destination ?? ''}
                      onChange={(event) =>
                        setSetupValues((current) => ({
                          ...current,
                          destination: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <div className="form-actions">
                    <button type="button" className="ghost-button" onClick={closeLauncher}>
                      Cancel
                    </button>
                    <button type="submit" className="primary-button">
                      Create and open tracker
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="suggestion-grid">
                {suggestedTemplates.map((template) => {
                  const Icon = template.icon
                  return (
                    <article key={template.id} className="suggestion-card">
                      <div className="suggestion-card__icon">
                        <Icon size={20} />
                      </div>
                      <div className="suggestion-card__body">
                        <div className="card-topline">
                          <span>{template.kicker}</span>
                          <span>{template.accentLabel}</span>
                        </div>
                        <h4>{template.title}</h4>
                        <p>{template.description}</p>
                        <small>{template.whyNow}</small>
                      </div>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => selectTemplate(template.id)}
                      >
                        Set up this challenge
                      </button>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {trackerChallenge ? (
        <div className="overlay" role="presentation" onClick={closeTracker}>
          <section
            className="tracker-modal panel"
            role="dialog"
            aria-modal="true"
            aria-label={`${trackerChallenge.title} tracker`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">Challenge tracker</p>
                <h3>{trackerChallenge.title}</h3>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={closeTracker}
                aria-label="Close tracker"
              >
                <X size={18} />
              </button>
            </div>

            <div className="tracker-grid">
              <div className="tracker-main">
                <p className="tracker-description">{trackerChallenge.description}</p>

                <div className="tracker-progress">
                  <div className="tracker-progress__topline">
                    <span>
                      {formatCurrency(trackerChallenge.saved)} of{' '}
                      {formatCurrency(trackerChallenge.goal)}
                    </span>
                    <strong>{formatPercent(trackerChallenge.saved, trackerChallenge.goal)}</strong>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-bar__fill"
                      style={{
                        width: `${Math.min(
                          100,
                          (trackerChallenge.saved / trackerChallenge.goal) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                  <small>
                    Every time you report an aligned action, this bar fills by the
                    logged amount.
                  </small>
                </div>

                <div className="tracker-metrics">
                  <TrackerMetric
                    label="Days left"
                    value={String(getDaysLeft(trackerChallenge))}
                  />
                  <TrackerMetric
                    label="Per aligned win"
                    value={formatCurrency(trackerChallenge.incrementAmount)}
                  />
                  <TrackerMetric
                    label="Destination"
                    value={trackerChallenge.destination}
                  />
                  <TrackerMetric
                    label="Check-ins"
                    value={String(trackerChallenge.checkIns.length)}
                  />
                </div>

                <form className="tracker-form" onSubmit={handleLogProgress}>
                  <h4>Report an aligned action</h4>
                  <label>
                    What did you do?
                    <input
                      type="text"
                      value={logNote}
                      onChange={(event) => setLogNote(event.target.value)}
                      placeholder="Skipped takeout and moved the money instead"
                    />
                  </label>

                  <label>
                    Amount redirected
                    <input
                      type="number"
                      min="1"
                      value={logAmount}
                      onChange={(event) => setLogAmount(event.target.value)}
                    />
                  </label>

                  <div className="form-actions">
                    <button type="submit" className="primary-button">
                      Log progress
                    </button>
                  </div>
                </form>
              </div>

              <aside className="tracker-sidebar">
                <div className="tracker-card">
                  <span className="eyebrow">Goal focus</span>
                  <h4>{trackerChallenge.focusLabel}</h4>
                  <p>
                    {trackerChallenge.whyNow ?? 'A focused short-term goal keeps each win easy to count.'}
                  </p>
                </div>

                <div className="tracker-card">
                  <span className="eyebrow">Recent activity</span>
                  {trackerChallenge.checkIns.length === 0 ? (
                    <p>No check-ins yet. Your first aligned action will appear here.</p>
                  ) : (
                    <ul className="checkin-list">
                      {trackerChallenge.checkIns.slice(0, 4).map((checkIn) => (
                        <li key={checkIn.id}>
                          <div>
                            <strong>{formatCurrency(checkIn.amount)}</strong>
                            <p>{checkIn.note}</p>
                          </div>
                          <span>{formatShortDate(checkIn.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </aside>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}

function MoneyCard({
  icon: Icon,
  label,
  value,
  detail,
  featured = false,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail: string
  featured?: boolean
}) {
  return (
    <article className={`money-card${featured ? ' featured' : ''}`}>
      <div className="money-card__icon">
        <Icon size={18} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail: string
}) {
  return (
    <article className="stat-card panel">
      <div className="stat-card__icon">
        <Icon size={18} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  )
}

function ChallengeCard({
  challenge,
  onOpen,
}: {
  challenge: Challenge
  onOpen: () => void
}) {
  const progress = Math.min(100, (challenge.saved / challenge.goal) * 100)

  return (
    <article className="challenge-card">
      <div className="card-topline">
        <span>{formatCategoryLabel(challenge.category)}</span>
        <span>{getDaysLeft(challenge)} days left</span>
      </div>
      <h4>{challenge.title}</h4>
      <p>{challenge.description}</p>
      <div className="progress-bar">
        <div
          className="progress-bar__fill"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="challenge-card__meta">
        <span>{formatCurrency(challenge.saved)} saved</span>
        <span>{formatCurrency(challenge.goal)} goal</span>
      </div>
      <button type="button" className="secondary-button" onClick={onOpen}>
        Open tracker
      </button>
    </article>
  )
}

function TrackerMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="tracker-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function buildChallengeFromTemplate(
  template: ChallengeTemplate,
  values: Record<string, string>,
): Challenge {
  const destination = sanitizeText(values.destination, template.defaultDestination)
  const goal = parseMoneyInput(values.goal, template.defaultGoal)
  const durationDays = parseMoneyInput(values.durationDays, template.defaultDuration)
  const incrementAmount = parseMoneyInput(
    values.incrementAmount,
    template.defaultIncrement,
  )

  const createdAt = new Date().toISOString()

  if (template.id === 'latte-flip') {
    const habit = sanitizeText(values.habit, 'coffee shop runs')
    const motivation = sanitizeText(
      values.motivation,
      'Turn a frequent spend into something that compounds.',
    )

    return {
      id: createId(),
      templateId: template.id,
      category: template.category,
      title: `Skip ${capitalize(habit)} and stack it`,
      description: `Every time you skip ${habit}, redirect the money into ${destination}.`,
      destination,
      goal,
      saved: 0,
      durationDays,
      incrementAmount,
      createdAt,
      whyNow: motivation,
      focusLabel: `Cut back on ${habit}`,
      checkIns: [],
    }
  }

  if (template.id === 'inflation-buffer') {
    const focus = sanitizeText(values.focus, 'groceries')
    const tradeoff = sanitizeText(values.tradeoff, 'one takeout meal')

    return {
      id: createId(),
      templateId: template.id,
      category: template.category,
      title: `${capitalize(focus)} inflation buffer`,
      description: `Build a ${focus} cushion by redirecting the cost of ${tradeoff} into ${destination}.`,
      destination,
      goal,
      saved: 0,
      durationDays,
      incrementAmount,
      createdAt,
      whyNow: template.whyNow,
      focusLabel: `Protect ${focus}`,
      checkIns: [],
    }
  }

  const purchaseName = sanitizeText(values.purchaseName, 'your next purchase')
  const reason = sanitizeText(
    values.reason,
    'Save for it without leaning on a credit card.',
  )

  return {
    id: createId(),
    templateId: template.id,
    category: template.category,
    title: `Save for ${purchaseName}`,
    description: `Move each aligned win into ${destination} so ${purchaseName} is paid for ahead of time.`,
    destination,
    goal,
    saved: 0,
    durationDays,
    incrementAmount,
    createdAt,
    whyNow: reason,
    focusLabel: purchaseName,
    checkIns: [],
  }
}

function createDefaultSetupValues(template: ChallengeTemplate) {
  const fieldDefaults = Object.fromEntries(
    template.fields.map((field) => [field.id, '']),
  )

  return {
    ...fieldDefaults,
    goal: String(template.defaultGoal),
    durationDays: String(template.defaultDuration),
    incrementAmount: String(template.defaultIncrement),
    destination: template.defaultDestination,
  }
}

function getSuggestedTemplates(challenges: Challenge[]) {
  const activeChallenges = challenges.filter((challenge) => !isChallengeComplete(challenge))

  if (activeChallenges.length === 0) {
    return [templateById['latte-flip'], templateById['purchase-pocket']]
  }

  const activeCategories = new Set(
    activeChallenges.map((challenge) => challenge.category),
  )
  const orderedIds: ChallengeTemplate['id'][] = [
    'inflation-buffer',
    'purchase-pocket',
    'latte-flip',
  ]

  const picks: ChallengeTemplate[] = []
  for (const id of orderedIds) {
    const template = templateById[id]
    if (!activeCategories.has(template.category)) {
      picks.push(template)
    }
  }

  for (const id of orderedIds) {
    if (picks.length === 2) break
    const template = templateById[id]
    if (!picks.some((pick) => pick.id === template.id)) {
      picks.push(template)
    }
  }

  return picks.slice(0, 2)
}

function readStoredValue<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function parseMoneyInput(value: string, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : fallback
}

function planToDraft(plan: MoneyPlan) {
  return {
    weeklyIncome: String(plan.weeklyIncome),
    taxRate: String(plan.taxRate),
    weeklyInvesting: String(plan.weeklyInvesting),
    weeklyBudget: String(plan.weeklyBudget),
    spentSoFar: String(plan.spentSoFar),
  }
}

function sanitizeText(value: string | undefined, fallback: string) {
  return value && value.trim().length > 0 ? value.trim() : fallback
}

function isChallengeComplete(challenge: Challenge) {
  return challenge.saved >= challenge.goal
}

function getDaysLeft(challenge: Challenge) {
  const createdAt = new Date(challenge.createdAt).getTime()
  const elapsedDays = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24))
  return Math.max(challenge.durationDays - elapsedDays, 0)
}

function defaultCheckInNote(challenge: Challenge) {
  if (challenge.templateId === 'latte-flip') {
    return `Skipped ${challenge.focusLabel.replace('Cut back on ', '')}`
  }
  if (challenge.templateId === 'inflation-buffer') {
    return `Added to my ${challenge.focusLabel.replace('Protect ', '').toLowerCase()} buffer`
  }
  return `Moved money toward ${challenge.focusLabel}`
}

function createId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatPercent(saved: number, goal: number) {
  if (goal <= 0) return '0%'
  return `${Math.round((saved / goal) * 100)}%`
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

function isInLastSevenDays(value: string) {
  const sevenDays = 1000 * 60 * 60 * 24 * 7
  return Date.now() - new Date(value).getTime() <= sevenDays
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function formatCategoryLabel(category: ChallengeCategory) {
  if (category === 'habit') return 'habit reset'
  if (category === 'trend') return 'trending now'
  return 'short-term goal'
}

export default App
