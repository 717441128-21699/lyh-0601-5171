import { Link } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-sky-500/10 via-transparent to-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-cyan-500/10 via-transparent to-sky-500/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(14,165,233,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(14,165,233,0.03)_1px,transparent_1px)] bg-[size:50px_50px]" />
      </div>

      <div className="relative text-center">
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-slate-800 rounded-2xl flex items-center justify-center border border-slate-700">
            <AlertTriangle className="w-10 h-10 text-sky-500" />
          </div>
        </div>

        <h1 className="text-8xl font-bold text-sky-500 mb-2">404</h1>
        <h2 className="text-2xl font-semibold text-slate-100 mb-4">页面未找到</h2>
        <p className="text-slate-400 mb-8 max-w-md">
          抱歉，您访问的页面不存在或已被移除。请检查URL是否正确，或返回首页继续浏览。
        </p>

        <div className="flex gap-4 justify-center">
          <Button size="lg" leftIcon={<Home className="w-4 h-4" />} asChild={true}>
            <Link to="/dashboard">返回仪表盘</Link>
          </Button>
          <Button variant="outline" size="lg" asChild={true}>
            <Link to="/">返回首页</Link>
          </Button>
        </div>

        <p className="mt-12 text-slate-500 text-sm">
          © 2024 FEL 模拟平台 · 高精度物理模拟与束流优化系统
        </p>
      </div>
    </div>
  );
}
