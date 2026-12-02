# 🛡️ مورد | لوحة تحكم المسؤول (Mawraid Admin Dashboard)

مستودع واجهة المستخدم المستقل للوحة تحكم مسؤولي منصة **مورد (Mawraid)** لإدارة سلاسل التوريد والخدمات اللوجستية (مياه، غاز، وسلع تموينية).

---

## ⚡ المكدس التقني (Tech Stack)

* **Framework:** React 19 + TypeScript + Vite
* **Styling:** TailwindCSS v4 + Lucide Icons + Cairo Arabic Typography
* **Routing:** React Router DOM v7
* **HTTP Client:** Axios (مع دعم تبادل كوكيز الجلسات `withCredentials: true`)
* **State Management:** React Context API (`AuthContext`)

---

## 🚀 كيفية التثبيت والتشغيل (Getting Started)

### 1. تثبيت الحزم:
```bash
npm install
```

### 2. إعداد متغيرات البيئة:
تأكد من وجود ملف `.env` مشيراً إلى عنوان الـ Backend API:
```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

### 3. تشغيل الخادم التطويري:
```bash
npm run dev
```
سيعمل المشروع افتراضياً على المنفذ: `http://localhost:5173` (المعتمد في CORS الخاص بالخادم).

### 4. بناء نسخة الإنتاج:
```bash
npm run build
```

---

## 🔐 الأمان وبيانات الدخول

استخدم حساب مسؤول مصرحًا به من Nova Backend. لا تحفظ كلمات المرور أو بيانات الدخول التجريبية داخل المستودع.

---

## 📁 هيكلية المشروع (Project Structure)

```
src/
├── components/          # المكونات المشتركة
│   └── layout/
│       └── AdminLayout.tsx # الشريط الجانبي والرأس العلوي
├── context/
│   └── AuthContext.tsx  # سياق المصادقة وفحص الجلسة (/auth/me)
├── pages/
│   ├── auth/
│   │   └── LoginPage.tsx # شاشة تسجيل الدخول الأنيقة
│   └── dashboard/
│       └── DashboardOverviewPage.tsx # المؤشرات الحيوية وجدول التوثيق
├── routes/
│   └── ProtectedRoute.tsx # حماية المسارات الخاصة بالأدمن
├── services/
│   └── api.ts          # إعدادات عميل Axios المشترك
├── types/
│   └── index.ts        # نماذج البيانات والـ Types
├── App.tsx             # شجرة المسارات والتوجيه
└── main.tsx            # نقطة انطلاق التطبيق
```
