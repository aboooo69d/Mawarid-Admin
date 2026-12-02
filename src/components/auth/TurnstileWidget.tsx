import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: 'light' | 'dark' | 'auto';
  language?: string;
  size?: 'normal' | 'compact' | 'flexible';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: (errorCode?: string) => void;
}

interface TurnstileInstance {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileInstance;
    __onTurnstileApiLoad?: () => void;
  }
}

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__onTurnstileApiLoad';

// Cloudflare official visible test key when VITE_TURNSTILE_SITE_KEY is not configured
const DEFAULT_TEST_SITE_KEY = '1x00000000000000000000AA';

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.turnstile) {
    return Promise.resolve();
  }
  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-cf-turnstile="true"]',
    );

    window.__onTurnstileApiLoad = () => {
      resolve();
    };

    if (existing) {
      if (window.turnstile) {
        resolve();
      } else {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener(
          'error',
          () => {
            turnstileScriptPromise = null;
            reject(new Error('تعذر تحميل أداة التحقق الأمني من Cloudflare'));
          },
          { once: true },
        );
      }
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-cf-turnstile', 'true');
    script.onerror = () => {
      turnstileScriptPromise = null;
      reject(new Error('تعذر تحميل أداة التحقق الأمني من Cloudflare'));
    };
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

export interface TurnstileWidgetHandle {
  reset: () => void;
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire: () => void;
  onError?: (message: string) => void;
}

export const TurnstileWidget = React.forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  ({ onVerify, onExpire, onError }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const widgetIdRef = useRef<string | null>(null);
    const callbacksRef = useRef({ onVerify, onExpire, onError });
    callbacksRef.current = { onVerify, onExpire, onError };

    const configuredSiteKey = (
      import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
    )?.trim();
    const siteKey = configuredSiteKey || DEFAULT_TEST_SITE_KEY;
    const isUsingTestKey = !configuredSiteKey || configuredSiteKey === DEFAULT_TEST_SITE_KEY;

    const [status, setStatus] = useState<'loading' | 'ready' | 'verified' | 'error'>('loading');
    const [retrySeed, setRetrySeed] = useState(0);

    useImperativeHandle(ref, () => ({
      reset: () => {
        callbacksRef.current.onExpire();
        if (window.turnstile && widgetIdRef.current) {
          try {
            window.turnstile.reset(widgetIdRef.current);
            setStatus('ready');
          } catch {
            setRetrySeed((s) => s + 1);
          }
        } else {
          setRetrySeed((s) => s + 1);
        }
      },
    }));

    useEffect(() => {
      let cancelled = false;
      setStatus('loading');

      loadTurnstileScript()
        .then(() => {
          if (cancelled || !containerRef.current || !window.turnstile) {
            return;
          }

          if (widgetIdRef.current) {
            try {
              window.turnstile.remove(widgetIdRef.current);
            } catch {
              // ignore cleanup error
            }
            widgetIdRef.current = null;
          }

          containerRef.current.innerHTML = '';

          const id = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            theme: 'dark',
            language: 'ar',
            size: 'flexible',
            callback: (token: string) => {
              if (!cancelled) {
                setStatus('verified');
                callbacksRef.current.onVerify(token);
              }
            },
            'expired-callback': () => {
              if (!cancelled) {
                setStatus('ready');
                callbacksRef.current.onExpire();
              }
            },
            'error-callback': (code?: string) => {
              if (!cancelled) {
                setStatus('error');
                callbacksRef.current.onExpire();
                callbacksRef.current.onError?.(
                  code
                    ? `فشل التحقق الأمني من Cloudflare (كود: ${code})`
                    : 'تعذر إتمام التحقق الأمني (Cloudflare Turnstile)',
                );
              }
            },
          });

          widgetIdRef.current = id;
          setStatus('ready');
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setStatus('error');
            callbacksRef.current.onExpire();
            callbacksRef.current.onError?.(
              err instanceof Error ? err.message : 'تعذر تحميل Cloudflare Turnstile',
            );
          }
        });

      return () => {
        cancelled = true;
        if (window.turnstile && widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore cleanup error
          }
          widgetIdRef.current = null;
        }
      };
    }, [siteKey, retrySeed]);

    return (
      <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>فحص الحماية الأمني (Cloudflare Turnstile)</span>
          </span>
          {status === 'verified' && (
            <span className="text-emerald-400 font-semibold">تم التحقق ✓</span>
          )}
          {isUsingTestKey && status !== 'verified' && (
            <span className="text-slate-500 font-mono text-[10px]">Test Key</span>
          )}
        </div>

        {status === 'loading' && (
          <div className="h-[65px] rounded-lg bg-slate-900/80 border border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-400 animate-pulse">
            <div className="w-3.5 h-3.5 border-2 border-emerald-500/40 border-t-emerald-400 rounded-full animate-spin" />
            <span>جاري تحميل أداة التحقق من Cloudflare...</span>
          </div>
        )}

        <div
          ref={containerRef}
          className={status === 'loading' || status === 'error' ? 'hidden' : 'min-h-[65px] flex justify-center'}
        />

        {status === 'error' && (
          <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/40 flex items-center justify-between gap-2 text-xs text-amber-300">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
              <span>تعذر تحميل أداة التحقق الأمني</span>
            </div>
            <button
              type="button"
              onClick={() => setRetrySeed((s) => s + 1)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        )}
      </div>
    );
  },
);

TurnstileWidget.displayName = 'TurnstileWidget';
