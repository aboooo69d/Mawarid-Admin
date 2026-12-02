import { roleLabel } from '@/utils/roleLabel';
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '@/api/users.api';
import type { Meta, UserAction, UserResponseBase, UserStatus } from '@/types/api';
import { getErrorCode, getErrorMessage } from '@/utils/errors';
import { UserDetailsModal } from '@/components/users/UserDetailsModal';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  RotateCcw,
  Search,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';

export const UsersManagementPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<UserStatus>('pending');
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [searchPhone, setSearchPhone] = useState('');

  const [users, setUsers] = useState<UserResponseBase[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [blockConfirmUser, setBlockConfirmUser] = useState<UserResponseBase | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'warning' | 'error';
  } | null>(null);

  const showToast = (text: string, type: 'success' | 'warning' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4500);
  };

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await usersApi.list({
        status: statusFilter,
        page: currentPage,
        per_page: perPage,
      });
      setUsers(res.data ?? []);
      setMeta(res.meta ?? null);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'فشل في تحميل قائمة المستخدمين'));
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, perPage, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleTabChange = (newStatus: UserStatus) => {
    setStatusFilter(newStatus);
    setCurrentPage(1);
  };

  const applyLocalUserUpdate = (updated: UserResponseBase) => {
    setUsers((prev) => {
      // If user's new status no longer matches current tab filter, remove from current tab list
      if (updated.status !== statusFilter) {
        return prev.filter((u) => u.id !== updated.id);
      }
      return prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u));
    });
  };

  const handleStatusChange = async (userId: string, action: UserAction) => {
    setActionLoadingId(userId);
    try {
      const updated = await usersApi.changeStatus(userId, action);
      showToast(
        action === 'accept'
          ? `تم قبول وتفعيل حساب المستخدم (${updated.phone}) بنجاح`
          : `تم حظر حساب المستخدم (${updated.phone})`,
        'success',
      );
      setBlockConfirmUser(null);
      applyLocalUserUpdate(updated);
    } catch (err: unknown) {
      if (getErrorCode(err) === 1302) {
        showToast('المستخدم يمتلك هذه الحالة بالفعل — تم تحديث القائمة', 'warning');
        setBlockConfirmUser(null);
        fetchUsers();
      } else {
        showToast(getErrorMessage(err, 'تعذر تغيير حالة المستخدم'), 'error');
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const statusTabs: { key: UserStatus; label: string }[] = [
    { key: 'pending', label: 'قيد الانتظار (جدد)' },
    { key: 'docs', label: 'بانتظار المستندات' },
    { key: 'active', label: 'حسابات نشطة' },
    { key: 'rejected', label: 'مرفوض / محظور' },
    { key: 'suspended', label: 'موقوف مؤقتاً' },
  ];

  const getStatusBadge = (status: UserStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> نشط
          </span>
        );
      case 'rejected':
        return (
          <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <XCircle className="w-3 h-3" /> مرفوض
          </span>
        );
      case 'suspended':
        return (
          <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> موقوف
          </span>
        );
      case 'docs':
        return (
          <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <FileText className="w-3 h-3" /> مستندات
          </span>
        );
      default:
        return (
          <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> قيد المراجعة
          </span>
        );
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!searchPhone.trim()) return true;
    const q = searchPhone.trim().toLowerCase();
    return (
      u.phone.includes(q) ||
      (u.role_name?.toLowerCase().includes(q) || roleLabel(u.role_name).includes(q)) ||
      u.id.toLowerCase().includes(q)
    );
  });

  const totalPages = meta?.total_pages ?? 1;
  const page = meta?.page ?? currentPage;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between shadow-2xl transition-all ${
            toastMessage.type === 'warning'
              ? 'bg-amber-950/90 border-amber-700/80 text-amber-200'
              : toastMessage.type === 'error'
                ? 'bg-red-950/90 border-red-700/80 text-red-200'
                : 'bg-emerald-950/90 border-emerald-700/80 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white text-xs font-bold px-2 py-0.5 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-400" />
            <span>إدارة وتدقيق المستخدمين</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            مراجعة التسجيلات الجديدة، فحص المستندات المشفرة، وقبول أو حظر الحسابات.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value={10}>10 / صفحة</option>
            <option value={25}>25 / صفحة</option>
            <option value={50}>50 / صفحة</option>
          </select>

          <button
            onClick={fetchUsers}
            disabled={isLoading}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {/* Tabs Filter Bar & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-2 bg-slate-900/60 border border-slate-800/80 rounded-2xl">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 absolute right-3 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="تصفية في الصفحة برقم الهاتف أو الدور..."
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 pr-9 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl overflow-hidden shadow-2xl">
        {error ? (
          <div className="p-12 text-center space-y-4">
            <div className="w-12 h-12 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="text-white font-bold text-sm">{error}</div>
            <button
              onClick={fetchUsers}
              className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-10 bg-slate-800/50 rounded-xl w-full" />
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 bg-slate-800/30 rounded-xl w-full" />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-14 text-center space-y-3">
            <div className="w-14 h-14 bg-slate-800/60 border border-slate-700/50 text-slate-400 rounded-3xl flex items-center justify-center mx-auto">
              <Users className="w-7 h-7 text-slate-500" />
            </div>
            <h3 className="text-sm font-bold text-white">لا توجد حسابات بهذه الحالة حالياً</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              لا توجد نتائج مطابقة في قسم &quot;{statusTabs.find((t) => t.key === statusFilter)?.label}&quot;.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-950/70 text-slate-400 text-xs font-semibold border-b border-slate-800/80">
                <tr>
                  <th className="py-4 px-5">رقم الهاتف</th>
                  <th className="py-4 px-5">الدور</th>
                  <th className="py-4 px-5">توثيق الهاتف</th>
                  <th className="py-4 px-5">الحالة</th>
                  <th className="py-4 px-5">تاريخ التسجيل</th>
                  <th className="py-4 px-5 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredUsers.map((u) => {
                  const isProcessing = actionLoadingId === u.id;
                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                      onClick={() => setSelectedUserId(u.id)}
                    >
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="font-mono text-white font-semibold text-xs dir-ltr text-right">
                          {u.phone}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {u.id.slice(0, 8)}...
                        </span>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 text-slate-200 font-medium capitalize">
                          {roleLabel(u.role_name)}
                        </span>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        {u.is_verified ? (
                          <span className="text-emerald-400 text-xs font-medium inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> موثق
                          </span>
                        ) : (
                          <span className="text-amber-400 text-xs font-medium inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> غير موثق
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">{getStatusBadge(u.status)}</td>

                      <td className="py-4 px-5 whitespace-nowrap font-mono text-xs text-slate-400">
                        {new Date(u.created_at).toLocaleDateString('ar-YE', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>

                      <td
                        className="py-4 px-5 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setSelectedUserId(u.id)}
                            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                            title="معاينة سريعة"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <Link
                            to={`/users/${u.id}`}
                            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
                            title="فتح صفحة المراجعة الكاملة"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>

                          {u.status !== 'active' && (
                            <button
                              onClick={() => handleStatusChange(u.id, 'accept')}
                              disabled={isProcessing}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-md shadow-emerald-600/20 disabled:opacity-50 transition-all cursor-pointer"
                            >
                              {isProcessing ? (
                                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              <span>قبول</span>
                            </button>
                          )}

                          {u.status !== 'rejected' && (
                            <button
                              onClick={() => setBlockConfirmUser(u)}
                              disabled={isProcessing}
                              className="px-2.5 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-all cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>حظر</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {meta && totalPages > 1 && (
          <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-400">
              عرض الصفحة <strong className="text-white">{page}</strong> من إجمالي{' '}
              <strong className="text-white">{totalPages}</strong> صفحات ({meta.total ?? 0} مستخدم)
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>السابق</span>
              </button>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>التالي</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Block Confirmation Dialog */}
      {blockConfirmUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <Ban className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-white">تأكيد حظر المستخدم</h3>
              <p className="text-xs text-slate-400">
                هل أنت متأكد من حظر حساب المستخدم ذي الرقم (
                <strong className="text-white font-mono">{blockConfirmUser.phone}</strong>)؟ سيتم
                تحويل حالته إلى مرفوض.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setBlockConfirmUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={() => handleStatusChange(blockConfirmUser.id, 'block')}
                disabled={actionLoadingId === blockConfirmUser.id}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/30 flex items-center gap-2 cursor-pointer"
              >
                {actionLoadingId === blockConfirmUser.id ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Ban className="w-3.5 h-3.5" />
                )}
                <span>تأكيد الحظر</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {selectedUserId && (
        <UserDetailsModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onStatusChanged={(updated) => {
            applyLocalUserUpdate(updated);
          }}
        />
      )}
    </div>
  );
};
