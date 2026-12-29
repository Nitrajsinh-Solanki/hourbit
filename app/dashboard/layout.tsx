"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Clock,
  Brain,
  CalendarDays,
  Palmtree,
  BarChart2,
  User,
  LogOut,
  Menu,
  Github,
  Linkedin,
  Globe,
  BookOpen,
  Keyboard,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Wallet,
  ListChecks,
  Sparkles,
} from "lucide-react";

import Logo from "../components/Logo";
import Button from "../components/ui/Button";
import ThemeToggle from "../components/ThemeToggle";
import LogoutConfirmDialog from "../components/LogoutConfirmDialog";
import GlobalAiAssistant from "./ai/GlobalAiAssistant";
import { reduceAiPanelState } from "@/app/lib/ai-panel-state.mjs";

// ─────────────────────────────────────────────────────────────
// NAV ITEMS
// ─────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { label: "Work hours", href: "/dashboard/today", icon: Clock },
  { label: "Daily to-do", href: "/dashboard/todo", icon: ListChecks },
  { label: "Expense tracker", href: "/dashboard/expenses", icon: Wallet },
  { label: "Personal diary", href: "/dashboard/diary", icon: BookOpen },
  { label: "Brain quiz", href: "/dashboard/quiz", icon: Brain },
  { label: "Typing speed test", href: "/dashboard/typing", icon: Keyboard },
  { label: "Attendance history", href: "/dashboard/date-wise", icon: CalendarDays },
  { label: "Holidays", href: "/dashboard/holiday", icon: Palmtree },
  { label: "Work analysis", href: "/dashboard/analysis", icon: BarChart2 },
  { label: "Profile and settings", href: "/dashboard/profile", icon: User },
];

const SIDEBAR_WIDTH = 248;
const SIDEBAR_COLLAPSED = 72;
const NAVBAR_HEIGHT = 64;
const FOOTER_HEIGHT = 68;

// ─────────────────────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────────────────────
function Sidebar({
  fullName,
  mobileOpen,
  onMobileClose,
  collapsed,
  onToggleCollapse,
}: {
  fullName: string;
  mobileOpen: boolean;
  onMobileClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [navItems, setNavItems] = useState(NAV_ITEMS);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("hb-sidebar-nav-order-v1");
      if (!stored) return;
      const parsed: unknown = JSON.parse(stored);
      if (!Array.isArray(parsed)) return;
      const byHref = new Map(NAV_ITEMS.map((item) => [item.href, item]));
      const ordered = parsed
        .filter((href): href is string => typeof href === "string" && byHref.has(href))
        .map((href) => byHref.get(href)!)
        .filter((item, index, all) => all.findIndex((candidate) => candidate.href === item.href) === index);
      const seen = new Set(ordered.map((item) => item.href));
      setNavItems([...ordered, ...NAV_ITEMS.filter((item) => !seen.has(item.href))]);
    } catch {
      // Ignore invalid or unavailable browser storage and keep the default order.
    }
  }, []);

  const reorderNavItems = (fromHref: string, toHref: string) => {
    setNavItems((current) => {
      const fromIndex = current.findIndex((item) => item.href === fromHref);
      const toIndex = current.findIndex((item) => item.href === toHref);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return current;
      const next = [...current];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      try {
        localStorage.setItem("hb-sidebar-nav-order-v1", JSON.stringify(next.map((item) => item.href)));
      } catch {
        // The in-memory order still works if browser storage is unavailable.
      }
      return next;
    });
  };

  const requestLogout = () => {
    if (loggingOut) return;
    setLogoutError(null);
    setLogoutDialogOpen(true);
  };

  const cancelLogout = () => {
    if (!loggingOut) setLogoutDialogOpen(false);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(null);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout request failed");
      router.replace("/auth/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
      setLogoutError("We couldn't sign you out. Please try again.");
    }
  };

  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-x-0 z-40 lg:hidden"
          onClick={onMobileClose}
          style={{
            top: NAVBAR_HEIGHT,
            bottom: "calc(50px + env(safe-area-inset-bottom, 0px))",
            background: "var(--overlay)",
            backdropFilter: "blur(3px)",
          }}
        />
      )}

      {/* Mobile */}
      <aside
        aria-label="Dashboard navigation"
        className={`fixed left-0 z-50 flex flex-col lg:hidden transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          top: NAVBAR_HEIGHT,
          bottom: "calc(50px + env(safe-area-inset-bottom, 0px))",
          width: `min(${SIDEBAR_WIDTH}px, calc(100vw - 48px))`,
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
          overflow: "hidden",
        }}
      >
        <SidebarContent
          fullName={fullName}
          pathname={pathname}
          collapsed={false}
          onLinkClick={onMobileClose}
          onLogout={requestLogout}
          onToggleCollapse={undefined}
          allowReorder={true}
          navItems={navItems}
          onReorder={reorderNavItems}
        />
      </aside>

      {/* Desktop */}
      <aside
        aria-label="Dashboard navigation"
        className="hidden lg:flex fixed left-0 z-40 flex-col transition-[width] duration-300 ease-in-out"
        style={{
          top: NAVBAR_HEIGHT,
          bottom: FOOTER_HEIGHT,
          width: `${sidebarWidth}px`,
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
          overflow: "hidden",
        }}
      >
        <SidebarContent
          fullName={fullName}
          pathname={pathname}
          collapsed={collapsed}
          onLinkClick={() => {}}
          onLogout={requestLogout}
          onToggleCollapse={onToggleCollapse}
          allowReorder
          navItems={navItems}
          onReorder={reorderNavItems}
        />
      </aside>

      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onCancel={cancelLogout}
        onConfirm={handleLogout}
        isLoading={loggingOut}
        error={logoutError}
      />
    </>
  );
}

function SidebarContent({
  fullName,
  pathname,
  collapsed,
  onLinkClick,
  onLogout,
  onToggleCollapse,
  allowReorder,
  navItems,
  onReorder,
}: {
  fullName: string;
  pathname: string;
  collapsed: boolean;
  onLinkClick: () => void;
  onLogout: () => void;
  onToggleCollapse?: () => void;
  allowReorder: boolean;
  navItems: typeof NAV_ITEMS;
  onReorder: (fromHref: string, toHref: string) => void;
}) {
  return (
    <>
      {!collapsed && (
        <div
          className="px-4 py-4 flex items-center justify-between"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <p
            className="text-[13px] font-medium truncate"
            style={{ color: "var(--foreground)" }}
          >
            Hi,{" "}
            <span className="font-semibold" style={{ color: "var(--foreground)" }}>
              {fullName || "User"}
            </span>{" "}
            👋
          </p>

          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer border-none"
              style={{ background: "var(--soft)", color: "var(--muted)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--primary)";
                (e.currentTarget as HTMLElement).style.background =
                  "color-mix(in srgb, var(--primary) 12%, transparent)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--muted)";
                (e.currentTarget as HTMLElement).style.background =
                  "var(--soft)";
              }}
            >
              <ChevronLeft size={15} />
            </button>
          )}
        </div>
      )}

      {collapsed && onToggleCollapse && (
        <div
          className="flex items-center justify-center py-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <button
            onClick={onToggleCollapse}
            title="Expand sidebar"
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer border-none"
            style={{ background: "var(--soft)", color: "var(--muted)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = "var(--primary)";
              (e.currentTarget as HTMLElement).style.background =
                "color-mix(in srgb, var(--primary) 12%, transparent)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = "var(--muted)";
              (e.currentTarget as HTMLElement).style.background =
                "var(--soft)";
            }}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}

      <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-4 space-y-1">
        {navItems.map(({ label, href, icon: Icon }, index) => {
          const active =
            pathname === href ||
            (href === "/dashboard/today" && pathname === "/dashboard");

          return (
            <div key={href} className="flex items-center gap-1">
            <Link
              href={href}
              onClick={onLinkClick}
              title={collapsed ? label : allowReorder ? "Drag to reorder" : label}
              draggable={allowReorder && !collapsed}
              onDragStart={(e) => {
                if (collapsed) return;
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", href);
              }}
              onDragOver={(e) => {
                if (!collapsed) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                }
              }}
              onDrop={(e) => {
                if (collapsed) return;
                e.preventDefault();
                const fromHref = e.dataTransfer.getData("text/plain");
                if (fromHref) onReorder(fromHref, href);
              }}
              className="flex-1 min-w-0 flex h-10 items-center gap-3 rounded-[10px] text-sm font-medium transition-colors duration-[120ms] no-underline"
              style={{
                cursor: collapsed || !allowReorder ? "pointer" : "grab",
                background: active ? "var(--soft)" : "transparent",
                border: "1px solid transparent",
                borderLeft: active ? "3px solid var(--primary)" : "3px solid transparent",
                color: active ? "var(--soft-foreground)" : "var(--muted)",
                padding: collapsed ? "8px 0" : "8px 12px",
                justifyContent: collapsed ? "center" : "flex-start",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background =
                    "var(--soft)";
                  (e.currentTarget as HTMLElement).style.color = "var(--foreground)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background =
                    "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--foreground)";
                }
              }}
            >
              <Icon
                size={20}
                style={{
                  color: active ? "var(--primary)" : "var(--muted)",
                  flexShrink: 0,
                }}
              />
              {!collapsed && <span className="flex-1 min-w-0">{label}</span>}
              {!collapsed && allowReorder && <GripVertical size={15} aria-hidden="true" style={{ color: "var(--muted)", flexShrink: 0 }} />}
            </Link>
            {!collapsed && allowReorder && (
              <div className="flex flex-col shrink-0">
                <button
                  type="button"
                  aria-label={"Move " + label + " up"}
                  title="Move up"
                  disabled={index === 0}
                  onClick={() => index > 0 && onReorder(href, navItems[index - 1].href)}
                  className="p-0.5 rounded border-0 bg-transparent disabled:opacity-20 cursor-pointer"
                  style={{ color: "var(--muted)" }}
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  type="button"
                  aria-label={"Move " + label + " down"}
                  title="Move down"
                  disabled={index === navItems.length - 1}
                  onClick={() => index < navItems.length - 1 && onReorder(href, navItems[index + 1].href)}
                  className="p-0.5 rounded border-0 bg-transparent disabled:opacity-20 cursor-pointer"
                  style={{ color: "var(--muted)" }}
                >
                  <ChevronDown size={13} />
                </button>
              </div>
            )}
            </div>
          );
        })}
      </nav>

      <div className="px-3 py-4" style={{ borderTop: "1px solid var(--border)" }}>
        <button
          onClick={onLogout}
          title={collapsed ? "Logout" : undefined}
          className="flex items-center gap-3 w-full rounded-2xl text-[13px] font-medium transition-all duration-150 cursor-pointer border-none"
          style={{
            color: "var(--foreground)",
            background: "transparent",
            padding: collapsed ? "12px 0" : "12px 14px",
            justifyContent: collapsed ? "center" : "flex-start",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--danger)";
            (e.currentTarget as HTMLElement).style.background =
              "color-mix(in srgb, var(--danger) 8%, transparent)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--foreground)";
            (e.currentTarget as HTMLElement).style.background = "transparent";
          }}
        >
          <LogOut size={17} style={{ color: "var(--muted)", flexShrink: 0 }} />
          {!collapsed && "Logout"}
        </button>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// TOP NAVBAR
// ─────────────────────────────────────────────────────────────
function DashNavbar({
  onMobileMenuToggle,
  mobileOpen,
  fullName,
  assistantActive,
  onAssistantToggle,
}: {
  onMobileMenuToggle: () => void;
  mobileOpen: boolean;
  fullName: string;
  assistantActive: boolean;
  onAssistantToggle: () => void;
}) {
  const pathname = usePathname();
  const firstName = fullName.trim().split(/\s+/)[0] ?? "";
  const currentLabel = NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(item.href + "/"))?.label ?? "Workspace";

  return (
    <header
      className="fixed top-0 left-0 right-0 z-[60]"
      style={{
        height: `${NAVBAR_HEIGHT}px`,
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        backdropFilter: "blur(14px)",
      }}
    >
      <div className="h-full flex items-center gap-2 px-2.5 sm:px-5 lg:px-6 xl:px-8">
        {/* LEFT */}
        <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-3">
          <button
            onClick={onMobileMenuToggle}
            className="lg:hidden shrink-0 p-1.5 sm:p-2 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
            style={{ color: "var(--foreground)" }}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link href="/dashboard/today" className="flex min-w-0 shrink items-center no-underline">
            <Logo />
          </Link>
          <span className="ml-1 hidden max-w-[28vw] truncate text-xs font-medium text-muted sm:inline lg:hidden">{currentLabel}</span>
        </div>

        <div className="hidden lg:flex flex-1 items-center px-6">
          <span className="text-sm font-medium text-muted">{currentLabel}</span>
        </div>

        {/* RIGHT */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-3 ml-auto">
          <a
            href="https://nitrajsinh-solanki.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden 2xl:block text-[13px] transition-colors no-underline whitespace-nowrap"
            style={{ color: "var(--muted)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}
          >
            Developer —{" "}
            <span style={{ color: "var(--foreground)", fontWeight: 500 }}>
              Nitrajsinh Solanki
            </span>
          </a>

          <button
            type="button"
            onClick={onAssistantToggle}
            aria-label={assistantActive ? "Close Hourbit AI" : "Open Hourbit AI"}
            aria-pressed={assistantActive}
            title={assistantActive ? "Close Hourbit AI" : "Ask Hourbit AI"}
            className="inline-flex h-9 w-9 sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full border-0 px-2.5 sm:px-3 text-sm font-semibold transition-colors"
            style={{
              color: "var(--soft-foreground)",
              background: "var(--soft)",
            }}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>

          <ThemeToggle />
          <Link href="/dashboard/profile" aria-label="Open profile and settings" title={fullName || "Profile"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-soft text-sm font-medium text-soft-foreground no-underline">
            {(firstName.slice(0, 1) || "U").toUpperCase()}
          </Link>
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────
// FOOTER
// ─────────────────────────────────────────────────────────────
function DashFooter({ sidebarCollapsed }: { sidebarCollapsed: boolean }) {
  const leftOffset = sidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  return (
    <footer
      className="dash-footer fixed bottom-0 right-0 z-40 flex items-center justify-between px-5 sm:px-6 lg:px-8 transition-all duration-300"
      style={{
        left: "0",
        height: `${FOOTER_HEIGHT}px`,
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        backdropFilter: "blur(12px)",
      }}
    >
      <style>{`
        @media (min-width: 1024px) {
          .dash-footer {
            left: ${leftOffset}px !important;
          }
        }
        @media (max-width: 1023px) {
          .dash-footer { height: calc(50px + env(safe-area-inset-bottom, 0px)) !important; padding-left: 12px !important; padding-right: 12px !important; padding-bottom: env(safe-area-inset-bottom, 0px); gap: 8px; }
          .dash-footer > p { max-width: 48vw; overflow: hidden; text-overflow: ellipsis; font-size: 10px !important; }
          .dash-footer-links { gap: 12px !important; flex-shrink: 0; }
          .hb-main-shell { padding-bottom: calc(72px + env(safe-area-inset-bottom, 0px)) !important; }
        }
      `}</style>

      <p className="text-[12px] whitespace-nowrap" style={{ color: "var(--muted)" }}>
        Made with <span style={{ color: "var(--danger-text)" }}>♥</span> —{" "}
        <span style={{ color: "var(--foreground)" }}>Nikulsinh Solanki</span>
      </p>

      <div className="dash-footer-links flex items-center gap-4 sm:gap-5">
        {[
          {
            href: "https://www.linkedin.com/in/nitrajsinh-solanki-647b11293",
            icon: Linkedin,
            label: "LinkedIn",
          },
          {
            href: "https://github.com/Nitrajsinh-Solanki",
            icon: Github,
            label: "GitHub",
          },
          {
            href: "https://nitrajsinh-solanki.vercel.app/",
            icon: Globe,
            label: "Portfolio",
          },
        ].map(({ href, icon: Icon, label }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[12px] transition-colors no-underline"
            style={{ color: "var(--muted)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}
          >
            <Icon size={13} />
            <span className="hidden sm:inline">{label}</span>
          </a>
        ))}
      </div>
    </footer>
  );
}

// ─────────────────────────────────────────────────────────────
// ROOT LAYOUT — FIXED SHELL
// ─────────────────────────────────────────────────────────────
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [fullName, setFullName] = useState("");
  const [aiPanelState, setAiPanelState] = useState<"closed" | "open" | "minimized">("closed");
  const [aiExpanded, setAiExpanded] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === "/dashboard/ai") {
      // Defer the state update from the effect while the legacy route redirects.
      window.setTimeout(() => setAiPanelState("open"), 0);
      router.replace("/dashboard/today");
    }
  }, [pathname, router]);

  useEffect(() => {
    // Defer browser-only preference hydration until after the initial render so
    // the server and client markup stay in sync.
    const timeout = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem("hb-sidebar-collapsed");
        if (stored !== null) setSidebarCollapsed(stored === "true");
      } catch {
        // Keep the default expanded sidebar if browser storage is unavailable.
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, []);

  const toggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("hb-sidebar-collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => {
        if (r.status === 401 || r.status === 403) {
          router.replace("/auth/login");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;

        if (!data.success) {
          router.replace("/auth/login");
          return;
        }

        setFullName(data.user.fullName || data.user.email || "");
      })
      .catch(() => router.replace("/auth/login"));
  }, [router]);

  useEffect(() => {
    const handle = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };

    window.addEventListener("resize", handle);
    return () => window.removeEventListener("resize", handle);
  }, []);

  const desktopLeft = sidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--background)",
        color: "var(--foreground)",
      }}
    >
      <DashNavbar
        onMobileMenuToggle={() => setMobileOpen((prev) => !prev)}
        mobileOpen={mobileOpen}
        fullName={fullName}
        assistantActive={aiPanelState === "open"}
        onAssistantToggle={() => setAiPanelState((current) => reduceAiPanelState(current, "toggle"))}
      />

      <Sidebar
        fullName={fullName}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      {/* MAIN APP AREA */}
      <div className={`hb-main-shell${aiPanelState === "open" ? " hb-main-shell--assistant" : ""}`}>
        <style>{`
          .hb-main-shell {
            margin-left: 0;
            min-height: 100vh;
            padding-top: ${NAVBAR_HEIGHT + 20}px;
            padding-bottom: ${FOOTER_HEIGHT + 24}px;
            transition: margin-left 0.3s ease, margin-right 0.3s ease;
          }

          @media (min-width: 1024px) {
            .hb-main-shell {
              margin-left: ${desktopLeft}px;
            }
          }

          @media (min-width: 1440px) {
            .hb-main-shell--assistant {
              margin-right: 416px;
            }
          }

          .hb-ai-panel {
            position: fixed;
            z-index: 70;
            inset: 0;
            width: 100vw;
            height: 100vh;
            height: 100dvh;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            border: 0;
            border-left: 1px solid var(--border);
            border-radius: 0;
            background: var(--surface);
            box-shadow: var(--shadow-lg);
            visibility: hidden;
            opacity: 0;
            pointer-events: none;
            transform: translateY(12px);
            transition: opacity 180ms ease, transform 180ms ease, visibility 180ms ease;
          }

          .hb-ai-panel[data-state="open"] {
            visibility: visible;
            opacity: 1;
            pointer-events: auto;
            transform: translateY(0);
          }

          @media (min-width: 1024px) {
            .hb-ai-panel {
              left: auto;
              right: 0;
              top: 0;
              bottom: 0;
              width: min(400px, calc(100vw - ${desktopLeft + 24}px));
              height: 100vh;
              height: 100dvh;
            }

            .hb-ai-launcher {
              bottom: 80px !important;
            }
          }

          @media (min-width: 1440px) {
            .hb-ai-panel {
              left: auto;
              width: min(400px, calc(100vw - 320px));
            }
          }

          .hb-ai-panel--expanded {
            z-index: 90;
            inset: 0;
            width: 100vw;
            max-width: none;
            height: 100vh;
            height: 100dvh;
            border: 0;
            border-radius: 0;
          }

          @media (prefers-reduced-motion: reduce) {
            .hb-ai-panel {
              transition: none;
            }
          }

          .hb-page-container {
            width: 100%;
            max-width: 1100px;
            margin: 0 auto;
            padding-left: 16px;
            padding-right: 16px;
            padding-top: 8px;
            padding-bottom: 8px;
          }

          @media (min-width: 640px) {
            .hb-page-container {
              padding-left: 24px;
              padding-right: 24px;
            }
          }

          @media (min-width: 1024px) {
            .hb-page-container {
              padding-left: 32px;
              padding-right: 32px;
            }
          }

          @media (min-width: 1440px) {
            .hb-page-container {
              padding-left: 32px;
              padding-right: 32px;
            }
          }
        `}</style>

        <main className="hb-page-container">{children}</main>
      </div>

      <div
        className={`hb-ai-panel${aiExpanded ? " hb-ai-panel--expanded" : ""}`}
        data-state={aiPanelState}
        aria-label="Hourbit AI assistant"
        aria-hidden={aiPanelState !== "open"}
      >
        <GlobalAiAssistant
          isOpen={aiPanelState === "open"}
          isExpanded={aiExpanded}
          onToggleExpand={() => setAiExpanded((current) => !current)}
          onMinimize={() => setAiPanelState((current) => reduceAiPanelState(current, "minimize"))}
          onClose={() => {
            setAiExpanded(false);
            setAiPanelState((current) => reduceAiPanelState(current, "close"));
          }}
        />
      </div>

      {aiPanelState === "minimized" && (
        <button
          type="button"
          className="hb-ai-launcher fixed right-4 bottom-[calc(58px+env(safe-area-inset-bottom,0px))] z-[45] inline-flex h-12 items-center gap-2 rounded-full border-0 px-4 text-sm font-semibold shadow-lg"
          style={{ background: "var(--soft)", color: "var(--soft-foreground)", boxShadow: "var(--shadow-lg)" }}
          onClick={() => setAiPanelState((current) => reduceAiPanelState(current, "open"))}
          aria-label="Restore Hourbit AI"
        >
          <Sparkles size={17} aria-hidden="true" />
          <span>Hourbit AI</span>
        </button>
      )}

      <DashFooter sidebarCollapsed={sidebarCollapsed} />
    </div>
  );
}