/// <reference types="vite/client" />

/**
 * Vite环境变量类型定义
 */
interface ImportMetaEnv {
  // Nocoly OpenAPI 配置（推荐使用）
  readonly VITE_NOCOLY_API_BASE_URL?: string;
  readonly VITE_NOCOLY_APP_KEY?: string;
  readonly VITE_NOCOLY_SIGN?: string;
  readonly VITE_NOCOLY_APP_ID?: string;
  readonly VITE_NOCOLY_TIMEOUT?: string;

  // Nocoly 工作表ID配置
  readonly VITE_NOCOLY_WORKSHEET_USERS?: string;
  readonly VITE_NOCOLY_WORKSHEET_ORDERS?: string;
  readonly VITE_NOCOLY_WORKSHEET_VEHICLES?: string;
  readonly VITE_NOCOLY_WORKSHEET_CUSTOMERS?: string;
  readonly VITE_NOCOLY_WORKSHEET_CUSTOM_REQUESTS?: string;
  readonly VITE_NOCOLY_WORKSHEET_SELL_LISTINGS?: string;
  readonly VITE_NOCOLY_WORKSHEET_SUPPORT_TICKETS?: string;

  // 兼容旧变量（历史命名 mingdao，可逐步移除）
  readonly VITE_MINGDAO_API_BASE_URL?: string;
  readonly VITE_MINGDAO_APP_KEY?: string;
  readonly VITE_MINGDAO_SIGN?: string;
  readonly VITE_MINGDAO_APP_ID?: string;
  readonly VITE_MINGDAO_TIMEOUT?: string;
  readonly VITE_MINGDAO_WORKSHEET_USERS?: string;
  readonly VITE_MINGDAO_WORKSHEET_ORDERS?: string;
  readonly VITE_MINGDAO_WORKSHEET_VEHICLES?: string;
  readonly VITE_MINGDAO_WORKSHEET_CUSTOMERS?: string;
  readonly VITE_MINGDAO_WORKSHEET_CUSTOM_REQUESTS?: string;
  readonly VITE_MINGDAO_WORKSHEET_SELL_LISTINGS?: string;
  readonly VITE_MINGDAO_WORKSHEET_SUPPORT_TICKETS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

