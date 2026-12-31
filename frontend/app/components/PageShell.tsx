"use client";

import { AppShell, type AppBreadcrumb } from "./AppShell";

export type Breadcrumb = AppBreadcrumb;

export function PageShell({
  eyebrow,
  title,
  breadcrumbs,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  breadcrumbs?: Breadcrumb[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AppShell
      title={title}
      subtitle={`${eyebrow} · Every recommendation requires designated human approval.`}
      breadcrumbs={breadcrumbs}
      actions={actions}
    >
      <div className="app-legacy-page">{children}</div>
    </AppShell>
  );
}
