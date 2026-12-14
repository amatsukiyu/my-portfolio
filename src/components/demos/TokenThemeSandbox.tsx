import { useEffect, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import "./token-theme.css"

// BTSE Design System sandbox: one component (Input-Value + Selector, from the owner's Figma page), rendered only
// from semantic tokens. Day/Night swaps the semantic mapping; Brand swaps only the brand primitives; the Inspect
// panel shows, for each visible part, token -> primitive -> hex in the current theme. Token and primitive names are
// copied from her Figma variables table (her spelling "nuetral" kept); hex values were sampled from her
// screenshots. Parts whose token isn't in that table show no token name. "White-label A" is an illustrative
// sample brand. The colours live in token-theme.css (demo data, scoped), so no inline styles are needed.

type Mode = "day" | "night"
type Brand = "btse" | "sample"
type Placement = "standard" | "landing"
type State = "default" | "active" | "error" | "disable"

const BRANDS: Record<Brand, { label: string; hex: Record<"primary-dark" | "primary" | "primary-light", string> }> = {
  btse: { label: "BTSE", hex: { "primary-dark": "#2546A8", primary: "#2A51DB", "primary-light": "#58A7FA" } },
  sample: { label: "White-label A (sample)", hex: { "primary-dark": "#5B2A9E", primary: "#7C3AED", "primary-light": "#A78BFA" } },
}

const NEUTRAL = {
  white: { name: "Color/nuetral/white", hex: "#FFFFFF" },
  denimDark: { name: "Color/nuetral/denim-dark", hex: "#1B2030" },
  greyDarker: { name: "Color/nuetral/blue-grey-darker", hex: "#4D4E50" },
  greyLighter: { name: "Color/nuetral/blue-grey-lighter", hex: "#E1E2E3" },
  red: { name: "Color/accent/red", hex: "#E85F56" },
}

// Values from her board whose token names aren't shown in the variables table.
const BOARD: Record<Mode, { canvas: string; field: string; placeholder: string; landingField: string }> = {
  day: { canvas: "#FFFFFF", field: "#F0F1F8", placeholder: "#A5A9B2", landingField: "#FFFFFF" },
  night: { canvas: "#151923", field: "#202A4D", placeholder: "#46484D", landingField: "#151923" },
}

const STATES: { id: State; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "active", label: "Active (typing)" },
  { id: "error", label: "Error" },
  { id: "disable", label: "Disable" },
]

const BALANCE = "1,000.00"

interface Row {
  part: string
  sw: string
  token?: string
  primitive?: string
  hex: string
  brand?: boolean
}

function inspect(mode: Mode, brand: Brand, placement: Placement, state: State, hasValue: boolean, hovered: boolean): Row[] {
  const b = BRANDS[brand].hex
  const brandPrim = (k: keyof typeof b) => ({ primitive: `Color/brand/${k}`, hex: b[k], brand: true })
  const n500 = mode === "day" ? NEUTRAL.greyDarker : NEUTRAL.greyLighter
  const n800 = mode === "day" ? NEUTRAL.denimDark : NEUTRAL.white
  const landing = placement === "landing"
  const rows: Row[] = []

  rows.push(
    landing
      ? { part: "Background (landing band)", sw: "tt-sw-canvas", ...brandPrim("primary-dark") }
      : { part: "Background", sw: "tt-sw-canvas", hex: BOARD[mode].canvas }
  )
  rows.push(
    landing
      ? { part: "Label and balance", sw: "tt-sw-label", primitive: NEUTRAL.white.name, hex: NEUTRAL.white.hex }
      : { part: "Label and balance", sw: "tt-sw-label", token: "content_neutral-500", primitive: n500.name, hex: n500.hex }
  )
  rows.push({ part: "Field", sw: "tt-sw-field", hex: landing ? BOARD[mode].landingField : BOARD[mode].field })
  if (state === "error") rows.push({ part: "Field border (Error)", sw: "tt-sw-border", primitive: NEUTRAL.red.name, hex: NEUTRAL.red.hex })
  else if (state === "active" || (state === "default" && hovered))
    rows.push({ part: `Field border (${state === "active" ? "Active" : "Hover"})`, sw: "tt-sw-border", ...brandPrim("primary-light") })
  rows.push(
    hasValue
      ? { part: "Value", sw: "tt-sw-value", token: "content_neutral-800", primitive: n800.name, hex: n800.hex }
      : { part: "Placeholder (0.00)", sw: "tt-sw-placeholder", hex: BOARD[mode].placeholder }
  )
  rows.push({ part: "MAX", sw: "tt-sw-max", token: "content_primary-onColor", ...brandPrim("primary") })
  rows.push({ part: "Currency (USD)", sw: "tt-sw-currency", token: "content_neutral-800", primitive: n800.name, hex: n800.hex })
  if (state === "error") rows.push({ part: "Error message", sw: "tt-sw-error", token: "content_negative-400", primitive: NEUTRAL.red.name, hex: NEUTRAL.red.hex })
  return rows
}

export default function TokenThemeSandbox() {
  const [mode, setMode] = useState<Mode>("day")
  const [brand, setBrand] = useState<Brand>("btse")
  const [placement, setPlacement] = useState<Placement>("landing")
  const [state, setState] = useState<State>("default")
  const [value, setValue] = useState("")
  const [hovered, setHovered] = useState(false)
  const [announce, setAnnounce] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  // Controls stay disabled until React has hydrated, so a click on the server HTML is never lost.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  const focusInput = useRef(false)
  useEffect(() => {
    if (focusInput.current) inputRef.current?.focus()
    focusInput.current = false
  }, [state])

  function chooseState(s: State) {
    if (s === "active") focusInput.current = true
    setState(s)
    setAnnounce(`State: ${STATES.find((x) => x.id === s)?.label}.`)
  }

  function chooseMode(m: Mode) {
    setMode(m)
    setAnnounce(`${m === "day" ? "Day" : "Night"}: the semantic tokens now map to the ${m === "day" ? "Light" : "Dark"} primitives.`)
  }

  function chooseBrand(b: Brand) {
    setBrand(b)
    setAnnounce(`Brand: ${BRANDS[b].label}. Only the brand primitives changed.`)
  }

  function choosePlacement(p: Placement) {
    setPlacement(p)
    setAnnounce(p === "landing" ? "Placement: landing page, on the brand band." : "Placement: standard.")
  }

  function onInput(raw: string) {
    // Digits and one decimal point, at most two decimals.
    let v = raw.replace(/[^\d.]/g, "")
    const dot = v.indexOf(".")
    if (dot > -1) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "").slice(0, 2)
    setValue(v.slice(0, 12))
  }

  const rows = inspect(mode, brand, placement, state, value.length > 0, hovered)
  const disabled = state === "disable"
  const showBalance = state !== "default"

  return (
    <div
      className={cn(
        "tt-root grid gap-6 text-sm lg:grid-cols-12 lg:items-start",
        mode === "day" ? "tt-day" : "tt-night",
        brand === "btse" ? "tt-brand-btse" : "tt-brand-sample",
        placement === "landing" && "tt-landing",
        state === "error" && "tt-error"
      )}
    >
      <div aria-live="polite" className="sr-only">{announce}</div>

      <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <Segmented id="tt-mode" label="Mode" value={mode} onChange={chooseMode} ready={ready}
            options={[{ id: "day", label: "Day" }, { id: "night", label: "Night" }]} />
          <Segmented id="tt-brand" label="Brand" value={brand} onChange={chooseBrand} ready={ready}
            options={[{ id: "btse", label: "BTSE" }, { id: "sample", label: "White-label A (sample)" }]} />
          <Segmented id="tt-place" label="Placement" value={placement} onChange={choosePlacement} ready={ready}
            options={[{ id: "standard", label: "Standard" }, { id: "landing", label: "Landing page" }]} />
          <Segmented id="tt-state" label="State" value={state} onChange={chooseState} ready={ready} options={STATES} wide />
        </div>

        <section aria-labelledby="tt-preview" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="tt-preview" className="text-base font-semibold">Input-Value + Selector</h3>
            <span className="text-muted-foreground">{mode === "day" ? "Day" : "Night"} · {BRANDS[brand].label}</span>
          </div>
          <div className="tt-canvas rounded-xl border border-border px-4 py-12 transition-colors duration-300 motion-reduce:transition-none sm:px-12">
            <div className="mx-auto flex w-full max-w-md flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <label htmlFor="tt-amount" className="tt-label font-medium">From</label>
                {showBalance && (
                  <span className="tt-label text-xs">
                    Available Balance <span className="tabular-nums">{BALANCE}</span> USD
                  </span>
                )}
              </div>
              <div
                data-state={state}
                onPointerEnter={() => setHovered(true)}
                onPointerLeave={() => setHovered(false)}
                className="tt-field flex min-h-12 items-center gap-3 rounded-lg pl-4 pr-3"
              >
                <input
                  ref={inputRef}
                  id="tt-amount"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  value={value}
                  disabled={disabled}
                  onChange={(e) => onInput(e.target.value)}
                  onFocus={() => state === "default" && setState("active")}
                  onBlur={() => state === "active" && setState("default")}
                  aria-invalid={state === "error" || undefined}
                  aria-describedby={state === "error" ? "tt-error" : undefined}
                  className="tt-input min-h-11 w-full min-w-0 flex-1 text-right text-base font-semibold tabular-nums"
                />
                <button
                  type="button"
                  disabled={disabled || !ready}
                  onClick={() => { setValue(BALANCE.replace(/,/g, "")); setAnnounce(`Amount set to the available balance, ${BALANCE} USD.`) }}
                  className="tt-max min-h-11 shrink-0 rounded-lg px-2 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  MAX
                </button>
                <span aria-hidden="true" className="tt-divider h-4 w-px shrink-0" />
                <span className="tt-currency inline-flex shrink-0 items-center gap-1 font-semibold">
                  USD
                  <ChevronDown aria-hidden="true" className="size-4" />
                </span>
              </div>
              {state === "error" && (
                <span id="tt-error" className="tt-error-text text-xs">Error message</span>
              )}
            </div>
          </div>
          <span className="text-xs text-muted-foreground">
            Hover the field, type an amount, or press MAX. Sample balance.
          </span>
        </section>
      </div>

      <section aria-labelledby="tt-inspect" className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-5">
        <div className="flex flex-col gap-1">
          <h3 id="tt-inspect" className="text-base font-semibold">Inspect</h3>
          <span className="text-muted-foreground">Part · token → primitive → value</span>
        </div>
        <ul className="flex flex-col divide-y divide-border">
          {rows.map((r) => (
            <li key={r.part} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span aria-hidden="true" className={cn("tt-sw mt-1 size-4 shrink-0 rounded-lg transition-colors duration-300 motion-reduce:transition-none", r.sw)} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{r.part}</span>
                  {r.brand && (
                    <span className="rounded-lg bg-muted px-2 text-xs font-medium text-muted-foreground">Brand</span>
                  )}
                </span>
                <span className="tt-code text-muted-foreground">
                  {r.token ? <span className="text-foreground">{r.token}</span> : <span>Token name not shown</span>}
                  {r.primitive && <> → {r.primitive}</>}
                  {" → "}
                  <span className="text-foreground">{r.hex}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
        <span className="text-xs text-muted-foreground">
          Names and values from the Figma variables and board; parts are matched to tokens by colour. Switching
          brand changes only the rows marked Brand.
        </span>
      </section>
    </div>
  )
}

function Segmented<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  ready,
  wide = false,
}: {
  id: string
  label: string
  value: T
  options: { id: T; label: string }[]
  onChange: (v: T) => void
  ready: boolean
  wide?: boolean
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", wide && "sm:col-span-2")}>
      <span id={id} className="text-muted-foreground">{label}</span>
      <div role="group" aria-labelledby={id} className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
        {options.map((o) => (
          <Button
            key={o.id}
            variant="ghost"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            disabled={!ready}
            className="aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background"
          >
            {o.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
