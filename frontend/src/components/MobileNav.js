import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Target, PlusCircle, BarChart3 } from 'lucide-react';

export default function MobileNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/athletes', icon: Users, label: 'Athletes' },
    { path: '/kpis', icon: Target, label: 'KPIs' },
    { path: '/entry', icon: PlusCircle, label: 'Entry' },
    { path: '/summary', icon: BarChart3, label: 'Summary' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 h-16 flex items-center justify-around z-50 md:hidden">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            data-testid={`nav-${item.label.toLowerCase()}`}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
              isActive ? 'text-primary' : 'text-slate-400'
            }`}
          >
            <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            <span className="text-xs font-medium mt-1 uppercase tracking-wide">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}