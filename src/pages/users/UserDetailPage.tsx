import { roleLabel } from '@/utils/roleLabel';
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usersApi } from '@/api/users.api';
import type {
  UserAction,
  UserDetailResponse,
  UserImage,
  UserStatus,
} from '@/types/api';
import { getErrorCode, getErrorMessage } from '@/utils/errors';
import { UserDocuments } from '@/components/users/UserDocuments';
import { UserAddressesSection } from '@/components/users/UserAddressesSection';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Home,
  Images,
  Phone,
  RotateCcw,
  ShieldCheck,
  Tag,
  Truck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';

export const UserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [user, setUser] = useState<UserDetailResponse | null>(null);
  const [inlineImages, setInlineImages] = useState<
    { id_image?: UserImage; business_file?: UserImage } | undefined
  >(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingInline, setIsLoadingInline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'warning' } | null>(null);
  const [actionLoading, setActionLoading] = useState<UserAction | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);

  const loadUser = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await usersApi.detail(id);
      setUser(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر جلب بيانات المستخدم'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handleLoadInline = async () => {
    if (!id) return;
    setIsLoadingInline(true);
    setError(null);
    try {
      const full = await usersApi.detailWithImages(id);
      setUser(full);
      setInlineImages(full.images);
      setToast({ text: 'تم تحميل جميع الوثائق المدمجة بنجاح', type: 'success' });
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر تحميل الوثائق المدمجة'));
    } finally {
      setIsLoadingInline(false);
    }
  };

  const handleStatusAction = async (action: UserAction) => {
    if (!user) return;
    setActionLoading(action);
    setError(null);
    try {
      const updated = await usersApi.changeStatus(user.id, action);
      setUser((prev) =>
        prev ? { ...prev, status: updated.status, updated_at: updated.updated_at } : prev,
      );
      setConfirmBlock(false);
      setToast({
        text:
          action === 'accept'
            ? `تم قبول وتفعيل حساب (${updated.phone}) بنجاح`
            : `تم حظر حساب (${updated.phone}) وتحويله إلى مرفوض`,
        type: 'success',
      });
    } catch (err: unknown) {
      if (getErrorCode(err) === 1302) {
        setConfirmBlock(false);
        setToast({ text: 'المستخدم يمتلك هذه الحالة بالفعل — تم تحديث البيانات', type: 'warning' });
        await loadUser();
      } else {
        setError(getErrorMessage(err, 'فشل تعديل حالة المستخدم'));
      }
    } finally {
      setActionLoading(null);
    }
  };

  const renderStatusBadge = (status: UserStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> نشط ومقبول
          </span>
        );
      case 'rejected':
        return (
          <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" /> محظور / مرفوض
          </span>
        );
      case 'suspended':
        return (
          <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> موقوف مؤقتاً
          </span>
        );
      case 'docs':
        return (
          <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> بانتظار المستندات
          </span>
        );
      default:
        return (
          <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> قيد المراجعة
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/users')}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white flex flex-wrap items-center gap-2.5">
              <span>مراجعة ملف المستخدم</span>
              {user && renderStatusBadge(user.status)}
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">UUID: {id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadUser}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>

          {user && user.status !== 'active' && (
            <button
              onClick={() => handleStatusAction('accept')}
              disabled={Boolean(actionLoading)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>قبول الحساب</span>
            </button>
          )}

          {user && user.status !== 'rejected' && (
            <button
              onClick={() => setConfirmBlock(true)}
              disabled={Boolean(actionLoading)}
              className="px-4 py-2 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              <span>حظر الحساب</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between ${
            toast.type === 'warning'
              ? 'bg-amber-950/80 border-amber-700/70 text-amber-200'
              : 'bg-emerald-950/80 border-emerald-700/70 text-emerald-300'
          }`}
        >
          <span>{toast.text}</span>
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white font-bold px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {confirmBlock && (
        <div className="p-4 rounded-2xl bg-red-950/70 border border-red-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>هل أنت متأكد من حظر هذا المستخدم وتحويل حالته إلى مرفوض (Rejected)؟</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmBlock(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              onClick={() => handleStatusAction('block')}
              disabled={actionLoading === 'block'}
              className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
            >
              تأكيد الحظر
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-28 bg-slate-900 rounded-2xl" />
          <div className="h-64 bg-slate-900 rounded-2xl" />
        </div>
      ) : user ? (
        <div className="space-y-6">
          {/* Core Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-slate-900/90 border border-slate-800 rounded-2xl text-xs">
            <div>
              <span className="text-slate-500 block mb-1">رقم الهاتف</span>
              <span className="font-mono text-sm font-bold text-white inline-flex items-center gap-1.5 dir-ltr">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                {user.phone}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">الدور (Role)</span>
              <span className="text-slate-200 font-semibold capitalize inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {roleLabel(user.role_name)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">حالة التحقق الهاتفي</span>
              {user.is_verified ? (
                <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> موثق
                </span>
              ) : (
                <span className="text-amber-400 font-semibold inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> غير موثق
                </span>
              )}
            </div>
            <div>
              <span className="text-slate-500 block mb-1">تاريخ الإنشاء</span>
              <span className="font-mono text-slate-300 inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {new Date(user.created_at).toLocaleString('ar-YE')}
              </span>
            </div>
          </div>

          {/* Consumer Section */}
          {user.consumer && (
            <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-emerald-400" />
                  <span>ملف المستهلك والوثائق الرسمية</span>
                </h2>
                {!inlineImages && (
                  <button
                    onClick={handleLoadInline}
                    disabled={isLoadingInline}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Images className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {isLoadingInline
                        ? 'جاري تحميل الوثائق المدمجة...'
                        : 'جلب الوثائق المدمجة دفعة واحدة (/with-images)'}
                    </span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">الاسم الكامل</span>
                  <strong className="text-white text-sm">{user.consumer.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">رقم الهوية الوطنية</span>
                  <strong className="text-slate-200 font-mono text-sm">
                    {user.consumer.id_number}
                  </strong>
                </div>

                {user.consumer.is_home && (
                  <div className="p-3 rounded-xl bg-sky-950/20 border border-sky-900/40 flex items-center gap-2 text-sky-200">
                    <Home className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>
                      استهلاك منزلي — عدد أفراد الأسرة:{' '}
                      <strong>{user.consumer.family_count ?? 'غير محدد'}</strong>
                    </span>
                  </div>
                )}

                {user.consumer.is_driver && (
                  <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-900/40 space-y-1 text-amber-200">
                    <div className="font-bold text-amber-400 flex items-center gap-1.5">
                      <Truck className="w-4 h-4" />
                      <span>سائق مركبة توزيع</span>
                    </div>
                    <div>
                      المركبة: <strong>{user.consumer.vehicle_type || '—'}</strong> · اللوحة:{' '}
                      <strong>{user.consumer.vehicle_number || '—'}</strong>
                    </div>
                  </div>
                )}

                {user.consumer.is_business && (
                  <div className="col-span-full p-3 rounded-xl bg-indigo-950/20 border border-indigo-900/40 space-y-1 text-indigo-200">
                    <div className="font-bold text-indigo-400 flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4" />
                      <span>نشاط تجاري</span>
                    </div>
                    <div>
                      اسم المنشأة: <strong>{user.consumer.business_name || '—'}</strong>
                    </div>
                  </div>
                )}
              </div>

              <UserDocuments
                userId={user.id}
                consumer={user.consumer}
                inlineImages={inlineImages}
              />
            </div>
          )}

          {/* Provider Section */}
          {user.provider && (
            <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
                <Building2 className="w-4 h-4 text-emerald-400" />
                <span>ملف مزود الخدمة (Provider Info)</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">اسم المنشأة</span>
                  <strong className="text-white text-sm">{user.provider.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">نوع المزود</span>
                  {user.provider.provider_type ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-semibold">
                      <Tag className="w-3.5 h-3.5" />
                      <span>{user.provider.provider_type.name}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        ({user.provider.provider_type.slug})
                      </span>
                    </span>
                  ) : (
                    <span className="font-mono text-slate-300">
                      #{user.provider.provider_type_id}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">ساعات العمل</span>
                  <span className="font-mono text-slate-200">
                    {user.provider.start_at && user.provider.end_at
                      ? `${new Date(user.provider.start_at).toLocaleTimeString('ar-YE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })} - ${new Date(user.provider.end_at).toLocaleTimeString('ar-YE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'غير محدد'}
                  </span>
                </div>
                {user.provider.description && (
                  <div className="col-span-full">
                    <span className="text-slate-500 block mb-1">الوصف</span>
                    <p className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 leading-relaxed">
                      {user.provider.description}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Addresses Section */}
          <UserAddressesSection userId={user.id} />
        </div>
      ) : null}
    </div>
  );
};
