import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Building2, Menu, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout({ children }) {
  const { isAuthenticated, user, getHomePathForRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive ? 'text-[#2563EB]' : 'text-slate-600 hover:text-[#142B4A]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#142B4A] text-white shadow-sm">
              <Building2 className="h-5 w-5 text-[#14B8A6]" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#142B4A]">
                Civic<span className="text-[#2563EB]">Connect</span>
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/businesses" className={navLinkClass}>
              Local Businesses
            </NavLink>
            {isAuthenticated && (
              <NavLink to={getHomePathForRole(user?.role)} className={navLinkClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <button
                onClick={() => navigate(getHomePathForRole(user?.role))}
                className="btn-navy py-2"
              >
                Open Workspace <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary py-2">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <Link to="/" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-slate-700">
                Home
              </Link>
              <Link to="/businesses" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-slate-700">
                Local Businesses
              </Link>
              {isAuthenticated ? (
                <Link
                  to={getHomePathForRole(user?.role)}
                  onClick={() => setMenuOpen(false)}
                  className="btn-navy mt-1 w-full"
                >
                  Open Workspace
                </Link>
              ) : (
                <div className="mt-1 flex gap-2">
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1">
                    Sign In
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary flex-1">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-[#142B4A] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                  <ShieldCheck className="h-5 w-5 text-[#14B8A6]" />
                </div>
                <span className="text-lg font-extrabold text-white">
                  Civic<span className="text-[#14B8A6]">Connect</span>
                </span>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                A unified data-driven municipal platform bridging citizens, city departments, and small-scale business owners for responsive civic governance and thriving local economies.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li><Link to="/" className="hover:text-white">Home</Link></li>
                <li><Link to="/businesses" className="hover:text-white">Business Directory</Link></li>
                <li><Link to="/register" className="hover:text-white">Citizen Registration</Link></li>
                <li><Link to="/login" className="hover:text-white">Portal Login</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Municipal Services</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>Road &amp; Pothole Repair</li>
                <li>Water &amp; Drainage Response</li>
                <li>Waste &amp; Sanitation</li>
                <li>Street Lighting Grid</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} CivicConnect Municipal Platform. All rights reserved.</p>
            <p>Data-Driven Civic Issue Tracking &amp; Local Commerce</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
