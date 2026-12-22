"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Clock,
  CalendarDays,
  Palmtree,
  BarChart2,
  User,
  LogOut,
  Sun,
  Moon,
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
import MotivationalQuoteBanner from "../components/MotivationalQuoteBanner";
import LogoutConfirmDialog from "../components/LogoutConfirmDialog";

// ─────────────────────────────────────────────────────────────
// NAV ITEMS
// ─────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { label: "Today's Track", href: "/dashboard/today", icon: Clock },
  { label: "Go Date Wise", href: "/dashboard/date-wise", icon: CalendarDays },
  { label: "Mark Holiday", href: "/dashboard/holiday", icon: Palmtree },
  { label: "See Analysis", href: "/dashboard/analysis", icon: BarChart2 },
  { label: "To-Do List", href: "/dashboard/todo", icon: ListChecks },
  { label: "Diary", href: "/dashboard/diary", icon: BookOpen },
  { label: "Typing Test", href: "/dashboard/typing", icon: Keyboard },
  { label: "Expenses", href: "/dashboard/expenses", icon: Wallet },
  { label: "Hourbit AI", href: "/dashboard/ai", icon: Sparkles },
  { label: "Profile", href: "/dashboard/profile", icon: User },
];

const SIDEBAR_WIDTH = 248;
const SIDEBAR_COLLAPSED = 72;
const NAVBAR_HEIGHT = 72;
const FOOTER_HEIGHT = 68;

// ─────────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────────
const DARK_THEME = `
  :root {
    --bg:       #0f1117;
    --surface:  #181b24;
    --surface2: #1e2130;
    --surface3: #141824;
    --border:   rgba(255,255,255,0.07);
    --border2:  rgba(255,255,255,0.13);
    --text:     #f0f2f8;
    --text2:    #c2c8d8;
    --text3:    #7a8499;
    --text4:    #4a5468;
    --accent:   #7c6ef3;
    --accent2:  #a78bfa;
    --green:    #22d3a0;
    --amber:    #f59e0b;
    --danger:   #f87171;
  }

  html, body {
    background: #0f1117;
    color: #f0f2f8;
  }
`;

const LIGHT_THEME = `
  :root {
    --bg:       #f4f6fb;
    --surface:  #ffffff;
    --surface2: #eef2f8;
    --surface3: #e8edf6;
    --border:   rgba(0,0,0,0.08);
    --border2:  rgba(0,0,0,0.14);
    --text:     #111827;
    --text2:    #1f2937;
    --text3:    #4b5563;
    --text4:    #9ca3af;
    --accent:   #6152e8;
    --accent2:  #7c6ef3;
    --green:    #059669;
    --amber:    #d97706;
    --danger:   #dc2626;
  }

  html, body {
    background: #f4f6fb;
    color: #111827;
  }

  * {
    box-sizing: border-box;
  }

  input,
  textarea,
  select,
  button {
    font-family: inherit;
  }

  input[type='number']::-webkit-inner-spin-button,
  input[type='number']::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  input[type='number'] {
    -moz-appearance: textfield;
  }
`;

function useTheme() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("hb-theme");
    const isDark = stored ? stored === "dark" : true;
    setDark(isDark);
    applyTheme(isDark);
  }, []);

  function applyTheme(isDark: boolean) {
    const existing = document.getElementById("hb-theme-vars");
    if (existing) existing.remove();

    const style = document.createElement("style");
    style.id = "hb-theme-vars";
    style.textContent = isDark ? DARK_THEME : LIGHT_THEME;
    document.head.appendChild(style);

    document.body.style.background = isDark ? "#0f1117" : "#f4f6fb";
    document.body.style.color = isDark ? "#f0f2f8" : "#111827";
  }

  const toggle = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("hb-theme", next ? "dark" : "light");
    applyTheme(next);
  };

  return { dark, toggle };
}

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
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={onMobileClose}
          style={{ backdropFilter: "blur(3px)" }}
        />
      )}

      {/* Mobile */}
      <aside
        className={`fixed top-0 left-0 h-screen z-40 flex flex-col md:hidden transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          width: `${SIDEBAR_WIDTH}px`,
          background: "var(--bg)",
          borderRight: "1px solid var(--border2)",
          paddingTop: `${NAVBAR_HEIGHT}px`,
          paddingBottom: `${FOOTER_HEIGHT}px`,
        }}
      >
        <SidebarContent
          fullName={fullName}
          pathname={pathname}
          collapsed={false}
          onLinkClick={onMobileClose}
          onLogout={requestLogout}
          onToggleCollapse={undefined}
          navItems={navItems}
          onReorder={reorderNavItems}
        />
      </aside>

      {/* Desktop */}
      <aside
        className="hidden md:flex fixed top-0 left-0 h-screen z-40 flex-col transition-all duration-300 ease-in-out"
        style={{
          width: `${sidebarWidth}px`,
          background: "var(--bg)",
          borderRight: "1px solid var(--border2)",
          paddingTop: `${NAVBAR_HEIGHT}px`,
          paddingBottom: `${FOOTER_HEIGHT}px`,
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
  navItems,
  onReorder,
}: {
  fullName: string;
  pathname: string;
  collapsed: boolean;
  onLinkClick: () => void;
  onLogout: () => void;
  onToggleCollapse?: () => void;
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
            style={{ color: "var(--text2)" }}
          >
            Hi,{" "}
            <span className="font-semibold" style={{ color: "var(--text)" }}>
              {fullName || "User"}
            </span>{" "}
            👋
          </p>

          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer border-none"
              style={{ background: "var(--surface2)", color: "var(--text3)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--accent)";
                (e.currentTarget as HTMLElement).style.background =
                  "rgba(124,110,243,0.12)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--text3)";
                (e.currentTarget as HTMLElement).style.background =
                  "var(--surface2)";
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
            style={{ background: "var(--surface2)", color: "var(--text3)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = "var(--accent)";
              (e.currentTarget as HTMLElement).style.background =
                "rgba(124,110,243,0.12)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = "var(--text3)";
              (e.currentTarget as HTMLElement).style.background =
                "var(--surface2)";
            }}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-1">
        {navItems.map(({ label, href, icon: Icon }, index) => {
          const active =
            pathname === href ||
            (href === "/dashboard/today" && pathname === "/dashboard");

          return (
            <div key={href} className="flex items-center gap-1">
            <Link
              href={href}
              onClick={onLinkClick}
              title={collapsed ? label : "Drag to reorder"}
              draggable={!collapsed}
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
              className="flex-1 min-w-0 flex items-center gap-3 rounded-2xl text-[13px] font-medium transition-all duration-150 no-underline"
              style={{
                cursor: collapsed ? "pointer" : "grab",
                background: active ? "rgba(124,110,243,0.14)" : "transparent",
                border: active
                  ? "1px solid rgba(124,110,243,0.22)"
                  : "1px solid transparent",
                color: active ? "var(--text)" : "var(--text2)",
                padding: collapsed ? "12px 0" : "12px 14px",
                justifyContent: collapsed ? "center" : "flex-start",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background =
                    "var(--surface2)";
                  (e.currentTarget as HTMLElement).style.color = "var(--text)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background =
                    "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--text2)";
                }
              }}
            >
              <Icon
                size={17}
                style={{
                  color: active ? "#7c6ef3" : "var(--text3)",
                  flexShrink: 0,
                }}
              />
              {!collapsed && <span className="flex-1 min-w-0">{label}</span>}
              {!collapsed && <GripVertical size={15} aria-hidden="true" style={{ color: "var(--text4)", flexShrink: 0 }} />}
            </Link>
            {!collapsed && (
              <div className="flex flex-col shrink-0">
                <button
                  type="button"
                  aria-label={"Move " + label + " up"}
                  title="Move up"
                  disabled={index === 0}
                  onClick={() => index > 0 && onReorder(href, navItems[index - 1].href)}
                  className="p-0.5 rounded border-0 bg-transparent disabled:opacity-20 cursor-pointer"
                  style={{ color: "var(--text3)" }}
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
                  style={{ color: "var(--text3)" }}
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
            color: "var(--text2)",
            background: "transparent",
            padding: collapsed ? "12px 0" : "12px 14px",
            justifyContent: collapsed ? "center" : "flex-start",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.color = "#f87171";
            (e.currentTarget as HTMLElement).style.background =
              "rgba(248,113,113,0.08)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--text2)";
            (e.currentTarget as HTMLElement).style.background = "transparent";
          }}
        >
          <LogOut size={17} style={{ color: "var(--text3)", flexShrink: 0 }} />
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
  dark,
  onThemeToggle,
  onMobileMenuToggle,
  mobileOpen,
  fullName,
}: {
  dark: boolean;
  onThemeToggle: () => void;
  onMobileMenuToggle: () => void;
  mobileOpen: boolean;
  fullName: string;
}) {
  const firstName = fullName.trim().split(/\s+/)[0] ?? "";

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50"
      style={{
        height: `${NAVBAR_HEIGHT}px`,
        background: "var(--bg)",
        borderBottom: "1px solid var(--border2)",
        backdropFilter: "blur(14px)",
      }}
    >
      <div className="h-full flex items-center px-4 sm:px-5 lg:px-6 xl:px-8">
        {/* LEFT */}
        <div className="flex items-center gap-3 shrink-0 min-w-fit">
          <button
            onClick={onMobileMenuToggle}
            className="md:hidden p-2 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
            style={{ color: "var(--text2)" }}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link href="/dashboard/today" className="flex items-center shrink-0">
            <Logo />
          </Link>
        </div>

        {/* CENTER */}
        <div className="hidden xl:flex flex-1 items-center justify-center min-w-0 px-6">
          <div className="w-full max-w-[900px] min-w-0">
            <MotivationalQuoteBanner firstName={firstName} isDark={dark} />
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-3 shrink-0 ml-auto min-w-fit">
          <a
            href="https://nitrajsinh-solanki.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden 2xl:block text-[13px] transition-colors no-underline whitespace-nowrap"
            style={{ color: "var(--text3)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text3)")}
          >
            Developer —{" "}
            <span style={{ color: "var(--text2)", fontWeight: 500 }}>
              Nitrajsinh Solanki
            </span>
          </a>

          <button
            onClick={onThemeToggle}
            aria-label="Toggle theme"
            className="w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border2)",
              color: "var(--text2)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor =
                "rgba(124,110,243,0.5)";
              (e.currentTarget as HTMLElement).style.color = "var(--accent)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = "var(--border2)";
              (e.currentTarget as HTMLElement).style.color = "var(--text2)";
            }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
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
        background: "var(--bg)",
        borderTop: "1px solid var(--border2)",
        backdropFilter: "blur(12px)",
      }}
    >
      <style>{`
        @media (min-width: 768px) {
          .dash-footer {
            left: ${leftOffset}px !important;
          }
        }
        @media (max-width: 767px) {
          .dash-footer { height: 50px !important; padding-left: 12px !important; padding-right: 12px !important; gap: 8px; }
          .dash-footer > p { max-width: 48vw; overflow: hidden; text-overflow: ellipsis; font-size: 10px !important; }
          .dash-footer-links { gap: 12px !important; flex-shrink: 0; }
          .hb-main-shell { padding-bottom: 72px !important; }
        }
      `}</style>

      <p className="text-[12px] whitespace-nowrap" style={{ color: "var(--text3)" }}>
        Made with <span style={{ color: "#e05252" }}>♥</span> —{" "}
        <span style={{ color: "var(--text2)" }}>Nikulsinh Solanki</span>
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
            style={{ color: "var(--text3)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text3)")}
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
  const { dark, toggle } = useTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [fullName, setFullName] = useState("");

  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem("hb-sidebar-collapsed");
    if (stored !== null) setSidebarCollapsed(stored === "true");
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
      if (window.innerWidth >= 768) setMobileOpen(false);
    };

    window.addEventListener("resize", handle);
    return () => window.removeEventListener("resize", handle);
  }, []);

  const desktopLeft = sidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text)",
      }}
    >
      <DashNavbar
        dark={dark}
        onThemeToggle={toggle}
        onMobileMenuToggle={() => setMobileOpen((prev) => !prev)}
        mobileOpen={mobileOpen}
        fullName={fullName}
      />

      <Sidebar
        fullName={fullName}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      {/* MAIN APP AREA */}
      <div className="hb-main-shell">
        <style>{`
          .hb-main-shell {
            margin-left: 0;
            min-height: 100vh;
            padding-top: ${NAVBAR_HEIGHT + 20}px;
            padding-bottom: ${FOOTER_HEIGHT + 24}px;
            transition: margin-left 0.3s ease;
          }

          @media (min-width: 768px) {
            .hb-main-shell {
              margin-left: ${desktopLeft}px;
            }
          }

          .hb-page-container {
            width: 100%;
            max-width: 1560px;
            margin: 0 auto;
            padding-left: 18px;
            padding-right: 18px;
            padding-top: 8px;
            padding-bottom: 8px;
          }

          @media (min-width: 640px) {
            .hb-page-container {
              padding-left: 22px;
              padding-right: 22px;
            }
          }

          @media (min-width: 1024px) {
            .hb-page-container {
              padding-left: 28px;
              padding-right: 28px;
            }
          }

          @media (min-width: 1440px) {
            .hb-page-container {
              padding-left: 34px;
              padding-right: 34px;
            }
          }
        `}</style>

        <main className="hb-page-container">{children}</main>
      </div>

      <DashFooter sidebarCollapsed={sidebarCollapsed} />
    </div>
  );
}