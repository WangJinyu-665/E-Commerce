/**
 * 运行时配置（部署后可直接修改，无需重新 build）
 *
 * 使用方式：
 * 1. 部署时在服务器上编辑此文件，填入你的 Nocoly AppKey/Sign/WorksheetId
 * 2. 浏览器刷新即可生效
 *
 * 注意：此文件会被前端直接下载到浏览器端，属于“可见配置”。
 * 若你的 AppKey/Sign 有敏感性，建议改为后端代理模式（由后端持有密钥）。
 */

window.__RUNTIME_NOCOLY__ = {
  // 私有化部署的服务地址（建议只填“域名+端口”，不要填 /app/ 页面链接）
  // 示例：'http://49.13.142.98:8880'
  // 本地开发（localhost）默认走 Vite 代理：/nocoly-api -> NOCOLY_PROXY_TARGET
  // 线上部署默认直连私有化域名
  apiBaseUrl:
    typeof location !== 'undefined' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
      ? '/nocoly-api'
      : 'http://49.13.142.98:8880',

  // Worksheet OpenAPI 路径前缀（你的私有化文档里 worksheet 都是 /api/v2/open/...）
  openApiPath: '/api/v2/open',

  // App OpenAPI 路径前缀（app/get 在 /api/v1/open）
  appOpenApiPath: '/api/v1/open',

  // Nocoly / Mingdao AppKey & Sign
  appKey: '3d829388e3cbf8f7',
  sign: 'MmY2Yzk5M2ZiN2U2YmQ4MmJkODhlNTBiMzI2N2M1YmVjZmZkODY3YjIwYmI4NWE0MzJmODM5MmQxZmNiYjZjNw==',
  appId: '',

  // Worksheet IDs
  worksheetIds: {
    // Users 工作表：6947485c702d57e115bdf1fb
    users: '6947485c702d57e115bdf1fb',
    // Orders 工作表：69475383702d57e115bdf237
    orders: '69475383702d57e115bdf237',
    // Vehicles 工作表：6947581c702d57e115bdf2ad
    vehicles: '6947581c702d57e115bdf2ad',
    customers: '69475b93702d57e115bdf2f4',
    customRequests: '69475dc5702d57e115bdf32f',
    sellListings: '69476040702d57e115bdf371',
    supportTickets: '694ccef9702d57e115bdf42c',
    // Employees 工作表：694d037b702d57e115bdf49a
    employees: '694d037b702d57e115bdf49a',
    // Bonuses 工作表：694d04a5702d57e115bdf4ce
    bonuses: '694d04a5702d57e115bdf4ce',
  },
};


