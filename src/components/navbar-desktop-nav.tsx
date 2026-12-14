"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  View,
  Calculator,
  FileDown,
  FolderArchive,
  Home,
  Languages,
  Scale,
  Wrench,
} from "lucide-react";
import {
  PRIMARY_NAV_ITEMS,
  isNavigationItemActive,
  type SiteNavigationIconKey,
} from "@/lib/navigation-config";
import { cn } from "@/lib/utils";

function NavIcon({ iconKey, className }: { iconKey?: SiteNavigationIconKey; className?: string }) {
  const cls = cn("hidden h-3.5 w-3.5 shrink-0 min-[1480px]:block", className);
  switch (iconKey) {
    case "library": return <Box className={cls} />;
    case "tour": return <View className={cls} />;
    case "home": return <Home className={cls} />;
    case "scale": return <Scale className={cls} />;
    case "calculator": return <Calculator className={cls} />;
    case "wrench": return <Wrench className={cls} />;
    case "file-down": return <FileDown className={cls} />;
    case "languages": return <Languages className={cls} />;
    case "folder-archive": return <FolderArchive className={cls} />;
    default: return null;
  }
}

export function NavbarDesktopNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Ana navigasyon" className="hidden items-center gap-0.5 xl:flex">
      {PRIMARY_NAV_ITEMS.map((link) => {
        const isActive = isNavigationItemActive(pathname, link);

        return (
          <Link
            key={link.id}
            href={link.href}
            data-testid="desktop-nav-item"
            data-nav-id={link.id}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-semibold tracking-wide transition-all duration-200 2xl:gap-1.5 2xl:px-2 2xl:text-xs",
              isActive
                ? "text-foreground dark:text-white"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200",
            )}
          >
            <NavIcon
              iconKey={link.iconKey}
              className={cn(
                isActive
                  ? "text-amber-500 dark:text-amber-400"
                  : "text-muted-foreground/60 group-hover:text-foreground/60 dark:text-zinc-600 dark:group-hover:text-zinc-400",
              )}
            />
            <span>{link.label}</span>

            {isActive ? (
              <span className="absolute inset-x-1 -bottom-[7px] h-[2px] rounded-full bg-gradient-to-r from-amber-400 to-amber-500" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
