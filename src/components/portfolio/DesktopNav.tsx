import { cn } from "cn"

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"

import type { NavLink } from "./MobileNav"

// Rendered statically (no client:* directive). Radix context does not cross Astro component
// boundaries, so the NavigationMenu tree has to be composed inside one React component.
export default function DesktopNav({ links }: { links: NavLink[] }) {
  return (
    <NavigationMenu viewport={false}>
      <NavigationMenuList>
        {links.map((link) => (
          <NavigationMenuItem key={link.href}>
            <NavigationMenuLink
              href={link.href}
              active={link.active}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-sm",
                link.active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {link.label}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
