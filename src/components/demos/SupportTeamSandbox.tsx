import { useEffect, useRef, useState } from "react"
import { ArrowLeftRight, Check, Lock, RotateCcw, Shuffle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import ApprovalChain, { type ChainStep } from "./ApprovalChain"

// Access Requests sandbox (D17): "Support another team" on the confirmation step.
// Choosing the team being supported switches the approver to that team's manager (read-only);
// Cancel restores the applicant's own manager. Obviously fake data, English UI, no request numbers.

interface Team {
  id: string
  name: string
  manager: string
}

const OWN: Team = { id: "brand-a", name: "Brand A team", manager: "Alex Sample" }
const TEAMS: Team[] = [
  { id: "brand-b", name: "Brand B team", manager: "Jordan Sample" },
  { id: "brand-c", name: "Brand C team", manager: "Morgan Sample" },
  { id: "food", name: "Food team", manager: "Taylor Sample" },
]

const SYSTEMS = [
  { name: "Marketplace back-end A", role: "Sales", company: "Company A" },
  { name: "Marketplace back-end B", role: "Planning", company: "Company A" },
]

type Mode = "own" | "choosing" | "supporting"

// Disabled primary buttons read as inactive in both themes instead of a faded brand colour.
const DISABLED = "disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"

export default function SupportTeamSandbox() {
  const [mode, setMode] = useState<Mode>("own")
  const [team, setTeam] = useState<Team | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [announce, setAnnounce] = useState("")
  const selectRef = useRef<HTMLButtonElement>(null)
  // Buttons stay disabled until React has hydrated, so a click on the server HTML is never lost.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const supportRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const focusNext = useRef<"select" | "support" | "confirm" | null>(null)

  // Track whether a key is held, so focus never moves onto Confirm while the Enter/Space that picked
  // a team is still down (its keypress/keyup would otherwise press Confirm and submit).
  const keyHeld = useRef(false)
  useEffect(() => {
    const down = () => { keyHeld.current = true }
    const up = () => { keyHeld.current = false }
    window.addEventListener("keydown", down, true)
    window.addEventListener("keyup", up, true)
    window.addEventListener("blur", up)
    return () => {
      window.removeEventListener("keydown", down, true)
      window.removeEventListener("keyup", up, true)
      window.removeEventListener("blur", up)
    }
  }, [])

  useEffect(() => {
    if (focusNext.current === "select") selectRef.current?.focus()
    if (focusNext.current === "support") supportRef.current?.focus()
    if (focusNext.current === "confirm") {
      // Move focus only after the choosing key is released and its event has finished.
      const go = () => window.setTimeout(() => confirmRef.current?.focus(), 0)
      if (keyHeld.current) window.addEventListener("keyup", go, { once: true })
      else go()
    }
    focusNext.current = null
  }, [mode])

  const approver = mode === "supporting" && team ? team : OWN

  function startSupport() {
    focusNext.current = "select"
    setMode("choosing")
  }

  function choose(id: string) {
    const t = TEAMS.find((x) => x.id === id)
    if (!t) return
    // The Select unmounts once a team is chosen, so move focus on to Confirm.
    focusNext.current = "confirm"
    setTeam(t)
    setMode("supporting")
    setAnnounce(`Approver changed to ${t.manager}, ${t.name} manager.`)
  }

  function cancel() {
    focusNext.current = "support"
    setTeam(null)
    setMode("own")
    setAnnounce(`Approver restored to ${OWN.manager}, ${OWN.name} manager.`)
  }

  function submit() {
    setSubmitted(true)
    setAnnounce(`Submitted. Waiting for ${approver.manager} to review.`)
  }

  function reset() {
    setSubmitted(false)
    setTeam(null)
    setMode("own")
    setAnnounce("Sandbox reset.")
  }

  const cross = mode === "supporting" && team !== null
  const chain: ChainStep[] = [
    { id: "sent", title: "Submitted", detail: "Sam Sample", state: submitted ? "done" : "upcoming" },
    {
      id: "manager",
      title: "Manager review",
      detail: `${approver.manager}, ${cross ? "supported team's manager" : `${OWN.name} manager`}`,
      state: submitted ? "current" : "upcoming",
    },
    { id: "admin", title: "System admin grants access", detail: "Each system's admin", state: "upcoming" },
  ]

  return (
    <div className="flex flex-col gap-6 text-sm">
      <div aria-live="polite" className="sr-only">{announce}</div>

      <ol aria-label="Request steps" className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {["Choose systems", "Fill in details", "Confirm & submit"].map((label, i) => {
          const done = i < 2 || submitted
          return (
            <li key={label} aria-current={!done ? "step" : undefined} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                  done ? "bg-foreground text-background" : "bg-primary text-primary-foreground ring-2 ring-ring"
                )}
              >
                {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn(done ? "text-muted-foreground" : "font-semibold")}>{label}</span>
              {i < 2 && <span aria-hidden="true" className="hidden h-px w-8 bg-border sm:block" />}
            </li>
          )
        })}
      </ol>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <section aria-labelledby="ar-applicant" className="rounded-xl border border-border bg-card p-6">
            <h3 id="ar-applicant" className="text-base font-semibold">Applicant</h3>
            <dl className="mt-4 flex flex-col gap-4 sm:gap-3">
              <Row label="Name" value="Sam Sample" />
              <Row label="Email" value="sam.sample@example.com" />
              <Row label="Team" value={OWN.name} />
              <div className="grid gap-1 sm:grid-cols-4 sm:gap-6">
              <dt className="text-muted-foreground sm:pt-3">Approver</dt>
              <dd className="sm:col-span-3">
                {mode === "choosing" ? (
                  <div className="flex flex-col gap-2 animate-in fade-in duration-200 sm:flex-row sm:items-center">
                    <label htmlFor="ar-team" className="sr-only">Team you're supporting</label>
                    <Select onValueChange={choose}>
                      <SelectTrigger id="ar-team" ref={selectRef} className="w-full">
                        <SelectValue placeholder="Choose the team you're supporting…" />
                      </SelectTrigger>
                      <SelectContent onCloseAutoFocus={(e) => e.preventDefault()}>
                        {TEAMS.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.manager} · {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" onClick={cancel} disabled={!ready}>Cancel</Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-3">
                    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-start">
                      <div className="flex flex-col gap-2 sm:flex-1">
                        <div
                          className={cn(
                            "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 transition-colors duration-300",
                            cross ? "bg-success-subtle" : "bg-muted"
                          )}
                        >
                          {cross && <Lock aria-hidden="true" className="size-4 shrink-0 text-success" />}
                          <span>
                            <span className="font-medium">{approver.manager}</span>
                            <span className="text-muted-foreground"> · {approver.name} manager</span>
                          </span>
                        </div>
                        {cross && (
                          <span className="block text-xs text-muted-foreground">
                            Set by the system from the team you're supporting. It can't be edited.
                          </span>
                        )}
                      </div>
                      {cross && !submitted && (
                        <Button variant="ghost" onClick={cancel} disabled={!ready} className="self-start">Cancel</Button>
                      )}
                    </div>
                    {!cross && !submitted && (
                      <Button ref={supportRef} variant="outline" onClick={startSupport} disabled={!ready}>
                        <ArrowLeftRight aria-hidden="true" />
                        Support another team
                      </Button>
                    )}
                  </div>
                )}
              </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="ar-systems" className="rounded-xl border border-border bg-card p-6">
            <h3 id="ar-systems" className="text-base font-semibold">{submitted ? "Systems (2 requests were created)" : "Systems (2 requests will be created)"}</h3>
            <ul className="mt-4 flex flex-col gap-3">
              {SYSTEMS.map((s) => (
                <li key={s.name} className="flex flex-col gap-1 rounded-lg bg-muted px-4 py-3">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted-foreground">Role: {s.role} · {s.company}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <section aria-labelledby="ar-chain" className="rounded-xl border border-border bg-card p-6">
            <h3 id="ar-chain" className="text-base font-semibold">{submitted ? "Approver's view" : "Where this request goes"}</h3>
            {submitted && cross && team && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-foreground animate-in fade-in duration-300">
                <Shuffle aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />
                <span>Applicant belongs to {OWN.name}, supporting {team.name}</span>
              </div>
            )}
            <ApprovalChain className="mt-4" steps={chain} label="Approval chain for this request" />
          </section>
          <div className="flex flex-wrap gap-3">
            {submitted ? (
              <Button variant="outline" onClick={reset} disabled={!ready}>
                <RotateCcw aria-hidden="true" />
                Start over
              </Button>
            ) : (
              <Button ref={confirmRef} onClick={submit} disabled={!ready || mode === "choosing"} className={DISABLED}>
                <Check aria-hidden="true" />
                Confirm &amp; submit
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-4 sm:gap-6">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words sm:col-span-3">{value}</dd>
    </div>
  )
}
