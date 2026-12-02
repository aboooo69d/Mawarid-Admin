import React, { useEffect, useState } from 'react';
import { addressesApi } from '@/api/addresses.api';
import type { AddressResponse } from '@/types/api';
import { getErrorMessage } from '@/utils/errors';
import { AlertTriangle, ExternalLink, MapPin, Star } from 'lucide-react';

interface UserAddressesSectionProps {
  userId: string;
}

export const UserAddressesSection: React.FC<UserAddressesSectionProps> = ({ userId }) => {
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    addressesApi
      .listByUser(userId)
      .then((list) => {
        if (active) {
          setAddresses(list);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(getErrorMessage(err, 'تعذر جلب عناوين المستخدم'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <h4 className="text-xs font-bold text-white flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span>العناوين المسجلة للمستخدم ({addresses.length})</span>
        </h4>
      </div>

      {loading ? (
        <div className="h-16 rounded-xl bg-slate-900/60 animate-pulse" />
      ) : error ? (
        <div className="p-3 rounded-xl bg-red-950/30 border border-red-800/40 text-xs text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      ) : addresses.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">لا توجد عناوين مسجلة لهذا الحساب بعد.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {addresses.map((addr) => {
            const mapsUrl = `https://www.google.com/maps?q=${addr.location.lat},${addr.location.lng}`;
            return (
              <div
                key={addr.id}
                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                  addr.is_default
                    ? 'bg-emerald-950/20 border-emerald-700/40'
                    : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-white font-semibold">{addr.title}</strong>
                  {addr.is_default && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <Star className="w-2.5 h-2.5" /> افتراضي
                    </span>
                  )}
                </div>
                {addr.description && (
                  <p className="text-slate-400 leading-relaxed">{addr.description}</p>
                )}
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500 font-mono">
                  <span>
                    {addr.location.lat.toFixed(4)}, {addr.location.lng.toFixed(4)}
                  </span>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:text-emerald-300 font-sans inline-flex items-center gap-1"
                  >
                    <span>الخريطة</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
