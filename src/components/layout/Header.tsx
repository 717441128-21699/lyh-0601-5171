import { useState } from 'react';
import { Bell, Moon, Sun, LogOut, User, ChevronDown } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/hooks/useTheme';
import { USER_ROLE_LABELS } from '../../../shared/index.js';

interface HeaderProps {
  children?: React.ReactNode;
}

export default function Header({ children }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useTheme();
  const [notifications] = useState([
    { id: 1, title: '新预警', message: '模拟任务 #123 检测到增益震荡', time: '5分钟前', unread: true },
    { id: 2, title: '审批通知', message: '束流参数审批已通过', time: '1小时前', unread: true },
    { id: 3, title: '任务完成', message: '模拟任务 #121 已完成', time: '2小时前', unread: false },
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className={cn(
      'h-16 flex items-center justify-between px-4',
      'bg-[#1E293B] border-b border-[#334155]',
      'sticky top-0 z-40'
    )}>
      <div className="flex items-center gap-4">
        {children}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className={cn(
            'p-2 rounded-lg hover:bg-[#334155] transition-colors',
            'text-[#94A3B8] hover:text-[#F1F5F9]'
          )}
          title={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={cn(
              'p-2 rounded-lg hover:bg-[#334155] transition-colors relative',
              'text-[#94A3B8] hover:text-[#F1F5F9]'
            )}
            title="通知"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className={cn(
                'absolute -top-1 -right-1 w-4 h-4 text-xs flex items-center justify-center',
                'bg-red-500 text-white rounded-full'
              )}>
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className={cn(
              'absolute right-0 top-full mt-2 w-80 rounded-lg shadow-xl',
              'bg-[#1E293B] border border-[#334155] overflow-hidden z-50'
            )}>
              <div className="p-3 border-b border-[#334155]">
                <h3 className="font-medium text-[#F1F5F9]">通知中心</h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={cn(
                      'p-3 border-b border-[#334155] hover:bg-[#334155] cursor-pointer transition-colors',
                      notification.unread && 'bg-[#0EA5E9]/5'
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-medium text-sm text-[#F1F5F9]">
                        {notification.title}
                      </span>
                      {notification.unread && (
                        <span className="w-2 h-2 rounded-full bg-[#0EA5E9]"></span>
                      )}
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1">{notification.message}</p>
                    <span className="text-xs text-[#94A3B8]/60 mt-1 block">
                      {notification.time}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-2">
                <button className={cn(
                  'w-full py-2 text-sm text-[#0EA5E9] hover:bg-[#0EA5E9]/10 rounded-lg transition-colors'
                )}>
                  查看全部通知
                </button>
              </div>
            </div>
          )}
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg',
              'hover:bg-[#334155] transition-colors'
            )}>
              <div className={cn(
                'w-8 h-8 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center',
                'text-[#0EA5E9]'
              )}>
                <User size={16} />
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-sm font-medium text-[#F1F5F9]">
                  {user?.name || user?.username}
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {user?.role && USER_ROLE_LABELS[user.role]}
                </div>
              </div>
              <ChevronDown size={16} className="text-[#94A3B8]" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className={cn(
                'w-56 rounded-lg p-1 shadow-xl',
                'bg-[#1E293B] border border-[#334155]'
              )}
            >
              <DropdownMenu.Item
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md text-sm',
                  'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#334155]',
                  'cursor-pointer outline-none transition-colors'
                )}
              >
                <User size={16} />
                个人中心
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="h-px bg-[#334155] my-1" />

              <DropdownMenu.Item
                onClick={logout}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md text-sm',
                  'text-red-400 hover:text-red-300 hover:bg-red-500/10',
                  'cursor-pointer outline-none transition-colors'
                )}
              >
                <LogOut size={16} />
                退出登录
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
