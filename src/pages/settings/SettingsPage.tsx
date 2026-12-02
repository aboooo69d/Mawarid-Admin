import { roleLabel } from '@/utils/roleLabel';
import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/api/client';
import {
  CheckCircle2,
  Database,
  LogOut,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const SettingsPage: React.FC = () => {
  const { user, refreshSession, logout } = useAuth();
  const navigate = useNavigate();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshSession();
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-400" />
          <span>الجلسة وإعدادات الاتصال (Session &amp; API)</span>
        </h1>
        <p className="text-xs md:text-sm text-slate-400 mt-1">
          بيانات جلسة المسؤول الحالية المتصلة عبر كوكي `session` (HttpOnly) وإعدادات الربط مع واجهة المنصة.
        </p>
      </div>

      {/* Current Admin Session Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>حساب المسؤول النشط (`/auth/me`)</span>
          </h2>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>فحص الجلسة</span>
          </button>
        </div>

        {user && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block mb-1">معرّف المستخدم (UUID)</span>
              <code className="text-slate-200">{user.id}</code>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">رقم الهاتف</span>
              <strong className="text-white font-mono dir-ltr inline-block">{user.phone}</strong>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">الدور والصلاحية</span>
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> {roleLabel(user.role_name)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">الحالة</span>
              <span className="text-slate-200 font-semibold">{user.status}</span>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>إنهاء الجلسة وتسجيل الخروج</span>
          </button>
        </div>
      </div>

      {/* API Connection Info */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3 text-xs">
        <h2 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
          <Database className="w-4 h-4 text-emerald-400" />
          <span>معلومات الاتصال والأمان</span>
        </h2>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">عنوان الخادم الأساسي (API Base URL):</span>
          <code className="text-emerald-400 dir-ltr">{API_BASE_URL}</code>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">نظام الجلسات:</span>
          <span className="text-slate-200 font-mono">HttpOnly Cookie (`withCredentials: true`)</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">حماية تسجيل الدخول:</span>
          <span className="text-slate-200 font-mono">Cloudflare Turnstile (`cf-turnstile-response`)</span>
        </div>
      </div>
    </div>
  );
};
