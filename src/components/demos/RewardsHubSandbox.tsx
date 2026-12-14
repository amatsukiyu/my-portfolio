import { useEffect, useRef, useState } from "react"
import { ArrowRight, Check, ChevronRight, Hourglass, RotateCcw, Sparkles, Ticket } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Rewards Hub sandbox: the three usability fixes in one flow. A visitor completes a new-user task (simulated),
// sees the status and the reward right away, follows the next-step prompt, and redeems in My Rewards, where each
// reward type says where it goes. "Before" replays the old batch-update behaviour: the task only shows
// "Processing", nothing is credited and no next step appears (no duration is shown: none is known).
// Task names, rewards and My Rewards labels are from the owner's UI; only two of the six new-user tasks are
// known, so only those two are shown. Balances are demo numbers that start at 0. Site styling, not BTSE's UI.

type Mode = "before" | "after"
type TaskId = "deposit" | "trade"
type Status = "open" | "processing" | "done"

interface Task {
  id: TaskId
  reward: number
  title: string
  short: string
  action: string
}

const TASKS: Task[] = [
  { id: "deposit", reward: 20, title: "First Deposit ≥ 300 USDT to Earn 20 BTSE Cash", short: "First Deposit ≥ 300 USDT", action: "Deposit" },
  { id: "trade", reward: 25, title: "First Spot Trade ≥ 300 USDT to Earn 25 BTSE Cash", short: "First Spot Trade ≥ 300 USDT", action: "Trade" },
]
const TOTAL_TASKS = 6
const OPEN: Record<TaskId, Status> = { deposit: "open", trade: "open" }

// Progress bar fill per completed task (0-2 of 6); fixed classes so no inline style is needed.
const FILL = ["w-0", "w-1/6", "w-2/6"]

interface Voucher {
  id: TaskId
  amount: number
  redeemed: boolean
}

export default function RewardsHubSandbox() {
  const [mode, setMode] = useState<Mode>("after")
  const [status, setStatus] = useState<Record<TaskId, Status>>(OPEN)
  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [flash, setFlash] = useState(false)
  const [announce, setAnnounce] = useState("")
  // Buttons stay disabled until React has hydrated, so a click on the server HTML is never lost.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  const rootRef = useRef<HTMLDivElement>(null)
  const [focusTarget, setFocusTarget] = useState<string | null>(null)
  useEffect(() => {
    if (!focusTarget) return
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-focus="${focusTarget}"]`)
    if (el) {
      el.focus({ preventScroll: true })
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      el.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" })
    }
    setFocusTarget(null)
  }, [focusTarget])

  useEffect(() => {
    if (!flash) return
    const t = window.setTimeout(() => setFlash(false), 1200)
    return () => window.clearTimeout(t)
  }, [flash])

  const done = TASKS.filter((t) => status[t.id] === "done")
  const nextTask = TASKS.find((t) => status[t.id] === "open")
  const unredeemed = vouchers.filter((v) => !v.redeemed)
  const redeemedCash = vouchers.filter((v) => v.redeemed).reduce((sum, v) => sum + v.amount, 0)

  // The guided next step (After only): the next open task, then redeeming, then a closing note.
  type Next = { text: string; action?: { label: string; target: string } }
  let next: Next | null = null
  if (mode === "after" && done.length > 0) {
    if (nextTask) next = { text: `Next task: ${nextTask.short}`, action: { label: "Go to task", target: `task-${nextTask.id}` } }
    else if (unredeemed.length > 0) next = { text: "Next: redeem your BTSE Cash in My Rewards", action: { label: "Go to My Rewards", target: `redeem-${unredeemed[0].id}` } }
    else next = { text: `All redeemed. ${done.length}/${TOTAL_TASKS} tasks done; the other ${TOTAL_TASKS - done.length} aren't part of this demo.` }
  }

  function complete(task: Task) {
    if (mode === "before") {
      setStatus((s) => ({ ...s, [task.id]: "processing" }))
      setFocusTarget(`status-${task.id}`)
      setAnnounce(`${task.action} sent. Task status: Processing.`)
      return
    }
    const nextStatus = { ...status, [task.id]: "done" as Status }
    setStatus(nextStatus)
    setVouchers((v) => [...v, { id: task.id, amount: task.reward, redeemed: false }])
    const count = TASKS.filter((t) => nextStatus[t.id] === "done").length
    const following = TASKS.find((t) => nextStatus[t.id] === "open")
    setFocusTarget("next")
    setAnnounce(
      `Task completed. ${task.reward} BTSE Cash credited to My Rewards. ${count} of ${TOTAL_TASKS} tasks done. ` +
        (following ? `Next task: ${following.short}.` : "Next: redeem your BTSE Cash in My Rewards.")
    )
  }

  function redeem(id: TaskId) {
    const v = vouchers.find((x) => x.id === id)
    if (!v) return
    setVouchers((list) => list.map((x) => (x.id === id ? { ...x, redeemed: true } : x)))
    setFlash(true)
    const remaining = unredeemed.filter((x) => x.id !== id)
    setFocusTarget(remaining.length ? `redeem-${remaining[0].id}` : "redeemed-cash")
    setAnnounce(`${v.amount} BTSE Cash redeemed. Redeemed BTSE Cash is listed in History.`)
  }

  function clear() {
    setStatus(OPEN)
    setVouchers([])
    setFlash(false)
  }

  function switchMode(m: Mode) {
    if (m === mode) return
    setMode(m)
    clear()
    setAnnounce(m === "before" ? "Showing Before: batch update. Sandbox reset." : "Showing After: instant feedback. Sandbox reset.")
  }

  function reset() {
    clear()
    setFocusTarget("task-deposit")
    setAnnounce("Sandbox reset.")
  }

  return (
    <div ref={rootRef} className="flex flex-col gap-6 text-sm">
      <div aria-live="polite" className="sr-only">{announce}</div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <span id="rh-compare" className="text-muted-foreground">Compare the task feedback</span>
          <div role="group" aria-labelledby="rh-compare" className="inline-flex w-fit gap-1 rounded-lg border border-border bg-card p-1">
            {(["before", "after"] as Mode[]).map((m) => (
              <Button
                key={m}
                variant="ghost"
                aria-pressed={mode === m}
                onClick={() => switchMode(m)}
                disabled={!ready}
                className="aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background"
              >
                {m === "before" ? "Before" : "After"}
              </Button>
            ))}
          </div>
        </div>
        <Button variant="outline" onClick={reset} disabled={!ready} className="self-start sm:self-end">
          <RotateCcw aria-hidden="true" />
          Reset
        </Button>
      </div>

      <p className="text-base text-muted-foreground">
        {mode === "before"
          ? "Before: task status waited for a batch update, so a finished task gave no confirmation and no next step."
          : "After: task status and rewards change in real time, and a prompt points to the next step."}
      </p>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <section aria-labelledby="rh-tasks" className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 lg:col-span-7">
          <h3 id="rh-tasks" className="text-base font-semibold">New User Tasks - Win Up to $160</h3>

          <div className="flex flex-col gap-3 rounded-lg bg-muted px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span>Complete All 6 Tasks to Win a 60 USDT Bonus</span>
              <span className="tabular-nums text-muted-foreground">{done.length}/{TOTAL_TASKS} Tasks</span>
            </div>
            <div
              role="progressbar"
              aria-label="New user tasks completed"
              aria-valuemin={0}
              aria-valuemax={TOTAL_TASKS}
              aria-valuenow={done.length}
              aria-valuetext={`${done.length} of ${TOTAL_TASKS} tasks`}
              className="h-2 w-full overflow-hidden rounded-lg bg-background"
            >
              <div className={cn("h-full rounded-lg bg-foreground transition-all duration-500 motion-reduce:transition-none", FILL[done.length])} />
            </div>
          </div>

          {next && (
            <div
              key={next.text}
              className="flex flex-col items-start gap-3 rounded-lg border border-border bg-background px-4 py-3 animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none sm:flex-row sm:items-center sm:justify-between"
            >
              <span data-focus={next.action ? undefined : "next"} tabIndex={next.action ? undefined : -1} className="flex items-start gap-2 rounded-lg">
                <span aria-hidden="true" className="mt-2 inline-block size-2 shrink-0 rounded-full bg-brand" />
                <span className="font-medium">{next.text}</span>
              </span>
              {next.action ? (
                <Button
                  data-focus="next"
                  variant="outline"
                  disabled={!ready}
                  onClick={() => setFocusTarget(next.action!.target)}
                  className="shrink-0"
                >
                  {next.action.label}
                  <ArrowRight aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          )}

          <ul className="grid gap-4 sm:grid-cols-2">
            {TASKS.map((task) => {
              const s = status[task.id]
              return (
                <li
                  key={task.id}
                  className={cn(
                    "flex flex-col gap-4 rounded-lg border px-4 py-4 transition-colors duration-300",
                    s === "done" ? "border-success bg-success-subtle" : "border-border bg-background"
                  )}
                >
                  <div className="flex flex-col gap-1">
                    <span className="flex items-baseline gap-2">
                      <span className="text-2xl font-semibold tabular-nums">{task.reward}</span>
                      <span className="text-muted-foreground">BTSE Cash</span>
                    </span>
                    <span className="font-medium">{task.title}</span>
                  </div>
                  <div className="mt-auto flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-4">
                    {s === "open" && (
                      <>
                        <Button data-focus={`task-${task.id}`} onClick={() => complete(task)} disabled={!ready}>
                          {task.action}
                        </Button>
                        <span className="text-xs text-muted-foreground">Simulated</span>
                      </>
                    )}
                    {s === "processing" && (
                      <span
                        data-focus={`status-${task.id}`}
                        tabIndex={-1}
                        className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2 font-medium text-muted-foreground animate-in fade-in duration-200 motion-reduce:animate-none"
                      >
                        <Hourglass aria-hidden="true" className="size-4" />
                        Processing
                      </span>
                    )}
                    {s === "done" && (
                      <div className="flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-300 motion-reduce:animate-none">
                        <span className="inline-flex items-center gap-2 font-medium text-success">
                          <Check aria-hidden="true" className="size-4" strokeWidth={3} />
                          Completed
                        </span>
                        <span className="inline-flex items-center gap-2 text-foreground">
                          <Sparkles aria-hidden="true" className="size-4 text-success" />
                          Congrats! You've earned the reward
                        </span>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          <span className="text-xs text-muted-foreground">The other 4 new-user tasks aren't part of this demo.</span>
        </section>

        <section aria-labelledby="rh-rewards" className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 lg:col-span-5">
          <h3 id="rh-rewards" className="text-base font-semibold">My Rewards</h3>

          <dl className="grid grid-cols-2 divide-x divide-border">
            <div className="flex flex-col gap-1 pr-4">
              <dt className="text-muted-foreground">Total</dt>
              <dd className="flex items-baseline gap-2">
                <span key={`t${vouchers.length}`} className="text-4xl font-semibold tabular-nums animate-in fade-in duration-300 motion-reduce:animate-none">{vouchers.length}</span>
                <span className="text-muted-foreground">Vouchers</span>
              </dd>
            </div>
            <div className="flex flex-col gap-1 pl-4">
              <dt className="text-muted-foreground">Unredeemed</dt>
              <dd className="flex items-baseline gap-2">
                <span key={`u${unredeemed.length}`} className="text-4xl font-semibold tabular-nums animate-in fade-in duration-300 motion-reduce:animate-none">{unredeemed.length}</span>
                <span className="text-muted-foreground">Vouchers</span>
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3">
            <h4 className="font-semibold">Unredeemed vouchers</h4>
            {unredeemed.length === 0 ? (
              <span className="text-muted-foreground">
                {vouchers.length === 0 ? "None yet. Complete a task to earn one." : "All redeemed."}
              </span>
            ) : (
              <ul className="flex flex-col gap-2">
                {unredeemed.map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-2 animate-in fade-in slide-in-from-left-1 duration-300 motion-reduce:animate-none"
                  >
                    <span className="flex items-center gap-2">
                      <Ticket aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      <span className="whitespace-nowrap"><span className="font-semibold tabular-nums">{v.amount}</span> BTSE Cash</span>
                    </span>
                    <Button data-focus={`redeem-${v.id}`} variant="outline" onClick={() => redeem(v.id)} disabled={!ready} aria-label={`Redeem ${v.amount} BTSE Cash`}>
                      Redeem
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-lg bg-muted px-4 py-4">
            <h4 className="font-semibold">Redeemed Rewards</h4>
            <ul className="flex flex-col gap-2">
              <RewardRow
                focusId="redeemed-cash"
                name="BTSE Cash"
                amount={redeemedCash}
                unit="BTSE Cash"
                goesTo="History"
                flash={flash}
              />
              <RewardRow name="Tokens" amount={0} unit="USDT" goesTo="Spot Wallet" />
              <RewardRow name="Trial Funds" amount={0} unit="vipUSDT" goesTo="Futures Wallet" />
            </ul>
          </div>
        </section>
      </div>
    </div>
  )
}

function RewardRow({
  name,
  amount,
  unit,
  goesTo,
  flash = false,
  focusId,
}: {
  name: string
  amount: number
  unit: string
  goesTo: string
  flash?: boolean
  focusId?: string
}) {
  return (
    <li
      data-focus={focusId}
      tabIndex={focusId ? -1 : undefined}
      className={cn(
        "flex items-center justify-between gap-4 rounded-lg px-3 py-2 transition-colors duration-500 motion-reduce:transition-none",
        flash ? "bg-success-subtle" : "bg-transparent"
      )}
    >
      <span className="flex flex-col">
        <span className="text-muted-foreground">{name}</span>
        <span>
          <span className="text-base font-semibold tabular-nums">{amount}</span> <span className="text-xs text-muted-foreground">{unit}</span>
        </span>
      </span>
      <span className="flex flex-col items-end text-right">
        <span className="text-xs text-muted-foreground">Find it in</span>
        <span className="inline-flex items-center gap-1 font-medium">
          {goesTo}
          <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
        </span>
      </span>
    </li>
  )
}
