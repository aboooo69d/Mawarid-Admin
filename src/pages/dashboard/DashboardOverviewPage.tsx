import { roleLabel } from '@/utils/roleLabel';
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '@/api/users.api';
import { providerTypesApi } from '@/api/providerTypes.api';
import { stocksApi } from '@/api/stocks.api';
import type { UserAction, UserResponseBase } from '@/types/api';
import { getErrorCode, getErrorMessage } from '@/utils/errors';
import { UserDetailsModal } from '@/components/users/UserDetailsModal';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Boxes,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';

interface OverviewCounts {
  pendingUsers: number;
  docsUsers: number;
  activeUsers: number;
  providerTypes: number;
  totalStocks: number;
}

export const DashboardOverviewPage: React.FC = () => {
  const [counts, setCounts] = useState<OverviewCounts>({
    pendingUsers: 0,
    docsUsers: 0,
    activeUsers: 0,
    providerTypes: 0,
    totalStocks: 0,
  });
  const [pendingList, setPendingList] = useState<UserResponseBase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [pendingRes, docsRes, activeRes, providerTypes, stocksRes] = await Promise.all([
        usersApi.list({ status: 'pending', page: 1, per_page: 5 }),
        usersApi.list({ status: 'docs', page: 1, per_page: 1 }),
        usersApi.list({ status: 'active', page: 1, per_page: 1 }),
        providerTypesApi.list(),
        stocksApi.list({ page: 1, page_size: 1 }),
      ]);

      setPendingList(pendingRes.data ?? []);
      setCounts({
        pendingUsers: pendingRes.meta?.total ?? pendingRes.data?.length ?? 0,
        docsUsers: docsRes.meta?.total ?? docsRes.data?.length ?? 0,
        activeUsers: activeRes.meta?.total ?? activeRes.data?.length ?? 0,
        providerTypes: providerTypes.length,
        totalStocks: stocksRes.meta?.total ?? stocksRes.data?.length ?? 0,
      });
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر تحميل مؤشرات النظام'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleQuickAction = async (userId: string, action: UserAction) => {
    setActionLoadingId(userId);
    try {
      await usersApi.changeStatus(userId, action);
      setPendingList((prev) => prev.filter((u) => u.id !== userId));
      setCounts((prev) => ({
        ...prev,
        pendingUsers: Math.max(0, prev.pendingUsers - 1),
        activeUsers: action === 'accept' ? prev.activeUsers + 1 : prev.activeUsers,
      }));
    } catch (err: unknown) {
      if (getErrorCode(err) === 1302) {
        loadOverview();
      } else {
        setError(getErrorMessage(err, 'تعذر تنفيذ الإجراء'));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const stats = [
    {
      title: 'حسابات بانتظار المراجعة',
      value: counts.pendingUsers,
      sub: `${counts.docsUsers} بانتظار المستندات`,
      icon: ShieldAlert,
      urgent: counts.pendingUsers > 0,
      to: '/users',
    },
    {
      title: 'المستخدمون النشطون',
      value: counts.activeUsers,
      sub: 'مزودون ومستهلكون معتمدون',
      icon: Users,
      urgent: false,
      to: '/users',
    },
    {
      title: 'أنواع مزودي الخدمة',
      value: counts.providerTypes,
      sub: 'التصنيفات المتاحة',
      icon: Layers,
      urgent: false,
      to: '/provider-types',
    },
    {
      title: 'إجمالي عناصر المخزون',
      value: counts.totalStocks,
      sub: 'عروض المخزون المسجلة',
      icon: Boxes,
      urgent: false,
      to: '/stocks',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <span>نظرة عامة على النظام</span>
            <Sparkles className="w-5 h-5 text-emerald-400" />
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            ملخص فوري لحالة تسجيلات المستخدمين، تصنيفات المزودين، والمخزون المتاح.
          </p>
        </div>

        <button
          onClick={loadOverview}
          disabled={isLoading}
          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold inline-flex items-center gap-2 self-start md:self-auto cursor-pointer"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>تحديث المؤشرات</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.title}
              to={stat.to}
              className={`p-5 rounded-2xl border backdrop-blur-xl transition-all block ${
                stat.urgent
                  ? 'bg-amber-950/20 border-amber-500/40 hover:border-amber-400'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-400">{stat.title}</span>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    stat.urgent
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/10 text-emerald-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-white tracking-tight">
                  {isLoading ? '…' : stat.value}
                </span>
                <span className="text-[11px] text-slate-400">{stat.sub}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Latest Pending Users Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">أحدث التسجيلات بانتظار المراجعة</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              اضغط على أي حساب لفحص وثائقه المشفرة وعناوينه قبل القبول أو الحظر
            </p>
          </div>
          <Link
            to="/users"
            className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1"
          >
            <span>عرض الكل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[...Array(3)].map((_, idx) => (
              <div key={idx} className="h-12 bg-slate-800/40 rounded-xl" />
            ))}
          </div>
        ) : pendingList.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-bold text-white">لا توجد تسجيلات معلقة حالياً</p>
            <p className="text-xs text-slate-400">جميع الطلبات الجديدة تمت مراجعتها.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-xs font-medium border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">رقم الهاتف</th>
                  <th className="px-5 py-3.5">الدور</th>
                  <th className="px-5 py-3.5">التوثيق الهاتفي</th>
                  <th className="px-5 py-3.5">تاريخ التسجيل</th>
                  <th className="px-5 py-3.5 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {pendingList.map((u) => {
                  const busy = actionLoadingId === u.id;
                  return (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedUserId(u.id)}
                      className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-4 font-mono text-xs font-bold text-white dir-ltr text-right">
                        {u.phone}
                      </td>
                      <td className="px-5 py-4 text-xs capitalize">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">
                          {roleLabel(u.role_name)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {u.is_verified ? (
                          <span className="text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> موثق
                          </span>
                        ) : (
                          <span className="text-amber-400 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> غير موثق
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs font-mono text-slate-400">
                        {new Date(u.created_at).toLocaleDateString('ar-YE')}
                      </td>
                      <td
                        className="px-5 py-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedUserId(u.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                            title="فحص الملف والوثائق"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleQuickAction(u.id, 'accept')}
                            disabled={busy}
                            className="p-1.5 bg-emerald-500/15 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            title="قبول"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleQuickAction(u.id, 'block')}
                            disabled={busy}
                            className="p-1.5 bg-red-500/15 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            title="حظر"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedUserId && (
        <UserDetailsModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onStatusChanged={() => {
            loadOverview();
          }}
        />
      )}
    </div>
  );
};
