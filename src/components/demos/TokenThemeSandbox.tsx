import { createContext, useContext, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronUp,
  CircleCheck,
  Columns2,
  Copy,
  Eye,
  EyeOff,
  MousePointer2,
  Search,
  Ticket,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import "./token-theme.css"

// BTSE Design System sandbox: a mini version of the owner's Figma library. Left: a component browser grouped by
// her component tree (component-based-design.png). Right: the selected component's page in her order
// (design-system-final-design.png): "Grab From Here" (live; follows the global Day/Night switch, or compares both side
// by side), "Styles & States"
// (her state names, only the states her board shows), "Tokens" (her variables table: token, Light, Dark) and
// "Rules" (only where her rule text is readable). Colours are BTSE's own, sampled from her images; they live in
// token-theme.css as classes, so no inline styles are needed. Components from the collage (design-system.png) and
// the Rewards Hub screens exist only in a light version there, so they show no Night instance.

type Theme = "day" | "night"
type St = "default" | "hover" | "active" | "typing" | "error" | "ideal" | "disable" | "loading" | "off" | "on" | "shown"
type CompId =
  | "text" | "select" | "value" | "valuesel" | "password" | "copy" | "search"
  | "toggle" | "coin" | "date" | "buttons" | "change"

interface Val { hex: string; prim?: string }
interface Row { key: string; part: string; token?: string; light: Val; dark: Val | null }
interface Comp {
  id: CompId
  name: string
  path: string[] // her tree: category, then group
  board: boolean // drawn on the Figma board in Day and Night (else: a light-only image)
  states: { id: St; label: string }[]
  preview: St[] // states shown above the Tokens table
  usage?: string[]
  rules?: { title: string; items: string[] }[]
  rows: Row[]
  source: string
}

// ---------------------------------------------------------------- token rows (names from her variables table)
const R = {
  canvas: { key: "canvas", part: "Background", light: { hex: "#FFFFFF" }, dark: { hex: "#151923" } },
  label: { key: "label", part: "Label", token: "content_neutral-500", light: { hex: "#4D4E50", prim: "Color/nuetral/blue-grey-darker" }, dark: { hex: "#E1E2E3", prim: "Color/nuetral/blue-grey-lighter" } },
  field: { key: "field", part: "Field", light: { hex: "#F0F1F8" }, dark: { hex: "#202A4D" } },
  ph: { key: "ph", part: "Placeholder and icons", light: { hex: "#A5A9B2" }, dark: { hex: "#46484D" } },
  value: { key: "value", part: "Value", token: "content_neutral-800", light: { hex: "#1B2030", prim: "Color/nuetral/denim-dark" }, dark: { hex: "#FFFFFF", prim: "Color/nuetral/white" } },
  border: { key: "border", part: "Border (Hover, Active)", light: { hex: "#58A7FA", prim: "Color/brand/primary-light" }, dark: null },
  errBorder: { key: "errBorder", part: "Border (Error)", light: { hex: "#E85F56", prim: "Color/accent/red" }, dark: null },
  err: { key: "err", part: "Error message", token: "content_negative-400", light: { hex: "#E85F56", prim: "Color/accent/red" }, dark: { hex: "#E85F56", prim: "Color/accent/red" } },
  max: { key: "max", part: "MAX", token: "content_primary-onColor", light: { hex: "#2A51DB", prim: "Color/brand/primary" }, dark: { hex: "#2A51DB", prim: "Color/brand/primary" } },
  band: { key: "band", part: "Landing Page band", light: { hex: "#2546A8", prim: "Color/brand/primary-dark" }, dark: { hex: "#2546A8", prim: "Color/brand/primary-dark" } },
  bandText: { key: "bandText", part: "Label on the band", light: { hex: "#FFFFFF", prim: "Color/nuetral/white" }, dark: { hex: "#FFFFFF", prim: "Color/nuetral/white" } },
  copyIcon: { key: "copyIcon", part: "Copy icon", light: { hex: "#2A51DB", prim: "Color/brand/primary" }, dark: { hex: "#2A51DB", prim: "Color/brand/primary" } },
} satisfies Record<string, Row>

const light = (key: string, part: string, hex: string): Row => ({ key, part, light: { hex }, dark: null })

const SIZES = {
  title: "The usage between different sizes:",
  items: ['XL: H56 Special. Only use in "buy (OTC)", streaming quote', "L: H48 Primary", "S: H32 Secondary. Ex: History → Calendar"],
}
const PW_RULES = ["both lower (a-z) and upper (A-Z) case letters", "at least one number (0-9)", "at least 8 characters", "both new password fields must match"]

const COMPS: Comp[] = [
  {
    id: "text", name: "Input-Text", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [
      { id: "default", label: "Default" }, { id: "hover", label: "Hover" }, { id: "active", label: "Active" }, { id: "typing", label: "Typing" },
      { id: "error", label: "Error" }, { id: "disable", label: "Disable" }, { id: "ideal", label: "Ideal" }, { id: "loading", label: "Loading" },
    ],
    preview: ["default", "error"],
    rules: [SIZES],
    rows: [R.canvas, R.label, R.field, R.ph, R.value, R.border, R.errBorder, R.err],
  },
  {
    id: "select", name: "Input-Select", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [
      { id: "default", label: "Default" }, { id: "hover", label: "Hover" }, { id: "active", label: "Active" },
      { id: "error", label: "Error" }, { id: "ideal", label: "Ideal" }, { id: "disable", label: "Disable" },
    ],
    preview: ["default", "error"],
    rows: [R.canvas, R.label, R.field, R.ph, R.value, R.border, R.errBorder, R.err],
  },
  {
    id: "value", name: "Input-Value", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [
      { id: "default", label: "Default" }, { id: "hover", label: "Hover" }, { id: "active", label: "Active" },
      { id: "error", label: "Error" }, { id: "ideal", label: "Ideal" }, { id: "disable", label: "Disable" },
    ],
    preview: ["default", "error"],
    rules: [{ title: "Rules:", items: ['Placeholder: "0.00" when there are no minimum and maximum limits', 'Placeholder: "Min$$-Max$$" when there are limits', "Numbers align right"] }],
    rows: [R.canvas, R.label, R.field, R.ph, R.value, R.max, R.border, R.errBorder, R.err],
  },
  {
    id: "valuesel", name: "Input-Value + Selector", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [
      { id: "default", label: "Default" }, { id: "hover", label: "Hover" }, { id: "active", label: "Active" },
      { id: "error", label: "Error" }, { id: "ideal", label: "Ideal" }, { id: "disable", label: "Disable" },
    ],
    preview: ["ideal", "error"],
    usage: ["Landing Page: use in coloured background, e.g. Convert Landing Page"],
    rows: [R.canvas, R.label, R.field, R.ph, R.value, R.max, R.border, R.errBorder, R.err, R.band, R.bandText],
  },
  {
    id: "password", name: "Input-Password", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [{ id: "default", label: "Default" }, { id: "active", label: "Active" }, { id: "typing", label: "Typing" }, { id: "ideal", label: "Ideal" }],
    preview: ["default", "ideal"],
    rules: [{ title: "Create a password that contains:", items: PW_RULES }],
    rows: [R.canvas, R.label, R.field, R.ph, R.value, R.border],
  },
  {
    id: "copy", name: "Input-Copy", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [{ id: "default", label: "Default" }, { id: "hover", label: "Hover" }, { id: "active", label: "Active" }],
    preview: ["default"],
    usage: ["AMA", "2FA Verification", "Deposit Address", "Referral Code/ Link"],
    rows: [R.canvas, R.field, R.value, R.copyIcon],
  },
  {
    id: "search", name: "Input-Search", path: ["Forms", "Input groups"], board: true, source: "Figma board",
    states: [{ id: "default", label: "Default" }, { id: "active", label: "Active" }, { id: "error", label: "Error" }, { id: "ideal", label: "Ideal" }],
    preview: ["default", "error"],
    usage: ["Inside Dropdown Menu"],
    rows: [R.canvas, R.field, R.ph, R.value, R.border, R.errBorder, R.err],
  },
  {
    id: "toggle", name: "Toggle", path: ["Forms", "Toggles group"], board: false, source: "Design-system collage",
    states: [{ id: "off", label: "Off" }, { id: "on", label: "On" }],
    preview: ["shown"],
    rows: [light("tCanvas", "Background (collage card)", "#E5E6FA"), light("tOffTrack", "Track (off)", "#FFFFFF"), light("tOffKnob", "Knob (off)", "#CED5E1"), light("tOnTrack", "Track (on)", "#31B5FF"), light("tOnKnob", "Knob (on)", "#FFFFFF")],
  },
  {
    id: "coin", name: "Coin Selector", path: ["Forms", "Selected Menus"], board: false, source: "Design-system collage",
    states: [{ id: "shown", label: "As shown" }],
    preview: ["shown"],
    rows: [light("cCard", "Card", "#FFFFFF"), light("cSearch", "Search field", "#F1F4F8"), light("cPh", "Search placeholder", "#B1B9C4"), light("cName", "Coin name", "#4B5566"), light("cAmount", "Amount", "#808D9F"), light("cRow", "Selected row", "#F8FCFE"), light("cCheck", "Check", "#015FE5")],
  },
  {
    id: "date", name: "Datepickers", path: ["Forms", "Selected Menus"], board: true, source: "Figma board (Input-Calendar) and design-system collage (month)",
    states: [{ id: "default", label: "Default" }, { id: "active", label: "Active" }, { id: "error", label: "Error" }, { id: "ideal", label: "Ideal" }],
    preview: ["ideal"],
    usage: ["Input-Calendar: inside Date Picker Dropdown"],
    rows: [R.canvas, R.field, R.ph, R.value, R.border, R.errBorder, R.err,
      light("dCard", "Calendar card", "#EAE9FC"), light("dHeader", "Month (2021 Nov)", "#35456A"), light("dWeek", "Weekdays and arrows", "#7584A7"), light("dDay", "Dates", "#4B5566"),
      light("dToday", "Highlighted date (10)", "#015FE5"), light("dSel", "Selected date", "#0459E3"), light("dRange", "Range", "#DCDEF4"), light("dOff", "Unavailable dates", "#C0C7D6")],
  },
  {
    id: "buttons", name: "Buttons", path: ["Elements"], board: false, source: "Rewards Hub screens",
    states: [{ id: "shown", label: "As shown" }],
    preview: ["shown"],
    rows: [light("bFill", "Button", "#025FE6"), light("bText", "Button text", "#FFFFFF")],
  },
  {
    id: "change", name: "+0.25% / -0.25%", path: ["Elements"], board: false, source: "Design-system collage",
    states: [{ id: "shown", label: "As shown" }],
    preview: ["shown"],
    rows: [light("gCard", "Background (collage card)", "#E5E6FA"), light("gText", "Up: text", "#04B34B"), light("gBg", "Up: fill", "#B7DBDA"), light("rText", "Down: text", "#FF5B5A"), light("rBg", "Down: fill", "#EAC9DA")],
  },
]

const GROUPS: { label: string; ids: CompId[] }[] = [
  { label: "Forms / Input groups", ids: ["text", "select", "value", "valuesel", "password", "copy", "search"] },
  { label: "Forms / Toggles group", ids: ["toggle"] },
  { label: "Forms / Selected Menus", ids: ["coin", "date"] },
  { label: "Elements", ids: ["buttons", "change"] },
]
const byId = (id: CompId) => COMPS.find((c) => c.id === id)!

// ---------------------------------------------------------------- highlight (Tokens tab: row -> part)
const Hl = createContext<string | null>(null)
function P({ k, className, children, as = "span" }: { k: string; className?: string; children?: ReactNode; as?: "span" | "div" }) {
  const hl = useContext(Hl)
  const Tag = as
  return (
    <Tag data-part={k} className={cn(className, hl === k && "ds-hl")}>
      {children}
    </Tag>
  )
}

// ---------------------------------------------------------------- board field primitives
function Label({ children, extra, k = "label" }: { children: ReactNode; extra?: ReactNode; k?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <P k={k} className="ds-label text-xs">{children}</P>
      {extra}
    </div>
  )
}
function Shell({ st, children, className, live = false, k = "field" }: { st?: St; children: ReactNode; className?: string; live?: boolean; k?: string }) {
  const hl = useContext(Hl)
  const borderHl = (hl === "border" && (st === "hover" || st === "active" || st === "typing")) || (hl === "errBorder" && st === "error")
  return (
    <div
      data-part={k}
      className={cn(
        "ds-field flex min-h-11 items-center gap-2 rounded-lg px-3",
        st && `is-${st}`,
        live && "ds-live",
        className,
        (hl === k || borderHl) && "ds-hl"
      )}
    >
      {children}
    </div>
  )
}
const Ph = ({ children }: { children: ReactNode }) => <P k="ph" className="ds-ph">{children}</P>
const Vt = ({ children, className }: { children: ReactNode; className?: string }) => <P k="value" className={cn("ds-value font-medium", className)}>{children}</P>
const Caret = () => <span aria-hidden="true" className="ds-caret inline-block h-4 w-px" />
const Err = ({ children = "error message" }: { children?: ReactNode }) => <P k="err" className="ds-err text-xs">{children}</P>
const Icon = ({ children }: { children: ReactNode }) => <P k="ph" className="ds-ph inline-flex shrink-0">{children}</P>

// ---------------------------------------------------------------- static renders (Styles & States, Tokens)
function StaticComp({ id, st }: { id: CompId; st: St }) {
  const filled = st === "typing" || st === "error" || st === "ideal"
  switch (id) {
    case "text":
      return (
        <div className="flex flex-col gap-2">
          <Label>label</Label>
          <Shell st={st}>
            <span className="flex flex-1 items-center">
              {filled ? <Vt>label</Vt> : st === "active" ? null : <Ph>label</Ph>}
              {(st === "active" || st === "typing") && <Caret />}
            </span>
            {st === "typing" && <Icon><XCircle className="size-4" /></Icon>}
            {st === "loading" && <Icon><Bars /></Icon>}
          </Shell>
          {st === "error" && <Err />}
        </div>
      )
    case "select":
      return (
        <div className="flex flex-col gap-2">
          <Label>label</Label>
          <Shell st={st}>
            <span className="flex-1">{filled || st === "active" ? <Vt>label</Vt> : <Ph>label</Ph>}</span>
            <Icon>{st === "active" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}</Icon>
          </Shell>
          {st === "error" && <Err />}
        </div>
      )
    case "value":
      return (
        <div className="flex flex-col gap-2">
          <Label>Buy</Label>
          <Shell st={st}>
            <span className="flex flex-1 items-center justify-end">
              {st === "active" ? <Caret /> : filled ? <Vt>label</Vt> : <Ph>label</Ph>}
            </span>
            <P k="max" className="ds-max font-semibold">MAX</P>
            <span aria-hidden="true" className="ds-divider h-4 w-px" />
            <P k="label" className="ds-label">USDT</P>
          </Shell>
          {st === "error" && <Err />}
        </div>
      )
    case "valuesel":
      return <ValueSel st={st} />
    case "password":
      return (
        <div className="flex flex-col gap-2">
          <Label>Password</Label>
          <Shell st={st}>
            <span className="flex flex-1 items-center">
              {st === "typing" && <Vt>*****</Vt>}
              {st === "ideal" && <Vt>**********</Vt>}
              {(st === "active" || st === "typing") && <Caret />}
            </span>
            {st === "typing" && <Icon><XCircle className="size-4" /></Icon>}
            <Icon>{st === "typing" || st === "ideal" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Icon>
          </Shell>
          {st !== "default" && <Checklist met={PW_RULES.map(() => st === "ideal")} />}
        </div>
      )
    case "copy":
      return (
        <Shell st={st === "default" ? undefined : st} className="pr-1">
          <Vt className="flex-1 truncate">https://www.btse.com/ama/</Vt>
          <P k="copyIcon" className={cn("ds-copy inline-flex size-8 items-center justify-center rounded-lg", st !== "default" && "is-on")}>
            <Copy className="size-4" />
          </P>
        </Shell>
      )
    case "search":
      return (
        <div className="flex flex-col gap-2">
          <Shell st={st} className="max-w-60">
            <Icon><Search className="size-4" /></Icon>
            {st === "default" ? <Ph>Search</Ph> : <Vt>Search</Vt>}
          </Shell>
          {st === "error" && <Err />}
        </div>
      )
    case "date":
      return (
        <div className="flex flex-col gap-2">
          <Shell st={st} className="max-w-60">
            <Icon><CalendarDays className="size-4" /></Icon>
            {st === "default" ? <Ph>Enter Date</Ph> : <Vt>2021-11-18</Vt>}
          </Shell>
          {st === "error" && <Err />}
        </div>
      )
    case "toggle":
      return st === "shown" ? (
        <div className="flex gap-4"><ToggleLook on={false} /><ToggleLook on /></div>
      ) : (
        <ToggleLook on={st === "on"} />
      )
    case "coin":
      return <CoinList selected="AAVE" query="" />
    case "buttons":
      return <ButtonsSet />
    case "change":
      return <ChangeSet />
  }
}

function ValueSel({ st, landing = false, value, onValue, live = false }: { st?: St; landing?: boolean; value?: string; onValue?: (v: string) => void; live?: boolean }) {
  const inputId = useId()
  const showBalance = landing || (st !== undefined && st !== "default") || live
  const filled = st === "error" || st === "ideal"
  const field = (
    <div className="flex flex-col gap-2">
      <Label
        k={landing ? "bandText" : "label"}
        extra={showBalance && (
          <P k={landing ? "bandText" : "label"} className={cn("text-xs", landing ? "ds-band-text" : "ds-label")}>
            Available Balance <span className="tabular-nums">8,567,613.00</span> USD
          </P>
        )}
      >
        {live ? <label htmlFor={inputId}>From</label> : "From"}
      </Label>
      <Shell st={st} live={live}>
        <span className="flex min-w-0 flex-1 items-center justify-end">
          {live ? (
            <input
              id={inputId}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={value}
              onChange={(e) => onValue?.(cleanAmount(e.target.value))}
              className="ds-input min-h-11 w-full min-w-0 text-right font-medium tabular-nums"
            />
          ) : st === "active" ? (
            <Caret />
          ) : filled ? (
            <Vt>{landing && st === "ideal" ? "1,580" : landing ? "0.00" : "label"}</Vt>
          ) : (
            <Ph>{landing ? "0.00" : "label"}</Ph>
          )}
        </span>
        {live ? (
          <button type="button" onClick={() => onValue?.("8567613.00")} className="ds-max min-h-11 min-w-11 shrink-0 rounded-lg px-1 font-semibold">
            <P k="max">MAX</P>
          </button>
        ) : (
          <P k="max" className="ds-max font-semibold">MAX</P>
        )}
        <span aria-hidden="true" className="ds-divider h-4 w-px shrink-0" />
        <Vt className="shrink-0 font-semibold">USD</Vt>
        <Icon><ChevronDown className="size-4" /></Icon>
      </Shell>
      {st === "error" && <Err />}
    </div>
  )
  return landing ? <P k="band" as="div" className="ds-band rounded-lg px-4 py-4">{field}</P> : field
}

function Checklist({ met }: { met: boolean[] }) {
  return (
    <div className="flex flex-col gap-1">
      <P k="label" className="ds-label text-xs">Create a password that contains:</P>
      <ul className="flex flex-col gap-1">
        {PW_RULES.map((r, i) => (
          <li key={r} className="ds-label flex items-center gap-2 text-xs">
            <CircleCheck aria-hidden="true" className={cn("size-4 shrink-0 transition-colors duration-200 motion-reduce:transition-none", met[i] ? "ds-value" : "ds-ph")} />
            <span>{r}</span>
            <span className="sr-only">{met[i] ? "(met)" : "(not met yet)"}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Bars() {
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-px">
      <span className="h-2 w-px bg-current" />
      <span className="h-3 w-px bg-current" />
      <span className="h-2 w-px bg-current" />
    </span>
  )
}

function ToggleLook({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={cn("ds-track inline-flex h-6 w-11 items-center rounded-full px-1 transition-colors duration-200 motion-reduce:transition-none", on && "is-on")}>
      <P k={on ? "tOnKnob" : "tOffKnob"} className={cn("ds-knob size-4 rounded-full transition-transform duration-200 motion-reduce:transition-none", on && "translate-x-5")} />
    </span>
  )
}

// ---------------------------------------------------------------- collage components
const COINS = [
  { sym: "AAVE", amount: "150,000.000000" },
  { sym: "BTC", amount: "0" },
  { sym: "BAL", amount: "5,000.000000" },
  { sym: "WGBPWGBP", amount: "150,000.000000" },
]

function CoinList({ selected, query, onPick, live = false }: { selected: string; query: string; onPick?: (s: string) => void; live?: boolean }) {
  const list = COINS.filter((c) => c.sym.toLowerCase().includes(query.trim().toLowerCase()))
  if (list.length === 0) return <P k="cAmount" className="ds-c-amount px-3 py-2 text-sm">No match</P>
  return (
    <ul role={live ? "listbox" : undefined} aria-label={live ? "Coins" : undefined} className="flex flex-col gap-1">
      {list.map((c) => {
        const sel = c.sym === selected
        const inner = (
          <>
            <span aria-hidden="true" className="ds-c-avatar flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">{c.sym[0]}</span>
            <P k="cName" className="ds-c-name min-w-0 flex-1 truncate text-left text-base font-medium">{c.sym}</P>
            <P k="cAmount" className="ds-c-amount text-xs tabular-nums">{c.amount}</P>
            <span className="inline-flex size-4 shrink-0">{sel && <P k="cCheck" className="ds-c-check inline-flex"><Check aria-hidden="true" className="size-4" strokeWidth={3} /></P>}</span>
          </>
        )
        const rowCls = cn("flex min-h-11 w-full items-center gap-2 rounded-lg px-2 sm:gap-3 sm:px-3", sel && "ds-c-row", sel && "is-sel")
        return (
          <li key={c.sym} role={live ? "option" : undefined} aria-selected={live ? sel : undefined}>
            {live ? (
              <button type="button" onClick={() => onPick?.(c.sym)} className={cn(rowCls, "ds-c-hover")}>{inner}</button>
            ) : (
              <P k={sel ? "cRow" : "cCard"} as="div" className={rowCls}>{inner}</P>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function ButtonsSet({ live = false }: { live?: boolean }) {
  const Tag = live ? "button" : "span"
  return (
    <div className="flex flex-wrap items-center gap-3">
      {["Deposit", "Trade", "Redeem"].map((b) => (
        <Tag key={b} type={live ? "button" : undefined} className="ds-btn inline-flex min-h-11 items-center rounded-lg px-4 text-base font-medium"><P k="bText">{b}</P></Tag>
      ))}
      <Tag type={live ? "button" : undefined} className="ds-btn inline-flex min-h-12 items-center gap-2 rounded-lg px-6 text-lg font-semibold">
        <Ticket aria-hidden="true" className="size-5" />
        <P k="bText">Voucher Code</P>
      </Tag>
    </div>
  )
}

function ChangeSet() {
  return (
    <div className="flex flex-col items-start gap-3">
      <P k="gBg" className="ds-up rounded-lg px-2 py-1 text-lg font-semibold tabular-nums"><P k="gText">+0.25%</P></P>
      <P k="rBg" className="ds-down rounded-lg px-2 py-1 text-lg font-semibold tabular-nums"><P k="rText">-0.25%</P></P>
    </div>
  )
}

// ---------------------------------------------------------------- live components (Grab From Here)
function cleanAmount(raw: string) {
  let v = raw.replace(/[^\d.]/g, "")
  const dot = v.indexOf(".")
  if (dot > -1) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "").slice(0, 2)
  return v.slice(0, 12)
}

function LiveText() {
  const [v, setV] = useState("")
  const id = useId()
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-col gap-2">
      <Label><label htmlFor={id}>label</label></Label>
      <Shell live>
        <input ref={ref} id={id} value={v} onChange={(e) => setV(e.target.value)} placeholder="label" autoComplete="off" className="ds-input min-h-11 w-full min-w-0 flex-1 font-medium" />
        {v && (
          <button type="button" aria-label="Clear" onClick={() => { setV(""); ref.current?.focus() }} className="ds-ph inline-flex size-11 shrink-0 items-center justify-center rounded-lg">
            <XCircle aria-hidden="true" className="size-4" />
          </button>
        )}
      </Shell>
    </div>
  )
}

const OPTIONS = ["Option 1", "Option 2", "Option 3"]
function LiveSelect() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const id = useId()
  const btn = useRef<HTMLButtonElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [open])
  function pick(i: number) {
    setValue(OPTIONS[i]); setOpen(false); btn.current?.focus()
  }
  function onKey(e: KeyboardEvent) {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setOpen(true); return }
    if (!open) return
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(OPTIONS.length - 1, a + 1)) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(active) }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false) }
  }
  return (
    <div ref={wrap} className="relative flex flex-col gap-2">
      <Label><span id={`${id}-l`}>label</span></Label>
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-l ${id}-v`}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKey}
        className={cn("ds-field ds-live flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left", open && "is-active")}
      >
        <span id={`${id}-v`} className="flex-1">{value ? <span className="ds-value font-medium">{value}</span> : <span className="ds-ph">label</span>}</span>
        <span className="ds-ph inline-flex">{open ? <ChevronUp aria-hidden="true" className="size-4" /> : <ChevronDown aria-hidden="true" className="size-4" />}</span>
      </button>
      {open && (
        <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-l`} className="ds-menu absolute top-full right-0 left-0 z-10 mt-1 flex flex-col rounded-lg py-1">
          {OPTIONS.map((o, i) => (
            <li
              key={o}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={value === o}
              onMouseDown={(e) => { e.preventDefault(); pick(i) }}
              onMouseEnter={() => setActive(i)}
              className={cn("ds-value flex min-h-11 cursor-pointer items-center justify-between px-3", i === active && "ds-menu-active")}
            >
              {o}
              {value === o && <Check aria-hidden="true" className="ds-max size-4" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function LiveValue() {
  const [v, setV] = useState("")
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label><label htmlFor={id}>Buy</label></Label>
      <Shell live>
        <input id={id} inputMode="decimal" autoComplete="off" placeholder="0.00" value={v} onChange={(e) => setV(cleanAmount(e.target.value))} className="ds-input min-h-11 w-full min-w-0 flex-1 text-right font-medium tabular-nums" />
        <span className="ds-max shrink-0 font-semibold">MAX</span>
        <span aria-hidden="true" className="ds-divider h-4 w-px shrink-0" />
        <span className="ds-label shrink-0">USDT</span>
      </Shell>
    </div>
  )
}

function LiveValueSel() {
  const [a, setA] = useState("")
  const [b, setB] = useState("")
  return (
    <div className="flex flex-col gap-4">
      <ValueSel live value={a} onValue={setA} />
      <ValueSel live landing value={b} onValue={setB} />
    </div>
  )
}

function LivePassword({ announce }: { announce: (s: string) => void }) {
  const [pw, setPw] = useState("")
  const [pw2, setPw2] = useState("")
  const [show, setShow] = useState(false)
  const id = useId()
  const met = [/[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), pw.length >= 8, pw.length > 0 && pw === pw2]
  const count = met.filter(Boolean).length
  const prev = useRef(count)
  useEffect(() => {
    if (count !== prev.current) announce(`${count} of 4 password requirements met.`)
    prev.current = count
  }, [count, announce])
  const field = (fid: string, label: string, val: string, set: (s: string) => void) => (
    <div className="flex flex-col gap-2">
      <Label><label htmlFor={fid}>{label}</label></Label>
      <Shell live className="pr-1">
        <input id={fid} type={show ? "text" : "password"} value={val} onChange={(e) => set(e.target.value)} autoComplete="new-password" className="ds-input min-h-11 w-full min-w-0 flex-1 font-medium" />
        <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow((s) => !s)} className="ds-ph inline-flex size-11 shrink-0 items-center justify-center rounded-lg">
          {show ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        </button>
      </Shell>
    </div>
  )
  return (
    <div className="flex flex-col gap-3">
      {field(`${id}-a`, "Password", pw, setPw)}
      {field(`${id}-b`, "Confirm password", pw2, setPw2)}
      <Checklist met={met} />
    </div>
  )
}

function LiveCopy({ announce }: { announce: (s: string) => void }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(t)
  }, [copied])
  async function copy() {
    try { await navigator.clipboard?.writeText("https://www.btse.com/ama/") } catch { /* clipboard may be blocked; the demo still confirms */ }
    setCopied(true)
    announce("Link copied.")
  }
  return (
    <div className="flex flex-col gap-2">
      <Shell live className="pr-1">
        <span className="ds-value min-w-0 flex-1 truncate font-medium">https://www.btse.com/ama/</span>
        <button type="button" aria-label="Copy link" onClick={copy} className="ds-copy ds-copy-live inline-flex size-11 shrink-0 items-center justify-center rounded-lg">
          {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
        </button>
      </Shell>
      <span className={cn("ds-label text-xs", !copied && "invisible")}>Copied</span>
    </div>
  )
}

function LiveSearch() {
  const [v, setV] = useState("")
  const id = useId()
  return (
    <Shell live className="max-w-60">
      <span className="ds-ph inline-flex shrink-0"><Search aria-hidden="true" className="size-4" /></span>
      <label htmlFor={id} className="sr-only">Search</label>
      <input id={id} type="search" value={v} onChange={(e) => setV(e.target.value)} placeholder="Search" autoComplete="off" className="ds-input min-h-11 w-full min-w-0 flex-1 font-medium" />
    </Shell>
  )
}

function LiveToggle() {
  const [a, setA] = useState(false)
  const [b, setB] = useState(true)
  const sw = (on: boolean, set: (v: boolean) => void, label: string) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg">
      <ToggleLook on={on} />
    </button>
  )
  return <div className="flex gap-4">{sw(a, setA, "Toggle 1")}{sw(b, setB, "Toggle 2")}</div>
}

function LiveCoin({ announce }: { announce: (s: string) => void }) {
  const [q, setQ] = useState("")
  const [sel, setSel] = useState("AAVE")
  const id = useId()
  return (
    <div className="ds-c-card flex flex-col gap-2 rounded-xl p-3">
      <div className="ds-c-search flex min-h-11 items-center gap-2 rounded-lg px-3">
        <Search aria-hidden="true" className="ds-c-ph size-4 shrink-0" />
        <label htmlFor={id} className="sr-only">Search coins</label>
        <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" autoComplete="off" className="ds-c-input min-h-11 w-full min-w-0 flex-1" />
      </div>
      <CoinList live selected={sel} query={q} onPick={(s) => { setSel(s); announce(`${s} selected.`) }} />
    </div>
  )
}

// November 2021 starts on a Monday; 29 and 30 are greyed out in her collage.
const NOV = Array.from({ length: 30 }, (_, i) => i + 1)
const OFF = new Set([29, 30])
const fmt = (d: number) => `2021-11-${String(d).padStart(2, "0")}`

function LiveDate({ announce }: { announce: (s: string) => void }) {
  const [start, setStart] = useState<number | null>(20)
  const [end, setEnd] = useState<number | null>(28)
  function pick(d: number) {
    if (start === null || end !== null) { setStart(d); setEnd(null); announce(`Start date ${fmt(d)}. Pick an end date.`); return }
    const [a, b] = d < start ? [d, start] : [start, d]
    setStart(a); setEnd(b); announce(`Range ${fmt(a)} to ${fmt(b)}.`)
  }
  const inRange = (d: number) => start !== null && end !== null && d > start && d < end
  const text = start === null ? null : end === null ? `${fmt(start)} -` : `${fmt(start)} - ${fmt(end)}`
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 max-sm:px-1">
      <Shell live className="w-full">
        <span className="ds-ph inline-flex shrink-0"><CalendarDays aria-hidden="true" className="size-4" /></span>
        {text ? <span className="ds-value font-medium tabular-nums">{text}</span> : <span className="ds-ph">Enter Date</span>}
      </Shell>
      <P k="dCard" as="div" className="ds-cal flex flex-col gap-2 rounded-xl px-0.5 py-3 sm:p-3">
        <div className="flex items-center justify-between px-2 sm:px-0">
          <span aria-hidden="true" className="ds-cal-week flex gap-1"><ChevronsLeft className="size-4" /><ChevronLeft className="size-4" /></span>
          <P k="dHeader" className="ds-cal-head text-base font-semibold">2021 Nov</P>
          <span aria-hidden="true" className="ds-cal-week flex gap-1"><ChevronRight className="size-4" /><ChevronsRight className="size-4" /></span>
        </div>
        <div className="grid grid-cols-7 text-center" role="group" aria-label="November 2021">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => (
            <P key={w} k="dWeek" className="ds-cal-week py-1 text-xs">{w}</P>
          ))}
          <span aria-hidden="true" />
          {NOV.map((d) => {
            const isEnd = d === start || d === end
            const off = OFF.has(d)
            return (
              <span key={d} className={cn("flex items-center justify-center py-px", inRange(d) && "ds-cal-range")}>
                <button
                  type="button"
                  disabled={off}
                  aria-pressed={isEnd}
                  aria-label={`${d} November 2021${off ? ", unavailable" : ""}`}
                  onClick={() => pick(d)}
                  className={cn(
                    "flex size-11 items-center justify-center rounded-full text-sm tabular-nums",
                    off ? "ds-cal-off" : isEnd ? "ds-cal-sel" : d === 10 ? "ds-cal-today" : "ds-cal-day"
                  )}
                >
                  {d}
                </button>
              </span>
            )
          })}
        </div>
      </P>
    </div>
  )
}

function Live({ id, announce }: { id: CompId; announce: (s: string) => void }) {
  switch (id) {
    case "text": return <LiveText />
    case "select": return <LiveSelect />
    case "value": return <LiveValue />
    case "valuesel": return <LiveValueSel />
    case "password": return <LivePassword announce={announce} />
    case "copy": return <LiveCopy announce={announce} />
    case "search": return <LiveSearch />
    case "toggle": return <LiveToggle />
    case "coin": return <LiveCoin announce={announce} />
    case "date": return <LiveDate announce={announce} />
    case "buttons": return <ButtonsSet live />
    case "change": return <ChangeSet />
  }
}

// Night instances on the board exist for these; the Datepickers month and the collage parts are light-only.
function LiveNight({ id, announce }: { id: CompId; announce: (s: string) => void }) {
  if (id === "date") {
    return (
      <Shell className="w-full">
        <Icon><CalendarDays className="size-4" /></Icon>
        <Ph>Enter Date</Ph>
      </Shell>
    )
  }
  return <Live id={id} announce={announce} />
}

// ---------------------------------------------------------------- the sandbox
type Tab = "grab" | "states" | "tokens" | "rules"

export default function TokenThemeSandbox() {
  const [compId, setCompId] = useState<CompId>("valuesel")
  const [theme, setTheme] = useState<Theme>("day")
  const [tab, setTab] = useState<Tab>("grab")
  const [compare, setCompare] = useState(false)
  const [pointer, setPointer] = useState(false)
  const [hl, setHl] = useState<string | null>(null)
  const [announce, setAnnounce] = useState("")
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const comp = byId(compId)
  const selectId = useId()

  function choose(id: CompId) {
    setCompId(id)
    setHl(null)
    if (tab === "rules" && !byId(id).rules) setTab("grab")
    setAnnounce(`${byId(id).name} selected.`)
  }

  const crumb = [...comp.path, comp.name].join(" / ")
  // Light-only components (collage, screens) always show Day; the switch remembers Night for the board components.
  const eff: Theme = comp.board ? theme : "day"
  const effName = eff === "day" ? "Day" : "Night"

  return (
    <div className="flex flex-col gap-6 text-sm">
      <div aria-live="polite" className="sr-only">{announce}</div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Component browser */}
        <nav aria-label="Components" className="flex flex-col gap-4 lg:col-span-3">
          <div className="flex flex-col gap-2 lg:hidden">
            <label htmlFor={selectId} className="font-medium">Component</label>
            <select
              id={selectId}
              value={compId}
              onChange={(e) => choose(e.target.value as CompId)}
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
            >
              {GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.ids.map((id) => <option key={id} value={id}>{byId(id).name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="hidden flex-col gap-4 lg:flex">
            {GROUPS.map((g) => (
              <div key={g.label} className="flex flex-col gap-1">
                <span className="px-3 text-xs font-semibold text-muted-foreground">{g.label}</span>
                <ul className="flex flex-col">
                  {g.ids.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        aria-current={compId === id ? "page" : undefined}
                        onClick={() => choose(id)}
                        disabled={!ready}
                        className="flex min-h-11 w-full items-center rounded-lg px-3 text-left font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {byId(id).name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            The full library also has Navigation, Lists, Dialog/Messages and States, and more items in each group.
          </span>
        </nav>

        {/* Component page */}
        <section aria-labelledby="ds-name" className="flex min-w-0 flex-col gap-4 lg:col-span-9">
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">{crumb}</span>
            <h3 id="ds-name" className="text-2xl font-semibold tracking-tight">{comp.name}</h3>
            <span className="text-xs text-muted-foreground">Source: {comp.source}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ThemeSwitch theme={theme} setTheme={setTheme} disabledNight={!comp.board} ready={ready} />
            <span className="text-muted-foreground">
              {comp.board ? "Applies to every tab below." : "Light only: Night is not shown in the original designs."}
            </span>
          </div>

          <div className="ds-tabs" data-pointer={pointer} onPointerDown={() => setPointer(true)} onKeyDown={() => setPointer(false)}>
          <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); setHl(null) }}>
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto group-data-horizontal/tabs:h-auto">
              <TabsTrigger value="grab" className="h-auto min-h-11 flex-none px-3 sm:px-4">Grab From Here</TabsTrigger>
              <TabsTrigger value="states" className="h-auto min-h-11 flex-none px-3 sm:px-4">Styles &amp; States</TabsTrigger>
              <TabsTrigger value="tokens" className="h-auto min-h-11 flex-none px-3 sm:px-4">Tokens</TabsTrigger>
              {comp.rules && <TabsTrigger value="rules" className="h-auto min-h-11 flex-none px-3 sm:px-4">Rules</TabsTrigger>}
            </TabsList>

            <TabsContent value="grab" className="mt-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-muted-foreground">Try it: {grabHint(compId)}</span>
                {comp.board && (
                  <Button
                    variant="outline"
                    aria-pressed={compare}
                    disabled={!ready}
                    onClick={() => setCompare((c) => !c)}
                    className="aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background"
                  >
                    <Columns2 aria-hidden="true" />
                    Compare side by side
                  </Button>
                )}
              </div>
              {comp.board && compare ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <Canvas theme="day" title="Day" compId={compId} tight={compId === "date"}>
                    <Live key={`d-${compId}`} id={compId} announce={setAnnounce} />
                  </Canvas>
                  <Canvas theme="night" title="Night" compId={compId}>
                    <LiveNight key={`n-${compId}`} id={compId} announce={setAnnounce} />
                  </Canvas>
                </div>
              ) : (
                <Canvas theme={eff} title={effName} compId={compId} tight={compId === "date" && eff === "day"} narrow>
                  {eff === "night" && compId === "date"
                    ? <LiveNight id={compId} announce={setAnnounce} />
                    : <Live key={`l-${compId}`} id={compId} announce={setAnnounce} />}
                </Canvas>
              )}
              {compId === "date" && (compare || eff === "night") && (
                <span className="text-xs text-muted-foreground">The month view appears only in Day in the original designs, so Night shows the Input-Calendar field.</span>
              )}
              {comp.usage && (
                <div className="flex flex-col gap-1">
                  <span className="font-medium">Usage:</span>
                  <ul className="list-disc pl-6 text-muted-foreground">{comp.usage.map((u) => <li key={u}>{u}</li>)}</ul>
                </div>
              )}
            </TabsContent>

            <TabsContent value="states" className="mt-4 flex flex-col gap-3">
              <StatesNote comp={comp} theme={eff} />
              <Canvas theme={eff} title={effName} compId={compId} pad>
                <dl className={cn("grid gap-x-8 gap-y-6", compId !== "valuesel" && "sm:grid-cols-2")}>
                  {comp.states.map((s) => (
                    <div key={s.id} className="flex min-w-0 flex-col gap-2">
                      <dt className="ds-state text-xs font-semibold">{s.label}</dt>
                      <dd className="min-w-0" aria-hidden="true"><StaticComp id={compId} st={s.id} /></dd>
                    </div>
                  ))}
                  {compId === "valuesel" && (
                    <div className="flex min-w-0 flex-col gap-4">
                      <dt className="ds-state text-xs font-semibold">Landing Page</dt>
                      <dd className="flex flex-col gap-4" aria-hidden="true">
                        {(["default", "hover", "error", "ideal", "disable"] as St[]).map((s) => (
                          <div key={s} className="flex flex-col gap-1">
                            <span className="ds-state text-xs">{s === "disable" ? "Disable" : s[0].toUpperCase() + s.slice(1)}</span>
                            <ValueSel st={s} landing />
                          </div>
                        ))}
                      </dd>
                    </div>
                  )}
                </dl>
              </Canvas>
            </TabsContent>

            <TabsContent value="tokens" className="mt-4 flex flex-col gap-4">
              <Hl.Provider value={hl}>
                <Canvas theme={eff} title={effName} compId={compId} pad narrow>
                  <div className="flex flex-col gap-4" aria-hidden="true">
                    {comp.preview.map((s) => <StaticComp key={s} id={compId} st={s} />)}
                    {compId === "valuesel" && <ValueSel st="ideal" landing />}
                    {compId === "date" && eff === "day" && <LiveDateStatic />}
                  </div>
                </Canvas>
              </Hl.Provider>
              <p className="flex items-center gap-2 font-medium text-foreground">
                <MousePointer2 aria-hidden="true" className="size-4 shrink-0" />
                Hover or focus a row to outline that part in the {effName} preview above.
              </p>
              <TokenTable rows={comp.rows} hl={hl} setHl={setHl} active={eff} />
              <span className="text-xs text-muted-foreground">
                Token names and Light/Dark values are from the Figma variables table; other values were sampled from the board,
                collage and screens. Parts are matched to tokens by colour. "Not shown" means the original designs don't show that value. The board draws states in Day only, so the Night previews of states apply the Dark values.
              </span>
            </TabsContent>

            {comp.rules && (
              <TabsContent value="rules" className="mt-4 flex flex-col gap-4">
                {comp.rules.map((r) => (
                  <div key={r.title} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-6">
                    <span className="font-semibold">{r.title}</span>
                    <ul className="list-disc pl-6 text-base">{r.items.map((i) => <li key={i}>{i}</li>)}</ul>
                  </div>
                ))}
                {compId === "password" && <span className="text-xs text-muted-foreground">In Grab From Here, the checklist ticks as you type.</span>}
              </TabsContent>
            )}
          </Tabs>
          </div>
        </section>
      </div>
    </div>
  )
}

function grabHint(id: CompId) {
  switch (id) {
    case "text": return "type in the field, then clear it."
    case "select": return "open the list and pick an option."
    case "value": return "type an amount; numbers align right."
    case "valuesel": return "type an amount or press MAX, in the standard field and on the Landing Page band."
    case "password": return "type a password and confirm it; the checklist ticks as you go."
    case "copy": return "press the copy icon."
    case "search": return "type in the field."
    case "toggle": return "switch the toggles on and off."
    case "coin": return "search for a coin and pick one."
    case "date": return "pick a start date, then an end date."
    case "buttons": return "hover and press the buttons."
    case "change": return "a price change shown up and down."
  }
}

function Canvas({ theme, title, compId, children, pad = false, tight = false, narrow = false }: { theme: Theme; title: string | null; compId: CompId; children: ReactNode; pad?: boolean; tight?: boolean; narrow?: boolean }) {
  const comp = byId(compId)
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {title && <span className="font-medium">{title}</span>}
      <div
        className={cn(
          "ds-root min-w-0 rounded-xl border border-border",
          theme === "day" ? "ds-day" : "ds-night",
          comp.board ? "ds-canvas" : compId === "toggle" || compId === "change" ? "ds-c-lav" : compId === "coin" ? "ds-c-page" : "ds-c-white",
          pad && "sm:p-6",
          "p-4",
          // Datepickers at 375: the month runs full-bleed inside the frame so each day cell stays >= 44 x 44.
          tight && "max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0 max-sm:px-0"
        )}
      >
        {narrow ? <div className="w-full max-w-xl">{children}</div> : children}
      </div>
    </div>
  )
}

function ThemeSwitch({ theme, setTheme, disabledNight, ready }: { theme: Theme; setTheme: (t: Theme) => void; disabledNight: boolean; ready: boolean }) {
  return (
    <div role="group" aria-label="Day or Night" className="inline-flex w-fit gap-1 rounded-lg border border-border bg-card p-1">
      {(["day", "night"] as Theme[]).map((t) => (
        <Button
          key={t}
          variant="ghost"
          aria-pressed={(disabledNight ? "day" : theme) === t}
          disabled={!ready || (t === "night" && disabledNight)}
          onClick={() => setTheme(t)}
          className="aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background"
        >
          {t === "day" ? "Day" : "Night"}
        </Button>
      ))}
    </div>
  )
}

function StatesNote({ comp, theme }: { comp: Comp; theme: Theme }) {
  let text = "State names as on the Figma board, only the states it shows for this component."
  if (!comp.board) text = "Shown as in the original designs; they don't label states for this component, and there is no Night version."
  else if (theme === "night") text = "The board draws the states in Day. Night here applies the Dark values from the variables table; borders keep their Day colours."
  if (comp.id === "select") text += " On the board the Active and Error labels look swapped; they are shown here by their look (Active open, Error red)."
  return <span className="text-muted-foreground">{text}</span>
}

function LiveDateStatic() {
  // The month view for the Tokens preview: the collage's 20-28 range, not interactive.
  return (
    <P k="dCard" as="div" className="ds-cal flex flex-col gap-2 rounded-xl p-3">
      <P k="dHeader" className="ds-cal-head text-center text-base font-semibold">2021 Nov</P>
      <div className="grid grid-cols-7 text-center">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => <P key={w} k="dWeek" className="ds-cal-week py-1 text-xs">{w}</P>)}
        <span />
        {NOV.map((d) => (
          <span key={d} className={cn("flex items-center justify-center py-px", d > 20 && d < 28 && "ds-cal-range")}>
            <P
              k={OFF.has(d) ? "dOff" : d === 20 || d === 28 ? "dSel" : d === 10 ? "dToday" : d > 20 && d < 28 ? "dRange" : "dDay"}
              className={cn("flex size-8 items-center justify-center rounded-full text-xs tabular-nums", OFF.has(d) ? "ds-cal-off" : d === 20 || d === 28 ? "ds-cal-sel" : d === 10 ? "ds-cal-today" : "ds-cal-day")}
            >
              {d}
            </P>
          </span>
        ))}
      </div>
    </P>
  )
}

function TokenTable({ rows, hl, setHl, active }: { rows: Row[]; hl: string | null; setHl: (k: string | null) => void; active: Theme }) {
  // Named tokens first; parts whose token name the images don't show are grouped below, dimmed.
  const named = rows.filter((r) => r.token)
  const unnamed = rows.filter((r) => !r.token)
  const colCls = (t: Theme) => cn("px-4 py-3 font-medium", active === t ? "text-foreground" : "text-muted-foreground")
  const row = (r: Row) => (
    <tr
      key={r.key}
      tabIndex={0}
      onMouseEnter={() => setHl(r.key)}
      onMouseLeave={() => setHl(null)}
      onFocus={() => setHl(r.key)}
      onBlur={() => setHl(null)}
      className={cn("ds-table-row cursor-default border-b border-border transition-colors last:border-b-0 hover:bg-muted motion-reduce:transition-none", hl === r.key && "is-hl bg-muted")}
    >
      <th scope="row" className="px-4 py-3 align-top font-normal">
        <span className="flex flex-col gap-1">
          {r.token ? <span className="ds-code font-medium text-foreground">{r.token}</span> : <span className="text-muted-foreground">{r.part}</span>}
          {r.token && <span className="text-xs text-muted-foreground">{r.part}</span>}
        </span>
      </th>
      <td className="px-4 py-3 align-top"><Cell v={r.light} dim={!r.token} /></td>
      <td className="px-4 py-3 align-top">{r.dark ? <Cell v={r.dark} dim={!r.token} /> : <span className="text-muted-foreground">Not shown</span>}</td>
    </tr>
  )
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card text-card-foreground">
      <table className="w-full min-w-xl border-collapse text-left">
        <caption className="sr-only">Tokens for this component: token name and part, Light value, Dark value</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="px-4 py-3 font-medium text-muted-foreground">Name</th>
            <th scope="col" className={colCls("day")}>Light{active === "day" && <span className="font-normal text-muted-foreground"> (Day, previewed)</span>}</th>
            <th scope="col" className={colCls("night")}>Dark{active === "night" && <span className="font-normal text-muted-foreground"> (Night, previewed)</span>}</th>
          </tr>
        </thead>
        <tbody>
          {named.map(row)}
          {unnamed.length > 0 && (
            <tr className="border-b border-border bg-muted">
              <th scope="colgroup" colSpan={3} className="px-4 py-2 text-xs font-medium text-muted-foreground">
                Token name not shown in the variables table (values sampled from the images)
              </th>
            </tr>
          )}
          {unnamed.map(row)}
        </tbody>
      </table>
    </div>
  )
}

function Cell({ v, dim = false }: { v: Val; dim?: boolean }) {
  return (
    <span className="flex items-start gap-2">
      <span aria-hidden="true" className={cn("ds-sw mt-1 size-4 shrink-0 rounded-lg", `sw-${v.hex.slice(1).toLowerCase()}`)} />
      <span className="flex min-w-0 flex-col">
        {v.prim && <span className={cn("ds-code", dim ? "text-muted-foreground" : "text-foreground")}>{v.prim}</span>}
        <span className="ds-code text-muted-foreground">{v.hex}</span>
      </span>
    </span>
  )
}
