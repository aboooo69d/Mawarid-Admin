export function roleLabel(role?: string): string {
  switch (role?.trim().toLowerCase()) {
    case 'admin':
      return 'مسؤول النظام';
    case 'provider':
      return 'مزود الخدمة';
    case 'consumer':
      return 'مستفيد';
    default:
      return 'دور غير محدد';
  }
}
