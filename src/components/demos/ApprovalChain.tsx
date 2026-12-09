import { Check, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

// Shared approval-chain timeline for the internal-tools sandboxes (D17). An ordered list:
// each step's state is visible (marker + badge) and spoken (badge text or sr-only label);
// the current step carries aria-current="step".

export type StepState = "done" | "current" | "upcoming" | "skipped"

export interface ChainStep {
  id: string
  title: string
  detail?: string
  state: StepState
}

const spoken: Record<StepState, string> = {
  done: "Done",
  current: "Waiting",
  upcoming: "Upcoming",
  skipped: "Skipped",
}

function Marker({ state }: { state: StepState }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
        state === "done" && "bg-foreground text-background",
        state === "current" && "bg-warning-subtle ring-2 ring-warning",
        state === "upcoming" && "border-2 border-border bg-card",
        state === "skipped" && "border-2 border-dashed border-muted-foreground bg-card text-muted-foreground"
      )}
    >
      {state === "done" && <Check className="size-3" strokeWidth={3} />}
      {state === "current" && <span className="size-2 rounded-full bg-warning" />}
      {state === "skipped" && <Minus className="size-3" strokeWidth={3} />}
    </span>
  )
}

export default function ApprovalChain({ steps, label, className }: { steps: ChainStep[]; label: string; className?: string }) {
  return (
    <ol aria-label={label} className={cn("flex flex-col", className)}>
      {steps.map((step, i) => (
        <li
          key={step.id}
          aria-current={step.state === "current" ? "step" : undefined}
          className="relative flex gap-3 pb-6 last:pb-0"
        >
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-6 bottom-0 left-3 w-px -translate-x-1/2",
                step.state === "done" ? "bg-foreground" : "bg-border"
              )}
            />
          )}
          <Marker state={step.state} />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="min-h-6 leading-6">
              <span className={cn("text-sm leading-6 font-medium", step.state === "skipped" && "text-muted-foreground line-through")}>
                {step.title}
              </span>
              {step.state === "current" || step.state === "skipped" ? (
                <span
                  className={cn(
                    "ml-2 inline-block whitespace-nowrap rounded-lg px-2 align-middle text-xs font-medium",
                    step.state === "current" ? "bg-warning-subtle text-warning" : "bg-muted text-muted-foreground"
                  )}
                >
                  {spoken[step.state]}
                </span>
              ) : (
                <span className="sr-only">({spoken[step.state]})</span>
              )}
            </div>
            {step.detail && <span className="text-sm text-muted-foreground">{step.detail}</span>}
          </div>
        </li>
      ))}
    </ol>
  )
}
