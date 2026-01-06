/**
 * Nocoly OpenAPI 服务层（私有化部署）
 * - 统一封装 worksheet 的增删改查
 * - 兼容 v1 返回：{ success, error_code, error_msg, data }
 * - 兼容旧返回：{ code, message, data }
 */

import { nocolyConfig, validateNocolyConfig, nocolyWorksheetIds } from '../config/nocoly.config';
import { buildReverseMap, getControlIdMap, type WorksheetKey } from '../config/nocolyControlMap';

export interface NocolyResponse<T = any> {
  // v2/v3 常见返回
  code?: number;
  message?: string;
  data?: T;

  // v1 私有化常见返回
  success?: boolean;
  error_code?: number;
  error_msg?: string;
}

export interface NocolyRequestParams {
  appKey: string;
  sign: string;
  appId?: string;
  worksheetId?: string;
  [key: string]: any;
}

type NocolyControl = {
  controlId?: string;
  fieldId?: string;
  value?: any;
};

type NocolyRow = Record<string, any> & {
  rowid?: string;
  id?: string;
  controls?: NocolyControl[];
};

function getRowId(row: NocolyRow): string | undefined {
  return row.rowid || (row as any).rowId || row.id || (row as any)._id;
}

function normalizeRowsPayload(payload: any): NocolyRow[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.rows)) return payload.rows;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.list)) return payload.list;
  return [];
}

function toPlainObjectByControls(worksheetKey: WorksheetKey, row: NocolyRow): Record<string, any> {
  const map = getControlIdMap(worksheetKey);
  const reverse = map ? buildReverseMap(map) : {};

  // 兼容两种返回：
  // 1) controls: [{ controlId, value }]
  // 2) 扁平对象：以 controlId 作为 key（例如 "694749bc..."）直接挂在 data 上
  if (!Array.isArray(row.controls)) {
    const out: Record<string, any> = { ...row };

    // 把 controlId-key 反解到业务字段名（email/password/...）
    for (const [k, v] of Object.entries(row)) {
      const field = reverse[k];
      if (field) out[field] = v;
    }

    const rid = getRowId(row);
    if (rid && out.id == null) out.id = rid;
    return out;
  }

  const out: Record<string, any> = {};
  for (const c of row.controls) {
    const cid = c?.controlId || c?.fieldId;
    if (!cid) continue;
    const key = reverse[cid] || cid;
    out[key] = c.value;
  }

  const rid = getRowId(row);
  if (rid) out.id = rid;
  return out;
}

function buildControlsForWrite(worksheetKey: WorksheetKey, data: Record<string, any>): NocolyControl[] | null {
  const map = getControlIdMap(worksheetKey);
  if (!map) return null;

  const controls: NocolyControl[] = [];
  for (const [field, value] of Object.entries(data || {})) {
    // 跳过 undefined、null 和空字符串
    if (value === undefined || value === null || value === '') continue;
    const controlId = map[field];
    if (!controlId) continue;
    controls.push({ controlId, value });
  }
  return controls;
}

const request = async <T = any>(
  endpoint: string,
  params: Record<string, any> = {},
  method: 'GET' | 'POST' = 'POST'
): Promise<NocolyResponse<T>> => {
  if (!validateNocolyConfig()) {
    throw new Error('Nocoly 配置不完整，请检查 runtime-config 或环境变量');
  }

  const requestParams: NocolyRequestParams = {
    appKey: nocolyConfig.appKey,
    sign: nocolyConfig.sign,
    ...params,
  };

  if (nocolyConfig.appId) {
    requestParams.appId = nocolyConfig.appId;
  }

  const safeEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  // 你的私有化实例里：app/get 走 /api/v1/open；worksheet 走 /api/v2/open
  const baseForThisEndpoint =
    safeEndpoint.startsWith('/app/') && nocolyConfig.appApiBaseUrl ? nocolyConfig.appApiBaseUrl : nocolyConfig.apiBaseUrl;
  const base = (baseForThisEndpoint || '').replace(/\/+$/, '');
  let url = `${base}${safeEndpoint}`;

  // GET 接口（例如 /app/get）需要把参数拼到 querystring：?appKey=...&sign=...
  if (method === 'GET') {
    const u = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    for (const [k, v] of Object.entries(requestParams)) {
      if (v === undefined || v === null || v === '') continue;
      u.searchParams.set(k, String(v));
    }
    url = u.toString();
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), nocolyConfig.timeout);

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify(requestParams) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const raw: any = await response.json();

    // v1：{ success, error_code, error_msg }
    if (typeof raw?.success === 'boolean') {
      if (!raw.success) {
        const msg = raw.error_msg || 'API请求失败';
        const code = raw.error_code != null ? ` (${raw.error_code})` : '';
        throw new Error(`${msg}${code}`);
      }
      return raw as NocolyResponse<T>;
    }

    // 旧返回：{ code, message }
    const result: NocolyResponse<T> = raw;
    if (result.code !== 0 && result.code !== 200) {
      throw new Error(result.message || 'API请求失败');
    }
    return result;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('请求超时');
    }
    throw error;
  }
};

function applyLocalFilters<T extends Record<string, any>>(rows: T[], filters?: Record<string, any>): T[] {
  if (!filters || !rows.length) return rows;
  const entries = Object.entries(filters).filter(([, v]) => v != null && v !== '');
  if (!entries.length) return rows;

  const extractIds = (val: any): string[] => {
    if (val == null) return [];
    if (typeof val === 'string') return [val];
    if (typeof val === 'number' || typeof val === 'boolean') return [String(val)];
    if (Array.isArray(val)) return val.flatMap(extractIds);
    if (typeof val === 'object') {
      const rid = (val as any).rowid || (val as any).rowId || (val as any).id || (val as any).sid || (val as any).sourceValue;
      if (typeof rid === 'string') return [rid];
      if (Array.isArray((val as any).rowIds)) return (val as any).rowIds.filter((x: any) => typeof x === 'string');
    }
    return [];
  };

  return rows.filter((row) =>
    entries.every(([k, v]) => {
      const rv: any = (row as any)[k];

      // 关联字段：row[k] 往往是 object/array，这里允许按 rowid/id/sid/sourceValue 匹配
      if (typeof v === 'string' && rv && (typeof rv === 'object' || Array.isArray(rv))) {
        return extractIds(rv).includes(v);
      }

      // 字符串：忽略大小写
      if (typeof rv === 'string' && typeof v === 'string') {
        const left = rv.trim().toLowerCase();
        const right = v.trim().toLowerCase();
        if (left === right) return true;

        // 关联字段在部分私有化返回里可能是 "id1,id2"（逗号分隔 rowid）
        if (left.includes(',')) {
          const parts = left
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          return parts.includes(right);
        }
        return false;
      }

      // 数字/布尔：做一次字符串兜底比较
      if ((typeof rv === 'number' || typeof rv === 'boolean') && typeof v === 'string') return String(rv) === v;
      if (typeof rv === 'string' && (typeof v === 'number' || typeof v === 'boolean')) return rv === String(v);

      return rv === v;
    })
  );
}

export const getWorksheetData = async <T = any>(
  worksheetId: string,
  filters?: Record<string, any>,
  pageIndex: number = 1,
  pageSize: number = 100
): Promise<NocolyResponse<T>> => {
  // 你们这套私有化 v1 实例读取列表接口为 /worksheet/getFilterRows（getRows 为 405）
  return request<T>('/worksheet/getFilterRows', {
    worksheetId,
    viewId: '',
    pageIndex,
    pageSize,
  });
};

// 导出 getWorksheetData 以便外部可以直接获取原始数据
export const getWorksheetDataRaw = getWorksheetData;

const getWorksheetDataWithKey = async <T = any>(
  worksheetKey: WorksheetKey,
  worksheetId: string,
  filters?: Record<string, any>,
  pageIndex: number = 1,
  pageSize: number = 100
): Promise<NocolyResponse<T>> => {
  const res = await getWorksheetData<any>(worksheetId, filters, pageIndex, pageSize);
  const rows = normalizeRowsPayload(res.data);
  const normalized = rows.map((r) => toPlainObjectByControls(worksheetKey, r));
  const filtered = applyLocalFilters(normalized, filters);
  return { ...res, data: filtered as any };
};

export const addWorksheetRow = async <T = any>(
  worksheetId: string,
  data: Record<string, any>,
  worksheetKey?: WorksheetKey
): Promise<NocolyResponse<T>> => {
  const controls = worksheetKey ? buildControlsForWrite(worksheetKey, data) : null;
  return request<T>('/worksheet/addRow', {
    worksheetId,
    controls: controls ?? data,
  });
};

// 允许直接传 OpenAPI 原始 controls（用于附件字段：valueType/editType/controlFiles）
export const addWorksheetRowWithControls = async <T = any>(
  worksheetId: string,
  controls: any[]
): Promise<NocolyResponse<T>> => {
  return request<T>('/worksheet/addRow', {
    worksheetId,
    controls,
  });
};

export const updateWorksheetRow = async <T = any>(
  worksheetId: string,
  rowId: string,
  data: Record<string, any>,
  worksheetKey?: WorksheetKey
): Promise<NocolyResponse<T>> => {
  const controls = worksheetKey ? buildControlsForWrite(worksheetKey, data) : null;
  return request<T>('/worksheet/editRow', {
    worksheetId,
    rowId,
    controls: controls ?? data,
  });
};

// 允许直接传 OpenAPI 原始 controls（用于附件字段：valueType/editType/controlFiles）
export const updateWorksheetRowWithControls = async <T = any>(
  worksheetId: string,
  rowId: string,
  controls: any[]
): Promise<NocolyResponse<T>> => {
  return request<T>('/worksheet/editRow', {
    worksheetId,
    rowId,
    controls,
  });
};

export const deleteWorksheetRow = async <T = any>(worksheetId: string, rowId: string): Promise<NocolyResponse<T>> => {
  return request<T>('/worksheet/deleteRow', { worksheetId, rowId });
};

/**
 * 获取工作表字段信息（包括下拉选项）
 * 尝试多种可能的API端点
 */
export const getWorksheetControls = async (worksheetId: string): Promise<NocolyResponse<any>> => {
  // 尝试 /worksheet/getControls
  try {
    return await request<any>('/worksheet/getControls', { worksheetId }, 'POST');
  } catch (error) {
    // 如果失败，尝试 /worksheet/get
    try {
      return await request<any>('/worksheet/get', { worksheetId }, 'POST');
    } catch (e) {
      // 如果还是失败，尝试 GET 方式
      try {
        return await request<any>('/worksheet/getControls', { worksheetId }, 'GET');
      } catch (err) {
        throw new Error('无法获取工作表字段信息，请检查API端点是否正确');
      }
    }
  }
};

/**
 * 从现有数据中提取下拉字段的唯一选项值
 * 使用 getWorksheetDataWithKey 获取已转换的数据（字段名为key）
 */
export const extractDropdownOptions = async (
  worksheetKey: WorksheetKey,
  fieldName: string,
  maxRows: number = 1000
): Promise<string[]> => {
  try {
    // 使用 getWorksheetDataWithKey 获取已转换的数据（字段名已映射）
    const response = await getWorksheetDataWithKey<any>(worksheetKey, nocolyWorksheetIds[worksheetKey] || '', {}, 1, maxRows);
    const rows = Array.isArray(response.data) ? response.data : [];
    
    if (!rows || rows.length === 0) return [];

    const options = new Set<string>();
    for (const row of rows) {
      // 数据已经通过 toPlainObjectByControls 转换，使用字段名访问
      const value = row[fieldName];
      if (value && typeof value === 'string' && value.trim()) {
        options.add(value.trim());
      } else if (typeof value === 'number' || typeof value === 'boolean') {
        // 某些下拉字段可能返回数字或布尔值
        options.add(String(value));
      }
    }

    return Array.from(options).sort();
  } catch (error) {
    console.error(`提取下拉选项失败 (${worksheetKey}.${fieldName}):`, error);
    return [];
  }
};

export const userService = {
  getUsers: (filters?: Record<string, any>) => getWorksheetDataWithKey('users', nocolyWorksheetIds.users, filters),
  createUser: (userData: Record<string, any>) => addWorksheetRow(nocolyWorksheetIds.users, userData, 'users'),
  updateUser: (userId: string, userData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.users, userId, userData, 'users'),
  deleteUser: (userId: string) => deleteWorksheetRow(nocolyWorksheetIds.users, userId),
};

export const orderService = {
  getOrders: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('orders', nocolyWorksheetIds.orders, filters, pageIndex, pageSize),
  createOrder: (orderData: Record<string, any>) => addWorksheetRow(nocolyWorksheetIds.orders, orderData, 'orders'),
  updateOrder: (orderId: string, orderData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.orders, orderId, orderData, 'orders'),
  // 合同签署：上传附件到 ContractFile，同时设置 ContractSigned=Yes
  signContractWithFile: (orderId: string, fileName: string, baseFile: string) => {
    // 注意：附件字段走原始 controls 结构（valueType=2: base64；editType=0: 覆盖）
    const controls = [
      { controlId: getControlIdMap('orders')?.contractSigned, value: 'Yes' },
      {
        controlId: getControlIdMap('orders')?.contractFile,
        editType: 0,
        valueType: 2,
        controlFiles: [{ baseFile, fileName }],
      },
    ].filter((c: any) => !!c.controlId);

    return updateWorksheetRowWithControls(nocolyWorksheetIds.orders, orderId, controls);
  },
  // 上传身份证明文件到 Identity Documents
  uploadIdentityDocuments: (orderId: string, fileName: string, baseFile: string) => {
    // 注意：附件字段走原始 controls 结构（valueType=2: base64；editType=0: 覆盖）
    const controls = [
      {
        controlId: getControlIdMap('orders')?.identityDocuments,
        editType: 0,
        valueType: 2,
        controlFiles: [{ baseFile, fileName }],
      },
    ].filter((c: any) => !!c.controlId);

    return updateWorksheetRowWithControls(nocolyWorksheetIds.orders, orderId, controls);
  },
  deleteOrder: (orderId: string) => deleteWorksheetRow(nocolyWorksheetIds.orders, orderId),
};

export const vehicleService = {
  getVehicles: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('vehicles', nocolyWorksheetIds.vehicles, filters, pageIndex, pageSize),
  createVehicle: (vehicleData: Record<string, any>) => addWorksheetRow(nocolyWorksheetIds.vehicles, vehicleData, 'vehicles'),
  updateVehicle: (vehicleId: string, vehicleData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.vehicles, vehicleId, vehicleData, 'vehicles'),
  deleteVehicle: (vehicleId: string) => deleteWorksheetRow(nocolyWorksheetIds.vehicles, vehicleId),
};

export const customerService = {
  getCustomers: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('customers', nocolyWorksheetIds.customers, filters, pageIndex, pageSize),
  createCustomer: (customerData: Record<string, any>) =>
    addWorksheetRow(nocolyWorksheetIds.customers, customerData, 'customers'),
  updateCustomer: (customerId: string, customerData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.customers, customerId, customerData, 'customers'),
};

export const customRequestService = {
  getCustomRequests: (filters?: Record<string, any>) =>
    getWorksheetDataWithKey('customRequests', nocolyWorksheetIds.customRequests, filters),
  createCustomRequest: (requestData: Record<string, any>) =>
    addWorksheetRow(nocolyWorksheetIds.customRequests, requestData, 'customRequests'),
  updateCustomRequest: (requestId: string, requestData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.customRequests, requestId, requestData, 'customRequests'),
};

export const sellListingService = {
  getSellListings: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('sellListings', nocolyWorksheetIds.sellListings, filters, pageIndex, pageSize),
  createSellListing: (listingData: Record<string, any>) =>
    addWorksheetRow(nocolyWorksheetIds.sellListings, listingData, 'sellListings'),
  // 卖车提交：支持照片附件写入 SellListings.photos
  createSellListingWithPhotos: (listingData: Record<string, any>, photos: Array<{ fileName: string; baseFile: string }>) => {
    const map = getControlIdMap('sellListings') || {};
    const controls: any[] = [];

    for (const [field, value] of Object.entries(listingData || {})) {
      if (value === undefined) continue;
      // photos 是附件字段，不能按普通 value 传（否则会和 controlFiles 冲突，导致接口解析失败）
      if (field === 'photos') continue;
      const controlId = (map as any)[field];
      if (!controlId) continue;
      controls.push({ controlId, value });
    }

    const photosControlId = (map as any).photos;
    if (photosControlId && Array.isArray(photos) && photos.length) {
      controls.push({
        controlId: photosControlId,
        editType: 0,
        valueType: 2,
        controlFiles: photos.map((p) => ({ baseFile: p.baseFile, fileName: p.fileName })),
      });
    }

    return addWorksheetRowWithControls(nocolyWorksheetIds.sellListings, controls);
  },
  updateSellListing: (listingId: string, listingData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.sellListings, listingId, listingData, 'sellListings'),
  deleteSellListing: (listingId: string) => deleteWorksheetRow(nocolyWorksheetIds.sellListings, listingId),
};

export const supportTicketService = {
  getSupportTickets: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('supportTickets', nocolyWorksheetIds.supportTickets, filters, pageIndex, pageSize),
  createSupportTicket: (data: Record<string, any>) =>
    addWorksheetRow(nocolyWorksheetIds.supportTickets, data, 'supportTickets'),
  updateSupportTicket: (ticketId: string, data: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.supportTickets, ticketId, data, 'supportTickets'),
  deleteSupportTicket: (ticketId: string) => deleteWorksheetRow(nocolyWorksheetIds.supportTickets, ticketId),
};

export const employeeService = {
  getEmployees: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('employees', nocolyWorksheetIds.employees, filters, pageIndex, pageSize),
  createEmployee: (employeeData: Record<string, any>) =>
    addWorksheetRow(nocolyWorksheetIds.employees, employeeData, 'employees'),
  updateEmployee: (employeeId: string, employeeData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.employees, employeeId, employeeData, 'employees'),
  deleteEmployee: (employeeId: string) => deleteWorksheetRow(nocolyWorksheetIds.employees, employeeId),
};

export const bonusService = {
  getBonuses: (filters?: Record<string, any>, pageIndex: number = 1, pageSize: number = 100) =>
    getWorksheetDataWithKey('bonuses', nocolyWorksheetIds.bonuses, filters, pageIndex, pageSize),
  createBonus: (bonusData: Record<string, any>) =>
    addWorksheetRow(nocolyWorksheetIds.bonuses, bonusData, 'bonuses'),
  updateBonus: (bonusId: string, bonusData: Record<string, any>) =>
    updateWorksheetRow(nocolyWorksheetIds.bonuses, bonusId, bonusData, 'bonuses'),
  deleteBonus: (bonusId: string) => deleteWorksheetRow(nocolyWorksheetIds.bonuses, bonusId),
};


