import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { stocksApi } from '@/api/stocks.api';
import type { Meta, StockResponse, StockTypeResponse } from '@/types/api';
import { getErrorMessage } from '@/utils/errors';
import {
  AlertTriangle,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  MapPin,
  PackageCheck,
  RotateCcw,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';

export const StocksPage: React.FC = () => {
  const [stockTypes, setStockTypes] = useState<StockTypeResponse[]>([]);
  const [stocks, setStocks] = useState<StockResponse[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters (S3)
  const [searchName, setSearchName] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  // Detail modal (S2)
  const [selectedStockId, setSelectedStockId] = useState<string | null>(null);
  const [stockDetail, setStockDetail] = useState<StockResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    stocksApi
      .listTypes()
      .then(setStockTypes)
      .catch(() => {
        // non-blocking if types fail
      });
  }, []);

  const fetchStocks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await stocksApi.list({
        name: searchName.trim() || undefined,
        stock_type_id: selectedTypeId ? Number(selectedTypeId) : undefined,
        in_stock: inStockOnly ? true : undefined,
        page,
        page_size: pageSize,
      });
      setStocks(res.data ?? []);
      setMeta(res.meta ?? null);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر جلب قائمة المخزون'));
    } finally {
      setIsLoading(false);
    }
  }, [inStockOnly, page, pageSize, searchName, selectedTypeId]);

  useEffect(() => {
    fetchStocks();
  }, [fetchStocks]);

  const openDetail = async (id: string) => {
    setSelectedStockId(id);
    setStockDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const data = await stocksApi.detail(id);
      setStockDetail(data);
    } catch (err: unknown) {
      setDetailError(getErrorMessage(err, 'تعذر جلب تفاصيل المخزون'));
    } finally {
      setDetailLoading(false);
    }
  };

  const totalPages = meta?.total_pages ?? 1;
  const currentPage = meta?.page ?? page;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Boxes className="w-6 h-6 text-emerald-400" />
            <span>استعراض المخزون والسلع (Stocks)</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            متابعة المخزون المتاح، أنواع السلع المعتمدة، الوحدات والأسعار، وحركة الطلبات لكل مخزون.
          </p>
        </div>

        <button
          onClick={fetchStocks}
          disabled={isLoading}
          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold inline-flex items-center gap-2 self-start md:self-auto cursor-pointer"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Stock Types Strip (S1) */}
      {stockTypes.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              setSelectedTypeId('');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedTypeId === ''
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            جميع الأنواع ({stockTypes.length})
          </button>
          {stockTypes.map((st) => (
            <button
              key={st.id}
              onClick={() => {
                setSelectedTypeId(String(st.id));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedTypeId === String(st.id)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>
      )}

      {/* Search & Filters (S3) */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            fetchStocks();
          }}
          className="relative flex-1 max-w-md"
        >
          <Search className="w-4 h-4 absolute right-3.5 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="بحث بالاسم أو العنوان..."
            value={searchName}
            onChange={(e) => {
              setSearchName(e.target.value);
              setPage(1);
            }}
            className="w-full pl-4 pr-10 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </form>

        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-emerald-500 w-4 h-4"
          />
          <span>المتوفر في المخزون فقط</span>
        </label>
      </div>

      {/* Stocks Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        {error ? (
          <div className="p-12 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
            <div className="text-sm font-bold text-white">{error}</div>
            <button
              onClick={fetchStocks}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 bg-slate-800/40 rounded-xl" />
            ))}
          </div>
        ) : stocks.length === 0 ? (
          <div className="p-14 text-center space-y-2">
            <Boxes className="w-8 h-8 text-slate-500 mx-auto" />
            <h3 className="text-sm font-bold text-white">لا توجد عناصر مخزون مطابقة</h3>
            <p className="text-xs text-slate-400">جرب تغيير معايير التصفية أو البحث.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-950/70 text-slate-400 text-xs border-b border-slate-800">
                <tr>
                  <th className="py-4 px-5">النوع</th>
                  <th className="py-4 px-5">العنوان</th>
                  <th className="py-4 px-5">الكمية المتاحة</th>
                  <th className="py-4 px-5">الوحدة الرئيسية</th>
                  <th className="py-4 px-5">الطلبات (معلقة / مكتملة)</th>
                  <th className="py-4 px-5 text-center">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {stocks.map((s) => {
                  const mainUnit = s.units?.find((u) => u.is_main) ?? s.units?.[0];
                  return (
                    <tr
                      key={s.id}
                      onClick={() => openDetail(s.id)}
                      className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
                          {s.type?.name || '—'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-200 max-w-xs truncate">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {s.address || 'غير محدد'}
                        </span>
                      </td>
                      <td className="py-4 px-5 font-mono text-xs font-bold text-white">
                        {s.available}
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-300">
                        {mainUnit ? `${mainUnit.name} (${mainUnit.price})` : '—'}
                      </td>
                      <td className="py-4 px-5 font-mono text-xs">
                        <span className="text-amber-400">{s.pending_orders}</span>
                        <span className="text-slate-600 mx-1">/</span>
                        <span className="text-emerald-400">{s.completed_orders}</span>
                      </td>
                      <td
                        className="py-4 px-5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => openDetail(s.id)}
                          className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="عرض تفاصيل المخزون"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && totalPages > 1 && (
          <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">
              صفحة <strong className="text-white">{currentPage}</strong> من{' '}
              <strong className="text-white">{totalPages}</strong> ({meta.total ?? 0} عنصر)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || isLoading}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>السابق</span>
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || isLoading}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>التالي</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Stock Detail Modal (S2) */}
      {selectedStockId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-950 border border-emerald-700/60 flex items-center justify-center text-emerald-400">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">تفاصيل المخزون</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedStockId}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStockId(null)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {detailLoading ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-20 bg-slate-800/50 rounded-xl" />
                  <div className="h-32 bg-slate-800/40 rounded-xl" />
                </div>
              ) : detailError ? (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300">
                  {detailError}
                </div>
              ) : stockDetail ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-950/70 border border-slate-800 rounded-2xl">
                    <div>
                      <span className="text-slate-500 block mb-1">النوع</span>
                      <strong className="text-emerald-300">{stockDetail.type?.name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-1">الرصيد المتاح</span>
                      <strong className="text-white font-mono text-sm">
                        {stockDetail.available}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-1">الطلبات (معلقة / مكتملة)</span>
                      <span className="font-mono">
                        <strong className="text-amber-400">{stockDetail.pending_orders}</strong> /{' '}
                        <strong className="text-emerald-400">{stockDetail.completed_orders}</strong>
                      </span>
                    </div>
                    <div className="col-span-full flex items-center justify-between pt-2 border-t border-slate-800/80">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {stockDetail.address}
                      </span>
                      {stockDetail.location && (
                        <a
                          href={`https://www.google.com/maps?q=${stockDetail.location.lat},${stockDetail.location.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
                        >
                          <span>الموقع على الخريطة</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Provider User Link */}
                  {stockDetail.user_id && (
                    <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-2">
                        <UserIcon className="w-4 h-4 text-emerald-400" />
                        <span>حساب المزود المالك للمخزون:</span>
                        <code className="text-slate-300">{stockDetail.user_id.slice(0, 8)}...</code>
                      </span>
                      <Link
                        to={`/users/${stockDetail.user_id}`}
                        onClick={() => setSelectedStockId(null)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-white font-medium inline-flex items-center gap-1 transition-colors"
                      >
                        <span>فتح ملف المزود</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  )}

                  {/* Units & Balances */}
                  {stockDetail.units?.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-bold text-white">الوحدات والتسعير</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {stockDetail.units.map((u) => {
                          const bal = stockDetail.balances?.find((b) => b.unit_id === u.id);
                          return (
                            <div
                              key={u.id}
                              className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
                            >
                              <div>
                                <strong className="text-white">{u.name}</strong>
                                {u.is_main && (
                                  <span className="mr-2 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                                    رئيسية
                                  </span>
                                )}
                                <div className="text-slate-500 font-mono mt-0.5">
                                  السعر: {u.price} · المعامل: {u.rate}
                                </div>
                              </div>
                              {bal && (
                                <div className="text-left font-mono text-emerald-300 font-bold">
                                  {bal.amount} {bal.unit}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
