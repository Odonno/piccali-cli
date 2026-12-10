import { createLink } from "@tanstack/solid-router";
import { SidebarMenuSubButton } from "@/components/ui/sidebar";

/** Sidebar sub button that navigates client-side like a router `<Link>`. */
export const SidebarMenuSubLink = createLink(SidebarMenuSubButton);
