import * as React from "react"
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

// Full-size viewer for a case-study image that is shown much smaller than its natural size (research boards,
// journey maps, long web pages). The in-page image (Astro <Image>, passed as children) is wrapped in a link to
// the large file, so without JS it still opens the full image; with JS the link opens a Dialog instead.
// Dialog = Radix: focus trap, Escape. The Dialog is controlled (no Radix Trigger), so focus return is done here:
// the element that opened the viewer (the image link, or an outside opener such as a scroller's enlarge button)
// is remembered and focused again on close (Escape, close button or overlay).
// Outside openers: any <a data-zoom-open="<src>"> on the page opens this viewer (it is a plain link to the same
// file until this island hydrates). Inside, the image fits the screen width and scrolls vertically; "Actual
// size" shows it at full resolution and the user pans by scrolling (touch too).
// Motion is the Dialog's short fade, which global.css cancels under prefers-reduced-motion.
interface Props {
  src: string // large rendition URL
  width: number
  height: number
  alt: string
  // Inside a sideways scroller: below 768px the in-image chip is hidden, the scroller's own enlarge button
  // (outside the scrolling area) opens the viewer instead.
  inScroller?: boolean
  children?: React.ReactNode
}

export default function ImageZoom({ src, width, height, alt, inScroller = false, children }: Props) {
  const [open, setOpen] = React.useState(false)
  const [actual, setActual] = React.useState(false)
  const opener = React.useRef<HTMLElement | null>(null)

  const show = React.useCallback((from: HTMLElement) => {
    opener.current = from
    // Every screen opens fitted to the width (the whole image at a glance); "Actual size" is the toggle.
    setActual(false)
    setOpen(true)
  }, [])

  const onOpen = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    show(e.currentTarget)
  }

  React.useEffect(() => {
    const outside = Array.from(document.querySelectorAll<HTMLAnchorElement>("a[data-zoom-open]")).filter(
      (a) => a.dataset.zoomOpen === src,
    )
    const handler = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      show(e.currentTarget as HTMLElement)
    }
    outside.forEach((a) => a.addEventListener("click", handler))
    return () => outside.forEach((a) => a.removeEventListener("click", handler))
  }, [src, show])

  return (
    <>
      <a
        href={src}
        onClick={onOpen}
        aria-haspopup="dialog"
        className="group relative block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        {children}
        <span
          className={`pointer-events-none absolute right-3 bottom-3 items-center justify-center gap-2 rounded-lg border border-border bg-background/90 px-3 py-2 text-sm font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:size-8 pointer-coarse:p-0 pointer-coarse:opacity-100 ${inScroller ? "hidden md:inline-flex" : "inline-flex"}`}
        >
          <Maximize2 className="size-4" aria-hidden="true" />
          <span className="pointer-coarse:hidden">Click to enlarge</span>
        </span>
        <span className="sr-only"> (opens a larger view)</span>
      </a>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          closeLabel="Close the larger view"
          onCloseAutoFocus={(e) => {
            const el = opener.current
            if (el && el.isConnected) {
              e.preventDefault()
              el.focus()
            }
          }}
          className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:max-w-none"
        >
          <div className="flex min-h-16 items-center gap-4 border-b border-border py-2 pr-16 pl-4 md:pl-6">
            <DialogTitle className="min-w-0 flex-1 truncate">{alt}</DialogTitle>
            <DialogDescription className="sr-only">Scroll to see all of the image. Press Escape to close.</DialogDescription>
            <button
              type="button"
              onClick={() => setActual((a) => !a)}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              {actual ? <ZoomOut className="size-4" aria-hidden="true" /> : <ZoomIn className="size-4" aria-hidden="true" />}
              {actual ? "Fit to width" : "Actual size"}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted" tabIndex={0} role="region" aria-label={`${alt}, larger view`}>
            <img
              src={src}
              alt={alt}
              width={width}
              height={height}
              decoding="async"
              className={actual ? "block h-auto w-auto max-w-none" : "mx-auto block h-auto w-full max-w-6xl"}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
