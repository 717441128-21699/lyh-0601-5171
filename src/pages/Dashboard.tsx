import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Gauge,
  Layers,
  Users,
  Zap,
  ChevronRight,
  TrendingUp,
  Box,
} from 'lucide-react';
import { SIMULATION_STATUS_LABELS, SIMULATION_STATUS_COLORS, ALERT_SEVERITY_LABELS } from '../../shared/index.js';
import { useAuthStore, useSimulationStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import TrendChart from '../components/charts/TrendChart';
import BoxPlotChart from '../components/charts/BoxPlotChart';

const statCards = [
  { key: 'totalSimulations', label: '总模拟数', icon: Layers, color: 'text-sky-500', bg: 'bg-sky-500/10' },
  { key: 'runningSimulations', label: '运行中', icon: Activity, color: 'text-green-500', bg: 'bg-green-500/10' },
  { key: 'completedToday', label: '今日完成', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { key: 'successRate', label: '成功率', icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { key: 'avgGainLength', label: '平均增益长度', icon: Gauge, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  { key: 'totalAlerts', label: '预警数', icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { key: 'pendingApprovals', label: '待审批', icon: Clock, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  { key: 'activeUsers', label: '活跃用户', icon: Users, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
];

export default function Dashboard() {
  const { user } = useAuthStore();
  const {
    overview,
    trends,
    spectrumComparison,
    simulations,
    alerts,
    pendingApprovals,
    getOverview,
    getTrends,
    getSpectrumComparison,
    getSimulations,
    getAlerts,
    getPendingApprovals,
    isLoading,
  } = useSimulationStore();

  useEffect(() => {
    const fetchData = async () => {
      await Promise.all([
        getOverview(),
        getTrends(7),
        getSpectrumComparison(),
        getSimulations({ page: 1, pageSize: 5 }),
        getAlerts(),
        getPendingApprovals(),
      ]);
    };
    fetchData();
  }, [getOverview, getTrends, getSpectrumComparison, getSimulations, getAlerts, getPendingApprovals]);

  const formatValue = (key: string, value: number | undefined) => {
    if (value === undefined) return '-';
    if (key === 'successRate') return `${(value * 100).toFixed(1)}%`;
    if (key === 'avgGainLength') return `${value.toFixed(2)} m`;
    return value.toString();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const recentSimulations = simulations.slice(0, 5);
  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1600px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              欢迎回来，{user?.name || '用户'}
            </h1>
            <p className="text-slate-400">
              今天是 {new Date().toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long',
              })}
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="sm" leftIcon={<Zap className="w-4 h-4" />} asChild={true}>
              <Link to="/simulations">新建模拟</Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            const value = overview ? (overview as any)[stat.key] : undefined;
            return (
              <Card key={stat.key} className="hover:border-sky-500/50 transition-colors">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-400 mb-1">{stat.label}</p>
                      <p className="text-2xl font-bold text-slate-100">
                        {isLoading ? (
                          <span className="inline-block w-16 h-7 bg-slate-700 rounded animate-pulse" />
                        ) : (
                          formatValue(stat.key, value)
                        )}
                      </p>
                    </div>
                    <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-sky-500" />
                性能趋势
              </CardTitle>
              <span className="text-sm text-slate-400">近7天</span>
            </CardHeader>
            <CardContent>
              {trends.length > 0 ? (
                <TrendChart data={trends} height={300} />
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-500">
                  {isLoading ? '加载中...' : '暂无数据'}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Box className="w-5 h-5 text-sky-500" />
                能谱对比
              </CardTitle>
              <span className="text-sm text-slate-400">多组实验数据</span>
            </CardHeader>
            <CardContent>
              {spectrumComparison.length > 0 ? (
                <BoxPlotChart data={spectrumComparison} height={300} />
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-500">
                  {isLoading ? '加载中...' : '暂无数据'}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-sky-500" />
                最近模拟任务
              </CardTitle>
              <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-4 h-4" />} asChild={true}>
                <Link to="/simulations">查看全部</Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {recentSimulations.length > 0 ? (
                <div className="divide-y divide-slate-700">
                  {recentSimulations.map((sim) => (
                    <div
                      key={sim.id}
                      className="flex items-center justify-between p-4 hover:bg-slate-700/30 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col">
                          <Link
                            to={`/simulations/${sim.id}`}
                            className="font-medium text-slate-100 hover:text-sky-400 transition-colors"
                          >
                            {sim.name}
                          </Link>
                          <span className="text-sm text-slate-400">
                            创建于 {formatDate(sim.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-block w-2 h-2 rounded-full ${SIMULATION_STATUS_COLORS[sim.status]}`}
                            />
                            <span className="text-sm text-slate-300">
                              {SIMULATION_STATUS_LABELS[sim.status]}
                            </span>
                          </div>
                          {sim.progress > 0 && sim.progress < 100 && (
                            <div className="w-24 h-1.5 bg-slate-700 rounded-full mt-1.5">
                              <div
                                className="h-full bg-sky-500 rounded-full transition-all"
                                style={{ width: `${sim.progress}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500">
                  {isLoading ? '加载中...' : '暂无模拟任务'}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  最新预警
                </CardTitle>
                <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-4 h-4" />} asChild={true}>
                  <Link to="/alerts">全部</Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {recentAlerts.length > 0 ? (
                  <div className="divide-y divide-slate-700">
                    {recentAlerts.map((alert) => (
                      <div key={alert.id} className="p-4 hover:bg-slate-700/30 transition-colors">
                        <div className="flex items-start gap-3">
                          <AlertTriangle
                            className={`w-4 h-4 mt-0.5 flex-shrink-0 ${alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'}`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`text-xs px-1.5 py-0.5 rounded ${alert.severity === 'critical' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}
                              >
                                {ALERT_SEVERITY_LABELS[alert.severity]}
                              </span>
                              <span className="text-xs text-slate-500">
                                {formatDate(alert.timestamp)}
                              </span>
                            </div>
                            <p className="text-sm text-slate-300 line-clamp-2">{alert.message}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    {isLoading ? '加载中...' : '暂无预警'}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-500" />
                  待审批任务
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {pendingApprovals.length > 0 ? (
                  <div className="divide-y divide-slate-700">
                    {pendingApprovals.slice(0, 3).map((sim) => (
                      <div
                        key={sim.id}
                        className="p-4 hover:bg-slate-700/30 transition-colors"
                      >
                        <Link
                          to={`/simulations/${sim.id}`}
                          className="block"
                        >
                          <p className="text-sm font-medium text-slate-100 hover:text-sky-400 transition-colors truncate">
                            {sim.name}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {SIMULATION_STATUS_LABELS[sim.status]}
                          </p>
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    {isLoading ? '加载中...' : '暂无待审批任务'}
                  </div>
                )}
                {pendingApprovals.length > 0 && (
                  <div className="p-4 border-t border-slate-700">
                    <Button variant="outline" size="sm" className="w-full" asChild={true}>
                      <Link to="/approvals">查看全部审批</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
