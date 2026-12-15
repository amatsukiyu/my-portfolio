import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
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
  Copy,
  Eye,
  EyeOff,
  MousePointer2,
  RotateCcw,
  Search,
  Ticket,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import "./token-theme.css"

// BTSE Design System sandbox: a mini version of the owner's Figma library. Top: the brand theme (BTSE's primary from
// the variables table, a sample, or a custom primary whose dark / light / lighter variants are derived in OKLCH).
// Left: a component browser grouped by the component tree (component-based-design.png). Right: the component's page
// in the board's order (design-system-final-design.png): "Grab From Here" (live, Day and Night side by side),
// "Styles & States" (the board's state names, Day and Night), "Tokens" (the variables table: token, Light, Dark) and
// "Rules" (only where the rule text is readable). Colours live in token-theme.css as custom properties; the brand
// family is written onto the root element by an effect, so the static HTML has no style attribute. Parts drawn only
// in light (collage, Rewards screens, the month view) get a Night generated from the Dark token values.

type Theme = "day" | "night"
type St = "default" | "hover" | "active" | "typing" | "error" | "ideal" | "disable" | "loading" | "off" | "on" | "shown"
type CompId =
  | "text" | "select" | "value" | "valuesel" | "password" | "copy" | "search"
  | "toggle" | "coin" | "date" | "buttons" | "change"
type BrandKey = "primary" | "dark" | "light" | "lighter"
type Brand = Record<BrandKey, string>

// A colour reference: a fixed value (from the variables table, or sampled) or one slot of the brand family.
interface Ref { hex?: string; prim?: string; brand?: BrandKey }
// gen: the Dark value is generated from the Dark token values (the part is drawn only in light).
interface Row { key: string; part: string; token?: string; light: Ref; dark: Ref | null; gen?: boolean }
interface Comp {
  id: CompId
  name: string
  path: string[] // the component tree: category, then group
  board: boolean // drawn on the Figma board in Day and Night (else: a light-only image)
  nightNote?: string
  states: { id: St; label: string }[]
  preview: St[] // states shown above the Tokens table
  usage?: string[]
  rules?: { title: string; items: string[] }[]
  rows: Row[]
  source: string
}

// ---------------------------------------------------------------- brand family (Color/brand/* in the variables table)
const BTSE: Brand = { primary: "#2A51DB", dark: "#2546A8", light: "#58A7FA", lighter: "#9DD1FC" }
const BRAND_PRIM: Record<BrandKey, string> = {
  primary: "Color/brand/primary", dark: "Color/brand/primary-dark", light: "Color/brand/primary-light", lighter: "Color/brand/primary-lighter",
}
const FAMILY: BrandKey[] = ["dark", "primary", "light", "lighter"]
const SAMPLES = [
  { name: "Sample green", hex: "#1E7B34" },
  { name: "Sample orange", hex: "#C2410C" },
  { name: "Sample purple", hex: "#6D28D9" },
]
const br = (k: BrandKey): Ref => ({ brand: k, prim: BRAND_PRIM[k] })
const hx = (hex: string): Ref => ({ hex })
const WHITE: Ref = { hex: "#FFFFFF", prim: "Color/nuetral/white" }
// Dark values of the board roles; Night for parts drawn only in light is generated from these.
const D = {
  canvas: hx("#151923"),
  field: hx("#202A4D"),
  ph: hx("#46484D"),
  label: { hex: "#E1E2E3", prim: "Color/nuetral/blue-grey-lighter" } as Ref,
  value: WHITE,
}

// ---------------------------------------------------------------- token rows (names from the variables table)
const R = {
  canvas: { key: "canvas", part: "Background", light: hx("#FFFFFF"), dark: D.canvas },
  label: { key: "label", part: "Label", token: "content_neutral-500", light: { hex: "#4D4E50", prim: "Color/nuetral/blue-grey-darker" }, dark: D.label },
  field: { key: "field", part: "Field", light: hx("#F0F1F8"), dark: D.field },
  ph: { key: "ph", part: "Placeholder and icons", light: hx("#A5A9B2"), dark: D.ph },
  value: { key: "value", part: "Value", token: "content_neutral-800", light: { hex: "#1B2030", prim: "Color/nuetral/denim-dark" }, dark: WHITE },
  border: { key: "border", part: "Border (Hover, Active)", light: br("light"), dark: null },
  errBorder: { key: "errBorder", part: "Border (Error)", light: { hex: "#E85F56", prim: "Color/accent/red" }, dark: null },
  err: { key: "err", part: "Error message", token: "content_negative-400", light: { hex: "#E85F56", prim: "Color/accent/red" }, dark: { hex: "#E85F56", prim: "Color/accent/red" } },
  max: { key: "max", part: "MAX", token: "content_primary-onColor", light: br("primary"), dark: br("primary") },
  band: { key: "band", part: "Landing Page band", light: br("dark"), dark: br("dark") },
  bandText: { key: "bandText", part: "Label on the band", light: WHITE, dark: WHITE },
  copyIcon: { key: "copyIcon", part: "Copy icon", light: br("primary"), dark: br("primary") },
} satisfies Record<string, Row>

const lo = (key: string, part: string, light: Ref, dark: Ref): Row => ({ key, part, light, dark, gen: true })
const GEN_NOTE = "Night generated from the Dark token values; not drawn in the original designs."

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
    id: "toggle", name: "Toggle", path: ["Forms", "Toggles group"], board: false, nightNote: GEN_NOTE, source: "Design-system collage",
    states: [{ id: "off", label: "Off" }, { id: "on", label: "On" }],
    preview: ["shown"],
    rows: [
      lo("tCanvas", "Background (collage card)", hx("#E5E6FA"), D.canvas), lo("tOffTrack", "Track (off)", hx("#FFFFFF"), D.field),
      lo("tOffKnob", "Knob (off)", hx("#CED5E1"), D.ph), lo("tOnTrack", "Track (on)", br("primary"), br("primary")), lo("tOnKnob", "Knob (on)", hx("#FFFFFF"), WHITE),
    ],
  },
  {
    id: "coin", name: "Coin Selector", path: ["Forms", "Selected Menus"], board: false, nightNote: GEN_NOTE, source: "Design-system collage",
    states: [{ id: "shown", label: "As shown" }],
    preview: ["shown"],
    rows: [
      lo("cPage", "Background", hx("#F1F4F8"), D.canvas), lo("cCard", "Card", hx("#FFFFFF"), D.field), lo("cSearch", "Search field", hx("#F1F4F8"), D.canvas),
      lo("cPh", "Search placeholder", hx("#B1B9C4"), D.ph), lo("cName", "Coin name", hx("#4B5566"), D.value), lo("cAmount", "Amount", hx("#808D9F"), D.label),
      lo("cRow", "Selected row", hx("#F8FCFE"), D.canvas), lo("cCheck", "Check", br("primary"), br("light")),
    ],
  },
  {
    id: "date", name: "Datepickers", path: ["Forms", "Selected Menus"], board: true, source: "Figma board (Input-Calendar) and design-system collage (month)",
    nightNote: "The month view is drawn only in light; its Night colours are generated from the Dark token values.",
    states: [{ id: "default", label: "Default" }, { id: "active", label: "Active" }, { id: "error", label: "Error" }, { id: "ideal", label: "Ideal" }],
    preview: ["ideal"],
    usage: ["Input-Calendar: inside Date Picker Dropdown"],
    rows: [R.canvas, R.field, R.ph, R.value, R.border, R.errBorder, R.err,
      lo("dCard", "Calendar card", hx("#EAE9FC"), D.field), lo("dHeader", "Month (2021 Nov)", hx("#35456A"), D.value), lo("dWeek", "Weekdays and arrows", hx("#7584A7"), D.label),
      lo("dDay", "Dates", hx("#4B5566"), D.value), lo("dToday", "Highlighted date (10)", br("primary"), br("light")), lo("dSel", "Selected date", br("primary"), br("primary")),
      lo("dRange", "Range", br("lighter"), br("dark")), lo("dOff", "Unavailable dates", hx("#C0C7D6"), D.ph)],
  },
  {
    id: "buttons", name: "Buttons", path: ["Elements"], board: false, nightNote: GEN_NOTE, source: "Rewards Hub screens, in the design-system primary",
    states: [{ id: "shown", label: "As shown" }],
    preview: ["shown"],
    rows: [lo("bFill", "Button", br("primary"), br("primary")), lo("bText", "Button text", hx("#FFFFFF"), WHITE)],
  },
  {
    id: "change", name: "+0.25% / -0.25%", path: ["Elements"], board: false, nightNote: GEN_NOTE, source: "Design-system collage",
    states: [{ id: "shown", label: "As shown" }],
    preview: ["shown"],
    rows: [
      lo("gCard", "Background (collage card)", hx("#E5E6FA"), D.canvas), lo("gText", "Up: text", hx("#04B34B"), hx("#04B34B")), lo("gBg", "Up: fill", hx("#B7DBDA"), hx("#B7DBDA")),
      lo("rText", "Down: text", hx("#FF5B5A"), hx("#FF5B5A")), lo("rBg", "Down: fill", hx("#EAC9DA"), hx("#EAC9DA")),
    ],
  },
]

const GROUPS: { label: string; ids: CompId[] }[] = [
  { label: "Forms / Input groups", ids: ["text", "select", "value", "valuesel", "password", "copy", "search"] },
  { label: "Forms / Toggles group", ids: ["toggle"] },
  { label: "Forms / Selected Menus", ids: ["coin", "date"] },
  { label: "Elements", ids: ["buttons", "change"] },
]
const byId = (id: CompId) => COMPS.find((c) => c.id === id)!

// ---------------------------------------------------------------- colour maths: OKLCH derivation and WCAG contrast
// A custom primary gets primary-dark / -light / -lighter from BTSE's own steps between its primary and each variant
// in OKLCH (lightness added, chroma scaled). The custom hue is kept, so an orange stays orange in its light variants;
// BTSE's small hue shift suits blue only. The BTSE theme itself always uses the variables-table values.
type Lch = [number, number, number]
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const rgbOf = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
function toLch(hex: string): Lch {
  const [r, g, b] = rgbOf(hex).map((v) => toLin(v / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI]
}
function lchToLinear([L, C, H]: Lch) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
const inGamut = (rgb: number[]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4)
function lchToHex([L0, C, H]: Lch) {
  const L = Math.min(1, Math.max(0, L0))
  let rgb = lchToLinear([L, C, H])
  if (!inGamut(rgb)) {
    // Out of sRGB: keep lightness and hue, reduce chroma until it fits.
    let lo = 0, hi = C
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(lchToLinear([L, mid, H]))) lo = mid; else hi = mid }
    rgb = lchToLinear([L, lo, H])
  }
  return "#" + rgb.map((v) => Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, "0")).join("").toUpperCase()
}
const P0 = toLch(BTSE.primary)
const OFFSETS = (["dark", "light", "lighter"] as const).map((k) => {
  const v = toLch(BTSE[k])
  return [k, v[0] - P0[0], v[1] / P0[1]] as const
})
function derive(primary: string): Brand {
  const p = toLch(primary)
  const out = { primary } as Brand
  for (const [k, dL, kC] of OFFSETS) out[k] = lchToHex([p[0] + dL, p[1] * kC, p[2]])
  return out
}
function luminance(hex: string) {
  const [r, g, b] = rgbOf(hex).map((v) => toLin(v / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const HEX_RE = /^#?[0-9a-fA-F]{6}$/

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

// ---------------------------------------------------------------- the sandbox
type Tab = "grab" | "states" | "tokens" | "rules"

const FOOTNOTE =
  'Day and Night are shown together. Token names and Light/Dark values are from the Figma variables table; other values were sampled from the board, collage and screens, and parts are matched to tokens by colour. "Not shown" means the original designs don\'t show that value. "Generated" Night values come from the Dark token values, for parts drawn only in light. A custom primary\'s dark, light and lighter variants are derived, not designed.'

export default function TokenThemeSandbox() {
  const [compId, setCompId] = useState<CompId>("valuesel")
  const [tab, setTab] = useState<Tab>("grab")
  const [pointer, setPointer] = useState(false)
  const [hl, setHl] = useState<string | null>(null)
  const [announce, setAnnounce] = useState("")
  const [ready, setReady] = useState(false)
  const [primary, setPrimary] = useState(BTSE.primary)
  const isBtse = primary === BTSE.primary
  const brand = useMemo(() => (isBtse ? BTSE : derive(primary)), [primary, isBtse])
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => setReady(true), [])

  // The brand family reaches the CSS as custom properties on the root, set on the client only, so the
  // server-rendered HTML carries no style attribute; BTSE's values are the CSS defaults in token-theme.css.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const vars: [string, string][] = [["--ds-primary", brand.primary], ["--ds-primary-dark", brand.dark], ["--ds-primary-light", brand.light], ["--ds-primary-lighter", brand.lighter]]
    for (const [k, v] of vars) {
      if (isBtse) el.style.removeProperty(k)
      else el.style.setProperty(k, v)
    }
  }, [brand, isBtse])

  const comp = byId(compId)
  const selectId = useId()

  function choose(id: CompId) {
    setCompId(id)
    setHl(null)
    if (tab === "rules" && !byId(id).rules) setTab("grab")
    setAnnounce(`${byId(id).name} selected.`)
  }
  function pickPrimary(hex: string, label: string) {
    const h = (hex.startsWith("#") ? hex : `#${hex}`).toUpperCase()
    setPrimary(h)
    const f = h === BTSE.primary ? BTSE : derive(h)
    setAnnounce(`${label}. Primary ${f.primary}, primary-dark ${f.dark}, primary-light ${f.light}, primary-lighter ${f.lighter}.`)
  }

  const crumb = [...comp.path, comp.name].join(" / ")
  const cols = compId === "date" ? "xl:grid-cols-2" : "md:grid-cols-2"

  return (
    <div ref={rootRef} className="ds-theme flex flex-col gap-6 text-sm">
      <div aria-live="polite" className="sr-only">{announce}</div>

      <BrandPanel primary={primary} brand={brand} isBtse={isBtse} onPick={pickPrimary} ready={ready} />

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

          <div className="ds-tabs" data-pointer={pointer} onPointerDown={() => setPointer(true)} onKeyDown={() => setPointer(false)}>
          <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); setHl(null) }}>
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto group-data-horizontal/tabs:h-auto">
              <TabsTrigger value="grab" className="h-auto min-h-11 flex-none px-3 sm:px-4">Grab From Here</TabsTrigger>
              <TabsTrigger value="states" className="h-auto min-h-11 flex-none px-3 sm:px-4">Styles &amp; States</TabsTrigger>
              <TabsTrigger value="tokens" className="h-auto min-h-11 flex-none px-3 sm:px-4">Tokens</TabsTrigger>
              {comp.rules && <TabsTrigger value="rules" className="h-auto min-h-11 flex-none px-3 sm:px-4">Rules</TabsTrigger>}
            </TabsList>

            <TabsContent value="grab" className="mt-4 flex flex-col gap-3">
              <span className="text-muted-foreground">Try it: {grabHint(compId)}</span>
              <div className={cn("grid gap-4", cols)}>
                <Canvas theme="day" comp={comp} tight={compId === "date"}>
                  <Live key={`d-${compId}`} id={compId} announce={setAnnounce} />
                </Canvas>
                <Canvas theme="night" comp={comp} tight={compId === "date"}>
                  <Live key={`n-${compId}`} id={compId} announce={setAnnounce} />
                </Canvas>
              </div>
              {comp.usage && (
                <div className="flex flex-col gap-1">
                  <span className="font-medium">Usage:</span>
                  <ul className="list-disc pl-6 text-muted-foreground">{comp.usage.map((u) => <li key={u}>{u}</li>)}</ul>
                </div>
              )}
            </TabsContent>

            <TabsContent value="states" className="mt-4 flex flex-col gap-3">
              <StatesNote comp={comp} />
              <div className={cn("grid gap-4", cols)}>
                {(["day", "night"] as Theme[]).map((t) => (
                  <Canvas key={t} theme={t} comp={comp} pad>
                    <StatesList comp={comp} />
                  </Canvas>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="tokens" className="mt-4 flex flex-col gap-4">
              <Hl.Provider value={hl}>
                <div className={cn("grid gap-4", cols)}>
                  {(["day", "night"] as Theme[]).map((t) => (
                    <Canvas key={t} theme={t} comp={comp} pad>
                      <div className="flex flex-col gap-4" aria-hidden="true">
                        {comp.preview.map((s) => <StaticComp key={s} id={compId} st={s} />)}
                        {compId === "valuesel" && <ValueSel st="ideal" landing />}
                        {compId === "date" && <LiveDateStatic />}
                      </div>
                    </Canvas>
                  ))}
                </div>
              </Hl.Provider>
              <p className="flex items-center gap-2 font-medium text-foreground">
                <MousePointer2 aria-hidden="true" className="size-4 shrink-0" />
                Hover or focus a row to outline that part in both previews.
              </p>
              <TokenTable rows={comp.rows} hl={hl} setHl={setHl} brand={brand} />
              <span className="text-xs text-muted-foreground">{FOOTNOTE}</span>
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

// ---------------------------------------------------------------- brand theme control
function BrandPanel({ primary, brand, isBtse, onPick, ready }: { primary: string; brand: Brand; isBtse: boolean; onPick: (hex: string, label: string) => void; ready: boolean }) {
  const [draft, setDraft] = useState(primary)
  useEffect(() => setDraft(primary), [primary])
  const headId = useId()
  const colorId = useId()
  const hexId = useId()
  const helpId = useId()
  const bodyId = useId()
  const [open, setOpen] = useState(false)
  const themeName = isBtse ? "BTSE (design system)" : (SAMPLES.find((s) => s.hex === primary)?.name ?? "Custom primary")
  const valid = HEX_RE.test(draft.trim())
  const pressed = "aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background"
  const pairs: { name: string; where: string; fg: string; bg: string; note?: string }[] = [
    { name: "Button text on primary", where: "Day and Night", fg: "#FFFFFF", bg: brand.primary },
    { name: "MAX on field", where: "Day", fg: brand.primary, bg: "#F0F1F8" },
    { name: "MAX on field", where: "Night", fg: brand.primary, bg: "#202A4D", note: isBtse ? "As in the original Night design." : undefined },
    { name: "Label on the Landing Page band", where: "Day and Night", fg: "#FFFFFF", bg: brand.dark },
  ]
  return (
    <div role="group" aria-labelledby={headId} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
      <span id={headId} className="hidden text-base font-semibold sm:block">Brand theme</span>
      {/* Phones: the panel starts collapsed so the components come first; from sm up it is always open. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:hidden"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-base font-semibold">Brand theme</span>
          <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
            <span aria-hidden="true" className="ds-sw sw-b-primary size-4 shrink-0 rounded-full" />
            <span className="truncate">{themeName} · <span className="ds-code">{brand.primary}</span></span>
          </span>
        </span>
        <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      <div id={bodyId} className={cn("flex flex-col gap-4", !open && "max-sm:hidden")}>
      <span className="text-muted-foreground">Pick BTSE, a sample or your own primary; every component, both themes and the token table follow it.</span>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" aria-pressed={isBtse} disabled={!ready} onClick={() => onPick(BTSE.primary, "BTSE (design system)")} className={pressed}>
          <span aria-hidden="true" className="ds-sw sw-2a51db size-4 shrink-0 rounded-full" />
          BTSE (design system)
        </Button>
        {SAMPLES.map((s) => (
          <Button key={s.hex} variant="outline" aria-pressed={primary === s.hex} disabled={!ready} onClick={() => onPick(s.hex, s.name)} className={pressed}>
            <span aria-hidden="true" className={cn("ds-sw size-4 shrink-0 rounded-full", `sw-${s.hex.slice(1).toLowerCase()}`)} />
            {s.name}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={colorId} className="font-medium">Custom primary</label>
          <div className="flex items-center gap-2">
            <input
              id={colorId}
              type="color"
              value={primary.toLowerCase()}
              disabled={!ready}
              onChange={(e) => onPick(e.target.value, "Custom primary")}
              className="h-11 w-14 cursor-pointer rounded-lg border border-input bg-background p-1"
            />
            <label htmlFor={hexId} className="sr-only">Custom primary, hex</label>
            <input
              id={hexId}
              value={draft}
              disabled={!ready}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!valid}
              aria-describedby={helpId}
              onChange={(e) => {
                setDraft(e.target.value)
                const v = e.target.value.trim()
                if (HEX_RE.test(v)) onPick(v, "Custom primary")
              }}
              onBlur={() => setDraft(primary)}
              className="ds-code min-h-11 w-28 rounded-lg border border-input bg-background px-3 text-foreground aria-invalid:border-destructive"
            />
          </div>
        </div>
        <Button variant="outline" disabled={!ready || isBtse} onClick={() => onPick(BTSE.primary, "Reset to BTSE")}>
          <RotateCcw aria-hidden="true" />
          Reset to BTSE
        </Button>
      </div>
      <span id={helpId} className={cn("text-xs", valid ? "text-muted-foreground" : "text-destructive")}>
        {valid ? "Six-digit hex, e.g. #2A51DB." : "Enter a six-digit hex, e.g. #2A51DB."}
      </span>

      <div className="flex flex-col gap-2">
        <span className="font-medium">Brand family{isBtse ? " (from the variables table)" : " (derived)"}</span>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FAMILY.map((k) => (
            <div key={k} className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className={cn("ds-sw size-6 shrink-0 rounded-lg", `sw-b-${k}`)} />
              <div className="flex min-w-0 flex-col">
                <dt className="ds-code text-muted-foreground">{BRAND_PRIM[k].replace("Color/brand/", "")}</dt>
                <dd className="ds-code text-foreground">{brand[k]}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-medium">Contrast (WCAG AA for text: 4.5:1)</span>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {pairs.map((p) => {
            // Rounded down, so a ratio shown as 4.5:1 always passes.
            const r = Math.floor(contrast(p.fg, p.bg) * 10) / 10
            const pass = r >= 4.5
            return (
              <li key={p.name + p.where} className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-muted-foreground">{p.name}, {p.where}</span>
                  <span className="flex shrink-0 items-baseline gap-2">
                    <span className="ds-code text-foreground">{r.toFixed(1)}:1</span>
                    <span className={cn("rounded-md border px-1.5 text-xs font-medium", pass ? "border-border text-foreground" : "border-destructive text-destructive")}>
                      {pass ? "AA pass" : "AA fail"}
                    </span>
                  </span>
                </span>
                {p.note && <span className="text-xs text-muted-foreground">{p.note}</span>}
              </li>
            )
          })}
        </ul>
      </div>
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

function Canvas({ theme, comp, children, pad = false, tight = false }: { theme: Theme; comp: Comp; children: ReactNode; pad?: boolean; tight?: boolean }) {
  const title = theme === "day" ? "Day" : "Night"
  const note = theme === "night" ? comp.nightNote : undefined
  return (
    <div role="group" aria-label={title} className="flex min-w-0 flex-col gap-2">
      <span className="font-medium">{title}</span>
      {note && <span className="text-xs text-muted-foreground">{note}</span>}
      <div
        className={cn(
          "ds-root min-w-0 rounded-xl border border-border",
          theme === "day" ? "ds-day" : "ds-night",
          comp.board ? "ds-canvas" : comp.id === "toggle" || comp.id === "change" ? "ds-c-lav" : comp.id === "coin" ? "ds-c-page" : "ds-c-white",
          pad && "sm:p-6",
          "p-4",
          // Datepickers at 375: the month runs full-bleed inside the frame so each day cell stays >= 44 x 44.
          tight && "max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0 max-sm:px-0"
        )}
      >
        {children}
      </div>
    </div>
  )
}

function StatesList({ comp }: { comp: Comp }) {
  return (
    <dl className="grid gap-y-6">
      {comp.states.map((s) => (
        <div key={s.id} className="flex min-w-0 flex-col gap-2">
          <dt className="ds-state text-xs font-semibold">{s.label}</dt>
          <dd className="min-w-0" aria-hidden="true"><StaticComp id={comp.id} st={s.id} /></dd>
        </div>
      ))}
      {comp.id === "valuesel" && (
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
  )
}

function StatesNote({ comp }: { comp: Comp }) {
  let text = "State names as on the Figma board, only the states it shows for this component. The board draws the states in Day; the Night column applies the Dark values from the variables table, and borders keep their Light values."
  if (!comp.board) text = "Shown as in the original designs, which don't label states for this component."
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

interface Resolved { hex: string; prim?: string; brand?: BrandKey }
const resolve = (r: Ref, brand: Brand): Resolved => (r.brand ? { hex: brand[r.brand], prim: r.prim, brand: r.brand } : { hex: r.hex!, prim: r.prim })

function TokenTable({ rows, hl, setHl, brand }: { rows: Row[]; hl: string | null; setHl: (k: string | null) => void; brand: Brand }) {
  // Named tokens first; parts whose token name the images don't show are grouped below, dimmed.
  const named = rows.filter((r) => r.token)
  const unnamed = rows.filter((r) => !r.token)
  const row = (r: Row) => {
    const isBrand = !!(r.light.brand || r.dark?.brand)
    return (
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
          <span className="flex flex-col items-start gap-1">
            {r.token ? <span className="ds-code font-medium text-foreground">{r.token}</span> : <span className="text-muted-foreground">{r.part}</span>}
            {r.token && <span className="text-xs text-muted-foreground">{r.part}</span>}
            {isBrand && <Tag>Brand</Tag>}
          </span>
        </th>
        <td className="px-4 py-3 align-top"><Cell v={resolve(r.light, brand)} dim={!r.token} /></td>
        <td className="px-4 py-3 align-top">
          {r.dark ? (
            <span className="flex flex-col items-start gap-1">
              <Cell v={resolve(r.dark, brand)} dim={!r.token} />
              {r.gen && <Tag>Generated</Tag>}
            </span>
          ) : (
            <span className="text-muted-foreground">Not shown</span>
          )}
        </td>
      </tr>
    )
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card text-card-foreground">
      <table className="w-full min-w-xl border-collapse text-left">
        <caption className="sr-only">Tokens for this component: token name and part, Light value, Dark value</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="px-4 py-3 font-medium text-muted-foreground">Name</th>
            <th scope="col" className="px-4 py-3 font-medium text-foreground">Light <span className="font-normal text-muted-foreground">(Day)</span></th>
            <th scope="col" className="px-4 py-3 font-medium text-foreground">Dark <span className="font-normal text-muted-foreground">(Night)</span></th>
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

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="rounded-md border border-border px-1.5 text-xs font-medium text-muted-foreground">{children}</span>
)

function Cell({ v, dim = false }: { v: Resolved; dim?: boolean }) {
  return (
    <span className="flex items-start gap-2">
      <span aria-hidden="true" className={cn("ds-sw mt-1 size-4 shrink-0 rounded-lg", v.brand ? `sw-b-${v.brand}` : `sw-${v.hex.slice(1).toLowerCase()}`)} />
      <span className="flex min-w-0 flex-col">
        {v.prim && <span className={cn("ds-code", dim ? "text-muted-foreground" : "text-foreground")}>{v.prim}</span>}
        <span className="ds-code text-muted-foreground">{v.hex}</span>
      </span>
    </span>
  )
}
