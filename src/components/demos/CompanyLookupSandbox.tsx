import { useEffect, useRef, useState } from "react"
import { AlertCircle, Building2, Lock, PencilLine, RotateCcw, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import ApprovalChain, { type ChainStep } from "./ApprovalChain"

// Customer & Supplier Records sandbox (D17): entering a tax ID on the "Add supplier" form.
// A tax ID already on file offers "Pick this one" (no hard block); a company found in the government
// registry fills and locks its registered fields; a company still awaiting approval is blocked.
// Obviously fake data (tax IDs start with 0000), English UI, no request numbers, no real names.

interface Company {
  name: string
  taxId: string
  responsible: string
  founded: string
  capital: string
  address: string
}

const ON_FILE: Company = {
  name: "Harbor Breeze Trading Co., Ltd.",
  taxId: "00000017",
  responsible: "Casey Sample",
  founded: "2009-03-02",
  capital: "NT$5,000,000",
  address: "1 Sample Road, Taipei",
}
const ON_FILE_RELATIONSHIPS = [{ role: "Customer", group: "Group company A", category: "Media", status: "Set up" }]
const IN_REGISTRY: Company = {
  name: "Far Hill Trading Co., Ltd.",
  taxId: "00000025",
  responsible: "Jamie Sample",
  founded: "2012-05-18",
  capital: "NT$20,000,000",
  address: "100 Sample Road, 8F, Taipei",
}
const AWAITING = { name: "North Pier Supplies Co., Ltd.", taxId: "00000033" }

const SAMPLES = [
  { taxId: ON_FILE.taxId, hint: "Already on file" },
  { taxId: IN_REGISTRY.taxId, hint: "New, in the registry" },
  { taxId: AWAITING.taxId, hint: "Awaiting approval" },
]

const CATEGORIES = ["Gift sourcing", "Packaging", "Logistics services"]
const GROUP_COMPANIES = ["Group company A", "Group company B"]

type Lookup = "empty" | "typing" | "onFile" | "registry" | "awaiting" | "notFound"
type Field = "name" | "responsible" | "founded" | "capital" | "address"
const FIELDS: { id: Field; label: string; wide?: boolean }[] = [
  { id: "name", label: "Company name", wide: true },
  { id: "responsible", label: "Responsible person" },
  { id: "founded", label: "Founded" },
  { id: "capital", label: "Capital" },
  { id: "address", label: "Registered address", wide: true },
]
const BLANK: Record<Field, string> = { name: "", responsible: "", founded: "", capital: "", address: "" }

function lookup(taxId: string): Lookup {
  if (taxId.length === 0) return "empty"
  if (taxId.length < 8) return "typing"
  if (taxId === ON_FILE.taxId) return "onFile"
  if (taxId === IN_REGISTRY.taxId) return "registry"
  if (taxId === AWAITING.taxId) return "awaiting"
  return "notFound"
}

// Disabled primary buttons read as inactive in both themes instead of a faded brand colour.
const DISABLED = "disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"

export default function CompanyLookupSandbox() {
  const [taxId, setTaxId] = useState("")
  const [picked, setPicked] = useState(false)
  const [manual, setManual] = useState(false)
  const [fields, setFields] = useState<Record<Field, string>>(BLANK)
  const [category, setCategory] = useState<string | undefined>(undefined)
  const [group, setGroup] = useState(GROUP_COMPANIES[0])
  const [submitted, setSubmitted] = useState(false)
  const [announce, setAnnounce] = useState("")
  // Buttons stay disabled until React has hydrated, so a click on the server HTML is never lost.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  const rootRef = useRef<HTMLDivElement>(null)
  const [focusTarget, setFocusTarget] = useState<string | null>(null)
  useEffect(() => {
    if (!focusTarget) return
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-focus="${focusTarget}"]`)
    if (focusTarget === "results" && rootRef.current) {
      // The submitted view is much shorter than the form: bring the sandbox top back into view
      // instead of letting the page jump, and keep the scroll instant under reduced motion.
      el?.focus({ preventScroll: true })
      if (rootRef.current.getBoundingClientRect().top < 0) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        rootRef.current.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" })
      }
    } else {
      el?.focus()
    }
    setFocusTarget(null)
  }, [focusTarget])

  const state = picked ? "picked" : lookup(taxId)
  const fromRegistry = state === "registry" && !manual
  const canSubmit =
    ready &&
    category !== undefined &&
    (state === "picked" || state === "registry" || (state === "notFound" && fields.name.trim().length > 0))

  function enterTaxId(value: string, viaSample = false) {
    const digits = value.replace(/\D/g, "").slice(0, 8)
    setTaxId(digits)
    setPicked(false)
    setManual(false)
    const next = lookup(digits)
    if (next === "registry") setFields({ ...IN_REGISTRY })
    else if (next === "onFile" || next === "awaiting" || viaSample || next === "notFound") setFields(BLANK)
    if (next === "onFile") setAnnounce(`Tax ID ${digits}: this company is already in the system. You can pick it.`)
    else if (next === "registry") setAnnounce(`Tax ID ${digits}: company details filled from the government registry.`)
    else if (next === "awaiting") setAnnounce(`Tax ID ${digits}: this company is still awaiting approval. It can't be added again.`)
    else if (next === "notFound") setAnnounce(`Tax ID ${digits}: no match in the registry. Enter the details by hand.`)
  }

  function pick() {
    setPicked(true)
    setFocusTarget("picked")
    setAnnounce(`${ON_FILE.name} picked. Its company details come from the master data; fill in this supplier relationship.`)
  }

  function enterManually() {
    setManual(true)
    setFocusTarget("field-name")
    setAnnounce("Registry fields unlocked for manual entry.")
  }

  function submit() {
    setSubmitted(true)
    setFocusTarget("results")
    setAnnounce("Request submitted. Next: your manager reviews it, then finance sets it up.")
  }

  function reset() {
    setTaxId("")
    setPicked(false)
    setManual(false)
    setFields(BLANK)
    setCategory(undefined)
    setGroup(GROUP_COMPANIES[0])
    setSubmitted(false)
    setFocusTarget("taxid")
    setAnnounce("Sandbox reset.")
  }

  const newCompany = state !== "picked"
  const chain: ChainStep[] = [
    { id: "submitted", title: "Submitted", state: "done" },
    { id: "manager", title: "Manager review", detail: "Your manager, from the org data", state: "current" },
    { id: "finance", title: "Finance sets it up", detail: "Anyone in the finance team", state: "upcoming" },
  ]

  return (
    <div ref={rootRef} className="flex scroll-mt-24 flex-col gap-6 text-sm">
      <div aria-live="polite" className="sr-only">{announce}</div>

      <div className="flex flex-col gap-1">
        <span className="label-mono text-meta">New request</span>
        <span className="text-lg font-semibold">Add supplier</span>
      </div>

      {submitted ? (
        <div
          data-focus="results"
          tabIndex={-1}
          role="group"
          aria-label="Submitted request and its approval chain"
          className="grid gap-4 rounded-lg animate-in fade-in duration-300 lg:grid-cols-12 lg:items-start"
        >
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-6 lg:col-span-5">
            <h3 className="text-base font-semibold">Request</h3>
            <dl className="flex flex-col gap-3">
              <Pair label="Company" value={state === "picked" ? ON_FILE.name : fields.name} />
              <Pair label="Relationship" value={`Supplier · ${group} · ${category}`} />
            </dl>
            {newCompany && (
              <p className="text-muted-foreground">The new company becomes live when a manager approves this first request.</p>
            )}
          </section>
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-7">
            <h3 className="text-base font-semibold">Where this request goes</h3>
            <ApprovalChain steps={chain} label="Approval chain for this request" />
          </section>
          <div className="lg:col-span-12">
            <Button variant="outline" onClick={reset} disabled={!ready}>
              <RotateCcw aria-hidden="true" />
              Start over
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <span id="cl-samples" className="text-muted-foreground">Try a sample tax ID, or type your own (8 digits):</span>
            <div role="group" aria-labelledby="cl-samples" className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <Button
                  key={s.taxId}
                  variant="outline"
                  onClick={() => enterTaxId(s.taxId, true)}
                  disabled={!ready}
                  aria-pressed={taxId === s.taxId}
                  className="h-auto min-h-11 flex-col items-start gap-0 py-2 aria-pressed:border-foreground"
                >
                  <span className="tabular-nums">{s.taxId}</span>
                  <span className="text-xs font-normal text-muted-foreground">{s.hint}</span>
                </Button>
              ))}
            </div>
          </div>

          <section aria-labelledby="cl-company" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
            <h3 id="cl-company" className="text-base font-semibold">Company</h3>

            {state === "picked" ? (
              <div data-focus="picked" tabIndex={-1} className="flex flex-col gap-4 rounded-lg animate-in fade-in duration-300">
                <div className="flex items-start gap-3 rounded-lg border border-transparent bg-muted px-4 py-3 dark:border-border">
                  <Building2 aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{ON_FILE.name}</span>
                    <span className="text-muted-foreground">Tax ID {ON_FILE.taxId} · {ON_FILE.address}</span>
                    <span className="text-xs text-muted-foreground">From the master data. Read-only here.</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-muted-foreground">Already with this company</span>
                  <ul className="flex flex-col gap-2">
                    {ON_FILE_RELATIONSHIPS.map((r) => (
                      <li key={r.role + r.category} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border px-4 py-3">
                        <span className="font-medium">{r.role}</span>
                        <span className="text-muted-foreground">{r.group} · {r.category}</span>
                        <span className="rounded-lg bg-success-subtle px-2 text-xs font-medium text-success">{r.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label htmlFor="cl-taxid" className="font-medium">Tax ID</label>
                  <Input
                    id="cl-taxid"
                    data-focus="taxid"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={8}
                    value={taxId}
                    onChange={(e) => enterTaxId(e.target.value)}
                    aria-describedby="cl-taxid-status"
                    aria-invalid={state === "awaiting" || undefined}
                    className="tabular-nums sm:max-w-80"
                  />
                  <div id="cl-taxid-status">
                    {state === "onFile" && (
                      <div className="flex flex-col items-start gap-3 rounded-lg bg-warning-subtle px-4 py-3 animate-in fade-in duration-200">
                        <span className="font-medium text-warning">This company is already in the system</span>
                        <span>{ON_FILE.name} (tax ID {ON_FILE.taxId})</span>
                        <Button variant="outline" onClick={pick} disabled={!ready} className="bg-background">
                          Pick this one
                        </Button>
                      </div>
                    )}
                    {state === "awaiting" && (
                      <div className="flex items-start gap-2 rounded-lg bg-danger-subtle px-4 py-3 text-danger animate-in fade-in duration-200">
                        <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
                        <span>This company is still awaiting approval. Wait for that request instead of adding it again.</span>
                      </div>
                    )}
                    {state === "notFound" && (
                      <span className="text-muted-foreground">No match in the registry. Enter the details by hand.</span>
                    )}
                    {state === "typing" && <span className="text-muted-foreground">Tax IDs have 8 digits.</span>}
                  </div>
                </div>

                {state !== "onFile" && state !== "awaiting" && FIELDS.map((f) => (
                  <div key={f.id} className={cn("flex flex-col gap-2", f.wide && "sm:col-span-2")}>
                    <label htmlFor={`cl-${f.id}`} className="font-medium">{f.label}</label>
                    <div className="relative">
                      <Input
                        id={`cl-${f.id}`}
                        data-focus={`field-${f.id}`}
                        value={fields[f.id]}
                        readOnly={fromRegistry}
                        onChange={(e) => setFields((v) => ({ ...v, [f.id]: e.target.value }))}
                        aria-describedby={fromRegistry ? "cl-registry-note" : undefined}
                        className={cn(fromRegistry && "pr-10")}
                      />
                      {fromRegistry && (
                        <Lock aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                ))}

                {state === "registry" && (
                  <div className="flex flex-col items-start gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                    <span id="cl-registry-note" className="text-xs text-muted-foreground">
                      {manual ? "Entered by hand." : "From the government registry. Locked."}
                    </span>
                    {!manual && (
                      <Button variant="ghost" onClick={enterManually} disabled={!ready}>
                        <PencilLine aria-hidden="true" />
                        Enter manually
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <section aria-labelledby="cl-relationship" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
            <h3 id="cl-relationship" className="text-base font-semibold">Supplier relationship</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="cl-category" className="font-medium">Category</label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="cl-category" className="w-full">
                    <SelectValue placeholder="Choose a category…" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="cl-group" className="font-medium">Group company</label>
                <Select value={group} onValueChange={setGroup}>
                  <SelectTrigger id="cl-group" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GROUP_COMPANIES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          <div className="flex flex-col items-start gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted-foreground">After you submit: manager review, then finance sets it up.</span>
            <Button onClick={submit} disabled={!canSubmit} className={cn("min-w-44", DISABLED)}>
              <Send aria-hidden="true" />
              Submit request
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function Pair({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words sm:col-span-2">{value}</dd>
    </div>
  )
}
