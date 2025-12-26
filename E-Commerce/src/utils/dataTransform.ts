/**
 * 数据转换工具
 * 用于前端数据格式和 Nocoly（私有化）数据格式之间的转换
 */

import { User } from '../App';
import { Order, SellListing } from '../components/ClientDashboard';
import { AdminOrder, Customer, Vehicle, CustomRequest, SellSubmission } from '../components/AdminDashboard';
import { CarListing } from '../components/CarEcommerce';

/**
 * 将 Nocoly 用户数据转换为前端 User 格式
 */
export const transformUserFromNocoly = (nocolyData: any): User => {
  return {
    id: nocolyData.id || nocolyData._id || '',
    email: nocolyData.email || '',
    name: nocolyData.name || '',
    role: (nocolyData.role || 'client') as User['role'],
  };
};

/**
 * 将前端用户数据转换为 Nocoly 格式
 */
export const transformUserToNocoly = (userData: {
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  passportNumber: string;
  nationalId: string;
  role?: string;
  passportFile?: string;
  nationalIdFile?: string;
}): Record<string, any> => {
  return {
    name: userData.name,
    email: userData.email,
    password: userData.password,
    phone: userData.phone,
    address: userData.address,
    passportNumber: userData.passportNumber,
    nationalId: userData.nationalId,
    role: userData.role || 'client',
    passportFile: userData.passportFile,
    nationalIdFile: userData.nationalIdFile,
    registeredDate: new Date().toISOString().split('T')[0],
  };
};

/**
 * 将 Nocoly 订单数据转换为前端 Order 格式
 */
export const transformOrderFromNocoly = (nocolyData: any): Order => {
  const parseNumber = (raw: any): number => {
    if (raw === undefined || raw === null || raw === '') return 0;
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
    // 兼容常见对象结构：{ value: ... } / { amount: ... }
    if (typeof raw === 'object') {
      const v =
        (raw as any).value ??
        (raw as any).amount ??
        (raw as any).number ??
        (raw as any).text ??
        (raw as any).name;
      if (v !== undefined && v !== null && v !== raw) return parseNumber(v);
    }
    // 兼容 Nocoly 界面输入/显示可能带千分位：120,000
    const s = String(raw)
      .trim()
      .replace(/,/g, '')
      .replace(/\s+/g, '')
      // 兼容带币种/单位：120000DZD / 120,000 DZD
      .replace(/[^\d.-]/g, '');
    if (!s) return 0;
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };

  const parseYear = (raw: any): number => {
    if (raw === undefined || raw === null || raw === '') return 0;
    if (typeof raw === 'number') return raw;
    const s = String(raw).trim();
    if (!s) return 0;
    // 兼容日期字符串：2020-01-01
    const m = s.match(/^(\d{4})/);
    if (m) return Number(m[1]) || 0;
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };

  const parseYesNoBoolean = (raw: any): boolean => {
    if (raw === undefined || raw === null || raw === '') return false;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw !== 0;
    if (typeof raw === 'object') {
      const v = (raw as any).value ?? (raw as any).text ?? (raw as any).name ?? (raw as any).label;
      if (v !== undefined && v !== null && v !== raw) return parseYesNoBoolean(v);
    }
    const s = String(raw).trim().toLowerCase();
    if (!s) return false;
    if (['yes', 'y', 'true', '1', '是', '已签', 'signed'].includes(s)) return true;
    if (['no', 'n', 'false', '0', '否', '未签', 'unsigned'].includes(s)) return false;
    // 非空字符串兜底：避免 "No" 被 Boolean("No") 误判为 true
    return s === 'true' || s === '1' || s === 'yes';
  };

  const price = parseNumber(nocolyData.price);
  const shippingCost = parseNumber(nocolyData.shippingCost);
  let totalPrice = parseNumber(nocolyData.totalPrice);
  // 兜底：如果 TotalPrice 映射/返回异常，至少用 price+shippingCost 做展示，避免一直 0
  if ((!totalPrice || totalPrice === 0) && (price !== 0 || shippingCost !== 0)) {
    totalPrice = price + shippingCost;
  }

  // 解析关联字段：assignedSalesman 和 assignedLogistics（关联 Employees 表）
  const parseAssoc = (raw: any): { id: string; name?: string } => {
    if (raw == null) return { id: '' };
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return { id: '' };
      // 兼容逗号分隔的多个 rowId：rowid1,rowid2
      if (s.includes(',') && !s.startsWith('[') && !s.startsWith('{')) {
        // 取第一个 rowId
        return { id: s.split(',')[0].trim() };
      }
      if (s.startsWith('[') || s.startsWith('{')) {
        try {
          return parseAssoc(JSON.parse(s));
        } catch {
          return { id: s };
        }
      }
      return { id: s };
    }
    if (Array.isArray(raw)) {
      return parseAssoc(raw[0]);
    }
    if (typeof raw === 'object') {
      const id = String((raw as any).rowid || (raw as any).rowId || (raw as any).id || (raw as any).sid || (raw as any).sourceValue || '').trim();
      const name = String((raw as any).name || (raw as any).displayName || (raw as any).text || '').trim() || undefined;
      return { id, name };
    }
    return { id: String(raw) };
  };

  const assignedSalesmanAssoc = parseAssoc(nocolyData.assignedSalesman);
  const assignedLogisticsAssoc = parseAssoc(nocolyData.assignedLogistics);
  
  // 调试：打印关联字段解析结果（仅 DEV 模式）
  if (typeof window !== 'undefined' && import.meta.env.DEV) {
    if (nocolyData.assignedSalesman) {
      console.log('[Order Transform] assignedSalesman raw:', nocolyData.assignedSalesman);
      console.log('[Order Transform] assignedSalesman parsed:', assignedSalesmanAssoc);
    }
    if (nocolyData.assignedLogistics) {
      console.log('[Order Transform] assignedLogistics raw:', nocolyData.assignedLogistics);
      console.log('[Order Transform] assignedLogistics parsed:', assignedLogisticsAssoc);
    }
  }

  return {
    id: nocolyData.id || nocolyData._id || '',
    // 自动编号：用于前端展示（替代 rowid 显示）
    ordNumber: nocolyData.ordNumber || '',
    carBrand: nocolyData.carBrand || '',
    carModel: nocolyData.carModel || '',
    carYear: parseYear(nocolyData.carYear),
    orderType: (nocolyData.orderType || 'existing') as 'existing' | 'custom',
    price,
    shippingCost,
    totalPrice,
    status: (nocolyData.status || 'negotiation') as Order['status'],
    orderDate: nocolyData.orderDate || '',
    paymentStatus: (nocolyData.paymentStatus || 'pending') as 'pending' | 'paid' | 'refunded',
    // Nocoly ContractSigned 为下拉文本（Yes/No），不能用 Boolean("No") 解析
    contractSigned: parseYesNoBoolean(nocolyData.contractSigned),
    // 关联字段：assignedSalesman 和 assignedLogistics（关联 Employees 表）
    assignedSalesman: assignedSalesmanAssoc.name || assignedSalesmanAssoc.id || undefined,
    assignedSalesmanId: assignedSalesmanAssoc.id || undefined,
    assignedLogistics: assignedLogisticsAssoc.name || assignedLogisticsAssoc.id || undefined,
    assignedLogisticsId: assignedLogisticsAssoc.id || undefined,
    tracking: {
      containerNumber: nocolyData.containerNumber,
      vesselName: nocolyData.vesselName,
      departureDate: nocolyData.departureDate,
      arrivalDate: nocolyData.arrivalDate,
      currentLocation: nocolyData.currentLocation,
    },
    documents: {
      invoice: nocolyData.invoiceFile,
      contract: nocolyData.contractFile,
      billOfLading: nocolyData.billOfLadingFile,
      inspectionReport: nocolyData.inspectionReportFile,
    },
  };
};

/**
 * 将前端订单数据转换为 Nocoly 格式
 */
export const transformOrderToNocoly = (orderData: Partial<Order> & {
  customerId: string;
  customerName: string;
}): Record<string, any> => {
  const contractSignedValue =
    orderData.contractSigned === undefined ? undefined : orderData.contractSigned ? 'Yes' : 'No';
  return {
    customerId: orderData.customerId,
    customerName: orderData.customerName,
    carBrand: orderData.carBrand || '',
    carModel: orderData.carModel || '',
    carYear: orderData.carYear || 0,
    orderType: orderData.orderType || 'existing',
    price: orderData.price || 0,
    shippingCost: orderData.shippingCost || 0,
    totalPrice: orderData.totalPrice || 0,
    status: orderData.status || 'negotiation',
    orderDate: orderData.orderDate || new Date().toISOString().split('T')[0],
    paymentStatus: orderData.paymentStatus || 'pending',
    contractSigned: contractSignedValue,
    // 关联字段：写入 Employees.rowid（如果提供了 assignedSalesmanId/assignedLogisticsId）
    assignedSalesman: orderData.assignedSalesmanId || orderData.assignedSalesman || undefined,
    assignedLogistics: orderData.assignedLogisticsId || orderData.assignedLogistics || undefined,
    containerNumber: orderData.tracking?.containerNumber,
    vesselName: orderData.tracking?.vesselName,
    // ClientDashboard 的 Order.tracking 不含港口字段；AdminDashboard 的订单可直接传对应字段到后端/明道云
    departurePort: (orderData as any).tracking?.departurePort,
    arrivalPort: (orderData as any).tracking?.arrivalPort,
    departureDate: orderData.tracking?.departureDate,
    arrivalDate: orderData.tracking?.arrivalDate,
    currentLocation: orderData.tracking?.currentLocation,
    invoiceFile: orderData.documents?.invoice,
    contractFile: orderData.documents?.contract,
    billOfLadingFile: orderData.documents?.billOfLading,
    inspectionReportFile: orderData.documents?.inspectionReport,
  };
};

/**
 * 将 Nocoly 车辆数据转换为前端 CarListing 格式
 */
export const transformVehicleFromNocoly = (nocolyData: any): CarListing => {
  const parseYear = (raw: any): number => {
    if (raw === undefined || raw === null || raw === '') return 0;
    if (typeof raw === 'number') return raw;
    const s = String(raw).trim();
    if (!s) return 0;
    // 兼容日期字符串：2020-01-01
    const m = s.match(/^(\d{4})/);
    if (m) return Number(m[1]) || 0;
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };

  const getAssetBase = (): string => {
    if (typeof window === 'undefined') return '';
    const base = (window as any).__RUNTIME_NOCOLY__?.apiBaseUrl;
    return typeof base === 'string' ? base.replace(/\/+$/, '') : '';
  };

  const getAuthQuery = (): string => {
    if (typeof window === 'undefined') return '';
    const appKey = (window as any).__RUNTIME_NOCOLY__?.appKey || '';
    const sign = (window as any).__RUNTIME_NOCOLY__?.sign || '';
    const params = new URLSearchParams();
    if (appKey) params.set('appKey', String(appKey));
    if (sign) params.set('sign', String(sign));
    const s = params.toString();
    return s ? `?${s}` : '';
  };

  const buildFileDownloadUrl = (fileId: any): string => {
    const fid = String(fileId || '').trim();
    if (!fid) return '';
    const base = getAssetBase();
    if (!base) return '';
    const auth = getAuthQuery();

    // 私有化常见：/api/v2/open/file/download (GET)
    // 参数名可能是 fileId / fileID（这里优先用 fileId）
    const u = new URL(`${base}/api/v2/open/file/download`, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    u.searchParams.set('fileId', fid);
    // 附加 appKey/sign（若 auth 已带 ?，这里直接 set）
    const appKey = (window as any).__RUNTIME_NOCOLY__?.appKey;
    const sign = (window as any).__RUNTIME_NOCOLY__?.sign;
    if (appKey) u.searchParams.set('appKey', String(appKey));
    if (sign) u.searchParams.set('sign', String(sign));
    return u.toString();
  };

  const resolveAssetUrl = (maybeUrl: any): string => {
    if (!maybeUrl) return '';
    const s = String(maybeUrl).trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    const base = getAssetBase();
    if (!base) return s;
    const path = s.startsWith('/') ? s : `/${s}`;
    // runtime-config.js 在本地是 /nocoly-api（走代理），在线上是 http://host:port
    return `${base}${path}`;
  };

  const extractFirstFileUrl = (raw: any): string => {
    if (!raw) return '';

    // 可能是 JSON 字符串（附件字段常见）
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
        try {
          return extractFirstFileUrl(JSON.parse(trimmed));
        } catch {
          // 不是合法 JSON，当作普通字符串 URL 处理
          return resolveAssetUrl(trimmed);
        }
      }
      return resolveAssetUrl(trimmed);
    }

    // 数组：取第一张
    if (Array.isArray(raw)) {
      if (!raw.length) return '';
      return extractFirstFileUrl(raw[0]);
    }

    // 对象：兼容常见字段名
    if (typeof raw === 'object') {
      const obj: any = raw;
      const u =
        // 明道云/私有化附件常见字段：优先用带 token 的下载/预览链接
        obj.downloadUrl ||
        obj.download_url ||
        obj.downloadURL ||
        obj.downloadurl ||
        obj.previewUrl ||
        obj.preview_url ||
        obj.url ||
        obj.link ||
        obj.path ||
        // 明道云附件常见 full path（通常是可直接访问的完整地址）
        obj.thumbnail_full_path ||
        obj.large_thumbnail_full_path ||
        obj.original_file_full_path ||
        obj.file_full_path ||
        obj.thumbnail_path || // 明道云/私有化附件常见字段
        obj.thumbnailPath ||
        obj.serverName ||
        obj.filePath;
      const resolved = resolveAssetUrl(u);
      if (resolved) return resolved;

      // 只给了 fileId/fileID 的情况：拼下载链接
      const fid = obj.fileId || obj.fileID || obj.fileid || obj.file_id || obj.id;
      const dl = buildFileDownloadUrl(fid);
      if (dl) return dl;
      return '';
    }

    return resolveAssetUrl(raw);
  };

  return {
    id: nocolyData.id || nocolyData._id || '',
    brand: nocolyData.brand || '',
    model: nocolyData.model || '',
    year: parseYear(nocolyData.year),
    price: Number(nocolyData.price) || 0,
    type: (nocolyData.type || 'new') as 'new' | 'used',
    source: (nocolyData.source || 'company') as 'company' | 'client',
    image: extractFirstFileUrl(nocolyData.image),
    mileage: nocolyData.mileage ? Number(nocolyData.mileage) : undefined,
    fuelType: nocolyData.fuelType || '',
    transmission: nocolyData.transmission || '',
    description: nocolyData.description || '',
    seller: nocolyData.seller,
    stock: Number(nocolyData.stock) || 0,
  };
};

/**
 * 将前端车辆数据转换为 Nocoly 格式
 */
export const transformVehicleToNocoly = (vehicleData: Partial<CarListing>): Record<string, any> => {
  return {
    brand: vehicleData.brand || '',
    model: vehicleData.model || '',
    year: vehicleData.year || 0,
    price: vehicleData.price || 0,
    stock: vehicleData.stock || 0,
    type: vehicleData.type || 'new',
    source: vehicleData.source || 'company',
    fuelType: vehicleData.fuelType || '',
    transmission: vehicleData.transmission || '',
    mileage: vehicleData.mileage,
    description: vehicleData.description || '',
    image: vehicleData.image || '',
    seller: vehicleData.seller,
    verified: vehicleData.source === 'client',
  };
};

/**
 * 将 Nocoly 客户数据转换为前端 Customer 格式
 */
export const transformCustomerFromNocoly = (nocolyData: any): Customer => {
  return {
    id: nocolyData.id || nocolyData._id || '',
    name: nocolyData.name || '',
    email: nocolyData.email || '',
    phone: nocolyData.phone || '',
    passportNumber: nocolyData.passportNumber || '',
    nationalId: nocolyData.nationalId || '',
    registeredDate: nocolyData.registeredDate || '',
    totalOrders: Number(nocolyData.totalOrders) || 0,
    assignedTeam: nocolyData.assignedTeam,
  };
};

/**
 * 将 Nocoly 定制请求数据转换为前端 CustomRequest 格式
 */
export const transformCustomRequestFromNocoly = (nocolyData: any): CustomRequest => {
  const parseAssoc = (raw: any): { id: string; name?: string } => {
    if (raw == null) return { id: '' };
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return { id: '' };
      if (s.startsWith('[') || s.startsWith('{')) {
        try {
          return parseAssoc(JSON.parse(s));
        } catch {
          return { id: s };
        }
      }
      return { id: s };
    }
    if (Array.isArray(raw)) {
      return parseAssoc(raw[0]);
    }
    if (typeof raw === 'object') {
      const id = String((raw as any).rowid || (raw as any).rowId || (raw as any).id || (raw as any).sid || (raw as any).sourceValue || '').trim();
      const name = String((raw as any).name || (raw as any).displayName || (raw as any).text || '').trim() || undefined;
      return { id, name };
    }
    return { id: String(raw) };
  };

  const normalizeToDateOnly = (raw: any): string => {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s) return '';
    const m = s.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
    const m2 = s.match(/(\d{4})[\-/](\d{1,2})[\-/](\d{1,2})/);
    if (m2) return `${m2[1]}-${m2[2].padStart(2, '0')}-${m2[3].padStart(2, '0')}`;
    const y = s.match(/^(\d{4})$/);
    if (y) return `${y[1]}-01-01`;
    return s;
  };

  const assoc = parseAssoc(nocolyData.customerName);

  const parseYearForRequest = (raw: any): string => {
    if (raw == null) return '';
    if (typeof raw === 'number') return String(raw);
    const s = String(raw).trim();
    if (!s) return '';
    // YYYY-MM-DD or YYYY/MM/DD or YYYY
    const m = s.match(/^(\d{4})(?:[-\/]\d{1,2}[-\/]\d{1,2})?/);
    if (m) return m[1];
    // If it's a datetime like 2024-01-01T12:00:00
    const m2 = s.match(/^(\d{4})-/);
    if (m2) return m2[1];
    // Fallback: take first 4 digits if present
    const first4 = s.match(/(\d{4})/);
    return first4 ? first4[1] : '';
  };
  return {
    id: nocolyData.id || nocolyData._id || '',
    customerId: nocolyData.customerId || assoc.id || '',
    customerName: assoc.name || assoc.id || '',
    brand: nocolyData.brand || '',
    model: nocolyData.model || '',
    year: parseYearForRequest(nocolyData.year),
    budget: Number(nocolyData.budget) || 0,
    status: (nocolyData.status || 'pending') as 'pending' | 'quoted' | 'accepted' | 'rejected',
    requestDate: normalizeToDateOnly(nocolyData.requestDate || nocolyData.createdDate || nocolyData.requestedDate),
    quotedPrice: nocolyData.quotedPrice ? Number(nocolyData.quotedPrice) : undefined,
  };
};

/**
 * 将前端定制请求数据转换为 Nocoly 格式
 */
export const transformCustomRequestToNocoly = (requestData: {
  customerId: string;
  customerName: string;
  brand: string;
  model: string;
  year: string;
  budget: number;
  maxMileage?: string;
  fuelType?: string;
  transmission?: string;
  condition?: string;
  port?: string;
  additionalRequirements?: string;
}): Record<string, any> => {
  return {
    customerId: requestData.customerId,
    customerName: requestData.customerName,
    brand: requestData.brand,
    model: requestData.model,
    year: requestData.year,
    budget: requestData.budget,
    maxMileage: requestData.maxMileage,
    fuelType: requestData.fuelType,
    transmission: requestData.transmission,
    condition: requestData.condition,
    port: requestData.port,
    additionalRequirements: requestData.additionalRequirements,
    status: 'pending',
    requestDate: new Date().toISOString().split('T')[0],
  };
};

/**
 * 将 Nocoly 出售车辆数据转换为前端 SellListing 格式
 */
export const transformSellListingFromNocoly = (nocolyData: any): SellListing => {
  const parseYear = (raw: any): number => {
    if (raw === undefined || raw === null || raw === '') return 0;
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
    if (typeof raw === 'object') {
      const v = (raw as any).value ?? (raw as any).text ?? (raw as any).name ?? (raw as any).label;
      if (v !== undefined && v !== null && v !== raw) return parseYear(v);
    }
    const s = String(raw).trim();
    if (!s) return 0;
    // 兼容日期字符串：2024-01-01
    const m = s.match(/^(\d{4})/);
    if (m) return Number(m[1]) || 0;
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };

  const parseAssoc = (raw: any): { id: string; name?: string } => {
    if (raw == null) return { id: '' };
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return { id: '' };
      if (s.startsWith('[') || s.startsWith('{')) {
        try {
          return parseAssoc(JSON.parse(s));
        } catch {
          return { id: s };
        }
      }
      // 可能是 rowid 或显示名
      return { id: s };
    }
    if (Array.isArray(raw)) {
      const first = raw[0];
      return parseAssoc(first);
    }
    if (typeof raw === 'object') {
      const id = String((raw as any).rowid || (raw as any).rowId || (raw as any).id || (raw as any).sid || (raw as any).sourceValue || '').trim();
      const name = String((raw as any).name || (raw as any).displayName || (raw as any).text || '').trim() || undefined;
      return { id, name };
    }
    return { id: String(raw) };
  };

  const getAssetBase = (): string => {
    if (typeof window === 'undefined') return '';
    const base = (window as any).__RUNTIME_NOCOLY__?.apiBaseUrl;
    return typeof base === 'string' ? base.replace(/\/+$/, '') : '';
  };

  const getAuthQuery = (): string => {
    if (typeof window === 'undefined') return '';
    const appKey = (window as any).__RUNTIME_NOCOLY__?.appKey || '';
    const sign = (window as any).__RUNTIME_NOCOLY__?.sign || '';
    const params = new URLSearchParams();
    if (appKey) params.set('appKey', appKey);
    if (sign) params.set('sign', sign);
    const q = params.toString();
    return q ? `?${q}` : '';
  };

  const normalizeUrl = (u?: string): string => {
    if (!u) return '';
    const s = String(u).trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    const base = getAssetBase();
    if (!base) return s;
    if (s.startsWith('/')) return `${base}${s}`;
    return `${base}/${s}`;
  };

  const parseAttachmentUrls = (raw: any): string[] => {
    if (!raw) return [];
    let parsed: any = raw;
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return [];
      if (s.startsWith('[') || s.startsWith('{')) {
        try {
          parsed = JSON.parse(s);
        } catch {
          parsed = raw;
        }
      }
    }
    const items = Array.isArray(parsed) ? parsed : typeof parsed === 'object' && parsed ? [parsed] : [];
    const auth = getAuthQuery();
    return items
      .map((obj: any) => {
        const url =
          obj?.downloadUrl ||
          obj?.previewUrl ||
          obj?.url ||
          obj?.thumbnail_full_path ||
          obj?.original_file_full_path ||
          obj?.thumbnail_path ||
          obj?.path ||
          obj?.link;
        if (url) return normalizeUrl(url);
        const fileId = obj?.fileId || obj?.file_id;
        if (fileId) {
          const base = getAssetBase();
          if (!base) return '';
          return `${base}/file/download?fileId=${encodeURIComponent(String(fileId))}${auth ? `&${auth.slice(1)}` : ''}`;
        }
        return '';
      })
      .filter(Boolean);
  };

  const originalOrder = parseAssoc(nocolyData.originalOrderId);
  const photos = parseAttachmentUrls(nocolyData.photos);

  return {
    id: nocolyData.id || nocolyData._id || '',
    // 原始订单：关联字段经常返回对象/数组/JSON字符串，这里统一抽取 rowid 与展示名
    originalOrderId: originalOrder.id || '',
    originalOrderNumber: originalOrder.name,
    carBrand: nocolyData.carBrand || '',
    carModel: nocolyData.carModel || '',
    year: parseYear(nocolyData.year),
    askingPrice: Number(nocolyData.askingPrice) || 0,
    mileage: Number(nocolyData.mileage) || 0,
    condition: nocolyData.condition || '',
    description: nocolyData.description || '',
    status: (nocolyData.status || 'pending') as SellListing['status'],
    submittedDate: nocolyData.submittedDate || '',
    feedback: nocolyData.feedback,
    // 这里存图片 URL（用于前端展示）
    photos,
  };
};

/**
 * 将前端出售车辆数据转换为 Nocoly 格式
 */
export const transformSellListingToNocoly = (listingData: {
  customerId: string;
  customerName: string;
  originalOrderId: string;
  carBrand: string;
  carModel: string;
  year: number;
  askingPrice: number;
  mileage: number;
  condition: string;
  description: string;
  fuelType?: string;
  transmission?: string;
  photos?: string[];
}): Record<string, any> => {
  return {
    customerId: listingData.customerId,
    customerName: listingData.customerName,
    originalOrderId: listingData.originalOrderId,
    carBrand: listingData.carBrand,
    carModel: listingData.carModel,
    year: listingData.year,
    askingPrice: listingData.askingPrice,
    mileage: listingData.mileage,
    condition: listingData.condition,
    description: listingData.description,
    fuelType: listingData.fuelType,
    transmission: listingData.transmission,
    status: 'pending',
    submittedDate: new Date().toISOString().split('T')[0],
    photos: listingData.photos || [],
  };
};

/**
 * 将 Nocoly 支持工单数据转换为前端 SupportTicket 格式
 * 说明：关联字段保留原值（string/object/array），页面过滤时用 extractAssocIds 兼容解析即可
 */
export const transformSupportTicketFromNocoly = (nocolyData: any): {
  id: string;
  ticketNumber?: string;
  customerName?: any;
  orderId?: any;
  issueType: string;
  status: string;
  message: string;
  createdDate?: string;
  updatedDate?: string;
} => {
  return {
    id: nocolyData.id || nocolyData._id || '',
    ticketNumber: nocolyData.ticketNumber,
    customerName: nocolyData.customerName,
    orderId: nocolyData.orderId,
    issueType: nocolyData.issueType || '',
    status: nocolyData.status || 'open',
    message: nocolyData.message || '',
    createdDate: nocolyData.createdDate,
    updatedDate: nocolyData.updatedDate,
  };
};

/**
 * 将前端支持工单数据转换为 Nocoly 格式
 */
export const transformSupportTicketToNocoly = (ticketData: {
  customerName: string; // Customers.rowid
  orderId?: string; // Orders.rowid
  issueType: string;
  message: string;
  status?: string;
  createdDate?: string;
  updatedDate?: string;
}): Record<string, any> => {
  const today = new Date().toISOString().split('T')[0];
  return {
    customerName: ticketData.customerName,
    orderId: ticketData.orderId || undefined,
    issueType: ticketData.issueType,
    status: ticketData.status || 'open',
    message: ticketData.message,
    createdDate: ticketData.createdDate || today,
    updatedDate: ticketData.updatedDate || today,
  };
};

/**
 * 将 Nocoly 员工数据转换为前端 Employee 格式
 */
export const transformEmployeeFromNocoly = (nocolyData: any): {
  id: string;
  employeeName: string;
  employeeId?: string;
  department: string;
  email: string;
  phone: string;
  status: string;
  hireDate: string;
  createdDate: string;
  position?: string;
  baseSalary?: number;
  commissionRate?: number;
} => {
  const parseAssoc = (raw: any): { id: string; name?: string } => {
    if (raw == null) return { id: '' };
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return { id: '' };
      if (s.startsWith('[') || s.startsWith('{')) {
        try {
          return parseAssoc(JSON.parse(s));
        } catch {
          return { id: s };
        }
      }
      return { id: s };
    }
    if (Array.isArray(raw)) {
      return parseAssoc(raw[0]);
    }
    if (typeof raw === 'object') {
      const id = String((raw as any).rowid || (raw as any).rowId || (raw as any).id || (raw as any).sid || (raw as any).sourceValue || '').trim();
      const name = String((raw as any).name || (raw as any).displayName || (raw as any).text || '').trim() || undefined;
      return { id, name };
    }
    return { id: String(raw) };
  };

  const normalizeToDateOnly = (raw: any): string => {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s) return '';
    // 如果已经是 YYYY-MM-DD 格式，直接返回
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    // 尝试从日期时间字符串中提取日期部分
    const dateMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) return dateMatch[1];
    return s;
  };

  return {
    id: nocolyData.id || nocolyData._id || '',
    employeeName: nocolyData.employeeName || '',
    employeeId: nocolyData.employeeId || '',
    department: nocolyData.department || '',
    email: nocolyData.email || '',
    phone: nocolyData.phone || '',
    status: nocolyData.status || 'active',
    hireDate: normalizeToDateOnly(nocolyData.hireDate),
    createdDate: normalizeToDateOnly(nocolyData.createdDate),
    position: nocolyData.position,
    baseSalary: nocolyData.baseSalary ? Number(nocolyData.baseSalary) : undefined,
    commissionRate: nocolyData.commissionRate ? Number(nocolyData.commissionRate) : undefined,
  };
};

/**
 * 将前端员工数据转换为 Nocoly 格式
 */
export const transformEmployeeToNocoly = (employeeData: {
  employeeName: string;
  department: string;
  email: string;
  phone: string;
  status?: string;
  hireDate?: string;
  position?: string;
  baseSalary?: number;
  commissionRate?: number;
}): Record<string, any> => {
  return {
    employeeName: employeeData.employeeName,
    department: employeeData.department,
    email: employeeData.email,
    phone: employeeData.phone,
    status: employeeData.status || 'active',
    hireDate: employeeData.hireDate || new Date().toISOString().split('T')[0],
    position: employeeData.position,
    baseSalary: employeeData.baseSalary,
    commissionRate: employeeData.commissionRate,
  };
};

/**
 * 将 Nocoly 奖金数据转换为前端 BonusEntry 格式
 */
export const transformBonusFromNocoly = (nocolyData: any): {
  id: string;
  orderId: string;
  employeeId: string;
  employeeName: string;
  department: string;
  bonusType: 'fixed' | 'percentage';
  bonusAmount: number;
  status: 'pending' | 'approved' | 'paid';
  month: string;
} => {
  const parseAssoc = (raw: any): { id: string; name?: string } => {
    if (raw == null) return { id: '' };
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return { id: '' };
      // 兼容逗号分隔的多个 rowId：rowid1,rowid2（取第一个）
      if (s.includes(',') && !s.startsWith('[') && !s.startsWith('{')) {
        return { id: s.split(',')[0].trim() };
      }
      if (s.startsWith('[') || s.startsWith('{')) {
        try {
          return parseAssoc(JSON.parse(s));
        } catch {
          return { id: s };
        }
      }
      return { id: s };
    }
    if (Array.isArray(raw)) {
      return parseAssoc(raw[0]);
    }
    if (typeof raw === 'object') {
      const id = String((raw as any).rowid || (raw as any).rowId || (raw as any).id || (raw as any).sid || (raw as any).sourceValue || '').trim();
      const name = String((raw as any).name || (raw as any).displayName || (raw as any).text || '').trim() || undefined;
      return { id, name };
    }
    return { id: String(raw) };
  };

  const orderAssoc = parseAssoc(nocolyData.orderId);
  const employeeAssoc = parseAssoc(nocolyData.employeeId);

  // 从日期字段提取 YYYY-MM 格式
  const parseMonth = (raw: any): string => {
    if (!raw) return new Date().toISOString().slice(0, 7);
    const s = String(raw).trim();
    if (!s) return new Date().toISOString().slice(0, 7);
    // 如果已经是 YYYY-MM 格式，直接返回
    if (/^\d{4}-\d{2}$/.test(s)) return s;
    // 从 YYYY-MM-DD 提取前 7 位
    const match = s.match(/^(\d{4}-\d{2})/);
    if (match) return match[1];
    return new Date().toISOString().slice(0, 7);
  };

  return {
    id: nocolyData.id || nocolyData._id || '',
    orderId: orderAssoc.id || '',
    employeeId: employeeAssoc.id || '',
    employeeName: employeeAssoc.name || employeeAssoc.id || 'Unknown',
    department: nocolyData.department || '',
    bonusType: (nocolyData.bonusType || 'fixed') as 'fixed' | 'percentage',
    bonusAmount: Number(nocolyData.bonusAmount) || 0,
    status: (nocolyData.status || 'pending') as 'pending' | 'approved' | 'paid',
    month: parseMonth(nocolyData.month),
  };
};

/**
 * 将前端奖金数据转换为 Nocoly 格式
 */
export const transformBonusToNocoly = (bonusData: {
  orderId: string; // Orders.rowid
  employeeId: string; // Employees.rowid
  department: string;
  bonusType: 'fixed' | 'percentage';
  bonusAmount: number;
  status?: 'pending' | 'approved' | 'paid';
  month?: string; // YYYY-MM 格式
}): Record<string, any> => {
  const today = new Date().toISOString().split('T')[0];
  const month = bonusData.month || new Date().toISOString().slice(0, 7);
  // 如果 month 是 YYYY-MM 格式，转换为日期（取该月第一天）
  const monthDate = month.length === 7 ? `${month}-01` : month;

  return {
    orderId: bonusData.orderId,
    employeeId: bonusData.employeeId,
    department: bonusData.department,
    bonusType: bonusData.bonusType,
    bonusAmount: bonusData.bonusAmount,
    status: bonusData.status || 'pending',
    month: monthDate,
    createdDate: today,
    updatedDate: today,
  };
};

// -----------------------------------------------------------------------------
// 兼容导出（历史命名 Mingdao），后续可逐步移除
// -----------------------------------------------------------------------------
export const transformUserFromMingdao = transformUserFromNocoly;
export const transformUserToMingdao = transformUserToNocoly;
export const transformOrderFromMingdao = transformOrderFromNocoly;
export const transformOrderToMingdao = transformOrderToNocoly;
export const transformVehicleFromMingdao = transformVehicleFromNocoly;
export const transformVehicleToMingdao = transformVehicleToNocoly;
export const transformCustomerFromMingdao = transformCustomerFromNocoly;
export const transformCustomRequestFromMingdao = transformCustomRequestFromNocoly;
export const transformCustomRequestToMingdao = transformCustomRequestToNocoly;
export const transformSellListingFromMingdao = transformSellListingFromNocoly;
export const transformSellListingToMingdao = transformSellListingToNocoly;

