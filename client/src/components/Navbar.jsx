import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Zap,
  LayoutDashboard,
  Search,
  User,
  Award,
  Plus,
  Building2,
  ShieldCheck,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

/* ── Per-role nav items ──────────────────────────────────── */
const NAV_ITEMS = {
  student: [
    { to: '/student/dashboard', label: 'Dashboard',    icon: LayoutDashboard },
    { to: '/student/tasks',     label: 'Browse Tasks', icon: Search          },
    { to: '/student/passports', label: 'My Passports', icon: Award           },
    { to: '/student/profile',   label: 'Profile',      icon: User            },
  ],
  company: [
    { to: '/company/dashboard',  label: 'Dashboard',   icon: LayoutDashboard },
    { to: '/company/profile',    label: 'Profile',     icon: Building2       },
    { to: '/company/tasks/new',  label: 'Create Task', icon: Plus            },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin', icon: ShieldCheck },
  ],
};

/* ── Role pill colors ──────────────────────────────────────*/
const ROLE_STYLE = {
  student: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  company: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  admin:   'bg-success-bg text-success-text border-success-border/40',
};

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const navItems = user ? NAV_ITEMS[user.role] || [] : [];

  return (
    <nav className="sticky top-0 z-50 bg-surface-1/95 backdrop-blur border-b border-surface-3">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">

          {/* ── Logo ─────────────────────────────────────── */}
          <Link
            to={isAuthenticated ? `/${user?.role === 'admin' ? 'admin' : user?.role}/dashboard` : '/'}
            className="flex items-center gap-2 group"
          >
            <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center
                            group-hover:bg-indigo-500 transition-colors">
              <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-bold text-text-primary text-sm tracking-tight">
              SkillForge<span className="text-indigo-400">AI</span>
            </span>
          </Link>

          {/* ── Nav links (center) ───────────────────────── */}
          {isAuthenticated && (
            <div className="hidden md:flex items-center gap-1">
              {navItems.map(({ to, label, icon: Icon }) => {
                const isActive = location.pathname.startsWith(to);
                return (
                  <Link
                    key={to}
                    to={to}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium
                                transition-colors duration-150
                                ${isActive
                                  ? 'bg-surface-2 text-text-primary'
                                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-2/60'
                                }`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                    {label}
                  </Link>
                );
              })}
            </div>
          )}

          {/* ── Right side ───────────────────────────────── */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              /* ── User menu ──── */
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(v => !v)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-md
                             hover:bg-surface-2 transition-colors text-left"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  {/* Avatar initials */}
                  <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center
                                  text-white text-xs font-semibold flex-shrink-0">
                    {user.email[0].toUpperCase()}
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-xs font-medium text-text-primary leading-none truncate max-w-[120px]">
                      {user.email.split('@')[0]}
                    </p>
                    <p className={`text-[10px] mt-0.5 px-1.5 py-0.5 rounded border inline-block
                                   ${ROLE_STYLE[user.role] || 'bg-surface-2 text-text-secondary border-surface-3'}`}>
                      {user.role}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-text-muted transition-transform duration-150
                                ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {/* Dropdown */}
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-surface-1 border border-surface-3
                                  rounded-lg shadow-xl shadow-black/40 py-1
                                  animate-scale-in origin-top-right z-50">
                    <div className="px-3 py-2 border-b border-surface-3">
                      <p className="text-xs text-text-secondary truncate">{user.email}</p>
                    </div>

                    {navItems.map(({ to, label, icon: Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-sm text-text-secondary
                                   hover:text-text-primary hover:bg-surface-2 transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </Link>
                    ))}

                    <div className="border-t border-surface-3 mt-1 pt-1">
                      <button
                        onClick={() => { setMenuOpen(false); handleLogout(); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm
                                   text-danger-text hover:bg-danger-bg transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ── Auth buttons ─ */
              <div className="flex items-center gap-2">
                <Link to="/login"    className="btn btn-secondary btn-sm">Sign in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
