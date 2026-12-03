import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AcademyMark from './ui/AcademyMark';
import {
  Home,
  Users,
  BookOpen,
  ClipboardList,
  Award,
  DollarSign,
  Receipt,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

export const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home, section: 'Academy' },
  { name: 'Students', href: '/students', icon: Users, section: 'Academy' },
  { name: 'Courses', href: '/courses', icon: BookOpen, section: 'Academy' },
  { name: 'Enrollments', href: '/enrollments', icon: ClipboardList, section: 'Academy' },
  { name: 'Fees', href: '/fees', icon: DollarSign, section: 'Finance' },
  { name: 'Fee Receipts', href: '/receipts', icon: Receipt, section: 'Finance' },
  { name: 'Certificates', href: '/certificates', icon: Award, section: 'Reports' },
  { name: 'Generated Certificates', href: '/certificates/generated', icon: Award, section: 'Reports' },
];

const Sidebar = ({ collapsed = false, onToggle }) => {
  const location = useLocation();

  return (
    <aside className={`bg-zinc-950 text-white transition-all duration-300 ${collapsed ? 'w-20' : 'w-72'}`}>
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <AcademyMark collapsed={collapsed} />
        {onToggle && (
          <button type="button" onClick={onToggle} className="btn-sidebar">
            {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
        )}
      </div>
      <nav className="p-3 space-y-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive ? 'bg-primary-600 text-white' : 'text-primary-100/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              {!collapsed && <span>{item.name}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
