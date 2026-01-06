import { useState, useEffect } from 'react';
import { User } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Alert, AlertDescription } from './ui/alert';
import { Users, ShoppingCart, Car, DollarSign, FileText, CheckCircle, XCircle, Award, TrendingUp, Package, Ship, Upload, Pencil, Trash2 } from 'lucide-react';
import { customerService, orderService, vehicleService, customRequestService, sellListingService, bonusService } from '../services/nocoly.service';
import {
  transformCustomerFromNocoly,
  transformOrderFromNocoly,
  transformVehicleFromNocoly,
  transformCustomRequestFromNocoly,
  transformSellListingFromNocoly,
  transformOrderToNocoly,
  transformVehicleToNocoly,
  transformCustomRequestToNocoly,
  transformBonusFromNocoly,
  transformBonusToNocoly,
} from '../utils/dataTransform';

interface AdminDashboardProps {
  user: User;
  language: 'en' | 'fr' | 'ar';
}

type OrderStatus = 'at_the_supplier' | 'chinese_port' | 'in_transit' | 'algerian_port' | 'custom_clearance' | 'arrived_to_algerian_port';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  registeredDate: string;
  totalOrders: number;
}

export interface AdminOrder {
  id: string;
  customerId: string;
  customerName: string;
  carBrand: string;
  carModel: string;
  carYear: number;
  orderType: 'existing' | 'custom';
  price: number;
  ServicesGalore: number;
  totalPrice: number;
  status: OrderStatus;
  orderDate: string;
  paymentStatus?: 'pending' | 'paid' | 'refunded';
  assignedTeam?: string;
  // 关联字段：assignedSalesman 和 assignedLogistics（关联 Employees 表）
  assignedSalesman?: string; // 员工姓名（用于显示）
  assignedSalesmanId?: string; // 员工 rowid（用于关联）
  assignedLogistics?: string; // 物流员工姓名（用于显示）
  assignedLogisticsId?: string; // 物流员工 rowid（用于关联）
  tracking?: {
    containerNumber?: string;
    vesselName?: string;
    departureDate?: string;
    arrivalDate?: string;
    currentLocation?: string;
  };
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  stock: number;
  type: 'new' | 'used';
  fuelType: string;
  transmission: string;
}

export interface CustomRequest {
  id: string;
  customerId: string;
  customerName: string;
  brand: string;
  model: string;
  year: string;
  budget: number;
  status: 'pending' | 'quoted' | 'accepted' | 'rejected';
  requestDate: string;
  quotedPrice?: number;
}

export interface SellSubmission {
  id: string;
  customerId: string;
  customerName: string;
  originalOrderId: string;
  carBrand: string;
  carModel: string;
  year: number;
  askingPrice: number;
  mileage: number;
  condition: string;
  status: 'pending' | 'At the Supplier' | 'Chinise port' | 'Intransit' | 'Algerian Port' | 'Costom clearance' | 'At the Client place';
  submittedDate: string;
}

export interface BonusEntry {
  id: string;
  orderId: string;
  employeeId: string;
  employeeName: string;
  department: string;
  bonusType: 'fixed' | 'percentage';
  bonusAmount: number;
  status: 'pending' | 'approved' | 'paid';
  month: string;
  notes?: string;
}

// 所有数据将从 Nocoly OpenAPI 获取
const mockCustomers: Customer[] = [];
const mockOrders: AdminOrder[] = [];
const mockVehicles: Vehicle[] = [];
const mockCustomRequests: CustomRequest[] = [];
const mockSellSubmissions: SellSubmission[] = [];
const mockBonuses: BonusEntry[] = [];

export function AdminDashboard({ user, language }: AdminDashboardProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [sellSubmissions, setSellSubmissions] = useState<SellSubmission[]>([]);
  const [bonuses, setBonuses] = useState<BonusEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const formatYear = (value: unknown) => {
    if (value === null || value === undefined) return '';
    const s = String(value);
    const m = s.match(/\d{4}/);
    return m ? m[0] : s;
  };

  // 从 Nocoly 订单数据中提取客户信息
  const parseCustomerFromOrder = (nocolyOrderData: any): { customerId: string; customerName: string } => {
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

    // 优先从 customerId 字段提取
    const customerIdAssoc = parseAssoc(nocolyOrderData.customerId);
    // 如果 customerId 没有 name，尝试从 customerName 字段提取
    const customerNameAssoc = parseAssoc(nocolyOrderData.customerName);
    
    return {
      customerId: customerIdAssoc.id || customerNameAssoc.id || '',
      customerName: customerIdAssoc.name || customerNameAssoc.name || customerNameAssoc.id || customerIdAssoc.id || '',
    };
  };

  // 将 Order 转换为 AdminOrder（添加 customerId 和 customerName）
  const transformToAdminOrder = (order: any, nocolyOrderData: any): AdminOrder => {
    const customerInfo = parseCustomerFromOrder(nocolyOrderData);
    return {
      ...order,
      customerId: customerInfo.customerId,
      customerName: customerInfo.customerName,
    };
  };

  // 从 Nocoly OpenAPI 加载所有数据
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');
        const [customersRes, ordersRes, vehiclesRes, requestsRes, submissionsRes, bonusesRes] = await Promise.all([
          customerService.getCustomers(),
          orderService.getOrders(),
          vehicleService.getVehicles(),
          customRequestService.getCustomRequests(),
          sellListingService.getSellListings(),
          bonusService.getBonuses(),
        ]);
        
        if (customersRes.data && Array.isArray(customersRes.data)) {
          const transformedCustomers = customersRes.data.map((item: any) => transformCustomerFromNocoly(item));
          setCustomers(transformedCustomers);
        } else {
          setCustomers([]);
        }

        if (ordersRes.data && Array.isArray(ordersRes.data)) {
          // 先转换为 Order，然后转换为 AdminOrder（添加客户信息）
          const transformedOrders = ordersRes.data.map((item: any) => {
            const order = transformOrderFromNocoly(item);
            return transformToAdminOrder(order, item);
          });
          setOrders(transformedOrders);

          // 根据订单数据计算每个客户的订单数
          if (customersRes.data && Array.isArray(customersRes.data)) {
            const customerOrderCounts = new Map<string, number>();
            transformedOrders.forEach((order) => {
              if (order.customerId) {
                const count = customerOrderCounts.get(order.customerId) || 0;
                customerOrderCounts.set(order.customerId, count + 1);
              }
            });

            // 更新客户的订单数
            const updatedCustomers = customersRes.data.map((item: any) => {
              const customer = transformCustomerFromNocoly(item);
              const orderCount = customerOrderCounts.get(customer.id) || 0;
              return {
                ...customer,
                totalOrders: orderCount,
              };
            });
            setCustomers(updatedCustomers);
          }
        } else {
          setOrders([]);
        }

        if (vehiclesRes.data && Array.isArray(vehiclesRes.data)) {
          const transformedVehicles = vehiclesRes.data.map((item: any) => transformVehicleFromNocoly(item));
          setVehicles(transformedVehicles);
        } else {
          setVehicles([]);
        }

        if (requestsRes.data && Array.isArray(requestsRes.data)) {
          const transformedRequests = requestsRes.data.map((item: any) => transformCustomRequestFromNocoly(item));
          setCustomRequests(transformedRequests);
        } else {
          setCustomRequests([]);
        }

        if (submissionsRes.data && Array.isArray(submissionsRes.data)) {
          const transformedSubmissions = submissionsRes.data.map((item: any) => {
            const listing = transformSellListingFromNocoly(item);
            // 将 SellListing 转换为 SellSubmission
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
            const customerAssoc = parseAssoc(item.customerName);
            return {
              id: listing.id,
              customerId: customerAssoc.id || '',
              customerName: customerAssoc.name || customerAssoc.id || '',
              originalOrderId: listing.originalOrderId,
              carBrand: listing.carBrand,
              carModel: listing.carModel,
              year: listing.year,
              askingPrice: listing.askingPrice,
              mileage: listing.mileage,
              condition: listing.condition,
              status: listing.status,
              submittedDate: listing.submittedDate || '',
            } as SellSubmission;
          });
          setSellSubmissions(transformedSubmissions);
        } else {
          setSellSubmissions([]);
        }

        if (bonusesRes.data && Array.isArray(bonusesRes.data)) {
          console.log('[Bonuses] Raw data from Nocoly:', bonusesRes.data);
          const transformedBonuses = bonusesRes.data.map((item: any) => transformBonusFromNocoly(item));
          console.log('[Bonuses] Transformed bonuses:', transformedBonuses);
          setBonuses(transformedBonuses);
        } else {
          console.log('[Bonuses] No data or not array:', bonusesRes);
          setBonuses([]);
        }

        // 检查并自动生成缺失的奖金（针对在 Nocoly 系统中直接修改订单状态的情况）
        if (ordersRes.data && Array.isArray(ordersRes.data)) {
          const transformedOrders = ordersRes.data.map((item: any) => transformOrderFromNocoly(item));
          const transformedBonuses = bonusesRes.data && Array.isArray(bonusesRes.data)
            ? bonusesRes.data.map((item: any) => transformBonusFromNocoly(item))
            : [];
          
          console.log('[Bonuses] Checking orders for bonus generation...');
          console.log('[Bonuses] Orders with arrived_to_algerian_port status:', transformedOrders.filter(o => o.status === 'arrived_to_algerian_port'));
          
          // 找出需要生成奖金的订单（状态是 arrived_to_algerian_port，且有关联员工）
          const ordersNeedingBonuses = transformedOrders.filter(order => {
            const shouldHaveBonus = order.status === 'arrived_to_algerian_port' &&
              (order.assignedSalesmanId || order.assignedSalesman || order.assignedLogisticsId || order.assignedLogistics);
            
            if (!shouldHaveBonus) return false;
            
            // 调试：打印订单的员工关联信息
            if (order.status === 'arrived_to_algerian_port') {
              console.log(`[Bonuses] Order ${order.id} (${order.status}):`, {
                assignedSalesmanId: order.assignedSalesmanId,
                assignedSalesman: order.assignedSalesman,
                assignedLogisticsId: order.assignedLogisticsId,
                assignedLogistics: order.assignedLogistics,
              });
            }
            
            // 检查是否已经有对应的奖金记录
            const hasSalesBonus = order.assignedSalesmanId || order.assignedSalesman
              ? transformedBonuses.some(b => b.orderId === order.id && b.department === 'Sales')
              : true;
            const hasLogisticsBonus = order.assignedLogisticsId || order.assignedLogistics
              ? transformedBonuses.some(b => b.orderId === order.id && b.department === 'Logistics')
              : true;
            
            return !hasSalesBonus || !hasLogisticsBonus;
          });

          console.log('[Bonuses] Orders needing bonuses:', ordersNeedingBonuses.length);
          
          // 为缺失的订单生成奖金
          if (ordersNeedingBonuses.length > 0) {
            console.log('[Bonuses] Generating bonuses for orders:', ordersNeedingBonuses.map(o => ({ id: o.id, status: o.status, salesman: o.assignedSalesmanId || o.assignedSalesman, logistics: o.assignedLogisticsId || o.assignedLogistics })));
            const newBonuses: BonusEntry[] = [];
            for (const order of ordersNeedingBonuses) {
              try {
                // 生成销售奖金
                if ((order.assignedSalesmanId || order.assignedSalesman) && 
                    !transformedBonuses.some(b => b.orderId === order.id && b.department === 'Sales')) {
                  // 确保使用 Employees.rowid（assignedSalesmanId）
                  const employeeId = order.assignedSalesmanId || '';
                  if (!employeeId) {
                    console.warn(`[Bonuses] Order ${order.id} has assignedSalesman but no assignedSalesmanId (Employees.rowid). Cannot create bonus.`);
                    continue;
                  }
                  
                  console.log(`[Bonuses] Creating sales bonus for order ${order.id} with employeeId: ${employeeId}`);
                  const salesBonusData = transformBonusToNocoly({
                    orderId: order.id,
                    employeeId: employeeId, // 使用 Employees.rowid
                    department: 'Sales',
                    bonusType: 'percentage',
                    bonusAmount: Math.floor(order.totalPrice * 0.015),
                    status: 'pending',
                    month: new Date().toISOString().slice(0, 7),
                  });
                  
                  try {
                    const bonusRes = await bonusService.createBonus(salesBonusData);
                    if (bonusRes.data) {
                      const transformedBonus = transformBonusFromNocoly(bonusRes.data);
                      newBonuses.push(transformedBonus);
                      console.log('[Bonuses] Created sales bonus:', transformedBonus);
                    } else {
                      console.warn('[Bonuses] Failed to create sales bonus, response:', bonusRes);
                    }
                  } catch (err: any) {
                    console.error('[Bonuses] Error creating sales bonus:', err);
                  }
                }
                
                // 生成物流奖金
                if ((order.assignedLogisticsId || order.assignedLogistics) && 
                    !transformedBonuses.some(b => b.orderId === order.id && b.department === 'Logistics')) {
                  // 确保使用 Employees.rowid（assignedLogisticsId）
                  const employeeId = order.assignedLogisticsId || '';
                  if (!employeeId) {
                    console.warn(`[Bonuses] Order ${order.id} has assignedLogistics but no assignedLogisticsId (Employees.rowid). Cannot create bonus.`);
                    continue;
                  }
                  
                  console.log(`[Bonuses] Creating logistics bonus for order ${order.id} with employeeId: ${employeeId}`);
                  const logisticsBonusData = transformBonusToNocoly({
                    orderId: order.id,
                    employeeId: employeeId, // 使用 Employees.rowid
                    department: 'Logistics',
                    bonusType: 'fixed',
                    bonusAmount: 30000,
                    status: 'pending',
                    month: new Date().toISOString().slice(0, 7),
                  });
                  
                  // 即使没有 employeeId，也尝试创建（Nocoly 可能会自动处理）
                  const bonusRes = await bonusService.createBonus(logisticsBonusData);
                  if (bonusRes.data) {
                    const transformedBonus = transformBonusFromNocoly(bonusRes.data);
                    newBonuses.push(transformedBonus);
                    console.log('[Bonuses] Created logistics bonus:', transformedBonus);
                  } else {
                    console.warn('[Bonuses] Failed to create logistics bonus, response:', bonusRes);
                  }
                }
              } catch (error: any) {
                console.error(`为订单 ${order.id} 生成奖金失败:`, error);
              }
            }
            
            if (newBonuses.length > 0) {
              // 重新拉取奖金数据
              const updatedBonusesRes = await bonusService.getBonuses();
              if (updatedBonusesRes.data && Array.isArray(updatedBonusesRes.data)) {
                const updatedBonuses = updatedBonusesRes.data.map((item: any) => transformBonusFromNocoly(item));
                setBonuses(updatedBonuses);
              }
            }
          }
        }
      } catch (error: any) {
        console.error('加载数据失败:', error);
        setError(error.message || '加载数据失败');
        setCustomers([]);
        setOrders([]);
        setVehicles([]);
        setCustomRequests([]);
        setSellSubmissions([]);
        setBonuses([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
    
    // 设置定时刷新：每30秒自动刷新一次数据
    const intervalId = setInterval(() => {
      loadData();
    }, 30000); // 30秒
    
    // 清理定时器
    return () => {
      clearInterval(intervalId);
    };
  }, [user.id]);
  
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null);
  const [quotationData, setQuotationData] = useState({ price: '', servicesGalore: '', notes: '' });
  const [trackingDialogOpen, setTrackingDialogOpen] = useState(false);
  const [trackingData, setTrackingData] = useState({
    containerNumber: '',
    vesselName: '',
    departureDate: '',
    arrivalDate: '',
    currentLocation: '',
  });
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [vehicleFormData, setVehicleFormData] = useState({
    brand: '',
    model: '',
    year: '',
    price: '',
    stock: '',
    type: 'new' as 'new' | 'used',
    fuelType: '',
    transmission: '',
  });

  const canAccessTab = (tab: string) => {
    if (user.role === 'admin') return true;
    if (user.role === 'sales' && ['customers', 'orders', 'quotes', 'submissions'].includes(tab)) return true;
    if (user.role === 'finance' && ['orders', 'bonuses'].includes(tab)) return true;
    if (user.role === 'logistics' && ['orders', 'procurement'].includes(tab)) return true;
    return false;
  };

  const handleOrderStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const oldStatus = order.status;

    // 将前端状态值转换为 Nocoly 格式
    const statusMapToNocoly: Record<OrderStatus, string> = {
      'at_the_supplier': 'At the Supplier',
      'chinese_port': 'Chinise port',
      'in_transit': 'Intransit',
      'algerian_port': 'Algerian Port',
      'custom_clearance': 'Costom clearance',
      'arrived_to_algerian_port': 'Arrived To Algerien Port',
    };
    const nocolyStatus = statusMapToNocoly[newStatus] || newStatus;

    try {
      // 先同步到 Nocoly（只更新状态字段）
      await orderService.updateOrder(orderId, {
        status: nocolyStatus,
      });
      
      // 更新成功后再更新前端状态
      setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      
      console.log(`订单状态已同步到Nocoly: ${orderId} - ${oldStatus} -> ${newStatus}`);
    } catch (error: any) {
      console.error('更新订单状态失败:', error);
      alert(`Failed to update order status: ${error.message || 'Unknown error'}`);
      // 如果更新失败，不更新前端状态，保持原状态
      return;
    }
    
    // Auto-generate bonus when order reaches "Arrived To Algerian Port" status
    if (newStatus === 'arrived_to_algerian_port' && oldStatus !== newStatus) {
      try {
        // 检查是否已经为该订单生成过奖金（防止重复生成）
        const existingBonuses = bonuses.filter(b => b.orderId === order.id);
        if (existingBonuses.length > 0) {
          console.log(`[Bonuses] Order ${order.id} already has ${existingBonuses.length} bonus(es), skipping generation.`);
          return;
        }
        
        const newBonuses: BonusEntry[] = [];
        
        // 生成销售奖金（如果有关联的销售员工，且该订单还没有销售奖金）
        if ((order.assignedSalesmanId || order.assignedSalesman) && 
            !bonuses.some(b => b.orderId === order.id && b.department === 'Sales')) {
          const salesBonusData = transformBonusToNocoly({
            orderId: order.id,
            employeeId: order.assignedSalesmanId || '', // 如果没有 ID，需要先查找员工表
            department: 'Sales',
            bonusType: 'percentage',
            bonusAmount: Math.floor(order.totalPrice * 0.015), // 1.5% of total
            status: 'pending',
            month: new Date().toISOString().slice(0, 7),
          });
          
          // 如果有关联的员工 ID，直接创建奖金
          // 即使没有 employeeId，也尝试创建（Nocoly 可能会自动处理）
          try {
            const bonusRes = await bonusService.createBonus(salesBonusData);
            if (bonusRes.data) {
              const transformedBonus = transformBonusFromNocoly(bonusRes.data);
              newBonuses.push(transformedBonus);
              console.log('[Bonuses] Created sales bonus:', transformedBonus);
            } else {
              console.warn('[Bonuses] Failed to create sales bonus, response:', bonusRes);
            }
          } catch (err: any) {
            console.error('[Bonuses] Error creating sales bonus:', err);
          }
        }
        
        // 生成物流奖金（如果有关联的物流员工，且该订单还没有物流奖金）
        if ((order.assignedLogisticsId || order.assignedLogistics) && 
            !bonuses.some(b => b.orderId === order.id && b.department === 'Logistics')) {
          const logisticsBonusData = transformBonusToNocoly({
            orderId: order.id,
            employeeId: order.assignedLogisticsId || '',
            department: 'Logistics',
            bonusType: 'fixed',
            bonusAmount: 30000,
            status: 'pending',
            month: new Date().toISOString().slice(0, 7),
          });
          
          try {
            const bonusRes = await bonusService.createBonus(logisticsBonusData);
            if (bonusRes.data) {
              const transformedBonus = transformBonusFromNocoly(bonusRes.data);
              newBonuses.push(transformedBonus);
              console.log('[Bonuses] Created logistics bonus:', transformedBonus);
            } else {
              console.warn('[Bonuses] Failed to create logistics bonus, response:', bonusRes);
            }
          } catch (err: any) {
            console.error('[Bonuses] Error creating logistics bonus:', err);
          }
        }
        
        if (newBonuses.length > 0) {
          setBonuses([...bonuses, ...newBonuses]);
          alert(`Order status updated and bonuses generated for team members!`);
        }
      } catch (error: any) {
        console.error('生成奖金失败:', error);
        alert(`Failed to generate bonuses: ${error.message || 'Unknown error'}`);
      }
    }
    
    // Mock: Send notification to customer
    console.log(`Email notification sent to customer for order ${orderId} - new status: ${newStatus}`);
  };

  const handleGenerateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    
    try {
      const price = parseInt(quotationData.price) || 0;
      const servicesGalore = parseInt(quotationData.servicesGalore) || 0;
      const totalPrice = price + servicesGalore;
      const quotedDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const today = new Date().toISOString().split('T')[0];
      
      // 更新 Nocoly CustomRequests 表
      await customRequestService.updateCustomRequest(selectedRequest.id, {
        status: 'quoted',
        quotedPrice: totalPrice,
        quotedDate: quotedDate,
        notes: quotationData.notes || '',
      });
      
      // 将报价转化为订单
      const carYearValue = selectedRequest.year ? `${selectedRequest.year}-01-01` : today;
      
      const orderData = {
        customerId: selectedRequest.customerId,
        customerName: selectedRequest.customerName,
        carBrand: selectedRequest.brand,
        carModel: selectedRequest.model,
        carYear: carYearValue,
        orderType: 'custom' as const, // 定制订单
        price: price,
        ServicesGalore: servicesGalore,
        totalPrice: totalPrice,
        status: 'at_the_supplier' as const,
        orderDate: today,
        contractSigned: 'No',
      };
      
      // 创建订单
      const orderResponse = await orderService.createOrder(orderData);
      
      if (orderResponse.data) {
        // 将新订单添加到订单列表
        const newOrder = transformOrderFromNocoly(orderResponse.data);
        const adminOrder = transformToAdminOrder(newOrder, orderResponse.data);
        setOrders([...orders, adminOrder]);
      }
      
      // 更新前端状态
      setCustomRequests(customRequests.map(req =>
        req.id === selectedRequest.id
          ? { ...req, status: 'quoted', quotedPrice: totalPrice }
          : req
      ));
      
      setQuoteDialogOpen(false);
      setQuotationData({ price: '', servicesGalore: '', notes: '' });
      alert(`Quotation generated and converted to order! Total price: ${totalPrice.toLocaleString()} DZD`);
    } catch (error: any) {
      console.error('生成报价并创建订单失败:', error);
      alert(`Failed to generate quotation and create order: ${error.message || 'Unknown error'}`);
    }
  };

  const handleSellSubmissionReview = async (submissionId: string, action: 'approved' | 'rejected', feedback?: string) => {
    try {
      // 更新 Nocoly SellListings 表的状态
      // 审批时将状态设置为 'At the Supplier'，拒绝时保持 'pending' 或设置为其他状态
      const newStatus = action === 'approved' ? 'At the Supplier' : 'pending';
      await sellListingService.updateSellListing(submissionId, {
        status: newStatus,
        // 如果有反馈信息，可以存储到备注字段（如果有对应字段）
        // notes: feedback || '',
      });
      
      // 更新前端状态
      setSellSubmissions(sellSubmissions.map(submission =>
        submission.id === submissionId ? { ...submission, status: newStatus } : submission
      ));
      
      if (action === 'approved') {
        alert(`Submission ${submissionId} approved! Vehicle will be listed in the marketplace.`);
      } else {
        alert(`Submission ${submissionId} rejected. Feedback sent to customer.`);
      }
    } catch (error: any) {
      console.error('更新 SellListing 状态失败:', error);
      alert(`Failed to update submission status: ${error.message || 'Unknown error'}`);
    }
  };

  const handleBonusApproval = async (bonusId: string, action: 'approved' | 'paid') => {
    try {
      const bonus = bonuses.find(b => b.id === bonusId);
      if (!bonus) {
        alert('Bonus not found');
        return;
      }

      // 更新 Nocoly Bonuses 表
      await bonusService.updateBonus(bonusId, {
        status: action,
        updatedDate: new Date().toISOString().split('T')[0],
      });
      
      // 更新前端状态
      setBonuses(bonuses.map(b =>
        b.id === bonusId ? { ...b, status: action } : b
      ));
      
      alert(`Bonus ${bonusId} ${action}. Updated in Nocoly system.`);
    } catch (error: any) {
      console.error('更新奖金状态失败:', error);
      alert(`Failed to update bonus status: ${error.message || 'Unknown error'}`);
    }
  };

  const handleConfirmPayment = async (orderId: string) => {
    try {
      const order = orders.find(o => o.id === orderId);
      if (!order) {
        alert('Order not found');
        return;
      }

      if (order.paymentStatus !== 'pending') {
        alert('This order payment status is not pending');
        return;
      }

      // 确认支付：将 paymentStatus 从 pending 改为 paid
      await orderService.updateOrder(orderId, {
        paymentStatus: 'paid',
        status: 'at_the_supplier', // 支付确认后，订单状态设为 at_the_supplier
      });

      // 更新前端状态
      setOrders(orders.map(o =>
        o.id === orderId
          ? { ...o, paymentStatus: 'paid' as const, status: 'at_the_supplier' as const }
          : o
      ));

      alert(`Payment confirmed for order ${orderId}. Order status updated to "At the Supplier".`);
    } catch (error: any) {
      console.error('Confirm payment error:', error);
      alert(`Failed to confirm payment: ${error.message || 'Unknown error'}`);
    }
  };

  const handleUpdateTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    
    try {
      // buildControlsForWrite 期望平面对象，所以需要展开 trackingData
      await orderService.updateOrder(selectedOrder.id, {
        containerNumber: trackingData.containerNumber,
        vesselName: trackingData.vesselName,
        departureDate: trackingData.departureDate,
        arrivalDate: trackingData.arrivalDate,
        currentLocation: trackingData.currentLocation,
      });
      
      setOrders(orders.map(order =>
        order.id === selectedOrder.id
          ? { ...order, tracking: trackingData }
          : order
      ));
      
      setTrackingDialogOpen(false);
      alert('Tracking information updated and synced to customer dashboard!');
    } catch (error: any) {
      console.error('更新跟踪信息失败:', error);
      alert(`Failed to update tracking information: ${error.message || 'Unknown error'}`);
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const vehicleData = transformVehicleToNocoly({
        brand: vehicleFormData.brand,
        model: vehicleFormData.model,
        year: parseInt(vehicleFormData.year) || 0,
        price: parseFloat(vehicleFormData.price) || 0,
        stock: parseInt(vehicleFormData.stock) || 0,
        type: vehicleFormData.type,
        fuelType: vehicleFormData.fuelType,
        transmission: vehicleFormData.transmission,
      });

      if (editingVehicleId) {
        // 编辑模式
        await vehicleService.updateVehicle(editingVehicleId, vehicleData);
        const updatedVehicle = vehicles.find(v => v.id === editingVehicleId);
        if (updatedVehicle) {
          const transformedVehicle = transformVehicleFromNocoly({ ...updatedVehicle, ...vehicleData });
          setVehicles(vehicles.map(v => v.id === editingVehicleId ? transformedVehicle : v));
        }
        // 重新加载数据以确保同步
        const vehiclesRes = await vehicleService.getVehicles(undefined, 1, 500);
        if (vehiclesRes.data && Array.isArray(vehiclesRes.data)) {
          const transformedVehicles = vehiclesRes.data.map((item: any) => transformVehicleFromNocoly(item));
          setVehicles(transformedVehicles);
        }
        setVehicleDialogOpen(false);
        setEditingVehicleId(null);
        alert('Vehicle updated successfully!');
      } else {
        // 创建模式
        const response = await vehicleService.createVehicle(vehicleData);
        
        if (response.data) {
          const newVehicle = transformVehicleFromNocoly(response.data);
          setVehicles([...vehicles, newVehicle]);
          setVehicleDialogOpen(false);
          alert('Vehicle created successfully!');
        } else {
          alert('Failed to create vehicle, please try again');
        }
      }
      
      setVehicleFormData({
        brand: '',
        model: '',
        year: '',
        price: '',
        stock: '',
        type: 'new',
        fuelType: '',
        transmission: '',
      });
    } catch (error: any) {
      console.error('操作车辆失败:', error);
      alert(`Failed to ${editingVehicleId ? 'update' : 'create'} vehicle: ${error.message || 'Unknown error'}`);
    }
  };

  const handleEditVehicle = (vehicle: Vehicle) => {
    setEditingVehicleId(vehicle.id);
    setVehicleFormData({
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year.toString(),
      price: vehicle.price.toString(),
      stock: vehicle.stock.toString(),
      type: vehicle.type,
      fuelType: vehicle.fuelType || '',
      transmission: vehicle.transmission || '',
    });
    setVehicleDialogOpen(true);
  };

  const handleDeleteVehicle = async (vehicleId: string) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) {
      return;
    }
    
    try {
      await vehicleService.deleteVehicle(vehicleId);
      setVehicles(vehicles.filter(v => v.id !== vehicleId));
      alert('Vehicle deleted successfully!');
    } catch (error: any) {
      console.error('删除车辆失败:', error);
      alert(`Failed to delete vehicle: ${error.message || 'Unknown error'}`);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      at_the_supplier: { label: 'At the Supplier', className: 'bg-gray-100 text-gray-800' },
      chinese_port: { label: 'Chinise port', className: 'bg-blue-100 text-blue-800' },
      in_transit: { label: 'Intransit', className: 'bg-blue-100 text-blue-800' },
      algerian_port: { label: 'Algerian Port', className: 'bg-indigo-100 text-indigo-800' },
      custom_clearance: { label: 'Costom clearance', className: 'bg-purple-100 text-purple-800' },
      arrived_to_algerian_port: { label: 'Arrived To Algerien Port', className: 'bg-green-100 text-green-800' },
      pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800' },
      quoted: { label: 'Quoted', className: 'bg-blue-100 text-blue-800' },
      accepted: { label: 'Accepted', className: 'bg-green-100 text-green-800' },
      rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800' },
      approved: { label: 'Approved', className: 'bg-green-100 text-green-800' },
      paid: { label: 'Paid', className: 'bg-green-100 text-green-800' },
    };
    const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800' };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-blue-600 mb-2">Admin Dashboard - AliExports Auto</h1>
        <p className="text-gray-600">Manage your China to Algeria export business</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Customers</p>
                <p className="text-blue-600">{customers.length}</p>
              </div>
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Orders</p>
                <p className="text-blue-600">{orders.filter(o => o.status !== 'arrived_to_algerian_port').length}</p>
              </div>
              <ShoppingCart className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Vehicles in Stock</p>
                <p className="text-blue-600">{vehicles.reduce((sum, v) => sum + v.stock, 0)}</p>
              </div>
              <Car className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Pending Reviews</p>
                <p className="text-blue-600">
                  {sellSubmissions.filter(s => s.status === 'pending').length + 
                   customRequests.filter(r => r.status === 'pending').length}
                </p>
              </div>
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="orders" className="w-full">
        <TabsList className="grid w-full grid-cols-7 mb-8">
          {canAccessTab('customers') && <TabsTrigger value="customers">Customers</TabsTrigger>}
          {canAccessTab('orders') && <TabsTrigger value="orders">Orders</TabsTrigger>}
          {canAccessTab('vehicles') && <TabsTrigger value="vehicles">Vehicles</TabsTrigger>}
          {canAccessTab('quotes') && <TabsTrigger value="quotes">Quotes</TabsTrigger>}
          {canAccessTab('submissions') && <TabsTrigger value="submissions">Sell Requests</TabsTrigger>}
          {canAccessTab('bonuses') && <TabsTrigger value="bonuses">Bonuses</TabsTrigger>}
          {canAccessTab('procurement') && <TabsTrigger value="procurement">Procurement</TabsTrigger>}
        </TabsList>

        {/* Customers Tab */}
        {canAccessTab('customers') && (
          <TabsContent value="customers">
            <Card>
              <CardHeader>
                <CardTitle>Customer Management</CardTitle>
                <CardDescription>View and manage all registered customers</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Registered</TableHead>
                      <TableHead>Orders</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell>{customer.id}</TableCell>
                        <TableCell>{customer.name}</TableCell>
                        <TableCell>{customer.email}</TableCell>
                        <TableCell>{customer.phone}</TableCell>
                        <TableCell>{customer.registeredDate}</TableCell>
                        <TableCell>{customer.totalOrders}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Orders Tab */}
        {canAccessTab('orders') && (
          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle>Order Management</CardTitle>
                <CardDescription>Manage customer orders and workflow</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orders.map((order) => (
                    <Card key={order.id} className="border-2">
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <h3>{order.id}</h3>
                              {getStatusBadge(order.status)}
                              <Badge className={order.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' : order.paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}>
                                {order.paymentStatus || 'Unpaid'}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                              <div>
                                <p className="text-gray-600">Customer:</p>
                                <p>{order.customerName}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Vehicle:</p>
                                <p>{order.carBrand} {order.carModel} ({order.carYear})</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Total Price:</p>
                                <p>{order.totalPrice.toLocaleString()} DZD</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Salesman:</p>
                                <p>{order.assignedSalesman || 'Unassigned'}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Logistics:</p>
                                <p>{order.assignedLogistics || 'Unassigned'}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Order Date:</p>
                                <p>{order.orderDate}</p>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 lg:w-64">
                            <Select
                              value={order.status}
                              onValueChange={(value) => handleOrderStatusChange(order.id, value as OrderStatus)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="at_the_supplier">At the Supplier</SelectItem>
                                <SelectItem value="chinese_port">Chinise port</SelectItem>
                                <SelectItem value="in_transit">Intransit</SelectItem>
                                <SelectItem value="algerian_port">Algerian Port</SelectItem>
                                <SelectItem value="custom_clearance">Costom clearance</SelectItem>
                                <SelectItem value="arrived_to_algerian_port">Arrived To Algerien Port</SelectItem>
                              </SelectContent>
                            </Select>
                            {order.paymentStatus === 'pending' && (
                              <Button
                                className="bg-green-600 hover:bg-green-700 text-white"
                                size="sm"
                                onClick={() => handleConfirmPayment(order.id)}
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Confirm Payment
                              </Button>
                            )}
                            {(order.status === 'in_transit' || order.status === 'algerian_port') && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setTrackingData({
                                    containerNumber: order.tracking?.containerNumber || '',
                                    vesselName: order.tracking?.vesselName || '',
                                    departureDate: order.tracking?.departureDate || '',
                                    arrivalDate: order.tracking?.arrivalDate || '',
                                    currentLocation: order.tracking?.currentLocation || '',
                                  });
                                  setTrackingDialogOpen(true);
                                }}
                              >
                                <Ship className="w-4 h-4 mr-2" />
                                Update Tracking
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Vehicles Tab */}
        {canAccessTab('vehicles') && (
          <TabsContent value="vehicles">
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Inventory</CardTitle>
                <CardDescription>Manage vehicle stock</CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  className="mb-4"
                  onClick={() => {
                    setEditingVehicleId(null);
                    setVehicleFormData({
                      brand: '',
                      model: '',
                      year: '',
                      price: '',
                      stock: '',
                      type: 'new',
                      fuelType: '',
                      transmission: '',
                    });
                    setVehicleDialogOpen(true);
                  }}
                >
                  <Car className="w-4 h-4 mr-2" />
                  Add New Vehicle
                </Button>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Year</TableHead>
                      <TableHead>Price (DZD)</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vehicles.map((vehicle) => (
                      <TableRow key={vehicle.id}>
                        <TableCell>{vehicle.id}</TableCell>
                        <TableCell>{vehicle.brand}</TableCell>
                        <TableCell>{vehicle.model}</TableCell>
                        <TableCell>{vehicle.year}</TableCell>
                        <TableCell>{vehicle.price.toLocaleString()}</TableCell>
                        <TableCell>{vehicle.stock}</TableCell>
                        <TableCell>{getStatusBadge(vehicle.type)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditVehicle(vehicle)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteVehicle(vehicle.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Custom Quotes Tab */}
        {canAccessTab('quotes') && (
          <TabsContent value="quotes">
            <Card>
              <CardHeader>
                <CardTitle>Custom Sourcing Requests</CardTitle>
                <CardDescription>Generate quotes for customer requests</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {customRequests.map((request) => (
                    <Card key={request.id} className="border-2">
                      <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3>{request.brand} {request.model} ({formatYear(request.year)})</h3>
                              {getStatusBadge(request.status)}
                            </div>
                            <div className="space-y-1 text-sm text-gray-600">
                              <p>Request ID: {request.id}</p>
                              <p>Customer: {request.customerName}</p>
                              <p>Budget: {request.budget.toLocaleString()} DZD</p>
                              <p>Date: {request.requestDate ? String(request.requestDate).slice(0, 4) : ''}</p>
                              {request.quotedPrice && <p>Quoted: {request.quotedPrice.toLocaleString()} DZD</p>}
                            </div>
                          </div>
                          {request.status === 'pending' && (
                            <Button
                              onClick={() => {
                                setSelectedRequest(request);
                                setQuoteDialogOpen(true);
                              }}
                            >
                              Generate Quote
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Sell Submissions Tab */}
        {canAccessTab('submissions') && (
          <TabsContent value="submissions">
            <Card>
              <CardHeader>
                <CardTitle>Client Car Listings</CardTitle>
                <CardDescription>Review and approve client vehicle submissions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sellSubmissions.map((submission) => (
                    <Card key={submission.id} className="border-2">
                      <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3>{submission.carBrand} {submission.carModel} ({submission.year})</h3>
                              {getStatusBadge(submission.status)}
                            </div>
                            <div className="space-y-1 text-sm text-gray-600">
                              <p>Submission ID: {submission.id}</p>
                              <p>Seller: {submission.customerName}</p>
                              <p>Original Order: {submission.originalOrderId}</p>
                              <p>Asking Price: {submission.askingPrice.toLocaleString()} DZD</p>
                              <p>Mileage: {submission.mileage.toLocaleString()} km</p>
                              <p>Condition: {submission.condition}</p>
                              <p>Submitted: {submission.submittedDate}</p>
                            </div>
                          </div>
                          {submission.status === 'pending' && (
                            <div className="flex gap-2">
                              <Button
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleSellSubmissionReview(submission.id, 'approved')}
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                className="text-red-600 border-red-600"
                                onClick={() => {
                                  const feedback = prompt('Enter rejection reason:');
                                  if (feedback) handleSellSubmissionReview(submission.id, 'rejected', feedback);
                                }}
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Bonuses Tab */}
        {canAccessTab('bonuses') && (
          <TabsContent value="bonuses">
            <Card>
              <CardHeader>
                <CardTitle>Team Bonus Management</CardTitle>
                <CardDescription>Approve and manage performance bonuses</CardDescription>
              </CardHeader>
              <CardContent>
                <Alert className="mb-6">
                  <AlertDescription>
                    Bonuses are automatically generated when orders reach "Arrived To Algerian Port" status
                  </AlertDescription>
                </Alert>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Employee</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Amount (DZD)</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Month</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8">
                          <p className="text-gray-500">Loading bonuses...</p>
                        </TableCell>
                      </TableRow>
                    ) : bonuses.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8">
                          <p className="text-gray-500 mb-2">No bonuses found.</p>
                          <p className="text-sm text-gray-400">
                            Bonuses are automatically generated when orders reach "Arrived To Algerian Port" status with assigned employees.
                          </p>
                          {error && (
                            <p className="text-sm text-red-500 mt-2">Error: {error}</p>
                          )}
                        </TableCell>
                      </TableRow>
                    ) : (
                      bonuses.map((bonus) => (
                        <TableRow key={bonus.id}>
                          <TableCell>{bonus.id}</TableCell>
                          <TableCell>{bonus.employeeName}</TableCell>
                          <TableCell>{bonus.department}</TableCell>
                          <TableCell>{bonus.orderId}</TableCell>
                          <TableCell>{bonus.bonusAmount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge className={bonus.bonusType === 'fixed' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}>
                              {bonus.bonusType}
                            </Badge>
                          </TableCell>
                          <TableCell>{bonus.month}</TableCell>
                          <TableCell>{getStatusBadge(bonus.status)}</TableCell>
                          <TableCell>
                            {bonus.status === 'pending' && user.role === 'admin' && (
                              <Button
                                size="sm"
                                onClick={() => handleBonusApproval(bonus.id, 'approved')}
                              >
                                Approve
                              </Button>
                            )}
                            {bonus.status === 'approved' && (user.role === 'admin' || user.role === 'finance') && (
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleBonusApproval(bonus.id, 'paid')}
                              >
                                Mark Paid
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Procurement Tab */}
        {canAccessTab('procurement') && (
          <TabsContent value="procurement">
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Procurement & Logistics</CardTitle>
                <CardDescription>Manage sourcing and shipping from China</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="mb-4">Active Procurement Orders</h3>
                    <Card className="border-2 bg-blue-50">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <Package className="w-8 h-8 text-blue-600 mt-1" />
                          <div className="flex-1">
                            <h3 className="mb-2">Procurement Order #PO-2024-001</h3>
                            <div className="space-y-1 text-sm text-gray-700">
                              <p>Vehicles: 5x Toyota Land Cruiser (2024)</p>
                              <p>Supplier: Toyota China Export Division</p>
                              <p>Status: In Transit to Shanghai Port</p>
                              <p>Expected at Port: 2024-12-01</p>
                              <p>Assigned Container: TCLU9876543</p>
                            </div>
                            <div className="flex gap-2 mt-4">
                              <Button size="sm">Update Status</Button>
                              <Button size="sm" variant="outline">View Details</Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div>
                    <h3 className="mb-4">Shipping Integration</h3>
                    <Card className="bg-green-50">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <Ship className="w-8 h-8 text-green-600 mt-1" />
                          <div>
                            <p className="mb-2">API Integration Status</p>
                            <p className="text-gray-600 text-sm mb-4">
                              Real-time tracking integrated with CMA CGM, COSCO, and other major shipping lines.
                              Updates automatically sync to customer dashboards via Nocoly.
                            </p>
                            <Button size="sm">Configure API Settings</Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Quote Generation Dialog */}
      <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Quotation</DialogTitle>
            <DialogDescription>
              {selectedRequest && `For ${selectedRequest.brand} ${selectedRequest.model} (${selectedRequest.year})`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerateQuote} className="space-y-4">
            <div className="space-y-2">
              <Label>Car Price (DZD) *</Label>
              <Input
                type="number"
                value={quotationData.price}
                onChange={(e) => setQuotationData({ ...quotationData, price: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>ServicesGalore (DZD) *</Label>
              <Input
                type="number"
                value={quotationData.servicesGalore}
                onChange={(e) => setQuotationData({ ...quotationData, servicesGalore: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Additional Notes</Label>
              <Textarea
                value={quotationData.notes}
                onChange={(e) => setQuotationData({ ...quotationData, notes: e.target.value })}
                rows={4}
                placeholder="Delivery timeline, warranty details, etc."
              />
            </div>
            {quotationData.price && quotationData.servicesGalore && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-700">
                  Total Quotation: {(parseInt(quotationData.price) + parseInt(quotationData.servicesGalore)).toLocaleString()} DZD
                </p>
              </div>
            )}
            <Button type="submit" className="w-full">
              Send Quotation to Customer
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tracking Update Dialog */}
      <Dialog open={trackingDialogOpen} onOpenChange={setTrackingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Tracking Information</DialogTitle>
            <DialogDescription>
              {selectedOrder && `Order: ${selectedOrder.id}`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateTracking} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Container Number *</Label>
                <Input
                  value={trackingData.containerNumber}
                  onChange={(e) => setTrackingData({ ...trackingData, containerNumber: e.target.value })}
                  placeholder="TCLU1234567"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Vessel Name *</Label>
                <Input
                  value={trackingData.vesselName}
                  onChange={(e) => setTrackingData({ ...trackingData, vesselName: e.target.value })}
                  placeholder="CMA CGM TITUS"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Departure Date *</Label>
                <Input
                  type="date"
                  value={trackingData.departureDate}
                  onChange={(e) => setTrackingData({ ...trackingData, departureDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Estimated Arrival *</Label>
                <Input
                  type="date"
                  value={trackingData.arrivalDate}
                  onChange={(e) => setTrackingData({ ...trackingData, arrivalDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Current Location</Label>
                <Input
                  value={trackingData.currentLocation}
                  onChange={(e) => setTrackingData({ ...trackingData, currentLocation: e.target.value })}
                  placeholder="e.g., At sea, Algerian Port, etc."
                />
              </div>
            </div>
            <Alert>
              <AlertDescription>
                This information will be automatically synced to the customer's dashboard and they will receive an email notification.
              </AlertDescription>
            </Alert>
            <Button type="submit" className="w-full">
              Update Tracking & Notify Customer
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add New Vehicle Dialog */}
      <Dialog open={vehicleDialogOpen} onOpenChange={(open) => {
        setVehicleDialogOpen(open);
        if (!open) {
          setEditingVehicleId(null);
          setVehicleFormData({
            brand: '',
            model: '',
            year: '',
            price: '',
            stock: '',
            type: 'new',
            fuelType: '',
            transmission: '',
          });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVehicleId ? 'Edit Vehicle' : 'Add New Vehicle'}</DialogTitle>
            <DialogDescription>
              {editingVehicleId ? 'Update vehicle information' : 'Add a new vehicle to the inventory'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateVehicle} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Brand *</Label>
                <Input
                  value={vehicleFormData.brand}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, brand: e.target.value })}
                  placeholder="Toyota"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Model *</Label>
                <Input
                  value={vehicleFormData.model}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, model: e.target.value })}
                  placeholder="Camry"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Year *</Label>
                <Input
                  type="number"
                  value={vehicleFormData.year}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, year: e.target.value })}
                  placeholder="2024"
                  min="1900"
                  max="2100"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select
                  value={vehicleFormData.type}
                  onValueChange={(value: 'new' | 'used') => setVehicleFormData({ ...vehicleFormData, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="used">Used</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Price (DZD) *</Label>
                <Input
                  type="number"
                  value={vehicleFormData.price}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, price: e.target.value })}
                  placeholder="100000"
                  min="0"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Stock *</Label>
                <Input
                  type="number"
                  value={vehicleFormData.stock}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, stock: e.target.value })}
                  placeholder="10"
                  min="0"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Fuel Type</Label>
                <Input
                  value={vehicleFormData.fuelType}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, fuelType: e.target.value })}
                  placeholder="Gasoline, Diesel, Electric"
                />
              </div>
              <div className="space-y-2">
                <Label>Transmission</Label>
                <Input
                  value={vehicleFormData.transmission}
                  onChange={(e) => setVehicleFormData({ ...vehicleFormData, transmission: e.target.value })}
                  placeholder="Automatic, Manual"
                />
              </div>
            </div>
            <Button type="submit" className="w-full">
              {editingVehicleId ? 'Update Vehicle' : 'Create Vehicle'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
