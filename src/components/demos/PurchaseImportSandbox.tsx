import { useEffect, useRef, useState, type ReactNode } from "react"
import { AlertCircle, CheckCircle2, FileSpreadsheet, Lock, RotateCcw, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import ApprovalChain, { type ChainStep } from "./ApprovalChain"

// Purchase Approval sandbox (D17): item import with on-the-spot reconciliation.
// Two POs sent together, each its own request. PO 1 matches; PO 2 is off by NT$87.20 and blocked
// until it is fixed in the sheet and re-imported. Obviously fake data, English UI.

type Item = { name: string; qty: number; price: number }
type PoId = "a" | "b"

interface Po {
  id: PoId
  n: number
  supplier: string
  team: string
  warehouse: string
  arrival: string
  amount: number
  items: Item[]
  fixedItems?: Item[]
}

const POS: Po[] = [
  {
    id: "a",
    n: 1,
    supplier: "Sample Supplier A",
    team: "Brand A team",
    warehouse: "Warehouse A",
    arrival: "18 Jul",
    amount: 12480,
    items: [
      { name: "Item A1", qty: 96, price: 65 },
      { name: "Item A2", qty: 24, price: 110 },
      { name: "Item A3", qty: 60, price: 60 },
    ],
  },
  {
    id: "b",
    n: 2,
    supplier: "Sample Supplier C",
    team: "Food team",
    warehouse: "Warehouse D",
    arrival: "15 Jul",
    amount: 7000,
    items: [
      { name: "Item C1", qty: 120, price: 25 },
      { name: "Item C2", qty: 52, price: 21.8 },
      { name: "Item C3", qty: 40, price: 73.84 },
    ],
    fixedItems: [
      { name: "Item C1", qty: 120, price: 25 },
      { name: "Item C2", qty: 48, price: 21.8 },
      { name: "Item C3", qty: 40, price: 73.84 },
    ],
  },
]

// Who approves each PO after sending: starts from the team on the PO; levels follow the amount;
// the applicant (a team manager here) never approves their own PO, so that step is skipped.
const CHAINS: Record<PoId, ChainStep[]> = {
  a: [
    { id: "sent", title: "Sent", detail: "Sam Sample, Brand A team manager", state: "done" },
    { id: "m1", title: "Brand A team manager", detail: "That's you, so the chain moves up one level", state: "skipped" },
    { id: "m2", title: "Sales director", detail: "Robin Sample", state: "current" },
    { id: "log", title: "Logistics receiving team", detail: "Final step", state: "upcoming" },
  ],
  b: [
    { id: "sent", title: "Sent", detail: "Sam Sample, Brand A team manager", state: "done" },
    { id: "m1", title: "Food team manager", detail: "Pat Sample", state: "current" },
    { id: "log", title: "Logistics receiving team", detail: "Final step", state: "upcoming" },
  ],
}

const money = (n: number) => "NT$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const cents = (n: number) => Math.round(n * 100)
const total = (items: Item[]) => items.reduce((sum, it) => sum + cents(it.qty * it.price), 0) / 100

type Status = "pending" | "match" | "off"

export default function PurchaseImportSandbox() {
  const [imported, setImported] = useState<Record<PoId, boolean>>({ a: false, b: false })
  const [fixed, setFixed] = useState(false)
  const [sent, setSent] = useState<PoId[] | null>(null)
  const [announce, setAnnounce] = useState("")
  // Buttons stay disabled until React has hydrated, so a click on the server HTML is never lost.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  // Keyboard focus follows the change: the button that was pressed disappears, so focus moves
  // to the PO card (after Import / Fix), the results (after Send) or the first Import (after reset).
  const [focusTarget, setFocusTarget] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!focusTarget) return
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-focus="${focusTarget}"]`)
    if (focusTarget === "results" && rootRef.current) {
      // The sent view is shorter than the form: bring the sandbox top back into view instead of
      // letting the page jump, and keep the scroll instant when reduced motion is requested.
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

  const itemsOf = (po: Po) => (po.id === "b" && fixed && po.fixedItems ? po.fixedItems : po.items)
  const diffOf = (po: Po) => (cents(total(itemsOf(po))) - cents(po.amount)) / 100
  const statusOf = (po: Po): Status => (!imported[po.id] ? "pending" : diffOf(po) === 0 ? "match" : "off")
  const ready = POS.filter((po) => statusOf(po) === "match")
  const blocked = POS.filter((po) => statusOf(po) === "off")
  const pending = POS.filter((po) => statusOf(po) === "pending")

  function doImport(po: Po) {
    setImported((s) => ({ ...s, [po.id]: true }))
    setFocusTarget(`po-${po.id}`)
    const diff = diffOf(po)
    setAnnounce(
      diff === 0
        ? `PO ${po.n} imported: items match the PO amount. Ready to send.`
        : `PO ${po.n} imported: off by ${money(Math.abs(diff))}. It can't be sent until it matches.`
    )
  }

  function doFix() {
    setFixed(true)
    setFocusTarget("po-b")
    setAnnounce("PO 2 re-imported from the fixed sheet: items now match. Ready to send.")
  }

  function doSend() {
    const ids = ready.map((po) => po.id)
    setSent(ids)
    setFocusTarget("results")
    setAnnounce(`${ids.length} ${ids.length === 1 ? "PO" : "POs"} sent. Each goes through approval on its own.`)
  }

  function reset() {
    setImported({ a: false, b: false })
    setFixed(false)
    setSent(null)
    setFocusTarget("import-a")
    setAnnounce("Sandbox reset.")
  }

  const sendLabel = ready.length === 0 ? "Nothing ready to send" : `Send ${ready.length} ${ready.length === 1 ? "PO" : "POs"}`

  return (
    <div ref={rootRef} className="flex scroll-mt-24 flex-col gap-6 text-sm">
      <div aria-live="polite" className="sr-only">{announce}</div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="label-mono text-meta">New purchase request</span>
          <span className="text-lg font-semibold">2 POs in this submission</span>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Submission status">
          {sent !== null ? (
            <Chip tone="success">Sent {sent.length}</Chip>
          ) : (
            <>
              <Chip tone="success">Ready {ready.length}</Chip>
              {blocked.length > 0 && <Chip tone="danger">Needs fixing {blocked.length}</Chip>}
              {pending.length > 0 && <Chip tone="neutral">Not imported {pending.length}</Chip>}
            </>
          )}
        </div>
      </div>

      {sent === null ? (
        <>
          {POS.map((po) => (
            <PoCard key={po.id} po={po} items={itemsOf(po)} status={statusOf(po)} diff={diffOf(po)} onImport={() => doImport(po)} onFix={doFix} hydrated={hydrated} />
          ))}

          <div className="flex flex-col items-start gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted-foreground">
              {blocked.length > 0
                ? "A PO that doesn't match stays here until it's fixed."
                : pending.length > 0
                  ? "Import each PO to check it."
                  : "Every PO matches."}
            </span>
            <Button onClick={doSend} disabled={!hydrated || ready.length === 0} className="min-w-44 disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100">
              <Send aria-hidden="true" />
              {sendLabel}
            </Button>
          </div>
        </>
      ) : (
        <div data-focus="results" tabIndex={-1} aria-label="Sent POs and their approval chains" role="group" className="grid gap-4 rounded-lg md:grid-cols-2 animate-in fade-in duration-300">
          {POS.map((po) => (
            <div key={po.id} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">PO {po.n} · {po.supplier}</span>
                <span className="text-muted-foreground">{money(po.amount)}</span>
              </div>
              {sent.includes(po.id) ? (
                <ApprovalChain steps={CHAINS[po.id]} label={`Approval chain for PO ${po.n}`} />
              ) : (
                <p className="flex items-start gap-2 text-danger">
                  <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  Not sent: still off by {money(Math.abs(diffOf(po)))}.
                </p>
              )}
            </div>
          ))}
          <div className="md:col-span-2">
            <Button variant="outline" onClick={reset} disabled={!hydrated}>
              <RotateCcw aria-hidden="true" />
              Start over
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function Chip({ tone, children }: { tone: "success" | "danger" | "neutral"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-3 py-1 text-xs font-medium",
        tone === "success" && "bg-success-subtle text-success",
        tone === "danger" && "bg-danger-subtle text-danger",
        tone === "neutral" && "bg-card text-muted-foreground ring-1 ring-border"
      )}
    >
      <span aria-hidden="true" className={cn("size-2 rounded-full", tone === "success" ? "bg-success" : tone === "danger" ? "bg-danger" : "bg-muted-foreground")} />
      {children}
    </span>
  )
}

function PoCard({ po, items, status, diff, onImport, onFix, hydrated }: { po: Po; items: Item[]; status: Status; diff: number; onImport: () => void; onFix: () => void; hydrated: boolean }) {
  const headingId = `po-${po.id}-heading`
  return (
    <section
      aria-labelledby={headingId}
      data-focus={`po-${po.id}`}
      tabIndex={-1}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-card transition-colors duration-300",
        status === "off" ? "border-danger" : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
        <h3 id={headingId} className="text-base font-semibold">
          PO {po.n} · {po.supplier}
        </h3>
        {status === "match" && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-success-subtle px-2 py-1 text-xs font-medium text-success">
            <CheckCircle2 aria-hidden="true" className="size-3" /> Matches
          </span>
        )}
        {status === "off" && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-danger-subtle px-2 py-1 text-xs font-medium text-danger">
            <AlertCircle aria-hidden="true" className="size-3" /> Off by {money(Math.abs(diff))}
          </span>
        )}
        {status === "pending" && <span className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">Not imported</span>}
      </div>

      <dl className="grid grid-cols-2 gap-4 px-4 py-4 sm:px-6 sm:grid-cols-4">
        <Field label="Team" value={po.team} />
        <Field label="Warehouse" value={po.warehouse} />
        <Field label="Expected arrival" value={po.arrival} />
        <Field label="PO amount" value={money(po.amount)} />
      </dl>

      <div className="border-t border-border bg-muted px-4 py-4 sm:px-6">
        {status === "pending" ? (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2 text-muted-foreground">
              <FileSpreadsheet aria-hidden="true" className="mt-1 size-4 shrink-0" />
              Items come from the export tab of your own sheet.
            </span>
            <Button variant="outline" onClick={onImport} disabled={!hydrated} data-focus={`import-${po.id}`} aria-label={`Import items for PO ${po.n}`}>
              Import
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 animate-in fade-in duration-300">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left">
                <caption className="sr-only">Items in PO {po.n} (read-only)</caption>
                {/* Fixed column widths so PO 1 and PO 2 line up side by side. */}
                <colgroup>
                  <col />
                  <col className="w-16" />
                  <col className="hidden w-24 sm:table-column" />
                  <col className="w-28" />
                </colgroup>
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">Item</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Qty</th>
                    <th scope="col" className="hidden py-2 pr-4 text-right font-medium sm:table-cell">Unit price</th>
                    <th scope="col" className="py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.name} className="border-t border-border">
                      <td className="py-2 pr-4">{it.name}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{it.qty}</td>
                      <td className="hidden py-2 pr-4 text-right tabular-nums sm:table-cell">{it.price.toFixed(2)}</td>
                      <td className="py-2 text-right tabular-nums">{(cents(it.qty * it.price) / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border font-medium">
                    <td colSpan={2} className="py-2 pr-4">Items total</td>
                    <td className="hidden sm:table-cell" />
                    <td className={cn("py-2 text-right tabular-nums", status === "off" ? "text-danger" : "text-success")}>{money(total(items))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <span className="flex items-start gap-2 text-muted-foreground">
              <Lock aria-hidden="true" className="mt-1 size-4 shrink-0" />
              Items are read-only here. To change them, edit your sheet and import again.
            </span>
            {status === "off" && (
              <div className="flex flex-col items-start gap-3 rounded-lg bg-danger-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-danger">
                  Items total {money(Math.abs(diff))} {diff > 0 ? "more" : "less"} than the PO amount. This PO can't be sent yet.
                </span>
                <Button variant="outline" onClick={onFix} disabled={!hydrated}>
                  Fix in sheet &amp; re-import
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  )
}
