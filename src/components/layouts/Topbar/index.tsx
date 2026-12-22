import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

import AvatarMenu from "@/components/layouts/Topbar/AvatarMenu";
import SearchBox from "@/components/common/SearchBox";
import VersionSelector from "@/components/layouts/Topbar/VersionSelector";
import ChristmasHat from "@/components/common/ChristmasHat";

const homeHref = () => {
  if (typeof window === "undefined") return "/";
  const versionOverride = new URL(window.location.href).searchParams.get(
    "version",
  );
  return versionOverride
    ? `/?version=${encodeURIComponent(versionOverride)}`
    : "/";
};

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-md text-slate-600 transition-colors outline-none hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-ring";

export default function Topbar({
  user,
  showVersionSelector = true,
  keycloakAdminUrl = "",
  canManageUsers = false,
}: {
  user: { email: string; name: string } | null;
  showVersionSelector?: boolean;
  keycloakAdminUrl?: string;
  canManageUsers?: boolean;
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="relative max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={homeHref()}
            className="relative font-display font-bold text-[1.35rem] tracking-tight text-slate-700"
          >
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-blue-500/80">
              EMO
            </span>
            Base
            <ChristmasHat className="pointer-events-none absolute left-[0.11em] top-0 z-10 size-[0.9em] -translate-x-1/2 -translate-y-[25%] -rotate-[13deg] -scale-x-100 select-none drop-shadow-sm" />
          </a>

          {showVersionSelector ? <VersionSelector /> : null}
        </div>

        <div className="flex flex-1 justify-end items-center gap-4">
          <div className="hidden sm:flex flex-1 justify-end">
            <SearchBox variant="topbar" />
          </div>

          <button
            type="button"
            aria-label="Search"
            className={`${iconButton} sm:hidden`}
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-5" />
          </button>

          {user ? (
            <AvatarMenu
              email={user.email}
              name={user.name}
              keycloakAdminUrl={keycloakAdminUrl}
              canManageUsers={canManageUsers}
            />
          ) : null}
        </div>

        {searchOpen && (
          <div className="sm:hidden absolute inset-0 z-20 flex items-center gap-2 bg-white px-6">
            <SearchBox
              variant="topbar"
              autoFocus
              className="flex-1 max-w-none"
            />
            <button
              type="button"
              aria-label="Close search"
              className={iconButton}
              onClick={() => setSearchOpen(false)}
            >
              <X className="size-5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
