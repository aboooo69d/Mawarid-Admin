import type { ApiError } from '@/types/api';

/**
 * Maps Nova API error codes (§10) to localized Arabic messages for admin screens.
 */
export const ERROR_CODE_MESSAGES: Record<number, string> = {
  1000: 'المستخدم غير موجود',
  1002: 'الحساب المرتبط برقم الهاتف غير موجود',
  1004: 'اسم نوع المزود أو المعرّف (Slug) مستخدم مسبقاً',
  1100: 'رقم الهاتف أو كلمة المرور غير صحيحة',
  1101: 'هذا الحساب غير نشط حالياً',
  1102: 'الحساب غير موثق برمز التحقق (OTP)',
  1105: 'رمز التحقق الأمني (Cloudflare Turnstile) غير صالح أو منتهي الصلاحية، يرجى إعادة التحقق',
  1106: 'انتهت صلاحية الجلسة أو لم يتم تسجيل الدخول',
  1107: 'غير مصرح لك بالوصول — هذه البوابة مخصصة لمسؤولي النظام (Admin) فقط',
  1205: 'طلبات كثيرة جداً، يرجى الانتظار قليلاً ثم المحاولة مجدداً (الحد 100 طلب/دقيقة)',
  1302: 'المستخدم يمتلك هذه الحالة بالفعل',
  1404: 'الملف المطلوب غير متوفر لهذا المستخدم',
  1600: 'المخزون المطلوب غير موجود',
  1700: 'العنوان المطلوب غير موجود',
  2000: 'البيانات المرسلة أو المعاملات غير صالحة',
  5000: 'حدث خطأ داخلي في الخادم، يرجى المحاولة لاحقاً',
};

export function isApiError(err: unknown): err is ApiError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    'status' in err &&
    'message' in err
  );
}

export function getErrorMessage(err: unknown, fallback = 'حدث خطأ غير متوقع'): string {
  if (isApiError(err)) {
    if (err.code && ERROR_CODE_MESSAGES[err.code]) {
      return ERROR_CODE_MESSAGES[err.code];
    }
    if (err.status === 0) {
      return 'تعذر الاتصال بالخادم، تحقق من اتصال الشبكة أو إعدادات الخادم';
    }
    if (err.status === 429) {
      return ERROR_CODE_MESSAGES[1205];
    }
    if (err.status >= 500) {
      return ERROR_CODE_MESSAGES[5000];
    }
    return err.message || fallback;
  }

  if (err instanceof Error) {
    return err.message || fallback;
  }

  return fallback;
}

export function getErrorCode(err: unknown): number | undefined {
  if (isApiError(err)) {
    return err.code;
  }
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'number' ? code : undefined;
  }
  return undefined;
}

export function getErrorStatus(err: unknown): number | undefined {
  if (isApiError(err)) {
    return err.status;
  }
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function validateYemeniPhone(phone: string): { valid: boolean; error?: string } {
  const trimmed = phone.trim();
  if (!trimmed) {
    return { valid: false, error: 'رقم الهاتف مطلوب' };
  }
  const regex = /^(70|71|73|77|78)[0-9]{7}$/;
  if (!regex.test(trimmed)) {
    return {
      valid: false,
      error: 'يجب أن يتكون رقم الهاتف من 9 أرقام تبدأ بـ (70، 71، 73، 77، 78) بدون مفتاح الدولة',
    };
  }
  return { valid: true };
}

export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password) {
    return { valid: false, error: 'كلمة المرور مطلوبة' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'يجب أن لا تقل كلمة المرور عن 8 أحرف' };
  }
  if (password.length > 255) {
    return { valid: false, error: 'كلمة المرور طويلة جداً (الحد الأقصى 255 حرفاً)' };
  }
  return { valid: true };
}
