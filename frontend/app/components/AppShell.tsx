"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpenCheck,
  ChevronRight,
  Database,
  FolderSearch,
  GitPullRequest,
  LayoutDashboard,
  Menu,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
  X,
} from "lucide-react";
import { api, type CaseBundle, type HealthInfo } from "../../lib/api";
import { CommandPalette } from "./CommandPalette";
import { NotificationsPopover } from "./NotificationsPopover";
import { UserDropdown } from "./UserDropdown";

export interface AppBreadcrumb {
  label: string;
  href?: string;
}

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard, exact: true },
      { label: "Active Cases", href: "/cases", icon: FolderSearch, exact: false },
      { label: "IPC ↔ BNS Mapper", href: "/sections", icon: BookOpenCheck, exact: false },
      { label: "Eligibility Checker", href: "/eligibility", icon: ShieldCheck, exact: false },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Document Intake", href: "/upload", icon: UploadCloud, exact: false },
      { label: "Review Queue", href: "/workflow", icon: GitPullRequest, exact: false },
      { label: "Data Sources", href: "/sources", icon: Database, exact: false },
    ],
  },
  {
    label: "Tools",
    items: [
      { label: "Threshold Simulator", href: "/simulator", icon: SlidersHorizontal, exact: false },
    ],
  },
];

export function AppShell({
  title,
  subtitle,
  breadcrumbs,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: AppBreadcrumb[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [cases, setCases] = useState<CaseBundle[]>([]);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .health()
      .then((info) => {
        setHealth(info);
        setApiOnline(true);
      })
      .catch(() => {
        setHealth(null);
        setApiOnline(false);
      });
    api.cases().then(setCases).catch(() => {});
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  function isActive(href: string, exact: boolean): boolean {
    if (exact) return pathname === href;
    if (href === "/cases") return pathname === "/cases" || pathname.startsWith("/cases/");
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="app-frame">
      {sidebarOpen && (
        <div
          className="app-sidebar-scrim"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Application navigation">
        <div className="app-sidebar-brand">
          <Link href="/" className="app-brand-link">
            <span className="app-brand-logo">
              <Scale size={16} />
            </span>
            <div>
              <strong>MUKTI-SETU</strong>
              <small>Section 479 BNSS</small>
            </div>
          </Link>
          <button
            type="button"
            className="app-sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="app-sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div className="app-nav-group" key={group.label}>
              <span className="app-nav-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`app-nav-item ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-conn-card">
            <span className={`app-conn-dot ${apiOnline === true ? "online" : apiOnline === false ? "offline" : ""}`} />
            <div>
              <b>
                {apiOnline === true
                  ? `API Connected (${health?.mode ?? "HYBRID"})`
                  : apiOnline === false
                  ? "Offline Demo Mode"
                  : "Checking API…"}
              </b>
              <small>Ruleset {health?.rule_version ?? "2023-demo-v1"}</small>
            </div>
          </div>
          <p className="app-sidebar-note">Working prototype (synthetic demo data). Human approval is required for every case.</p>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <button
              type="button"
              className="app-mobile-btn"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>

            <button
              type="button"
              className="app-search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="Search cases (Ctrl+K)"
            >
              <Search size={15} />
              <span>Search cases, prisoners, FIRs…</span>
              <kbd>Ctrl K</kbd>
            </button>
          </div>

          <div className="app-topbar-right">
            <span className={`app-env-pill ${apiOnline ? "online" : "offline"}`}>
              <span className="app-env-dot" />
              {apiOnline ? `${health?.persistence ?? "local"}` : "offline fallback"}
            </span>

            <div className="app-popover-wrap">
              <button
                type="button"
                className="app-icon-btn"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setUserOpen(false);
                }}
              >
                <Bell size={17} />
                <span className="app-notif-dot" />
              </button>
              <NotificationsPopover isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
            </div>

            <div className="app-popover-wrap">
              <button
                type="button"
                className="app-user-btn"
                onClick={() => {
                  setUserOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
              >
                <span className="app-user-avatar">AS</span>
                <span className="app-user-name">Adv. Ananya</span>
              </button>
              <UserDropdown isOpen={userOpen} onClose={() => setUserOpen(false)} />
            </div>
          </div>
        </header>

        <div className="app-content">
          <div className="app-page-head">
            <div>
              {breadcrumbs && breadcrumbs.length > 0 && (
                <nav className="app-breadcrumbs" aria-label="Breadcrumb">
                  <Link href="/">Dashboard</Link>
                  {breadcrumbs.map((crumb, idx) => (
                    <span key={`${crumb.label}-${idx}`} className="app-crumb">
                      <ChevronRight size={13} />
                      {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span>{crumb.label}</span>}
                    </span>
                  ))}
                </nav>
              )}
              <h1 className="app-page-title">{title}</h1>
              {subtitle && <p className="app-page-subtitle">{subtitle}</p>}
            </div>
            {actions && <div className="app-page-actions">{actions}</div>}
          </div>

          {children}
        </div>
      </div>

      <CommandPalette
        isOpen={searchOpen}
        onOpen={() => setSearchOpen(true)}
        onClose={() => setSearchOpen(false)}
        cases={cases}
      />
    </div>
  );
}

