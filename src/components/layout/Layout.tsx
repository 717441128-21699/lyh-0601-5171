import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className={cn(
      'flex h-screen bg-[#0F172A] text-[#F1F5F9] overflow-hidden'
    )}>
      <Sidebar collapsed={sidebarCollapsed} />
      
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={cn(
              'p-2 rounded-lg hover:bg-[#334155] transition-colors',
              'text-[#94A3B8] hover:text-[#F1F5F9]'
            )}
          >
            <Menu size={20} />
          </button>
        </Header>
        
        <main className={cn(
          'flex-1 overflow-auto p-6',
          'scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#334155]'
        )}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
