import React, { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { isAdminUser } from '@/api/auth.api';
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from '@/components/auth/TurnstileWidget';
import {
  getErrorCode,
  getErrorMessage,
  validatePassword,
  validateYemeniPhone,
} from '@/utils/errors';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, logout, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const turnstileRef = useRef<TurnstileWidgetHandle | null>(null);

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileLoadError, setTurnstileLoadError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ phone?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsOtp, setNeedsOtp] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/users" replace />;
  }

  const handlePhoneChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    setPhone(clean);
    if (fieldErrors.phone) {
      setFieldErrors((prev) => ({ ...prev, phone: undefined }));
    }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsOtp(false);

    const phoneVal = validateYemeniPhone(phone);
    const passVal = validatePassword(password);

    if (!phoneVal.valid || !passVal.valid) {
      setFieldErrors({
        phone: phoneVal.error,
        password: passVal.error,
      });
      return;
    }

    if (!turnstileToken && !turnstileLoadError) {
      setError('يرجى إتمام التحقق الأمني (Cloudflare Turnstile) أولاً قبل تسجيل الدخول');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const loggedUser = await login(phone, password, turnstileToken || undefined);
      if (!isAdminUser(loggedUser)) {
        await logout();
        setError('غير مصرح لك بدخول لوحة التحكم — يجب أن يكون الحساب من نوع مسؤول نظام (Admin)');
        setTurnstileToken('');
        turnstileRef.current?.reset();
        return;
      }
      navigate('/users', { replace: true });
    } catch (err: unknown) {
      const code = getErrorCode(err);
      if (code === 1102) {
        setNeedsOtp(true);
      }
      setError(getErrorMessage(err, 'فشل تسجيل الدخول، يرجى التحقق من بياناتك'));
      // Turnstile tokens are single-use; always reset widget after a failed attempt
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Decorative Glows */}
      <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl border border-slate-800/80 rounded-3xl shadow-2xl p-8 relative z-10">
        {/* Header & Logo */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl shadow-lg shadow-emerald-500/20 mb-3">
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-wide">منصة مَورِد Nova</h1>
          <p className="text-xs text-slate-400 mt-1">
            بوابة تسجيل دخول مسؤولي النظام (Admin Portal)
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3 text-red-400 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span>{error}</span>
              {needsOtp && (
                <div className="mt-2 text-[11px] text-amber-300">
                  الحساب غير موثق برمز OTP — يرجى تأكيد رقم الهاتف أولاً.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Phone Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                رقم الهاتف (مسؤول النظام)
              </label>
              <span className="text-[11px] text-slate-500">9 أرقام بدون +967</span>
            </div>
            <div className="relative">
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="username"
                placeholder="771234567"
                maxLength={9}
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                disabled={isSubmitting}
                className={`w-full bg-slate-950/70 border rounded-xl px-4 py-2.5 pl-10 text-white placeholder-slate-600 text-sm focus:outline-none transition-all text-left dir-ltr ${
                  fieldErrors.phone
                    ? 'border-red-500/80 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                }`}
              />
              <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
            {fieldErrors.phone && (
              <p className="text-[11px] text-red-400 mt-1">{fieldErrors.phone}</p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300">كلمة المرور</label>
              <span className="text-[11px] text-slate-500">8 – 255 حرفاً</span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                disabled={isSubmitting}
                className={`w-full bg-slate-950/70 border rounded-xl px-4 py-2.5 pl-10 pr-10 text-white placeholder-slate-600 text-sm focus:outline-none transition-all text-left dir-ltr ${
                  fieldErrors.password
                    ? 'border-red-500/80 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                }`}
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-[11px] text-red-400 mt-1">{fieldErrors.password}</p>
            )}
          </div>

          {/* Cloudflare Turnstile Widget -> sent as cf-turnstile-response header */}
          <TurnstileWidget
            ref={turnstileRef}
            onVerify={(token) => {
              setTurnstileToken(token);
              setTurnstileLoadError(false);
              setError(null);
            }}
            onExpire={() => {
              setTurnstileToken('');
            }}
            onError={() => {
              setTurnstileToken('');
              setTurnstileLoadError(true);
            }}
          />

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || (!turnstileToken && !turnstileLoadError)}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed mt-2 text-sm"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>جاري التحقق والمصادقة...</span>
              </>
            ) : (
              <>
                <span>تسجيل الدخول للوحة التحكم</span>
                <ArrowLeft className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800/80 text-center text-[11px] text-slate-500">
          جلسات HttpOnly مشفرة ومحمية بـ Cloudflare Turnstile وصلاحيات Admin
        </div>
      </div>
    </div>
  );
};
