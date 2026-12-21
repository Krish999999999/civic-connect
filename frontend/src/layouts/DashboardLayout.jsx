import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  Store,
  Package,
  BarChart3,
  Users,
  Landmark,
  Settings,
  LogOut,
  Menu,
  X,
  UserCircle2,
  Shield,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROLE_NAV = {
  citizen: [
    { to: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/citizen/submit', label: 'Report Issue', icon: FilePlus2 },
    { to: '/citizen/complaints', label: 'My Complaints', icon: ClipboardList },
    { to: '/businesses', label: 'Local Businesses', icon: Store },
    { to: '/settings', label: 'Profile & Settings', icon: Settings },
  ],
  business_owner: [
    { to: '/business/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/business/profile', label: 'Business Profile', icon: Store },
    { to: '/business/products', label: 'Products & Services', icon: Package },
    { to: '/businesses', label: 'Public Directory', icon: Building2 },
    { to: '/settings', label: 'Profile & Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList },
    { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { to: '/admin/departments', label: 'Departments', icon: Landmark },
    { to: '/admin/users', label: 'Users & Businesses', icon: Users },
    { to: '/businesses', label: 'Public Directory', icon: Store },
    { to: '/settings', label: 'Profile & Settings', icon: Settings },
  ],
};

const ROLE_META = {
  citizen: { label: 'Citizen Portal', badge: 'bg-teal-500/20 text-teal-200' },
  business_owner: { label: 'Business Hub', badge: 'bg-blue-500/20 text-blue-200' },
  admin: { label: 'Admin Command', badge: 'bg-amber-500/20 text-amber-200' },
};

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = ROLE_NAV[user?.role] || ROLE_NAV.citizen;
  const roleMeta = ROLE_META[user?.role] || ROLE_META.citizen;

  const handleLogout = () => {
    logout();
    toast.info('You have been signed out.');
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#142B4A] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14B8A6]/20">
            <Building2 className="h-5 w-5 text-[#14B8A6]" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-white">
            Civic<span className="text-[#14B8A6]">Connect</span>
          </span>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${roleMeta.badge}`}>
          <Shield className="h-3 w-3" />
          {roleMeta.label}
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-60" />
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/30 text-white">
            <UserCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-rose-600/90 hover:border-rose-600 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0A1626]/60 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500">
                Welcome back, <span className="font-semibold text-[#142B4A]">{user?.full_name}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'citizen' && (
              <Link to="/citizen/submit" className="btn-primary py-2 text-xs sm:text-sm">
                <FilePlus2 className="h-4 w-4" />
                Report Issue
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link to="/admin/analytics" className="btn-teal py-2 text-xs sm:text-sm">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Link>
            )}
            {user?.role === 'business_owner' && (
              <Link to="/business/products" className="btn-primary py-2 text-xs sm:text-sm">
                <Package className="h-4 w-4" />
                Manage Listings
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
