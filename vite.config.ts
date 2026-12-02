import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Fix Node.js 20 AggregateError [ETIMEDOUT] in internalConnectMultiple when connecting
// to dual-stack hosts like *.run.app on networks without IPv6 or >250ms RTT.
dns.setDefaultResultOrder('ipv4first');
if (typeof net.setDefaultAutoSelectFamily === 'function') {
  net.setDefaultAutoSelectFamily(false);
}
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === 'function') {
  net.setDefaultAutoSelectFamilyAttemptTimeout(10000);
}

function normalizeProxyTarget(raw?: string): string {
  const fallback = 'https://mawraid-git-769853937937.europe-west1.run.app';
  if (!raw || !raw.trim() || raw.trim().startsWith('/')) {
    return fallback;
  }
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api\/v1$/i, '');
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '');
  const proxyTarget = normalizeProxyTarget(
    env.VITE_API_PROXY_TARGET || env.VITE_API_BASE_URL,
  );

  const isHttps = proxyTarget.startsWith('https:');
  const ipv4Agent = isHttps
    ? new https.Agent({
        family: 4,
        keepAlive: true,
        timeout: 30000,
      })
    : new http.Agent({
        family: 4,
        keepAlive: true,
        timeout: 30000,
      });

  const apiProxy: Record<string, ProxyOptions> = {
    '/api': {
      target: proxyTarget,
      agent: ipv4Agent,
      changeOrigin: true,
      secure: isHttps,
      timeout: 30000,
      proxyTimeout: 30000,
      cookieDomainRewrite: '',
      cookiePathRewrite: '/',
      configure: (proxy) => {
        proxy.on('proxyReq', (proxyReq) => {
          // Strip browser Origin/Referer so Cloud Run CORS middleware does not reject localhost
          proxyReq.removeHeader('origin');
          proxyReq.removeHeader('referer');
        });

        proxy.on('proxyRes', (proxyRes) => {
          // Same-origin response to Vite dev server: strip upstream CORS headers
          delete proxyRes.headers['access-control-allow-origin'];
          delete proxyRes.headers['access-control-allow-credentials'];
          delete proxyRes.headers['access-control-allow-methods'];
          delete proxyRes.headers['access-control-allow-headers'];

          // Allow HttpOnly session cookies from HTTPS Cloud Run to work over http://localhost
          const setCookie = proxyRes.headers['set-cookie'];
          if (Array.isArray(setCookie)) {
            proxyRes.headers['set-cookie'] = setCookie.map((cookie) =>
              cookie
                .replace(/;\s*Secure/gi, '')
                .replace(/SameSite=None/gi, 'SameSite=Lax'),
            );
          }
        });
      },
    },
  };

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 5173,
      host: true,
      proxy: apiProxy,
    },
    preview: {
      port: 4173,
      host: true,
      proxy: apiProxy,
    },
  };
});
