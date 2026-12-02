import React, { useCallback, useEffect, useState } from 'react';
import { providerTypesApi } from '@/api/providerTypes.api';
import type { ProviderTypeResponse } from '@/types/api';
import { getErrorCode, getErrorMessage } from '@/utils/errors';
import {
  AlertTriangle,
  CheckCircle2,
  Hash,
  Layers,
  Plus,
  RotateCcw,
  Tag,
} from 'lucide-react';

function slugifyInput(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export const ProviderTypesPage: React.FC = () => {
  const [types, setTypes] = useState<ProviderTypeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchTypes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await providerTypesApi.list();
      setTypes(list);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر جلب قائمة أنواع مزودي الخدمة'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  const handleNameChange = (val: string) => {
    setName(val);
    setFormError(null);
    if (!slugTouched) {
      const generated = slugifyInput(val);
      if (generated) {
        setSlug(generated);
      }
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugTouched(true);
    setSlug(val.toLowerCase().replace(/\s+/g, '-'));
    setFormError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setFormError('يجب أن يتراوح الاسم بين حرفين و100 حرف');
      return;
    }
    if (cleanSlug.length < 2 || cleanSlug.length > 50) {
      setFormError('يجب أن يتراوح المعرّف (Slug) بين حرفين و50 حرفاً');
      return;
    }

    setIsCreating(true);
    try {
      const created = await providerTypesApi.create({ name: cleanName, slug: cleanSlug });
      setTypes((prev) => [...prev, created]);
      setName('');
      setSlug('');
      setSlugTouched(false);
      setSuccessMsg(`تم إنشاء نوع المزود "${created.name}" (${created.slug}) بنجاح`);
    } catch (err: unknown) {
      if (getErrorCode(err) === 1004) {
        setFormError('اسم نوع المزود أو المعرّف (Slug) موجود مسبقاً (409)');
      } else {
        setFormError(getErrorMessage(err, 'تعذر إنشاء نوع المزود'));
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-emerald-400" />
            <span>أنواع مزودي الخدمة (Provider Types)</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            استعراض التصنيفات المعتمدة لمزودي الخدمة وإضافة تصنيفات جديدة للنظام.
          </p>
        </div>

        <button
          onClick={fetchTypes}
          disabled={isLoading}
          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Create Form Card (P2) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>إضافة نوع مزود خدمة جديد</span>
        </h2>

        {formError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{formError}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
            <button
              onClick={() => setSuccessMsg(null)}
              className="text-slate-400 hover:text-white px-2 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              اسم النوع (2 – 100 حرف)
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="مثال: Water Delivery أو توصيل مياه"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              disabled={isCreating}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              المعرّف النصي الفريد Slug (2 – 50 حرفاً)
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={50}
              placeholder="water-delivery"
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              disabled={isCreating}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 font-mono dir-ltr text-left focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {isCreating ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>إنشاء التصنيف</span>
          </button>
        </form>
      </div>

      {/* List Card (P1) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">التصنيفات المسجلة ({types.length})</h2>
        </div>

        {error ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-xs text-red-400 font-semibold">{error}</p>
            <button
              onClick={fetchTypes}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[...Array(3)].map((_, idx) => (
              <div key={idx} className="h-12 bg-slate-800/40 rounded-xl" />
            ))}
          </div>
        ) : types.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            لا توجد أنواع مزودي خدمة مسجلة حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-xs border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-5 w-24">المعرف</th>
                  <th className="py-3.5 px-5">اسم النوع</th>
                  <th className="py-3.5 px-5">المعرّف النصي (Slug)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {types.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Hash className="w-3 h-3 text-slate-500" />
                        {t.id}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-bold text-white text-xs">
                      <span className="inline-flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-emerald-400" />
                        {t.name}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs text-emerald-300 dir-ltr text-right">
                      {t.slug}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
