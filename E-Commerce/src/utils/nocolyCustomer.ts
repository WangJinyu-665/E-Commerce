import { customerService } from '../services/nocoly.service';
import { getControlIdMap } from '../config/nocolyControlMap';

export type CustomerProfile = {
  id: string; // Customers.rowid
  name: string;
  email?: string;
};

function extractAssocIds(v: any): string[] {
  if (!v) return [];
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(extractAssocIds);
  if (typeof v === 'object') {
    const rid = v.rowid || v.rowId || v.id || (v as any).sid || (v as any).sourceValue;
    if (typeof rid === 'string') return [rid];
    if (Array.isArray((v as any).rowIds)) return (v as any).rowIds.filter((x: any) => typeof x === 'string');
  }
  return [];
}

/**
 * 通过 Users.rowid 找到 Customers 记录，并返回 Customers.rowid + name（用于订单 CustomerName 文本字段）。
 * - 优先按 Customers.customerId(关联) 匹配 Users.rowid
 * - 兜底按 email/name 匹配（用于你手工维护 Customers 但未正确关联的情况）
 */
export async function getCustomerProfileByUserRowId(
  userRowId: string,
  opts?: { email?: string; name?: string }
): Promise<CustomerProfile | null> {
  if (!userRowId) return null;

  const customerIdControlId = getControlIdMap('customers')?.customerId;
  const normalizedEmail = (opts?.email || '').trim().toLowerCase();
  const normalizedName = (opts?.name || '').trim().toLowerCase();

  const pageSize = 200;
  let emailFallback: any | null = null;
  let nameFallback: any | null = null;

  for (let pageIndex = 1; pageIndex <= 500; pageIndex++) {
    const res = await customerService.getCustomers(undefined, pageIndex, pageSize);
    const rows = Array.isArray(res.data) ? res.data : [];
    if (rows.length === 0) break;

    const hit = rows.find((r: any) => {
      const raw = r.customerId ?? (customerIdControlId ? r[customerIdControlId] : undefined);
      return extractAssocIds(raw).includes(userRowId);
    });
    if (hit?.id) {
      return { id: hit.id, name: String(hit.name || '').trim() || String(opts?.name || '').trim(), email: hit.email };
    }

    if (!emailFallback && normalizedEmail) {
      const m = rows.find((r: any) => String(r.email || '').trim().toLowerCase() === normalizedEmail);
      if (m?.id) emailFallback = m;
    }
    if (!nameFallback && normalizedName) {
      const m = rows.find((r: any) => String(r.name || '').trim().toLowerCase() === normalizedName);
      if (m?.id) nameFallback = m;
    }
  }

  const f = emailFallback || nameFallback;
  if (f?.id) return { id: f.id, name: String(f.name || '').trim() || String(opts?.name || '').trim(), email: f.email };
  return null;
}

/**
 * 通过 Users 表的 rowid，找到 Customers 表中对应记录的 rowid。
 *
 * 你的表设计：Customers.CustomerId 关联 Users.rowid。
 * 因此筛选 customers 时应传 { customerId: userRowId }，然后取返回第一条的 id（rowid）。
 */
export async function getCustomerRowIdByUserRowId(
  userRowId: string,
  opts?: { email?: string; name?: string }
): Promise<string | null> {
  const profile = await getCustomerProfileByUserRowId(userRowId, opts);
  return profile?.id || null;
}



