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
import { Alert, AlertDescription } from './ui/alert';
import { ShoppingCart, Upload, MessageSquare, FileText, CheckCircle, Package, Ship, AlertCircle, Download, RefreshCw, Clock } from 'lucide-react';
import { orderService, sellListingService, supportTicketService, vehicleService } from '../services/nocoly.service';
import {
  transformOrderFromNocoly,
  transformSellListingFromNocoly,
  transformSellListingToNocoly,
  transformSupportTicketFromNocoly,
  transformSupportTicketToNocoly,
  transformVehicleFromNocoly,
} from '../utils/dataTransform';
import { CarListing } from './CarEcommerce';
import { getCustomerRowIdByUserRowId } from '../utils/nocolyCustomer';
import { getControlIdMap } from '../config/nocolyControlMap';
import { getDropdownOptions } from '../config/dropdownOptions';

interface ClientDashboardProps {
  user: User;
  language: 'en' | 'fr' | 'ar';
}

type OrderStatus = 'at_the_supplier' | 'chinese_port' | 'in_transit' | 'algerian_port' | 'custom_clearance' | 'arrived_to_algerian_port';

export interface Order {
  id: string;
  ordNumber?: string;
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
  contractSigned: boolean;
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
  documents: {
    invoice?: string;
    contract?: string;
    billOfLading?: string;
    inspectionReport?: string;
    identityDocuments?: string;
  };
}

export interface SellListing {
  id: string;
  originalOrderId: string;
  originalOrderNumber?: string;
  carBrand: string;
  carModel: string;
  year: number;
  askingPrice: number;
  mileage: number;
  condition: string;
  description: string;
  status: 'pending' | 'At the Supplier' | 'Chinise port' | 'Intransit' | 'Algerian Port' | 'Costom clearance' | 'At the Client place';
  submittedDate?: string;
  feedback?: string;
  photos: string[];
  carCategory?: string;
  carColor?: string;
  engine?: string;
  fuelType?: string;
  transmission?: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber?: string;
  customerName?: any;
  orderId?: any;
  issueType: string;
  status: string;
  message: string;
  createdDate?: string;
  updatedDate?: string;
}

// 订单数据将从 Nocoly OpenAPI 获取
const mockOrders: Order[] = [];

// 出售车辆数据将从 Nocoly OpenAPI 获取
const mockSellListings: SellListing[] = [];

const translations = {
  en: {
    loadingData: 'Loading your data...',
    noOrdersFound: 'No orders found for this account yet.',
    customerProfileNotFoundShort: 'Customer profile not found. Please contact support.',
    customerProfileNotFoundLong:
      'Customer profile not found. Please ensure the Customers table links this user, or contact support.',
    orderNumber: 'Order Number:',
    orderDetailsTitle: 'Order Details -',
    uploadContractTitle: 'Upload Contract',
    uploadContractDescription:
      'Select the contract file to upload. After upload, it will be saved to Nocoly Orders → ContractFile and marked as signed.',
    contractFile: 'Contract File *',
    uploadIdentityDocumentsTitle: 'Upload Identity Documents',
    uploadIdentityDocumentsDescription:
      'Select the identity documents file to upload. After upload, it will be saved to Nocoly Orders → Identity Documents and will overwrite any existing file.',
    identityDocumentsFile: 'Identity Documents File *',
    selected: 'Selected:',
    cancel: 'Cancel',
    uploading: 'Uploading...',
    uploadAndSign: 'Upload & Sign',
    upload: 'Upload',
    pleaseSelectContractFile: 'Please select a contract file to upload.',
    pleaseSelectIdentityDocumentsFile: 'Please select an identity documents file to upload.',
    contractUploadReadFailed: 'Failed to read file. Please try again.',
    contractUploadedSigned: 'Contract uploaded and signed successfully!',
    failedToUploadContract: 'Failed to upload contract',
    identityDocumentsUploaded: 'Identity documents uploaded successfully!',
    failedToUploadIdentityDocuments: 'Failed to upload identity documents',
    delete: 'Delete',
    deleting: 'Deleting...',
    confirmDeleteListing: 'Are you sure you want to delete this listing?',
    deleteListingSuccess: 'Listing deleted.',
    deleteListingFailed: 'Failed to delete listing',
    cannotDeleteApproved: 'This listing cannot be deleted after approval.',
    fileDataEmpty: 'File data is empty',
    cannotGetFileIdOrUrl: 'Cannot get file ID or URL',
    cannotBuildDownloadUrl: 'Cannot build download URL',
    downloadFileFailed: 'Failed to download file',
    loadDataFailed: 'Failed to load data',
    paymentProcessedSuccess: 'Payment processed successfully! Your order will now proceed to vehicle sourcing.',
    paymentProcessingFailed: 'Payment processing failed',
    pleaseSelectValidOrder: 'Please select a valid order',
    pleaseUploadAtLeastOnePhoto: 'Please upload at least 1 photo.',
    listingSubmittedForReview: 'Listing submitted for review! Our sales team will verify and approve within 24-48 hours.',
    failedToSubmitSellListing: 'Failed to submit sell listing',
    pleaseFillIssueTypeAndMessage: 'Please fill in Issue Type and Message.',
    supportTicketSubmitted: 'Support ticket submitted! Our team will contact you within 24 hours.',
    failedToSubmitSupportTicket: 'Failed to submit support ticket',
  },
  fr: {
    loadingData: 'Chargement de vos données…',
    noOrdersFound: 'Aucune commande trouvée pour ce compte.',
    customerProfileNotFoundShort: 'Profil client introuvable. Veuillez contacter le support.',
    customerProfileNotFoundLong:
      "Profil client introuvable. Vérifiez que la table Customers est liée à cet utilisateur, ou contactez le support.",
    orderNumber: 'Numéro de commande :',
    orderDetailsTitle: 'Détails de la commande -',
    uploadContractTitle: 'Téléverser le contrat',
    uploadContractDescription:
      'Sélectionnez le fichier de contrat à téléverser. Après téléversement, il sera enregistré dans Nocoly Orders → ContractFile et marqué comme signé.',
    contractFile: 'Fichier de contrat *',
    uploadIdentityDocumentsTitle: 'Téléverser les documents d\'identité',
    uploadIdentityDocumentsDescription:
      'Sélectionnez le fichier des documents d\'identité à téléverser. Après téléversement, il sera enregistré dans Nocoly Orders → Identity Documents et remplacera tout fichier existant.',
    identityDocumentsFile: 'Fichier des documents d\'identité *',
    selected: 'Sélectionné :',
    cancel: 'Annuler',
    uploading: 'Téléversement…',
    uploadAndSign: 'Téléverser et signer',
    upload: 'Téléverser',
    pleaseSelectContractFile: 'Veuillez sélectionner un fichier de contrat à téléverser.',
    pleaseSelectIdentityDocumentsFile: 'Veuillez sélectionner un fichier de documents d\'identité à téléverser.',
    contractUploadReadFailed: 'Impossible de lire le fichier. Veuillez réessayer.',
    contractUploadedSigned: 'Contrat téléversé et signé avec succès !',
    failedToUploadContract: 'Échec du téléversement du contrat',
    identityDocumentsUploaded: 'Documents d\'identité téléversés avec succès !',
    failedToUploadIdentityDocuments: 'Échec du téléversement des documents d\'identité',
    delete: 'Supprimer',
    deleting: 'Suppression…',
    confirmDeleteListing: 'Voulez-vous vraiment supprimer cette annonce ?',
    deleteListingSuccess: 'Annonce supprimée.',
    deleteListingFailed: "Échec de la suppression de l'annonce",
    cannotDeleteApproved: "Cette annonce ne peut pas être supprimée après approbation.",
    fileDataEmpty: 'Les données du fichier sont vides',
    cannotGetFileIdOrUrl: 'Impossible d\'obtenir l\'ID ou l\'URL du fichier',
    cannotBuildDownloadUrl: 'Impossible de construire l\'URL de téléchargement',
    downloadFileFailed: 'Échec du téléchargement du fichier',
    loadDataFailed: 'Échec du chargement des données',
    paymentProcessedSuccess: 'Paiement traité avec succès ! Votre commande va maintenant passer à l\'approvisionnement du véhicule.',
    paymentProcessingFailed: 'Échec du traitement du paiement',
    pleaseSelectValidOrder: 'Veuillez sélectionner une commande valide',
    pleaseUploadAtLeastOnePhoto: 'Veuillez téléverser au moins 1 photo.',
    listingSubmittedForReview: 'Annonce soumise pour examen ! Notre équipe commerciale vérifiera et approuvera dans les 24 à 48 heures.',
    failedToSubmitSellListing: 'Échec de la soumission de l\'annonce de vente',
    pleaseFillIssueTypeAndMessage: 'Veuillez remplir le type de problème et le message.',
    supportTicketSubmitted: 'Ticket de support soumis ! Notre équipe vous contactera dans les 24 heures.',
    failedToSubmitSupportTicket: 'Échec de la soumission du ticket de support',
  },
  ar: {
    loadingData: 'جارٍ تحميل بياناتك...',
    noOrdersFound: 'لا توجد طلبات لهذا الحساب حتى الآن.',
    customerProfileNotFoundShort: 'لم يتم العثور على ملف العميل. يرجى التواصل مع الدعم.',
    customerProfileNotFoundLong:
      'لم يتم العثور على ملف العميل. تأكد من ربط جدول Customers بهذا المستخدم أو تواصل مع الدعم.',
    orderNumber: 'رقم الطلب:',
    orderDetailsTitle: 'تفاصيل الطلب -',
    uploadContractTitle: 'رفع العقد',
    uploadContractDescription:
      'اختر ملف العقد لرفعه. بعد الرفع سيتم حفظه في Nocoly Orders → ContractFile وسيتم وضعه كـ تم التوقيع.',
    contractFile: 'ملف العقد *',
    uploadIdentityDocumentsTitle: 'رفع مستندات الهوية',
    uploadIdentityDocumentsDescription:
      'اختر ملف مستندات الهوية لرفعه. بعد الرفع سيتم حفظه في Nocoly Orders → Identity Documents وسيحل محل أي ملف موجود.',
    identityDocumentsFile: 'ملف مستندات الهوية *',
    selected: 'تم اختيار:',
    cancel: 'إلغاء',
    uploading: 'جارٍ الرفع...',
    uploadAndSign: 'رفع وتوقيع',
    upload: 'رفع',
    pleaseSelectContractFile: 'يرجى اختيار ملف عقد لرفعه.',
    pleaseSelectIdentityDocumentsFile: 'يرجى اختيار ملف مستندات الهوية لرفعه.',
    contractUploadReadFailed: 'فشل في قراءة الملف. يرجى المحاولة مرة أخرى.',
    contractUploadedSigned: 'تم رفع العقد وتوقيعه بنجاح!',
    failedToUploadContract: 'فشل رفع العقد',
    identityDocumentsUploaded: 'تم رفع مستندات الهوية بنجاح!',
    failedToUploadIdentityDocuments: 'فشل رفع مستندات الهوية',
    delete: 'حذف',
    deleting: 'جارٍ الحذف...',
    confirmDeleteListing: 'هل أنت متأكد أنك تريد حذف هذا الإعلان؟',
    deleteListingSuccess: 'تم حذف الإعلان.',
    deleteListingFailed: 'فشل حذف الإعلان',
    cannotDeleteApproved: 'لا يمكن حذف هذا الإعلان بعد الموافقة.',
    fileDataEmpty: 'بيانات الملف فارغة',
    cannotGetFileIdOrUrl: 'لا يمكن الحصول على معرف الملف أو الرابط',
    cannotBuildDownloadUrl: 'لا يمكن بناء رابط التحميل',
    downloadFileFailed: 'فشل تحميل الملف',
    loadDataFailed: 'فشل تحميل البيانات',
    paymentProcessedSuccess: 'تم معالجة الدفع بنجاح! سيتم الآن متابعة طلبك لتوريد المركبة.',
    paymentProcessingFailed: 'فشل معالجة الدفع',
    pleaseSelectValidOrder: 'يرجى اختيار طلب صالح',
    pleaseUploadAtLeastOnePhoto: 'يرجى رفع صورة واحدة على الأقل.',
    listingSubmittedForReview: 'تم إرسال الإعلان للمراجعة! سيقوم فريق المبيعات لدينا بالتحقق والموافقة خلال 24-48 ساعة.',
    failedToSubmitSellListing: 'فشل إرسال إعلان البيع',
    pleaseFillIssueTypeAndMessage: 'يرجى ملء نوع المشكلة والرسالة.',
    supportTicketSubmitted: 'تم إرسال تذكرة الدعم! سيتصل بنا فريقنا خلال 24 ساعة.',
    failedToSubmitSupportTicket: 'فشل إرسال تذكرة الدعم',
  },
};

export function ClientDashboard({ user, language }: ClientDashboardProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellListings, setSellListings] = useState<SellListing[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [vehicles, setVehicles] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customerRowId, setCustomerRowId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [sellListingsDebug, setSellListingsDebug] = useState<{
    fetched: number;
    matched: number;
    cRowId: string | null;
    userId: string;
    userName: string;
  } | null>(null);
  const [contractDialogOpen, setContractDialogOpen] = useState(false);
  const [contractUploading, setContractUploading] = useState(false);
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [contractOrderId, setContractOrderId] = useState<string | null>(null);
  const [identityDocumentsDialogOpen, setIdentityDocumentsDialogOpen] = useState(false);
  const [identityDocumentsUploading, setIdentityDocumentsUploading] = useState(false);
  const [identityDocumentsFile, setIdentityDocumentsFile] = useState<File | null>(null);
  const [identityDocumentsOrderId, setIdentityDocumentsOrderId] = useState<string | null>(null);
  const [sellPhotos, setSellPhotos] = useState<File[]>([]);
  const [deletingListingId, setDeletingListingId] = useState<string | null>(null);
  const t = translations[language];
  const isRTL = language === 'ar';

  // 从 Nocoly OpenAPI 加载订单和出售车辆数据
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');
        // 先把 Users.rowid -> Customers.rowid 对齐（你表设计里，SellListings/CustomRequests 用 CustomerName 关联 Customers）
        const cRowId = await getCustomerRowIdByUserRowId(user.id, { email: user.email, name: user.name });
        setCustomerRowId(cRowId);

        if (!cRowId) {
          setOrders([]);
          setSellListings([]);
          return;
        }

        const extractAssocIds = (val: any): string[] => {
          if (val == null) return [];

          const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

          if (typeof val === 'string') {
            const s = val.trim();
            if (!s) return [];

            // 兼容：关联字段可能返回 JSON 字符串（例如 [{"rowid":"...","name":"test001"}]）
            if (s.startsWith('[') || s.startsWith('{')) {
              try {
                const parsed = JSON.parse(s);
                return extractAssocIds(parsed);
              } catch {
                // ignore
              }
            }

            // 仅当它真的是 “rowid,rowid” 才按逗号拆分（避免拆坏 JSON/文本）
            if (s.includes(',')) {
              const parts = s
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean);
              if (parts.length > 1 && parts.every((p) => uuidRe.test(p))) return parts;
            }

            return [s];
          }

          if (Array.isArray(val)) return val.flatMap(extractAssocIds);

          if (typeof val === 'object') {
            // 常见关联对象结构
            const rid =
              (val as any).rowid ||
              (val as any).rowId ||
              (val as any).id ||
              (val as any).sid ||
              (val as any).sourceValue;
            if (typeof rid === 'string') return [rid];

            if (Array.isArray((val as any).rowIds)) return (val as any).rowIds.filter((x: any) => typeof x === 'string');

            // 兼容：对象里嵌套 value 为 JSON/字符串
            const v = (val as any).value;
            if (typeof v === 'string' || Array.isArray(v) || (v && typeof v === 'object')) return extractAssocIds(v);
          }

          return [];
        };

        // 从 Orders.CustomerID(关联 Customers) 的“关联对象”里，抽取 Customers.customerId（它关联 Users.rowid）
        const customersCustomerIdControlId = getControlIdMap('customers')?.customerId;
        const extractUsersRowIdsFromCustomerAssoc = (val: any): string[] => {
          if (!val) return [];
          if (typeof val === 'string') return extractAssocIds(val);
          if (Array.isArray(val)) return val.flatMap(extractUsersRowIdsFromCustomerAssoc);
          if (typeof val === 'object') {
            const raw =
              (val as any).customerId ??
              (customersCustomerIdControlId ? (val as any)[customersCustomerIdControlId] : undefined) ??
              (val as any).CustomerId ??
              (val as any).CustomerID;
            return extractAssocIds(raw);
          }
          return [];
        };

        const [ordersRes, listingsRes, ticketsRes, vehiclesRes] = await Promise.all([
          // 这里不再只靠单一 filter（历史数据可能写了 Users.rowid/逗号串/对象），取一页后本地兼容过滤
          orderService.getOrders(undefined, 1, 500),
          // SellListings.CustomerName 是关联记录（指向 Customers.rowid）
          // 同 Orders 一样：取一页后本地兼容过滤（历史数据可能写 Users.rowid / 关联对象 / 逗号串）
          sellListingService.getSellListings(undefined, 1, 500),
          // SupportTickets.CustomerName 是关联记录（指向 Customers.rowid）
          supportTicketService.getSupportTickets(undefined, 1, 500),
          // 加载车辆数据用于显示订单中的车辆图片
          vehicleService.getVehicles(undefined, 1, 500),
        ]);
        
        if (ordersRes.data && Array.isArray(ordersRes.data)) {
          // DEV 调试：如果金额字段一直为 0，通常是 Orders 表控件ID映射不一致
          if (import.meta.env.DEV && ordersRes.data[0]) {
            const first: any = ordersRes.data[0];
            // eslint-disable-next-line no-console
            console.log('[Orders] first row (normalized):', first);
            // eslint-disable-next-line no-console
            console.log('[Orders] keys:', Object.keys(first));
            const numericLike = Object.entries(first)
              .map(([k, v]) => {
                const s = String(v ?? '')
                  .trim()
                  .replace(/,/g, '')
                  .replace(/\s+/g, '')
                  .replace(/[^\d.-]/g, '');
                const n = Number(s);
                return { k, v, n: Number.isFinite(n) ? n : null };
              })
              .filter((x) => x.n != null && x.n !== 0);
            // eslint-disable-next-line no-console
            console.log('[Orders] numeric-like non-zero fields:', numericLike);
          }

          const rawOrders = ordersRes.data.filter((o: any) => {
            const ids = extractAssocIds(o.customerId);
            // 兼容：Orders.CustomerID 关联 Customers.rowid（新数据）或误写 Users.rowid（旧数据）
            if (ids.includes(cRowId) || ids.includes(user.id)) return true;

            // 你提出的口径：Orders.CustomerID 关联 Customers，进一步用 Orders.customerId.customerId（Customers.customerId）去比对 Users.rowid
            const userIdsFromCustomer = extractUsersRowIdsFromCustomerAssoc(o.customerId);
            if (userIdsFromCustomer.includes(user.id)) return true;

            // 兼容：部分旧数据把 Customers.rowid 写到了 customerName 文本字段里
            if (typeof o.customerName === 'string' && o.customerName.trim() === cRowId) return true;

            // 最后兜底：用当前登录 user.name 与 Orders.CustomerName 文本比对（忽略大小写）
            if (typeof o.customerName === 'string' && o.customerName.trim().toLowerCase() === user.name.trim().toLowerCase()) return true;
            return false;
          });
          const transformedOrders = rawOrders.map((item: any) => transformOrderFromNocoly(item));
          setOrders(transformedOrders);
        } else {
          setOrders([]);
        }

        if (listingsRes.data && Array.isArray(listingsRes.data)) {
          // 复用上面的 extractAssocIds（避免 SellListings 的 CustomerName 返回 JSON 字符串时被错误 split）

          // CustomerName(关联 Customers) -> Customers.customerId(关联 Users)
          const customersCustomerIdControlId = getControlIdMap('customers')?.customerId;
          const extractUsersRowIdsFromCustomerAssoc = (val: any): string[] => {
            if (!val) return [];
            if (typeof val === 'string') return extractAssocIds(val);
            if (Array.isArray(val)) return val.flatMap(extractUsersRowIdsFromCustomerAssoc);
            if (typeof val === 'object') {
              const raw =
                (val as any).customerId ??
                (customersCustomerIdControlId ? (val as any)[customersCustomerIdControlId] : undefined) ??
                (val as any).CustomerId ??
                (val as any).CustomerID;
              return extractAssocIds(raw);
            }
            return [];
          };

          const normalizedUserName = (user.name || '').trim().toLowerCase();
          const isMine = (s: any): boolean => {
            // 你的口径：SellListing -> CustomerName(关联Customers) -> CustomerID(关联Users) -> Users.id
            // 只要能从 CustomerName 关联对象里抽取到 Users.rowid 且命中当前 user.id，就认为属于当前用户
            const userIdsFromCustomer = extractUsersRowIdsFromCustomerAssoc(s.customerName);
            if (userIdsFromCustomer.includes(user.id)) return true;

            // 新数据：customerName 直接是 Customers.rowid（或关联对象里包含该 rowid）
            const cIds = extractAssocIds(s.customerName);
            if (cIds.includes(cRowId)) return true;

            // 历史/兼容：SellListings.customerId 误写 Users.rowid
            const uIds = extractAssocIds(s.customerId);
            if (uIds.includes(user.id)) return true;

            // 兼容：某些返回把关联字段直接给“显示名”
            if (typeof s.customerName === 'string' && normalizedUserName) {
              if (s.customerName.trim().toLowerCase() === normalizedUserName) return true;
            }
            // 兼容：关联对象里可能带 name/displayName
            if (s.customerName && typeof s.customerName === 'object' && normalizedUserName) {
              const name =
                String((s.customerName as any).name || (s.customerName as any).displayName || (s.customerName as any).text || '').trim().toLowerCase();
              if (name && name === normalizedUserName) return true;
            }
            // 兼容：关联字段返回为数组（每项可能是 {rowid,name,...} 或直接 string）
            if (Array.isArray(s.customerName) && normalizedUserName) {
              for (const item of s.customerName) {
                if (typeof item === 'string') {
                  if (item.trim().toLowerCase() === normalizedUserName) return true;
                  // 也可能是 rowid
                  if (item.trim() === cRowId) return true;
                  continue;
                }
                if (item && typeof item === 'object') {
                  const rid = (item as any).rowid || (item as any).rowId || (item as any).id || (item as any).sid || (item as any).sourceValue;
                  if (rid === cRowId) return true;
                  const nm = String((item as any).name || (item as any).displayName || (item as any).text || '').trim().toLowerCase();
                  if (nm && nm === normalizedUserName) return true;
                  // 两跳：CustomerName(关联 Customers) -> Customers.customerId(关联 Users)
                  const ids2 = extractUsersRowIdsFromCustomerAssoc(item);
                  if (ids2.includes(user.id)) return true;
                }
              }
            }
            return false;
          };

          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log('[SellListings] fetched:', listingsRes.data.length, 'cRowId:', cRowId, 'userId:', user.id, 'userName:', user.name);
            // eslint-disable-next-line no-console
            console.log('[SellListings] first row raw:', listingsRes.data[0]);
          }

          const filteredSellListings = listingsRes.data.filter(isMine);

          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log('[SellListings] matched:', filteredSellListings.length, 'example matched row:', filteredSellListings[0]);
          }

          setSellListingsDebug({
            fetched: listingsRes.data.length,
            matched: filteredSellListings.length,
            cRowId,
            userId: user.id,
            userName: user.name,
          });

          setSellListings(filteredSellListings.map((item: any) => transformSellListingFromNocoly(item)));
        } else {
          setSellListings([]);
          setSellListingsDebug({
            fetched: 0,
            matched: 0,
            cRowId,
            userId: user.id,
            userName: user.name,
          });
        }

        if (ticketsRes.data && Array.isArray(ticketsRes.data)) {
          const filteredTickets = ticketsRes.data.filter((trow: any) => {
            const cIds = extractAssocIds(trow.customerName);
            // 新数据：Customers.rowid；旧数据兼容：可能误写 Users.rowid
            return cIds.includes(cRowId) || cIds.includes(user.id);
          });
          setSupportTickets(filteredTickets.map((x: any) => transformSupportTicketFromNocoly(x)));
        } else {
          setSupportTickets([]);
        }

        // 加载车辆数据用于显示订单中的车辆图片
        if (vehiclesRes.data && Array.isArray(vehiclesRes.data)) {
          const transformedVehicles = vehiclesRes.data.map((item: any) => transformVehicleFromNocoly(item));
          setVehicles(transformedVehicles);
        } else {
          setVehicles([]);
        }
      } catch (error: any) {
        console.error('Load data failed:', error);
        setError(error.message || t.loadDataFailed);
        setOrders([]);
        setSellListings([]);
        setSupportTickets([]);
        setVehicles([]);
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
  }, [user.id, reloadKey]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [sellDialogOpen, setSellDialogOpen] = useState(false);
  const [supportDialogOpen, setSupportDialogOpen] = useState(false);
  const [newSellListing, setNewSellListing] = useState({
    originalOrderId: '',
    askingPrice: '',
    mileage: '',
    description: '',
    fuelType: '',
    transmission: '',
    carCategory: '',
    carColor: '',
    engine: '',
  });
  const [supportTicket, setSupportTicket] = useState({
    orderId: '',
    issueType: '',
    message: '',
  });

  // 根据订单信息匹配车辆图片
  const getVehicleImage = (order: Order): string => {
    if (!order) return '';
    
    // 尝试精确匹配：品牌、型号、年份
    const exactMatch = vehicles.find(
      (v) =>
        v.brand.toLowerCase() === order.carBrand.toLowerCase() &&
        v.model.toLowerCase() === order.carModel.toLowerCase() &&
        v.year === order.carYear
    );
    if (exactMatch?.image) return exactMatch.image;

    // 尝试模糊匹配：品牌和型号（忽略年份）
    const fuzzyMatch = vehicles.find(
      (v) =>
        v.brand.toLowerCase() === order.carBrand.toLowerCase() &&
        v.model.toLowerCase() === order.carModel.toLowerCase()
    );
    if (fuzzyMatch?.image) return fuzzyMatch.image;

    // 尝试只匹配品牌
    const brandMatch = vehicles.find(
      (v) => v.brand.toLowerCase() === order.carBrand.toLowerCase()
    );
    if (brandMatch?.image) return brandMatch.image;

    // 如果没有匹配，返回默认占位图
    return '';
  };

  // 下载文件的函数 - 直接下载 ContractFile
  const handleDownloadFile = async (fileData: any, fileName: string) => {
    try {
      if (!fileData) {
        throw new Error(t.fileDataEmpty);
      }

      const getAssetBase = (): string => {
        if (typeof window === 'undefined') return '';
        const base = (window as any).__RUNTIME_NOCOLY__?.apiBaseUrl;
        return typeof base === 'string' ? base.replace(/\/+$/, '') : '';
      };

      // 提取文件ID或URL
      let fileId = '';
      let fileUrl = '';

      // 处理字符串格式
      if (typeof fileData === 'string') {
        const str = fileData.trim();
        if (str.startsWith('http://') || str.startsWith('https://')) {
          fileUrl = str;
        } else if (str.startsWith('[') || str.startsWith('{')) {
          // JSON字符串，尝试解析
          try {
            fileData = JSON.parse(str);
          } catch {
            fileId = str; // 解析失败，当作文件ID
          }
        } else {
          fileId = str; // 普通字符串，当作文件ID
        }
      }

      // 处理数组格式
      if (Array.isArray(fileData) && fileData.length > 0) {
        fileData = fileData[0];
      }

      // 处理对象格式
      if (typeof fileData === 'object' && fileData !== null) {
        const obj: any = fileData;
        fileId = obj.fileId || obj.fileID || obj.file_id || obj.id || '';
        fileUrl = obj.downloadUrl || obj.download_url || obj.url || obj.original_file_full_path || '';
      }

      // 构建下载URL
      let downloadUrl = '';
      const base = getAssetBase();

      if (fileUrl) {
        // 如果有完整URL，直接使用
        if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
          downloadUrl = fileUrl;
        } else if (base) {
          downloadUrl = `${base}${fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`}`;
        }
      } else if (fileId && base) {
        // 使用文件ID构建Nocoly下载URL（参考 dataTransform.ts 中的 buildFileDownloadUrl）
        const u = new URL(`${base}/api/v2/open/file/download`, window.location.origin);
        u.searchParams.set('fileId', fileId);
        
        // 添加认证参数
        if (typeof window !== 'undefined') {
          const appKey = (window as any).__RUNTIME_NOCOLY__?.appKey;
          const sign = (window as any).__RUNTIME_NOCOLY__?.sign;
          if (appKey) u.searchParams.set('appKey', String(appKey));
          if (sign) u.searchParams.set('sign', String(sign));
        }
        
        downloadUrl = u.toString();
      } else {
        throw new Error(t.cannotGetFileIdOrUrl);
      }

      if (!downloadUrl) {
        throw new Error(t.cannotBuildDownloadUrl);
      }

      console.log('[Download] File data:', fileData);
      console.log('[Download] File ID:', fileId);
      console.log('[Download] File URL:', fileUrl);
      console.log('[Download] Download URL:', downloadUrl);

      // 对于直接的文件 URL（非 Nocoly API），如果存在 CORS 问题，直接使用 <a> 标签打开
      // 对于 Nocoly API URL，尝试使用 fetch 下载
      const isDirectFileUrl = downloadUrl.startsWith('http://') && !downloadUrl.includes('/api/v2/open/file/download');
      
      if (isDirectFileUrl) {
        // 直接文件 URL，先尝试 HEAD 请求检查文件是否存在（可能因为 CORS 失败）
        try {
          const headResponse = await fetch(downloadUrl, {
            method: 'HEAD',
            mode: 'no-cors', // 使用 no-cors 模式避免 CORS 错误
          });
          
          // no-cors 模式下无法读取响应状态，所以直接打开
          // 如果文件不存在，浏览器会显示 404 页面
        } catch (headError) {
          // HEAD 请求失败（可能是 CORS），直接打开让浏览器处理
          console.warn('[Download] HEAD request failed, opening directly:', headError);
        }
        
        // 使用 <a> 标签在新标签页打开（如果文件不存在，浏览器会显示 404）
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.target = '_blank'; // 在新标签页打开
        link.rel = 'noopener noreferrer';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();

        // 清理
        setTimeout(() => {
          document.body.removeChild(link);
        }, 100);
        
        // 提示用户：如果文件不存在，新标签页会显示 404 错误
        // 这里不显示 alert，因为文件可能确实存在，只是我们无法提前验证
      } else {
        // Nocoly API URL，使用 fetch 下载
        try {
          const response = await fetch(downloadUrl, {
            method: 'GET',
            credentials: 'include', // 包含认证信息
          });

          if (!response.ok) {
            if (response.status === 404) {
              throw new Error('File not found. The file may have been deleted or the link is invalid.');
            }
            const errorText = await response.text().catch(() => '');
            if (errorText.includes('NoSuchKey') || errorText.includes('does not exist')) {
              throw new Error('File not found. The file may have been deleted or the link is invalid.');
            }
            throw new Error(`Failed to download file: ${response.status} ${response.statusText}`);
          }

          const blob = await response.blob();
          const blobUrl = window.URL.createObjectURL(blob);

          // 创建下载链接并触发下载
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = fileName || 'download';
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();

          // 清理：移除链接并释放 Blob URL
          setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
          }, 100);
        } catch (fetchError: any) {
          // 检查是否是文件不存在的错误
          if (fetchError.message && (fetchError.message.includes('not found') || fetchError.message.includes('NoSuchKey'))) {
            throw fetchError; // 重新抛出友好的错误信息
          }
          
          // 如果 fetch 失败（可能是 CORS 问题），使用直接下载方式
          console.warn('[Download] Fetch failed, using direct download:', fetchError);
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.target = '_blank'; // 在新标签页打开
          link.rel = 'noopener noreferrer';
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();

          // 清理
          setTimeout(() => {
            document.body.removeChild(link);
          }, 100);
        }
      }
    } catch (error: any) {
      console.error('Download file failed:', error);
      alert(`${t.downloadFileFailed}: ${error.message || 'Unknown error'}`);
    }
  };

  const getStatusInfo = (status: OrderStatus) => {
    const statusMap: Record<OrderStatus, { label: string; color: string; icon: any }> = {
      at_the_supplier: { label: 'At the Supplier', color: 'bg-gray-100 text-gray-800', icon: MessageSquare },
      chinese_port: { label: 'Chinise port', color: 'bg-blue-100 text-blue-800', icon: FileText },
      in_transit: { label: 'Intransit', color: 'bg-blue-100 text-blue-800', icon: Ship },
      algerian_port: { label: 'Algerian Port', color: 'bg-indigo-100 text-indigo-800', icon: Package },
      custom_clearance: { label: 'Costom clearance', color: 'bg-purple-100 text-purple-800', icon: CheckCircle },
      arrived_to_algerian_port: { label: 'Arrived To Algerien Port', color: 'bg-green-100 text-green-800', icon: CheckCircle },
    };
    return statusMap[status] || statusMap.at_the_supplier;
  };

  const handlePayment = async (orderId: string) => {
    try {
      // 客户提交支付后，状态保持为 pending，等待管理员确认
      // 注意：订单创建时 paymentStatus 已经是 pending，这里只需要更新一个标记表示客户已提交支付
      // 但实际上，客户点击 Pay Now 应该表示已支付，所以我们将状态设为 pending 等待确认
      await orderService.updateOrder(orderId, {
        paymentStatus: 'pending',
      });
      setOrders(orders.map(order =>
        order.id === orderId
          ? { ...order, paymentStatus: 'pending' as const }
          : order
      ));
      alert('Payment submitted successfully! Please wait for admin confirmation.');
    } catch (error: any) {
      console.error('Payment error:', error);
      alert(error.message || t.paymentProcessingFailed);
    }
  };

  const handleSignContract = async (orderId: string) => {
    setContractOrderId(orderId);
    setContractFile(null);
    setContractDialogOpen(true);
  };

  const handleUploadAndSignContract = async () => {
    if (!contractOrderId) return;
    if (!contractFile) {
      alert(t.pleaseSelectContractFile);
      return;
    }
    try {
      setContractUploading(true);
      const toBase64 = (file: File) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });

      const dataUrl = await toBase64(contractFile);
      const baseFile = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      if (!baseFile) {
        alert(t.contractUploadReadFailed);
        return;
      }

      await orderService.signContractWithFile(contractOrderId, contractFile.name, baseFile);

      setOrders(
        orders.map((o) => (o.id === contractOrderId ? { ...o, contractSigned: true } : o))
      );
      setContractDialogOpen(false);
      alert(t.contractUploadedSigned);
    } catch (error: any) {
      console.error('Upload contract error:', error);
      alert(error.message || t.failedToUploadContract);
    } finally {
      setContractUploading(false);
    }
  };

  const handleUploadIdentityDocuments = async (orderId: string) => {
    setIdentityDocumentsOrderId(orderId);
    setIdentityDocumentsFile(null);
    setIdentityDocumentsDialogOpen(true);
  };

  const handleUploadIdentityDocumentsFile = async () => {
    if (!identityDocumentsOrderId) return;
    if (!identityDocumentsFile) {
      alert(t.pleaseSelectIdentityDocumentsFile);
      return;
    }
    try {
      setIdentityDocumentsUploading(true);
      const toBase64 = (file: File) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });

      const dataUrl = await toBase64(identityDocumentsFile);
      const baseFile = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      if (!baseFile) {
        alert(t.contractUploadReadFailed);
        return;
      }

      await orderService.uploadIdentityDocuments(identityDocumentsOrderId, identityDocumentsFile.name, baseFile);

      // 重新加载订单数据以获取更新后的文件
      if (customerRowId) {
        const ordersRes = await orderService.getOrders({ customerId: customerRowId }, 1, 500);
        if (ordersRes.data && Array.isArray(ordersRes.data)) {
          const transformedOrders = ordersRes.data.map((item: any) => transformOrderFromNocoly(item));
          setOrders(transformedOrders);
        }
      }

      setIdentityDocumentsDialogOpen(false);
      alert(t.identityDocumentsUploaded);
    } catch (error: any) {
      console.error('Upload identity documents error:', error);
      alert(error.message || t.failedToUploadIdentityDocuments);
    } finally {
      setIdentityDocumentsUploading(false);
    }
  };

  const handleSubmitSellListing = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedOrder = orders.find(o => o.id === newSellListing.originalOrderId);
    if (!selectedOrder) {
      alert(t.pleaseSelectValidOrder);
      return;
    }

    try {
      if (!customerRowId) {
        alert(t.customerProfileNotFoundShort);
        return;
      }
      if (!sellPhotos || sellPhotos.length < 1) {
        alert(t.pleaseUploadAtLeastOnePhoto);
        return;
      }
      const listingData = transformSellListingToNocoly({
        // 该表的 CustomerName 字段为关联记录，值应为 Customers.rowid
        customerId: user.id, // 保留冗余字段（没有控件映射会被忽略）
        customerName: customerRowId,
      originalOrderId: newSellListing.originalOrderId,
      carBrand: selectedOrder.carBrand,
      carModel: selectedOrder.carModel,
      year: selectedOrder.carYear,
      askingPrice: parseInt(newSellListing.askingPrice),
      mileage: parseInt(newSellListing.mileage),
      description: newSellListing.description,
        fuelType: newSellListing.fuelType,
        transmission: newSellListing.transmission,
        carCategory: newSellListing.carCategory,
        carColor: newSellListing.carColor,
        engine: newSellListing.engine,
      });

      const toBase64 = (file: File) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });

      const photosPayload = await Promise.all(
        sellPhotos.map(async (f) => {
          const dataUrl = await toBase64(f);
          const baseFile = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          return { fileName: f.name, baseFile };
        })
      );

      const response = await sellListingService.createSellListingWithPhotos(listingData, photosPayload);

      // 检查API响应是否成功
      if (response.code !== 0 && response.code !== 200 && !response.success) {
        const errorMsg = response.message || response.error_msg || '创建失败，请检查Nocoly配置';
        throw new Error(errorMsg);
      }

      // 不依赖 response.data（有些 addRow 只返回 rowid，不返回完整字段），先做"乐观展示"
      const today = new Date().toISOString().split('T')[0];
      const createdId =
        (response.data as any)?.id || (response.data as any)?.rowid || (response.data as any)?._id || `tmp-${Date.now()}`;

      setSellListings((prev) => [
        {
          id: String(createdId),
      originalOrderId: newSellListing.originalOrderId,
      carBrand: selectedOrder.carBrand,
      carModel: selectedOrder.carModel,
      year: selectedOrder.carYear,
      askingPrice: parseInt(newSellListing.askingPrice),
      mileage: parseInt(newSellListing.mileage),
      condition: '', // condition 字段已移除，保留空字符串以兼容接口
      description: newSellListing.description,
      status: 'pending',
          submittedDate: today,
          feedback: undefined,
          photos: sellPhotos.map((f) => f.name),
        },
        ...prev,
      ]);

    setSellDialogOpen(false);
    setNewSellListing({
      originalOrderId: '',
      askingPrice: '',
      mileage: '',
      description: '',
      fuelType: '',
      transmission: '',
      carCategory: '',
      carColor: '',
      engine: '',
    });
      setSellPhotos([]);

      // 再从 Nocoly 同步一次（如果接口返回了完整 data，会覆盖到最新）
      try {
        const latest = await sellListingService.getSellListings(undefined, 1, 500);
        if (latest.data && Array.isArray(latest.data)) {
          const normalizedUserName = (user.name || '').trim().toLowerCase();
          const extractAssocIds = (val: any): string[] => {
            if (val == null) return [];
            const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (typeof val === 'string') {
              const s = val.trim();
              if (!s) return [];
              if (s.startsWith('[') || s.startsWith('{')) {
                try {
                  return extractAssocIds(JSON.parse(s));
                } catch {
                  // ignore
                }
              }
              if (s.includes(',')) {
                const parts = s.split(',').map((x) => x.trim()).filter(Boolean);
                if (parts.length > 1 && parts.every((p) => uuidRe.test(p))) return parts;
              }
              return [s];
            }
            if (Array.isArray(val)) return val.flatMap(extractAssocIds);
            if (typeof val === 'object') {
              const rid =
                (val as any).rowid || (val as any).rowId || (val as any).id || (val as any).sid || (val as any).sourceValue;
              if (typeof rid === 'string') return [rid];
              if (Array.isArray((val as any).rowIds)) return (val as any).rowIds.filter((x: any) => typeof x === 'string');
              const v = (val as any).value;
              if (typeof v === 'string' || Array.isArray(v) || (v && typeof v === 'object')) return extractAssocIds(v);
            }
            return [];
          };
          const customersCustomerIdControlId = getControlIdMap('customers')?.customerId;
          const extractUsersRowIdsFromCustomerAssoc = (val: any): string[] => {
            if (!val) return [];
            if (typeof val === 'string') return extractAssocIds(val);
            if (Array.isArray(val)) return val.flatMap(extractUsersRowIdsFromCustomerAssoc);
            if (typeof val === 'object') {
              const raw =
                (val as any).customerId ??
                (customersCustomerIdControlId ? (val as any)[customersCustomerIdControlId] : undefined) ??
                (val as any).CustomerId ??
                (val as any).CustomerID;
              return extractAssocIds(raw);
            }
            return [];
          };
          const isMine = (s: any): boolean => {
            // 你的口径：SellListing -> CustomerName(关联Customers) -> CustomerID(关联Users) -> Users.id
            const idsViaCustomer = extractUsersRowIdsFromCustomerAssoc(s.customerName);
            if (idsViaCustomer.includes(user.id)) return true;
            const cIds = extractAssocIds(s.customerName);
            if (cIds.includes(customerRowId)) return true;
            const uIds = extractAssocIds(s.customerId);
            if (uIds.includes(user.id)) return true;
            if (typeof s.customerName === 'string' && normalizedUserName) {
              if (s.customerName.trim().toLowerCase() === normalizedUserName) return true;
            }
            if (s.customerName && typeof s.customerName === 'object' && normalizedUserName) {
              const name =
                String((s.customerName as any).name || (s.customerName as any).displayName || (s.customerName as any).text || '').trim().toLowerCase();
              if (name && name === normalizedUserName) return true;
            }
            return false;
          };

          const synced = latest.data.filter(isMine).map((item: any) => transformSellListingFromNocoly(item));
          // 关键：避免“同步请求返回空/过滤没命中”把刚乐观插入的列表覆盖成空
          if (synced.length > 0) {
            setSellListings(synced);
          } else {
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.warn('[SellListings] sync returned 0 matched rows; keep existing list to avoid wiping UI');
            }
          }
        }
      } catch (syncErr) {
        // 不阻断：保持乐观展示
        console.warn('Sync sell listings failed:', syncErr);
      }

    alert(t.listingSubmittedForReview);
    } catch (error: any) {
      console.error('Submit sell listing error:', error);
      alert(error.message || t.failedToSubmitSellListing);
    }
  };

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!customerRowId) {
        alert(t.customerProfileNotFoundShort);
        return;
      }
      if (!supportTicket.issueType || !supportTicket.message) {
        alert(t.pleaseFillIssueTypeAndMessage);
        return;
      }

      const payload = transformSupportTicketToNocoly({
        customerName: customerRowId,
        orderId: supportTicket.orderId || undefined,
        issueType: supportTicket.issueType,
        message: supportTicket.message,
        status: 'open',
      });

      const res = await supportTicketService.createSupportTicket(payload);
      const createdId =
        (res.data as any)?.id || (res.data as any)?.rowid || (res.data as any)?._id || `tmp-${Date.now()}`;
      const today = new Date().toISOString().split('T')[0];

      // 乐观插入：避免“提交成功但列表没刷新/过滤未命中”导致用户误解
      setSupportTickets((prev) => [
        {
          id: String(createdId),
          issueType: supportTicket.issueType,
          status: 'open',
          message: supportTicket.message,
          createdDate: today,
          updatedDate: today,
        },
        ...prev,
      ]);

      setSupportDialogOpen(false);
      setSupportTicket({ orderId: '', issueType: '', message: '' });

      // 触发一次全量 reload（复用既有 loadData 的过滤逻辑）
      setReloadKey((k) => k + 1);

      alert(t.supportTicketSubmitted);
    } catch (error: any) {
      console.error('Submit support ticket error:', error);
      alert(error.message || t.failedToSubmitSupportTicket);
    }
  };

  const getSellStatusBadge = (status: SellListing['status']) => {
    const statusConfig: Record<SellListing['status'], { label: string; className: string }> = {
      pending: { label: 'Pending Review', className: 'bg-yellow-100 text-yellow-800' },
      'At the Supplier': { label: 'At the Supplier', className: 'bg-green-100 text-green-800' },
      'Chinise port': { label: 'Chinise port', className: 'bg-blue-100 text-blue-800' },
      'Intransit': { label: 'Intransit', className: 'bg-blue-100 text-blue-800' },
      'Algerian Port': { label: 'Algerian Port', className: 'bg-indigo-100 text-indigo-800' },
      'Costom clearance': { label: 'Costom clearance', className: 'bg-purple-100 text-purple-800' },
      'At the Client place': { label: 'At the Client place', className: 'bg-green-100 text-green-800' },
    };
    const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800' };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const canClientDeleteListing = (status: SellListing['status']) => {
    // 最小安全策略：客户只可删除pending状态的提交
    return status === 'pending';
  };

  const handleDeleteListing = async (listing: SellListing) => {
    if (!canClientDeleteListing(listing.status)) {
      alert(t.cannotDeleteApproved);
      return;
    }
    const ok = window.confirm(t.confirmDeleteListing);
    if (!ok) return;
    try {
      setDeletingListingId(listing.id);
      await sellListingService.deleteSellListing(listing.id);
      setSellListings((prev) => prev.filter((x) => x.id !== listing.id));
      alert(t.deleteListingSuccess);
    } catch (e: any) {
      console.error('Delete sell listing error:', e);
      alert(e?.message || t.deleteListingFailed);
    } finally {
      setDeletingListingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-blue-600 mb-2">My Dashboard</h1>
        <p className="text-gray-600">Welcome back, {user.name}!</p>
      </div>

      {(loading || error || !customerRowId) && (
        <div className="mb-6 space-y-3">
          {loading && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{t.loadingData}</AlertDescription>
            </Alert>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {!loading && !error && !customerRowId && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {t.customerProfileNotFoundLong}
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      <Tabs defaultValue="orders" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-8">
          <TabsTrigger value="orders">
            <ShoppingCart className="w-4 h-4 mr-2" />
            My Orders
          </TabsTrigger>
          <TabsTrigger value="sell">
            <Upload className="w-4 h-4 mr-2" />
            Sell My Car
          </TabsTrigger>
          <TabsTrigger value="support">
            <MessageSquare className="w-4 h-4 mr-2" />
            Support
          </TabsTrigger>
        </TabsList>

        {/* Orders Tab */}
        <TabsContent value="orders" className="space-y-6">
          <div className="space-y-4">
            {!loading && orders.length === 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{t.noOrdersFound}</AlertDescription>
              </Alert>
            )}
            {orders.map((order) => {
              const statusInfo = getStatusInfo(order.status);
              const StatusIcon = statusInfo.icon;
              
              return (
                <Card key={order.id} className="border-2 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="text-blue-600">{order.carBrand} {order.carModel} ({order.carYear})</h3>
                          <Badge className={statusInfo.color}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {statusInfo.label}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                          <div>
                            <p className="text-gray-600">{t.orderNumber}</p>
                            <p>{order.ordNumber || order.id}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Order Date:</p>
                            <p>{order.orderDate}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Order Type:</p>
                            <p className="capitalize">{order.orderType}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Total Price:</p>
                            <p>{order.totalPrice.toLocaleString()} DZD</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Payment:</p>
                            <Badge className={order.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' : order.paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}>
                              {order.paymentStatus || 'Unpaid'}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-gray-600">Contract:</p>
                            {order.contractSigned ? (
                              <span className="text-green-600 flex items-center">
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Signed
                              </span>
                            ) : (
                              <span className="text-yellow-600">Pending</span>
                            )}
                          </div>
                        </div>

                        {order.tracking && (
                          <div className="bg-blue-50 p-4 rounded-lg mb-4">
                            <p className="mb-2 flex items-center gap-2">
                              <Ship className="w-4 h-4 text-blue-600" />
                              <span>Tracking Information</span>
                            </p>
                            <div className="grid grid-cols-2 gap-2 text-sm text-gray-700">
                              <p>Container: {order.tracking.containerNumber}</p>
                              <p>Vessel: {order.tracking.vesselName}</p>
                              <p>Departure: {order.tracking.departureDate}</p>
                              <p>ETA: {order.tracking.arrivalDate}</p>
                              <p className="col-span-2">Current: {order.tracking.currentLocation}</p>
                            </div>
                          </div>
                        )}

                        {Object.keys(order.documents).length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {order.documents.invoice && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  if (order.documents.invoice) {
                                    handleDownloadFile(order.documents.invoice, `Invoice-${order.ordNumber || order.id}.pdf`);
                                  }
                                }}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Invoice
                              </Button>
                            )}
                            {order.documents.contract && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  if (order.documents.contract) {
                                    handleDownloadFile(order.documents.contract, `Contract-${order.ordNumber || order.id}.pdf`);
                                  }
                                }}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Contract
                              </Button>
                            )}
                            {order.documents.billOfLading && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  if (order.documents.billOfLading) {
                                    handleDownloadFile(order.documents.billOfLading, `BillOfLading-${order.ordNumber || order.id}.pdf`);
                                  }
                                }}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Bill of Lading
                              </Button>
                            )}
                            {order.documents.inspectionReport && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  if (order.documents.inspectionReport) {
                                    handleDownloadFile(order.documents.inspectionReport, `InspectionReport-${order.ordNumber || order.id}.pdf`);
                                  }
                                }}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Inspection Report
                              </Button>
                            )}
                            {order.documents.identityDocuments && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  if (order.documents.identityDocuments) {
                                    handleDownloadFile(order.documents.identityDocuments, `IdentityDocuments-${order.ordNumber || order.id}.pdf`);
                                  }
                                }}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Identity Documents
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 lg:w-48">
                        {order.paymentStatus === 'pending' && (
                          <Button 
                            disabled 
                            className="!bg-yellow-500 !hover:bg-yellow-600 cursor-not-allowed !text-white"
                          >
                            <Clock className="w-4 h-4 mr-2" />
                            Payment Pending
                          </Button>
                        )}
                        {order.paymentStatus !== 'pending' && order.paymentStatus !== 'paid' && (
                          <Button onClick={() => handlePayment(order.id)} className="bg-green-600 hover:bg-green-700">
                            Pay Now
                          </Button>
                        )}
                        {!order.contractSigned && order.paymentStatus === 'paid' && (
                          <Button onClick={() => handleSignContract(order.id)}>
                            <FileText className="w-4 h-4 mr-2" />
                            Sign Contract
                          </Button>
                        )}
                        <Button onClick={() => handleUploadIdentityDocuments(order.id)} className="!bg-black !hover:bg-gray-800 !text-white">
                          Upload Identity Documents
                        </Button>
                        <Button variant="outline" onClick={() => setSelectedOrder(order)}>
                          View Details
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Sell My Car Tab */}
        <TabsContent value="sell" className="space-y-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You can only list cars that were originally purchased through AliExports Auto
            </AlertDescription>
          </Alert>

          <Dialog open={sellDialogOpen} onOpenChange={setSellDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Upload className="w-4 h-4 mr-2" />
                Create New Listing
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>List Your Car for Sale</DialogTitle>
                <DialogDescription>
                  Only cars purchased from AliExports can be listed
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitSellListing} className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Your Order *</Label>
                  <Select
                    value={newSellListing.originalOrderId}
                    onValueChange={(value) => setNewSellListing({ ...newSellListing, originalOrderId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an order" />
                    </SelectTrigger>
                    <SelectContent>
                      {orders
                        // 更合理的"可卖车订单"口径：至少已付款并已签合同（或已到达）
                        .filter((o) => (o.paymentStatus === 'paid' && o.contractSigned) || o.status === 'arrived_to_algerian_port')
                        .map((order) => (
                        <SelectItem key={order.id} value={order.id}>
                          {(order.ordNumber || order.id)} - {order.carBrand} {order.carModel} ({order.carYear})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Asking Price (DZD) *</Label>
                    <Input
                      type="number"
                      value={newSellListing.askingPrice}
                      onChange={(e) => setNewSellListing({ ...newSellListing, askingPrice: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Current Mileage (km) *</Label>
                    <Input
                      type="number"
                      value={newSellListing.mileage}
                      onChange={(e) => setNewSellListing({ ...newSellListing, mileage: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Car Category *</Label>
                    <Select
                      value={newSellListing.carCategory}
                      onValueChange={(value) => setNewSellListing({ ...newSellListing, carCategory: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select car category" />
                      </SelectTrigger>
                      <SelectContent>
                        {getDropdownOptions('carCategory').map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Car Color *</Label>
                    <Select
                      value={newSellListing.carColor}
                      onValueChange={(value) => setNewSellListing({ ...newSellListing, carColor: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select car color" />
                      </SelectTrigger>
                      <SelectContent>
                        {getDropdownOptions('carColor').map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Fuel Type *</Label>
                    <Input
                      type="text"
                      value={newSellListing.fuelType}
                      onChange={(e) => setNewSellListing({ ...newSellListing, fuelType: e.target.value })}
                      placeholder="e.g., Petrol, Diesel, Hybrid, Electric"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Transmission *</Label>
                    <Select
                      value={newSellListing.transmission}
                      onValueChange={(value) => setNewSellListing({ ...newSellListing, transmission: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select transmission" />
                      </SelectTrigger>
                      <SelectContent>
                        {getDropdownOptions('transmission').map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Engine *</Label>
                    <Select
                      value={newSellListing.engine}
                      onValueChange={(value) => setNewSellListing({ ...newSellListing, engine: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select engine" />
                      </SelectTrigger>
                      <SelectContent className="!max-h-[180px]">
                        {getDropdownOptions('engine').map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea
                    value={newSellListing.description}
                    onChange={(e) => setNewSellListing({ ...newSellListing, description: e.target.value })}
                    rows={4}
                    placeholder="Describe your car's condition, features, service history..."
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Upload Photos (minimum 5)</Label>
                  <Input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => setSellPhotos(Array.from(e.target.files || []))}
                  />
                </div>

                <Button type="submit" className="w-full">Submit for Review</Button>
              </form>
            </DialogContent>
          </Dialog>

          <div className="space-y-4">
            {sellListings.length === 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No sell listings yet.</AlertDescription>
              </Alert>
            )}

            <div className="flex items-center justify-between">
              <div />
              <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
                Refresh
              </Button>
            </div>

            {sellListings.length === 0 && sellListingsDebug && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Debug: fetched={sellListingsDebug.fetched}, matched={sellListingsDebug.matched}, cRowId=
                  {sellListingsDebug.cRowId || 'null'}, userId={sellListingsDebug.userId}, userName=
                  {sellListingsDebug.userName}
                </AlertDescription>
              </Alert>
            )}
            {sellListings.map((listing) => (
              <Card key={listing.id} className="border-2">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3>{listing.carBrand} {listing.carModel} ({listing.year})</h3>
                        {getSellStatusBadge(listing.status)}
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p>Listing ID: {listing.id}</p>
                        <p>
                          Original Order: {listing.originalOrderNumber || listing.originalOrderId || '-'}
                        </p>
                        <p>Asking Price: {listing.askingPrice.toLocaleString()} DZD</p>
                        <p>Mileage: {listing.mileage.toLocaleString()} km</p>
                        <p>Condition: {listing.condition}</p>
                        {listing.submittedDate && <p>Submitted: {listing.submittedDate}</p>}
                        {listing.feedback && (
                          <Alert variant="destructive" className="mt-2">
                            <AlertDescription>{listing.feedback}</AlertDescription>
                          </Alert>
                        )}
                      </div>

                      {Array.isArray(listing.photos) && listing.photos.length > 0 && (
                        <div className="mt-4 flex gap-3 flex-wrap">
                          {listing.photos.slice(0, 6).map((u, idx) => (
                            <img
                              key={`${listing.id}-photo-${idx}`}
                              src={u}
                              alt={`photo-${idx + 1}`}
                              className="w-24 h-16 object-cover rounded border"
                              onError={(e) => {
                                const img = e.currentTarget;
                                img.onerror = null;
                                img.src =
                                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64"><rect width="100%25" height="100%25" fill="%23f3f4f6"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-size="10">No Image</text></svg>';
                              }}
                            />
                          ))}
                    </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      {canClientDeleteListing(listing.status) && (
                        <Button
                          variant="destructive"
                          onClick={() => handleDeleteListing(listing)}
                          disabled={deletingListingId === listing.id}
                        >
                          {deletingListingId === listing.id ? t.deleting : t.delete}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Support Tab */}
        <TabsContent value="support" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact Support</CardTitle>
              <CardDescription>Get help with your orders and inquiries</CardDescription>
            </CardHeader>
            <CardContent>
              <Dialog open={supportDialogOpen} onOpenChange={setSupportDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Create Support Ticket
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Submit Support Ticket</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmitSupport} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Related Order</Label>
                      <Select
                        value={supportTicket.orderId}
                        onValueChange={(value) => setSupportTicket({ ...supportTicket, orderId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select an order" />
                        </SelectTrigger>
                        <SelectContent>
                          {orders.map((order) => (
                            <SelectItem key={order.id} value={order.id}>
                              {(order.ordNumber || order.id)} - {order.carBrand} {order.carModel}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Issue Type *</Label>
                      <Select
                        value={supportTicket.issueType}
                        onValueChange={(value) => setSupportTicket({ ...supportTicket, issueType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select issue type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="payment">Payment Issue</SelectItem>
                          <SelectItem value="shipping">Shipping Delay</SelectItem>
                          <SelectItem value="documentation">Documentation</SelectItem>
                          <SelectItem value="quality">Quality Issue</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Message *</Label>
                      <Textarea
                        value={supportTicket.message}
                        onChange={(e) => setSupportTicket({ ...supportTicket, message: e.target.value })}
                        rows={6}
                        placeholder="Describe your issue..."
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">Submit Ticket</Button>
                  </form>
                </DialogContent>
              </Dialog>

              <div className="mt-6">
                <h3 className="mb-4">Recent Tickets</h3>
                <div className="space-y-3">
                  {supportTickets.length === 0 ? (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>No tickets yet.</AlertDescription>
                    </Alert>
                  ) : (
                    supportTickets.map((tk) => (
                      <Card key={tk.id}>
                    <CardContent className="p-4">
                          <div className="flex justify-between items-start gap-4">
                            <div className="min-w-0">
                              <p className="mb-1">Ticket #{tk.ticketNumber || tk.id}</p>
                              <p className="text-gray-600 text-sm break-words">
                                {tk.issueType || '-'}: {tk.message || '-'}
                              </p>
                              {tk.createdDate && (
                                <p className="text-gray-500 text-sm">Created: {tk.createdDate}</p>
                              )}
                        </div>
                            <Badge className="bg-blue-100 text-blue-800">{tk.status || 'open'}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Order Detail Dialog */}
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                {t.orderDetailsTitle} {selectedOrder.ordNumber || selectedOrder.id}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              {/* 车辆图片 */}
              {(() => {
                const vehicleImage = getVehicleImage(selectedOrder);
                return vehicleImage ? (
                  <div className="w-full">
                    <p className="text-gray-600 text-sm mb-2">Vehicle Image</p>
                    <div className="relative w-full h-64 rounded-lg overflow-hidden border">
                      <img
                        src={vehicleImage}
                        alt={`${selectedOrder.carBrand} ${selectedOrder.carModel}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const img = e.currentTarget;
                          img.onerror = null;
                          img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%25" height="100%25" fill="%23f3f4f6"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-size="20">No Image Available</text></svg>';
                        }}
                      />
                    </div>
                  </div>
                ) : null;
              })()}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-600 text-sm">Vehicle</p>
                  <p>{selectedOrder.carBrand} {selectedOrder.carModel} ({selectedOrder.carYear})</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Status</p>
                  <Badge className={getStatusInfo(selectedOrder.status).color}>
                    {getStatusInfo(selectedOrder.status).label}
                  </Badge>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Car Price</p>
                  <p>{selectedOrder.price.toLocaleString()} DZD</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Shipping Cost</p>
                  <p>{selectedOrder.ServicesGalore.toLocaleString()} DZD</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Total Price</p>
                  <p>{selectedOrder.totalPrice.toLocaleString()} DZD</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Order Date</p>
                  <p>{selectedOrder.orderDate}</p>
                </div>
              </div>

              {selectedOrder.tracking && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="mb-3 flex items-center gap-2">
                    <Ship className="w-5 h-5 text-blue-600" />
                    Shipping Tracking
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Container Number:</span>
                      <span>{selectedOrder.tracking.containerNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vessel Name:</span>
                      <span>{selectedOrder.tracking.vesselName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Departure Date:</span>
                      <span>{selectedOrder.tracking.departureDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Expected Arrival:</span>
                      <span>{selectedOrder.tracking.arrivalDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Current Location:</span>
                      <span>{selectedOrder.tracking.currentLocation}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Contract Upload Dialog */}
      <Dialog open={contractDialogOpen} onOpenChange={setContractDialogOpen}>
        <DialogContent className={`max-w-lg ${isRTL ? 'rtl' : 'ltr'}`}>
          <DialogHeader>
            <DialogTitle>{t.uploadContractTitle}</DialogTitle>
            <DialogDescription>
              {t.uploadContractDescription}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t.contractFile}</Label>
              <Input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setContractFile(e.target.files?.[0] || null)}
              />
              {contractFile && (
                <p className="text-sm text-gray-600">
                  {t.selected} {contractFile.name}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setContractDialogOpen(false)} disabled={contractUploading}>
                {t.cancel}
              </Button>
              <Button onClick={handleUploadAndSignContract} disabled={contractUploading || !contractFile}>
                {contractUploading ? t.uploading : t.uploadAndSign}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload Identity Documents Dialog */}
      <Dialog open={identityDocumentsDialogOpen} onOpenChange={setIdentityDocumentsDialogOpen}>
        <DialogContent className={`max-w-lg ${isRTL ? 'rtl' : 'ltr'}`}>
          <DialogHeader>
            <DialogTitle>{t.uploadIdentityDocumentsTitle}</DialogTitle>
            <DialogDescription>
              {t.uploadIdentityDocumentsDescription}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t.identityDocumentsFile}</Label>
              <Input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setIdentityDocumentsFile(e.target.files?.[0] || null)}
              />
              {identityDocumentsFile && (
                <p className="text-sm text-gray-600">
                  {t.selected} {identityDocumentsFile.name}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIdentityDocumentsDialogOpen(false)} disabled={identityDocumentsUploading}>
                {t.cancel}
              </Button>
              <Button onClick={handleUploadIdentityDocumentsFile} disabled={identityDocumentsUploading || !identityDocumentsFile}>
                {identityDocumentsUploading ? t.uploading : t.upload}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
