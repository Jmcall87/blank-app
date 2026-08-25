import type { ReactNode } from "react";
import { NavLink, Link } from "react-router-dom";

const tabs = [
  { to: "/home", label: "Home", icon: "◎" },
  { to: "/session", label: "Sit", icon: "◐" },
  { to: "/library", label: "Library", icon: "☰" },
  { to: "/map", label: "World", icon: "◍" },
  { to: "/community", label: "Together", icon: "⋈" },
  { to: "/settings", label: "You", icon: "✳" },
];

export function Layout({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="flex min-h-full flex-col bg-dusk">
      <header className="flex items-center justify-between border-b border-mist/10 px-5 py-3">
        <Link to="/" className="font-display text-lg tracking-wide text-mist">
          Presence
        </Link>
        {title && <span className="text-sm text-mist/60">{title}</span>}
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-28 pt-6">{children}</main>
      <NavTabs />
    </div>
  );
}

function NavTabs() {
  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-mist/10 bg-veil/90 backdrop-blur">
      <ul className="mx-auto flex max-w-3xl">
        {tabs.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink
              to={t.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2.5 text-[11px] transition-colors ${
                  isActive ? "text-sea" : "text-mist/50 hover:text-mist"
                }`
              }
            >
              <span aria-hidden className="text-base leading-none">{t.icon}</span>
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
