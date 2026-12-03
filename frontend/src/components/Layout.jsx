import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import AcademyMark from './ui/AcademyMark';
import { DEMO_MODE } from '../lib/api';
import { resetDemo } from '../lib/demo/config';
import {
  Home,
  Users,
  BookOpen,
  ClipboardList,
  Award,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  DollarSign,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home, section: 'Academy' },
  { name: 'Students', href: '/students', icon: Users, section: 'Academy' },
  { name: 'Courses', href: '/courses', icon: BookOpen, section: 'Academy' },
  { name: 'Enrollments', href: '/enrollments', icon: ClipboardList, section: 'Academy' },
  { name: 'Fees', href: '/fees', icon: DollarSign, section: 'Finance' },
  { name: 'Fee Receipts', href: '/receipts', icon: Receipt, section: 'Finance' },
  { name: 'Certificates', href: '/certificates', icon: Award, section: 'Reports' },
  { name: 'Generated Certificates', href: '/certificates/generated', icon: Award, section: 'Reports' },
];

const groupNavigation = (items) =>
  items.reduce((acc, item) => {
    acc[item.section] = acc[item.section] || [];
    acc[item.section].push(item);
    return acc;
  }, {});

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const { academy, isDark, toggleMode } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const groupedNavigation = useMemo(() => groupNavigation(navigation), []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const NavItem = ({ item, collapsed = false, onClick }) => {
    const isActive = location.pathname === item.href;
    const Icon = item.icon;

    return (
      <Link
        to={item.href}
        onClick={onClick}
        className={`group flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-all duration-200 ${
          isActive
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-primary-100/75 hover:bg-white/10 hover:text-white'
        } ${collapsed ? 'justify-center' : 'gap-3'}`}
        title={collapsed ? item.name : undefined}
        aria-label={item.name}
      >
        <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
        {!collapsed && <span className="truncate">{item.name}</span>}
      </Link>
    );
  };

  const SidebarContent = ({ collapsed = false, mobile = false }) => (
    <div className="flex h-full flex-col">
      <div className={`flex h-16 items-center border-b border-white/10 px-4 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <AcademyMark collapsed={collapsed} />
        {mobile ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="btn-sidebar"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        ) : !collapsed ? (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            className="btn-sidebar"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {collapsed && !mobile && (
        <div className="px-4 pt-4">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            className="btn-sidebar w-full"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-5 w-5" />
          </button>
        </div>
      )}

      <nav className="custom-scrollbar flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {Object.entries(groupedNavigation).map(([section, items]) => (
          <div key={section}>
            {!collapsed && (
              <h2 className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-primary-100/50">
                {section}
              </h2>
            )}
            <div className="space-y-1">
              {items.map((item) => (
                <NavItem
                  key={item.name}
                  item={item}
                  collapsed={collapsed}
                  onClick={mobile ? () => setSidebarOpen(false) : undefined}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-3'}`}>
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-medium text-white">
                {user?.username?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{user?.username || 'Admin'}</p>
                <p className="truncate text-xs capitalize text-secondary-400">{user?.role || 'admin'}</p>
              </div>
            </div>
          )}

          <div className={`flex ${collapsed ? 'flex-col' : 'items-center'} gap-2`}>
            <button
              type="button"
              onClick={toggleMode}
              className="btn-sidebar"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {!DEMO_MODE && (
              <button
                type="button"
                onClick={handleLogout}
                className="btn-sidebar"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-secondary-50 text-gray-900 dark:bg-secondary-900 dark:text-secondary-100">
      <div className={`fixed inset-0 z-40 flex transition-opacity duration-200 md:hidden ${sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 bg-black/50"
          onClick={() => setSidebarOpen(false)}
        />
        <aside className={`relative flex h-full w-72 flex-col bg-zinc-950 shadow-2xl transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <SidebarContent mobile />
        </aside>
      </div>

      <aside
        className={`hidden flex-shrink-0 bg-zinc-950 shadow-xl transition-all duration-300 ease-in-out md:flex ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-secondary-800 dark:bg-secondary-900 md:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="btn-icon"
            aria-label="Open sidebar"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="min-w-0 text-center">
            <p className="truncate text-sm font-semibold text-gray-950 dark:text-white">{academy.shortName}</p>
            <p className="truncate text-xs text-gray-500 dark:text-secondary-400">{academy.portalTitle}</p>
          </div>
          <button
            type="button"
            onClick={toggleMode}
            className="btn-icon"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>

        <main className="custom-scrollbar flex-1 overflow-y-auto bg-secondary-50 focus:outline-none dark:bg-secondary-900">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {DEMO_MODE && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50 p-4 text-sm text-primary-900 dark:border-primary-800 dark:bg-primary-900/30 dark:text-primary-100">
                <p><strong>Demo preview</strong> · Fictional data. Changes are saved only in this browser.</p>
                <button type="button" className="btn-secondary text-xs" onClick={resetDemo}>Reset demo data</button>
              </div>
            )}
            <div className="animate-fade-in">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
