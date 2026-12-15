import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// /system showcase. Hydrated with client:visible; the Tabs tree is composed inside one React
// component because Radix context does not cross Astro component boundaries.
// The list's fixed h-8 is lifted and triggers get min-h-11 so they meet the 44px touch target.
export default function SystemTabsDemo() {
  return (
    <Tabs defaultValue="one">
      <TabsList className="group-data-horizontal/tabs:h-auto">
        <TabsTrigger value="one" className="min-h-11 px-4">Tab one</TabsTrigger>
        <TabsTrigger value="two" className="min-h-11 px-4">Tab two</TabsTrigger>
      </TabsList>
      <TabsContent value="one" className="text-base">Tab one content</TabsContent>
      <TabsContent value="two" className="text-base">Tab two content</TabsContent>
    </Tabs>
  )
}
