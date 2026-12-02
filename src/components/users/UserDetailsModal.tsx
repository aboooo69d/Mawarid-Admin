import { roleLabel } from '@/utils/roleLabel';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '@/api/users.api';
import type {
  UserAction,
  UserDetailResponse,
  UserImage,
  UserResponseBase,
  UserStatus,
} from '@/types/api';
import { getErrorCode, getErrorMessage } from '@/utils/errors';
import { UserDocuments } from './UserDocuments';
import { UserAddressesSection } from './UserAddressesSection';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Home,
  Images,
  Phone,
  ShieldCheck,
  Tag,
  Truck,
  User as UserIcon,
  X,
  XCircle,
} from 'lucide-react';

interface UserDetailsModalProps {
  userId: string;
  onClose: () => void;
  onStatusChanged: (updatedUser: UserResponseBase) => void;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
  userId,
  onClose,
  onStatusChanged,
}) => {
  const [user, setUser] = useState<UserDetailResponse | null>(null);
  const [inlineImages, setInlineImages] = useState<
    { id_image?: UserImage; business_file?: UserImage } | undefined
  >(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingInline, setIsLoadingInline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<UserAction | null>(null);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);
    setInfoNotice(null);
    setInlineImages(undefined);

    usersApi
      .detail(userId)
      .then((data) => {
        if (isMounted) setUser(data);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getErrorMessage(err, 'تعذر تحميل بيانات المستخدم'));
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const handleLoadWithImages = async () => {
    setIsLoadingInline(true);
    setError(null);
    try {
      const full = await usersApi.detailWithImages(userId);
      setUser(full);
      setInlineImages(full.images);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر تحميل الوثائق المدمجة'));
    } finally {
      setIsLoadingInline(false);
    }
  };

  const handleAction = async (action: UserAction) => {
    if (!user) return;
    setActionLoading(action);
    setError(null);
    setInfoNotice(null);

    try {
      const updated = await usersApi.changeStatus(user.id, action);
      setUser((prev) => (prev ? { ...prev, status: updated.status, updated_at: updated.updated_at } : prev));
      onStatusChanged(updated);
      setShowBlockConfirm(false);
      setInfoNotice(
        action === 'accept'
          ? 'تم قبول وتفعيل الحساب بنجاح'
          : 'تم حظر الحساب وتحويله إلى مرفوض',
      );
    } catch (err: unknown) {
      const code = getErrorCode(err);
      // 409 code 1302: user already has this status
      if (code === 1302) {
        setInfoNotice('المستخدم يمتلك هذه الحالة بالفعل — تم تحديث العرض');
        setShowBlockConfirm(false);
        try {
          const fresh = await usersApi.detail(user.id);
          setUser(fresh);
          onStatusChanged(fresh);
        } catch {
          // ignore refresh error
        }
      } else {
        setError(getErrorMessage(err, 'حدث خطأ أثناء تعديل حالة الحساب'));
      }
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: UserStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> نشط ومقبول
          </span>
        );
      case 'rejected':
        return (
          <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" /> محظور / مرفوض
          </span>
        );
      case 'suspended':
        return (
          <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> موقوف مؤقتاً
          </span>
        );
      case 'docs':
        return (
          <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> بانتظار المستندات
          </span>
        );
      default:
        return (
          <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> قيد المراجعة (Pending)
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden relative">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-950 border border-emerald-700/60 flex items-center justify-center text-emerald-400 shrink-0">
              <UserIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
                <span>ملف وتفاصيل المستخدم</span>
                {user && getStatusBadge(user.status)}
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5 truncate">UUID: {userId}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/users/${userId}`}
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <span>صفحة كاملة</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoNotice && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{infoNotice}</span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-20 bg-slate-800/60 rounded-2xl" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-16 bg-slate-800/50 rounded-xl" />
                <div className="h-16 bg-slate-800/50 rounded-xl" />
              </div>
              <div className="h-32 bg-slate-800/40 rounded-2xl" />
            </div>
          ) : user ? (
            <>
              {/* Basic Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-950/70 border border-slate-800/80 rounded-2xl text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">رقم الهاتف:</span>
                  <div className="flex items-center gap-2 font-mono text-white text-sm dir-ltr justify-end">
                    <span>{user.phone}</span>
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1">الدور والصلاحية:</span>
                  <div className="text-slate-200 font-semibold capitalize flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>{roleLabel(user.role_name)}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1">توثيق الهاتف:</span>
                  <div className="text-slate-200">
                    {user.is_verified ? (
                      <span className="text-emerald-400 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> موثق ومؤكد
                      </span>
                    ) : (
                      <span className="text-amber-400 font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> غير موثق بعد
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1">تاريخ التسجيل:</span>
                  <div className="text-slate-300 font-mono text-[11px] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>{new Date(user.created_at).toLocaleString('ar-YE')}</span>
                  </div>
                </div>
              </div>

              {/* Consumer Profile + Decrypted Documents */}
              {user.consumer && (
                <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <UserIcon className="w-4 h-4 text-emerald-400" />
                      <span>بيانات المستهلك الشخصية (Consumer Profile)</span>
                    </h4>
                    {!inlineImages && (
                      <button
                        type="button"
                        onClick={handleLoadWithImages}
                        disabled={isLoadingInline}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        title="جلب كافة الوثائق مضمنة بصيغة Base64 دفعة واحدة (/with-images)"
                      >
                        <Images className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isLoadingInline ? 'جاري الجلب...' : 'تضمين الوثائق للطباعة'}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block mb-0.5">الاسم الكامل:</span>
                      <strong className="text-white font-medium">
                        {user.consumer.name || 'غير محدد'}
                      </strong>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-0.5">رقم الهوية الوطنية:</span>
                      <strong className="text-slate-200 font-mono">
                        {user.consumer.id_number || 'غير متوفر'}
                      </strong>
                    </div>

                    {user.consumer.is_home && (
                      <div className="col-span-full flex items-center gap-2 text-slate-300">
                        <Home className="w-4 h-4 text-sky-400" />
                        <span>
                          استهلاك منزلي — عدد أفراد الأسرة:{' '}
                          <strong>{user.consumer.family_count ?? 'غير محدد'}</strong>
                        </span>
                      </div>
                    )}

                    {user.consumer.is_driver && (
                      <div className="col-span-full p-3 bg-amber-950/20 border border-amber-900/40 rounded-xl space-y-1">
                        <div className="font-bold text-amber-400 flex items-center gap-1.5 text-xs">
                          <Truck className="w-4 h-4" />
                          <span>بيانات السائق والمركبة</span>
                        </div>
                        <div className="text-xs text-amber-200/90 grid grid-cols-2 gap-2 mt-1">
                          <div>
                            نوع المركبة:{' '}
                            <strong>{user.consumer.vehicle_type || 'غير محدد'}</strong>
                          </div>
                          <div>
                            رقم اللوحة:{' '}
                            <strong>{user.consumer.vehicle_number || 'غير محدد'}</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    {user.consumer.is_business && (
                      <div className="col-span-full p-3 bg-indigo-950/20 border border-indigo-900/40 rounded-xl space-y-1">
                        <div className="font-bold text-indigo-400 flex items-center gap-1.5 text-xs">
                          <Briefcase className="w-4 h-4" />
                          <span>بيانات النشاط التجاري</span>
                        </div>
                        <div className="text-xs text-indigo-200/90 mt-1">
                          اسم المنشأة / المتجر:{' '}
                          <strong>{user.consumer.business_name || 'غير محدد'}</strong>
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

              {/* Provider Profile */}
              {user.provider && (
                <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl space-y-3">
                  <h4 className="text-xs font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    <span>بيانات مزود الخدمة (Provider Profile)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block mb-0.5">اسم المنشأة:</span>
                      <strong className="text-white font-medium">{user.provider.name}</strong>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-0.5">نوع المزود:</span>
                      {user.provider.provider_type ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-semibold">
                          <Tag className="w-3 h-3" />
                          <span>{user.provider.provider_type.name}</span>
                          <span className="text-[10px] font-mono text-slate-400">
                            ({user.provider.provider_type.slug})
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono">
                          #{user.provider.provider_type_id}
                        </span>
                      )}
                    </div>

                    <div className="col-span-full sm:col-span-1">
                      <span className="text-slate-500 block mb-0.5">ساعات التشغيل:</span>
                      <span className="text-slate-300 font-mono">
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
                        <span className="text-slate-500 block mb-1">نبذة عن النشاط:</span>
                        <p className="text-slate-300 bg-slate-900 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                          {user.provider.description}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* User Addresses (D1) */}
              <UserAddressesSection userId={user.id} />
            </>
          ) : null}
        </div>

        {/* Confirmation Dialog for Block */}
        {showBlockConfirm && (
          <div className="p-4 bg-red-950/80 border-t border-red-800 text-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>
                هل أنت متأكد من رغبتك في <strong>حظر هذا الحساب</strong> وتحويل حالته إلى مرفوض؟
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowBlockConfirm(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium cursor-pointer"
              >
                تراجع
              </button>
              <button
                onClick={() => handleAction('block')}
                disabled={actionLoading === 'block'}
                className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 shadow-lg shadow-red-600/30 cursor-pointer"
              >
                {actionLoading === 'block' ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>تأكيد الحظر</span>
              </button>
            </div>
          </div>
        )}

        {/* Modal Footer Controls */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
          >
            إغلاق النافذة
          </button>

          {user && (
            <div className="flex items-center gap-2">
              {user.status !== 'active' && (
                <button
                  onClick={() => handleAction('accept')}
                  disabled={Boolean(actionLoading)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-600/25 disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading === 'accept' ? (
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>قبول وتفعيل الحساب</span>
                </button>
              )}

              {user.status !== 'rejected' && (
                <button
                  onClick={() => setShowBlockConfirm(true)}
                  disabled={Boolean(actionLoading)}
                  className="px-4 py-2 rounded-xl bg-red-600/20 hover:bg-red-600 hover:text-white text-red-400 border border-red-500/30 text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>حظر الحساب</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
