import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Atom,
  PlusCircle,
  FileCheck,
  AlertTriangle,
  Sparkles,
  Download,
  Settings,
  Users,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '../../../shared/index.js';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const MENU_ITEMS: MenuItem[] = [
  {
    path: '/dashboard',
    label: '仪表盘',
    icon: LayoutDashboard,
    roles: ['accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  },
  {
    path: '/simulations',
    label: '模拟任务',
    icon: Atom,
    roles: ['accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  },
  {
    path: '/simulations/new',
    label: '新建模拟',
    icon: PlusCircle,
    roles: ['accelerator_physicist', 'fel_physicist', 'chief_scientist', 'admin'],
  },
  {
    path: '/approvals',
    label: '审批中心',
    icon: FileCheck,
    roles: ['accelerator_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  },
  {
    path: '/alerts',
    label: '预警中心',
    icon: AlertTriangle,
    roles: ['accelerator_physicist', 'fel_physicist', 'chief_scientist', 'admin'],
  },
  {
    path: '/recommendations',
    label: '智能推荐',
    icon: Sparkles,
    roles: ['accelerator_physicist', 'fel_physicist', 'chief_scientist', 'admin'],
  },
  {
    path: '/export',
    label: '数据导出',
    icon: Download,
    roles: ['fel_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  },
  {
    path: '/settings',
    label: '系统设置',
    icon: Settings,
    roles: ['chief_scientist', 'admin'],
  },
  {
    path: '/users',
    label: '用户管理',
    icon: Users,
    roles: ['admin'],
  },
];

interface SidebarProps {
  collapsed: boolean;
}

export default function Sidebar({ collapsed }: SidebarProps) {
  const { user } = useAuthStore();
  const userRole = user?.role;

  const filteredMenuItems = MENU_ITEMS.filter((item) =>
    userRole ? item.roles.includes(userRole) : false
  );

  return (
    <aside
      className={cn(
        'flex flex-col bg-[#1E293B] border-r border-[#334155] transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className={cn(
        'flex items-center h-16 px-4 border-b border-[#334155]',
        collapsed ? 'justify-center' : 'gap-3'
      )}>
        <div className="w-8 h-8 rounded-lg bg-[#0EA5E9] flex items-center justify-center">
          <Zap className="text-white" size={18} />
        </div>
        {!collapsed && (
          <span className="font-bold text-lg text-[#F1F5F9]">FEL 模拟平台</span>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                'hover:bg-[#334155]',
                isActive
                  ? 'bg-[#0EA5E9]/20 text-[#0EA5E9] border border-[#0EA5E9]/30'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]',
                collapsed && 'justify-center'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={20} />
              {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && user && (
        <div className="p-4 border-t border-[#334155]">
          <div className="text-xs text-[#94A3B8]">当前角色</div>
          <div className="text-sm font-medium text-[#F1F5F9]">
            {user.role === 'accelerator_physicist' && '加速器物理学家'}
            {user.role === 'fel_physicist' && 'FEL物理学家'}
            {user.role === 'experiment_lead' && '实验负责人'}
            {user.role === 'chief_scientist' && '首席科学家'}
            {user.role === 'admin' && '系统管理员'}
          </div>
        </div>
      )}
    </aside>
  );
}
