import { useEffect, useState, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export interface AppShellProps {
  pageTitle: string;
  children: ReactNode;
}

export function AppShell({ pageTitle, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="nb-app-shell">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {mobileOpen && (
        <div
          className="nb-sidebar-backdrop d-lg-none"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className={`nb-app-main ${collapsed ? 'is-collapsed' : ''}`}>
        <Topbar
          pageTitle={pageTitle}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="flex-grow-1 p-3 p-md-4">
          <div className="container-fluid px-0" style={{ maxWidth: 1380 }}>
            {children}
          </div>
        </main>

        <footer className="border-top bg-white px-4 py-3 mt-auto">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 small text-muted">
            <span>NovaBank Digital Banking Platform</span>
            <span>Simulated portfolio interface — fictional balances &amp; transactions only</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
