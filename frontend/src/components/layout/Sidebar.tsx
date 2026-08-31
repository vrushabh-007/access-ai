import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Puzzle,
  Cpu,
  BarChart3,
  FileText,
  Activity,
  Users,
  Building2,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { useUiStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const { user } = useAuthStore();

  // Access AI's frontend is an operator/admin console - banks integrate via the
  // /v1/analyze* API directly, never through this UI. Every route here is an admin route.
  const adminItems = [
    { label: 'Executive Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Tenant Management', href: '/admin/tenants', icon: Building2 },
    { label: 'Plugin Management', href: '/admin/plugins', icon: Puzzle },
    { label: 'Custom Providers', href: '/admin/providers', icon: Cpu },
    { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
    { label: 'Usage Logs', href: '/admin/usage-logs', icon: FileText },
    { label: 'System Health', href: '/admin/system-health', icon: Activity },
    { label: 'User Management', href: '/admin/users', icon: Users },
    { label: 'API Reference Portal', href: '/admin/api-docs', icon: BookOpen },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
    { label: 'Audit Logs', href: '/admin/audit-logs', icon: Shield },
  ];

  const renderLink = (item: { label: string; href: string; icon: any }) => {
    const Icon = item.icon;
    const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));

    return (
      <Link
        key={item.href}
        href={item.href}
        className={`flex items-center ${sidebarCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'
          } rounded-xl text-xs font-semibold transition-all duration-200 ${isActive
            ? 'bg-primary text-white shadow-md shadow-primary/20'
            : 'text-muted hover:text-foreground hover:bg-card-hover'
          }`}
        title={sidebarCollapsed ? item.label : undefined}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {!sidebarCollapsed && <span>{item.label}</span>}
      </Link>
    );
  };

  return (
    <aside
      className={`bg-card border-r border-border flex flex-col justify-between transition-all duration-300 z-30 select-none sticky top-0 h-screen shrink-0 ${sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
    >
      <div>
        {/* Sidebar Top Header with Retract / Expand control */}
        <div
          className={`h-16 border-b border-border flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
            }`}
        >
          {!sidebarCollapsed && (
            <span className="text-xs font-bold text-muted uppercase tracking-wider">
              Navigation
            </span>
          )}
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-xl text-muted hover:text-foreground hover:bg-card-hover transition-colors"
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Retract Sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation List */}
        <div className="p-2 space-y-1.5 overflow-y-auto no-scrollbar max-h-[calc(100vh-4.5rem)]">
          {adminItems.map(renderLink)}
        </div>
      </div>


    </aside>
  );
};
