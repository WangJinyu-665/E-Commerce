/// <reference types="../vite-env" />

/**
 * Nocoly（私有化部署）配置文件
 * - 运行时优先读取 public/runtime-config.js 注入的 window.__RUNTIME_NOCOLY__
 * - 其次读取 .env 的 VITE_NOCOLY_*（并兼容旧的 VITE_MINGDAO_*）
 */

export interface NocolyConfig {
  /** Worksheet OpenAPI 完整前缀地址：例如 http://host:port/api/v2/open */
  apiBaseUrl: string;
  /** App OpenAPI 完整前缀地址：例如 http://host:port/api/v1/open */
  appApiBaseUrl?: string;
  /** 授权 AppKey */
  appKey: string;
  /** 授权 Sign */
  sign: string;
  /** 应用 ID（可选） */
  appId?: string;
  /** 超时时间（毫秒） */
  timeout?: number;
}

declare global {
  interface Window {
    __RUNTIME_NOCOLY__?: {
      apiBaseUrl?: string; // 私有化域名+端口（推荐）或代理路径（如 /nocoly-api）
      openApiPath?: string; // OpenAPI 前缀路径（如 /api/v1/open）
      appOpenApiPath?: string; // App OpenAPI 前缀路径（如 /api/v1/open）
      appKey?: string;
      sign?: string;
      appId?: string;
      worksheetIds?: Partial<Record<string, string>>;
    };
  }
}

function normalizeBaseUrl(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';

  // 如果误填了 /app/ 页面地址，尽量自动取 origin
  try {
    const url = new URL(trimmed);
    if (url.pathname.includes('/app/')) {
      console.warn('检测到 apiBaseUrl 可能是 /app/ 页面链接，已自动使用其 origin。请改为 Nocoly OpenAPI 地址。');
      return url.origin;
    }
    return trimmed.replace(/\/+$/, '');
  } catch {
    // 允许使用相对路径（例如 /nocoly-api）
    return trimmed.replace(/\/+$/, '');
  }
}

function joinUrl(base: string, path: string): string {
  const b = (base || '').replace(/\/+$/, '');
  const p = (path || '').startsWith('/') ? path : `/${path || ''}`;
  if (!b) return p;
  return `${b}${p}`;
}

export const nocolyConfig: NocolyConfig = {
  apiBaseUrl: (() => {
    const runtimeOrigin = typeof window !== 'undefined' ? window.__RUNTIME_NOCOLY__?.apiBaseUrl : '';
    const runtimeOpenApiPath = typeof window !== 'undefined' ? window.__RUNTIME_NOCOLY__?.openApiPath : '';
    const envBase = import.meta.env.VITE_NOCOLY_API_BASE_URL || import.meta.env.VITE_MINGDAO_API_BASE_URL || '';

    if (runtimeOrigin) {
      const origin = normalizeBaseUrl(runtimeOrigin);
      // Worksheet API 默认走 v2（你的私有化文档里 worksheet 都是 /api/v2/open/...）
      const openApiPath = (runtimeOpenApiPath || '/api/v2/open').trim() || '/api/v2/open';
      if (origin.includes(openApiPath)) return origin;
      return joinUrl(origin, openApiPath);
    }

    return normalizeBaseUrl(envBase);
  })(),
  appApiBaseUrl: (() => {
    const runtimeOrigin = typeof window !== 'undefined' ? window.__RUNTIME_NOCOLY__?.apiBaseUrl : '';
    const runtimeAppPath = typeof window !== 'undefined' ? window.__RUNTIME_NOCOLY__?.appOpenApiPath : '';
    if (!runtimeOrigin) return undefined;
    const origin = normalizeBaseUrl(runtimeOrigin);
    const appPath = (runtimeAppPath || '/api/v1/open').trim() || '/api/v1/open';
    if (origin.includes(appPath)) return origin;
    return joinUrl(origin, appPath);
  })(),

  appKey:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.appKey) ||
    import.meta.env.VITE_NOCOLY_APP_KEY ||
    import.meta.env.VITE_MINGDAO_APP_KEY ||
    '',
  sign:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.sign) ||
    import.meta.env.VITE_NOCOLY_SIGN ||
    import.meta.env.VITE_MINGDAO_SIGN ||
    '',
  appId:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.appId) ||
    import.meta.env.VITE_NOCOLY_APP_ID ||
    import.meta.env.VITE_MINGDAO_APP_ID ||
    '',
  timeout: Number(import.meta.env.VITE_NOCOLY_TIMEOUT || import.meta.env.VITE_MINGDAO_TIMEOUT) || 30000,
};

export const validateNocolyConfig = (): boolean => {
  if (!nocolyConfig.apiBaseUrl) {
    console.warn(
      'Nocoly OpenAPI 地址未配置：请在 public/runtime-config.js 设置 apiBaseUrl/openApiPath，或在 .env 设置 VITE_NOCOLY_API_BASE_URL'
    );
    return false;
  }
  if (!nocolyConfig.appKey || !nocolyConfig.sign) {
    console.warn('Nocoly 配置不完整：请检查 AppKey/Sign（public/runtime-config.js 或 .env 的 VITE_NOCOLY_APP_KEY / VITE_NOCOLY_SIGN）');
    return false;
  }
  return true;
};

export const nocolyWorksheetIds = {
  users:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.users) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_USERS ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_USERS ||
    '',
  orders:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.orders) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_ORDERS ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_ORDERS ||
    '',
  vehicles:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.vehicles) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_VEHICLES ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_VEHICLES ||
    '',
  customers:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.customers) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_CUSTOMERS ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_CUSTOMERS ||
    '',
  customRequests:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.customRequests) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_CUSTOM_REQUESTS ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_CUSTOM_REQUESTS ||
    '',
  sellListings:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.sellListings) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_SELL_LISTINGS ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_SELL_LISTINGS ||
    '',
  supportTickets:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.supportTickets) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_SUPPORT_TICKETS ||
    import.meta.env.VITE_MINGDAO_WORKSHEET_SUPPORT_TICKETS ||
    '',
  employees:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.employees) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_EMPLOYEES ||
    '',
  bonuses:
    (typeof window !== 'undefined' && window.__RUNTIME_NOCOLY__?.worksheetIds?.bonuses) ||
    import.meta.env.VITE_NOCOLY_WORKSHEET_BONUSES ||
    '',
};


