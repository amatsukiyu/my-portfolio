import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Recommendation } from "@/data/home"

// Home recommendations (D18): one tab per person with a quote, like the Framer slider, but every quote
// stays in the HTML (forceMount; inactive panels are only hidden) so it is readable without JS and
// by search engines. People without a quote yet are listed by name and role under the card.
// Hydrated with client:visible; the Tabs tree lives in one React component because Radix context
// does not cross Astro component boundaries.
// The name is shown once, in the tab (which also labels the panel); the panel adds the role and, where a
// profile URL exists, a LinkedIn link. Tab values are slugs: Radix builds element ids from them, and names
// with spaces or apostrophes broke aria-labelledby.
const slug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

export default function Recommendations({ items }: { items: Recommendation[] }) {
  const quoted = items.filter((r) => r.quote && r.quote.length > 0)
  const others = items.filter((r) => !r.quote || r.quote.length === 0)
  if (quoted.length === 0) return null

  return (
    <div className="flex flex-col gap-6">
      <Card className="rounded-xl gap-0 p-0">
        <Tabs defaultValue={slug(quoted[0].name)} className="gap-0">
          <TabsList
            variant="line"
            aria-label="Choose a recommendation"
            className="w-full justify-start gap-2 overflow-x-auto border-b border-border px-3 group-data-horizontal/tabs:h-auto md:px-8"
          >
            {quoted.map((r) => (
              <TabsTrigger
                key={r.name}
                value={slug(r.name)}
                className="min-h-11 flex-none rounded-lg px-3 py-3 text-base focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-4 group-data-horizontal/tabs:after:right-3 group-data-horizontal/tabs:after:bottom-0 group-data-horizontal/tabs:after:left-3 md:px-4 md:group-data-horizontal/tabs:after:right-4 md:group-data-horizontal/tabs:after:left-4"
              >
                {r.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {quoted.map((r) => (
            <TabsContent key={r.name} value={slug(r.name)} forceMount className="text-base not-data-active:hidden">
              <figure className="flex flex-col gap-8 p-6 md:p-12">
                <blockquote className="flex max-w-4xl flex-col gap-4 text-lg md:text-2xl tracking-tight">
                  {r.quote!.map((paragraph) => (
                    <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                  ))}
                </blockquote>
                <figcaption className="flex flex-wrap items-center gap-4">
                  <span className="label-mono text-meta">{r.role}</span>
                  {r.href && (
                    <a href={r.href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                      LinkedIn profile<span className="sr-only"> of {r.name} (opens in a new tab)</span>
                    </a>
                  )}
                </figcaption>
              </figure>
            </TabsContent>
          ))}
        </Tabs>
      </Card>
      {others.length > 0 && (
        <div className="flex flex-col gap-2 px-6 md:px-12">
          <span className="label-mono text-meta">Also recommended by</span>
          <ul className="flex flex-wrap gap-6">
            {others.map((r) => (
              <li key={r.name} className="text-base">
                <span className="font-semibold">{r.name}</span>
                <span className="text-muted-foreground">, {r.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
