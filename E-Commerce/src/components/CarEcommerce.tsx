import { useState, useEffect } from 'react';
import { User } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Search, Car, DollarSign, Gauge, Fuel, FileText } from 'lucide-react';
import { vehicleService, customRequestService, orderService, sellListingService } from '../services/nocoly.service';
import { transformSellListingFromNocoly, transformVehicleFromNocoly } from '../utils/dataTransform';
import { getCustomerProfileByUserRowId, getCustomerRowIdByUserRowId } from '../utils/nocolyCustomer';
import { getControlIdMap } from '../config/nocolyControlMap';

interface CarEcommerceProps {
  language: 'en' | 'fr' | 'ar';
  onLanguageChange: (lang: 'en' | 'fr' | 'ar') => void;
  currentUser: User | null;
  onGoToDashboard?: () => void;
}

export interface CarListing {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  type: 'new' | 'used';
  source: 'company' | 'client';
  image: string;
  mileage?: number;
  fuelType: string;
  transmission: string;
  description: string;
  seller?: string;
  stock: number;
}

const translations = {
  en: {
    title: 'Browse Cars - China to Algeria Export',
    companyCars: 'AliExports Inventory',
    clientCars: 'Client Cars',
    clientVehiclesNote: 'All client vehicles were originally sourced through our platform',
    requestCustom: 'Request Custom Car',
    search: 'Search',
    brand: 'Brand',
    model: 'Model',
    year: 'Year',
    price: 'Price',
    currency: 'DZD',
    mileage: 'Mileage',
    km: 'km',
    fuelType: 'Fuel Type',
    transmission: 'Transmission',
    viewDetails: 'View Details',
    orderNow: 'Order Now',
    inStock: 'In Stock',
    customOrder: 'Custom Sourcing Request',
    loginRequired: 'Please login to place orders',
    verifiedBySeller: 'Verified by AliExports',
    placeOrder: 'Place Order',
    shippingCostLabel: 'Shipping Cost',
    departurePortLabel: 'Departure Port',
    arrivalPortLabel: 'Arrival Port',
    paymentStatusLabel: 'Payment Status',
    contractSignedLabel: 'Contract Signed',
    yes: 'Yes',
    cancel: 'Cancel',
    createOrder: 'Create Order',
    selectStatus: 'Select status',
    customerProfileNotFound: 'Customer profile not found. Please complete registration / contact support.',
    invalidShippingCost: 'Please enter a valid shipping cost.',
    orderCreatedRedirect: 'Order created successfully! Redirecting to your dashboard...',
    failedToCreateOrder: 'Failed to create order',
    descriptionLabel: 'Description',
    sellerLabel: 'Seller',
    units: 'units',
    exampleShanghai: 'e.g., Shanghai',
    exampleAlgiers: 'e.g., Algiers',
  },
  fr: {
    title: 'Parcourir les Voitures - Export Chine vers Algérie',
    companyCars: 'Inventaire AliExports',
    clientCars: 'Voitures Client',
    clientVehiclesNote: 'Tous les véhicules clients proviennent de notre plateforme',
    requestCustom: 'Demander une Voiture Personnalisée',
    search: 'Rechercher',
    brand: 'Marque',
    model: 'Modèle',
    year: 'Année',
    price: 'Prix',
    currency: 'DZD',
    mileage: 'Kilométrage',
    km: 'km',
    fuelType: 'Type de Carburant',
    transmission: 'Transmission',
    viewDetails: 'Voir Détails',
    orderNow: 'Commander Maintenant',
    inStock: 'En Stock',
    customOrder: 'Demande de Sourcing Personnalisé',
    loginRequired: 'Veuillez vous connecter pour passer des commandes',
    verifiedBySeller: 'Vérifié par AliExports',
    placeOrder: 'Passer commande',
    shippingCostLabel: 'Frais de livraison',
    departurePortLabel: 'Port de départ',
    arrivalPortLabel: "Port d'arrivée",
    paymentStatusLabel: 'Statut du paiement',
    contractSignedLabel: 'Contrat signé',
    yes: 'Oui',
    cancel: 'Annuler',
    createOrder: 'Créer la commande',
    selectStatus: 'Sélectionner un statut',
    customerProfileNotFound: 'Profil client introuvable. Veuillez terminer l’inscription / contacter le support.',
    invalidShippingCost: 'Veuillez saisir des frais de livraison valides.',
    orderCreatedRedirect: 'Commande créée avec succès ! Redirection vers votre tableau de bord…',
    failedToCreateOrder: 'Échec de la création de la commande',
    descriptionLabel: 'Description',
    sellerLabel: 'Vendeur',
    units: 'unités',
    exampleShanghai: 'ex. Shanghai',
    exampleAlgiers: 'ex. Alger',
  },
  ar: {
    title: 'تصفح السيارات - تصدير من الصين إلى الجزائر',
    companyCars: 'مخزون AliExports',
    clientCars: 'سيارات العملاء',
    clientVehiclesNote: 'جميع سيارات العملاء تم الحصول عليها عبر منصتنا',
    requestCustom: 'طلب سيارة مخصصة',
    search: 'بحث',
    brand: 'العلامة التجارية',
    model: 'الطراز',
    year: 'السنة',
    price: 'السعر',
    currency: 'دج',
    mileage: 'المسافة المقطوعة',
    km: 'كم',
    fuelType: 'نوع الوقود',
    transmission: 'ناقل الحركة',
    viewDetails: 'عرض التفاصيل',
    orderNow: 'اطلب الآن',
    inStock: 'متوفر',
    customOrder: 'طلب توريد مخصص',
    loginRequired: 'يرجى تسجيل الدخول لتقديم الطلبات',
    verifiedBySeller: 'معتمد من AliExports',
    placeOrder: 'تقديم طلب',
    shippingCostLabel: 'تكلفة الشحن',
    departurePortLabel: 'ميناء المغادرة',
    arrivalPortLabel: 'ميناء الوصول',
    paymentStatusLabel: 'حالة الدفع',
    contractSignedLabel: 'تم توقيع العقد',
    yes: 'نعم',
    cancel: 'إلغاء',
    createOrder: 'إنشاء الطلب',
    selectStatus: 'اختر الحالة',
    customerProfileNotFound: 'لم يتم العثور على ملف العميل. يرجى إكمال التسجيل / التواصل مع الدعم.',
    invalidShippingCost: 'يرجى إدخال تكلفة شحن صحيحة.',
    orderCreatedRedirect: 'تم إنشاء الطلب بنجاح! جارٍ تحويلك إلى لوحة التحكم…',
    failedToCreateOrder: 'فشل إنشاء الطلب',
    descriptionLabel: 'الوصف',
    sellerLabel: 'البائع',
    units: 'وحدة',
    exampleShanghai: 'مثال: شنغهاي',
    exampleAlgiers: 'مثال: الجزائر',
  },
};

// 车辆数据将从 Nocoly OpenAPI 获取
// TODO: 使用 vehicleService.getVehicles() 获取数据
const mockCars: CarListing[] = [];

export function CarEcommerce({ language, onLanguageChange, currentUser, onGoToDashboard }: CarEcommerceProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [customOrderOpen, setCustomOrderOpen] = useState(false);
  const [selectedCar, setSelectedCar] = useState<CarListing | null>(null);
  const [cars, setCars] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [orderingCarId, setOrderingCarId] = useState<string | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderCar, setOrderCar] = useState<CarListing | null>(null);
  const [orderForm, setOrderForm] = useState({
    shippingCost: '',
    departurePort: '',
    arrivalPort: '',
    paymentStatus: 'pending' as 'pending' | 'paid' | 'refunded',
    contractSigned: false,
  });

  // 从 Nocoly OpenAPI 加载车辆数据
  useEffect(() => {
    const loadCars = async () => {
      try {
        setLoading(true);
        setError('');
        const [vehiclesRes, sellListingsRes] = await Promise.all([
          vehicleService.getVehicles(undefined, 1, 500),
          sellListingService.getSellListings(undefined, 1, 500),
        ]);

        const isTruthy = (raw: any): boolean => {
          if (raw === true || raw === 1) return true;
          if (raw === false || raw === 0) return false;
          if (raw == null) return false;
          if (typeof raw === 'string') {
            const s = raw.trim().toLowerCase();
            return s === 'true' || s === 'yes' || s === '1' || s === 'y';
          }
          if (typeof raw === 'object') {
            const v = (raw as any).value ?? (raw as any).text ?? (raw as any).name ?? (raw as any).label;
            if (v !== undefined && v !== null && v !== raw) return isTruthy(v);
          }
          return false;
        };

        const toLowerText = (raw: any): string => {
          if (raw == null) return '';
          if (typeof raw === 'string') return raw.trim().toLowerCase();
          if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw).trim().toLowerCase();
          if (Array.isArray(raw)) return toLowerText(raw[0]);
          if (typeof raw === 'object') {
            const v = (raw as any).value ?? (raw as any).text ?? (raw as any).name ?? (raw as any).label;
            if (v !== undefined && v !== null && v !== raw) return toLowerText(v);
          }
          return String(raw).trim().toLowerCase();
        };
        
        const merged: CarListing[] = [];

        if (vehiclesRes.data && Array.isArray(vehiclesRes.data)) {
          const vMap = getControlIdMap('vehicles') || {};
          // DEV 调试：确认 Vehicles.image 的原始结构 & 解析后的 image URL
          if (import.meta.env.DEV && vehiclesRes.data[0]) {
            // eslint-disable-next-line no-console
            console.log('[Vehicles] first row raw:', vehiclesRes.data[0]);
            // eslint-disable-next-line no-console
            console.log('[Vehicles] first row keys:', Object.keys(vehiclesRes.data[0] as any));
            // eslint-disable-next-line no-console
            console.log('[Vehicles] map(source/verified):', { source: (vMap as any).source, verified: (vMap as any).verified });
            // eslint-disable-next-line no-console
            console.log('[Vehicles] first row raw image field:', (vehiclesRes.data[0] as any)?.image);
          }
          // Company inventory：source=company 全部展示
          const companyVehicleRows = vehiclesRes.data.filter((r: any) => {
            const rawSource = (r as any).source ?? ((vMap as any).source ? (r as any)[(vMap as any).source] : undefined);
            return toLowerText(rawSource || 'company') === 'company';
          });
          // Client cars：source=client (no longer requiring verified flag)
          const clientVehicleRows = vehiclesRes.data.filter(
            (r: any) => {
              const rawSource = (r as any).source ?? ((vMap as any).source ? (r as any)[(vMap as any).source] : undefined);
              return toLowerText(rawSource) === 'client';
            }
          );

          const transformedCars = [...companyVehicleRows, ...clientVehicleRows].map((item: any) =>
            transformVehicleFromNocoly(item)
          );
          if (import.meta.env.DEV && transformedCars[0]) {
            // eslint-disable-next-line no-console
            console.log('[Vehicles] first row transformed image:', (transformedCars[0] as any)?.image);
          }
          merged.push(...transformedCars);
        }

        if (sellListingsRes.data && Array.isArray(sellListingsRes.data)) {
          // Client verified cars：SellListings.status=approved
          const approvedRows = sellListingsRes.data.filter(
            (r: any) => String(r?.status || '').toLowerCase() === 'approved'
          );
          const listingCars: CarListing[] = approvedRows
            .map((r: any) => transformSellListingFromNocoly(r))
            .map((sl: any) => {
              const firstPhoto = Array.isArray(sl?.photos) ? sl.photos[0] : '';
              return {
                id: `sl-${sl.id}`,
                brand: sl.carBrand || '',
                model: sl.carModel || '',
                year: Number(sl.year) || 0,
                price: Number(sl.askingPrice) || 0,
                type: 'used',
                source: 'client',
                image: firstPhoto || '',
                mileage: sl.mileage ? Number(sl.mileage) : undefined,
                fuelType: '',
                transmission: '',
                description: sl.description || '',
                seller: undefined,
                stock: 0,
              } as CarListing;
            });
          merged.push(...listingCars);
        }

        setCars(merged);
      } catch (error: any) {
        console.error('加载车辆数据失败:', error);
        setError(error.message || '加载车辆数据失败');
        setCars([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadCars();
  }, []);
  const [customOrderForm, setCustomOrderForm] = useState({
    brand: '',
    model: '',
    year: '',
    maxMileage: '',
    budget: '',
    fuelType: '',
    transmission: '',
    condition: '',
    port: '',
    additionalRequirements: '',
  });

  const t = translations[language];
  const isRTL = language === 'ar';

  const filteredCars = cars.filter(car =>
    car.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    car.model.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const companyCars = filteredCars.filter(car => car.source === 'company');
  const clientCars = filteredCars.filter(car => car.source === 'client');

  const handleCustomOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      alert(t.loginRequired);
      return;
    }

    try {
      const customerRowId = await getCustomerRowIdByUserRowId(currentUser.id, {
        email: currentUser.email,
        name: currentUser.name,
      });
      if (!customerRowId) {
        alert(t.customerProfileNotFound);
        alert(t.customerProfileNotFound);
        return;
      }
      const requestData = {
        // CustomRequests 表的 CustomerName 字段为关联记录，值应为 Customers.rowid
        customerId: currentUser.id, // 冗余字段（无控件映射会被忽略）
        customerName: customerRowId,
        brand: customOrderForm.brand,
        model: customOrderForm.model,
        year: customOrderForm.year,
        budget: Number(customOrderForm.budget) || 0,
        maxMileage: customOrderForm.maxMileage,
        fuelType: customOrderForm.fuelType,
        transmission: customOrderForm.transmission,
        condition: customOrderForm.condition,
        port: customOrderForm.port,
        additionalRequirements: customOrderForm.additionalRequirements,
      };

      await customRequestService.createCustomRequest(requestData);
      
    alert('Custom sourcing request submitted! Our team will contact you with quotes within 24-48 hours.');
    setCustomOrderOpen(false);
    setCustomOrderForm({
      brand: '',
      model: '',
      year: '',
      maxMileage: '',
      budget: '',
      fuelType: '',
      transmission: '',
      condition: '',
      port: '',
      additionalRequirements: '',
    });
    } catch (error: any) {
      console.error('提交定制请求失败:', error);
      alert(error.message || '提交失败，请稍后重试');
    }
  };

  const openOrderDialog = (car: CarListing) => {
    if (!currentUser) {
      alert(t.loginRequired);
      return;
    }
    setOrderCar(car);
    setOrderForm({
      shippingCost: '',
      departurePort: '',
      arrivalPort: '',
      paymentStatus: 'pending',
      contractSigned: false,
    });
    setOrderOpen(true);
  };

  const handleCreateOrder = async () => {
    if (!currentUser || !orderCar) return;
    try {
      setOrderingCarId(orderCar.id);

      // 获取 Customers.rowid + name：用于 customerId(关联) + customerName(文本)
      const customerProfile = await getCustomerProfileByUserRowId(currentUser.id, {
        email: currentUser.email,
        name: currentUser.name,
      });
      if (!customerProfile?.id) {
        alert(t.customerProfileNotFound);
        return;
      }

      const shippingCostNum = Number(orderForm.shippingCost || 0);
      if (!Number.isFinite(shippingCostNum) || shippingCostNum < 0) {
        alert(t.invalidShippingCost);
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      // Orders.CarYear 是“日期”控件：用 YYYY-01-01 存年
      const carYearValue = orderCar.year ? `${orderCar.year}-01-01` : '';

      await orderService.createOrder({
        // customerId：关联 Customers 表记录（Customers.rowid）
        customerId: customerProfile.id,
        // customerName：文本字段，写入客户名称（不是 rowid）
        customerName: customerProfile.name || currentUser.name,

        carBrand: orderCar.brand,
        carModel: orderCar.model,
        carYear: carYearValue,
        orderType: 'existing',
        price: orderCar.price,
        shippingCost: shippingCostNum,
        totalPrice: orderCar.price + shippingCostNum,
        status: 'negotiation',
        orderDate: today,
        paymentStatus: orderForm.paymentStatus,
        // Nocoly ContractSigned 为下拉文本（Yes/No）
        contractSigned: orderForm.contractSigned ? 'Yes' : 'No',
        departurePort: orderForm.departurePort || undefined,
        arrivalPort: orderForm.arrivalPort || undefined,
      });

      setOrderOpen(false);
      alert(t.orderCreatedRedirect);
      onGoToDashboard?.();
    } catch (err: any) {
      console.error('Create order failed:', err);
      alert(err?.message || t.failedToCreateOrder);
    } finally {
      setOrderingCarId(null);
    }
  };

  const renderCarCard = (car: CarListing) => (
    <Card key={car.id} className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="relative h-48 overflow-hidden">
        <img
          src={car.image || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%25" height="100%25" fill="%23f3f4f6"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-size="20">No Image</text></svg>'}
          alt={`${car.brand} ${car.model}`}
          className="w-full h-full object-cover"
          onError={(e) => {
            const img = e.currentTarget;
            img.onerror = null;
            img.src =
              'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%25" height="100%25" fill="%23f3f4f6"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-size="20">Image Load Failed</text></svg>';
          }}
        />
        <div className="absolute top-2 right-2 flex flex-col gap-2">
          <Badge className="bg-blue-600">
            {car.source === 'company' ? 'AliExports' : 'Client'}
          </Badge>
          {car.stock > 0 && car.source === 'company' && (
            <Badge className="bg-green-600">
              {t.inStock}: {car.stock}
            </Badge>
          )}
        </div>
      </div>
      <CardContent className="p-4">
        <div className="mb-3">
          <h3 className="text-blue-600">{car.brand} {car.model}</h3>
          <p className="text-gray-600">{car.year}</p>
          {car.source === 'client' && car.seller && (
            <p className="text-sm text-gray-500">Seller: {car.seller}</p>
          )}
        </div>
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <DollarSign className="w-4 h-4" />
            <span>{car.price.toLocaleString()} {t.currency}</span>
          </div>
          {car.mileage && (
            <div className="flex items-center gap-2 text-gray-600 text-sm">
              <Gauge className="w-4 h-4" />
              <span>{car.mileage.toLocaleString()} {t.km}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <Fuel className="w-4 h-4" />
            <span>{car.fuelType}</span>
          </div>
        </div>
        {car.source === 'client' && (
          <div className="mb-3 p-2 bg-blue-50 rounded text-xs text-blue-800">
            ✓ {t.verifiedBySeller}
          </div>
        )}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setSelectedCar(car)}>
            {t.viewDetails}
          </Button>
          <Button className="flex-1" onClick={() => openOrderDialog(car)} disabled={orderingCarId === car.id}>
            {t.orderNow}
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Language Selector */}
      <div className="flex justify-end mb-6 gap-2">
        <Button
          variant={language === 'en' ? 'default' : 'outline'}
          size="sm"
          onClick={() => onLanguageChange('en')}
        >
          English
        </Button>
        <Button
          variant={language === 'fr' ? 'default' : 'outline'}
          size="sm"
          onClick={() => onLanguageChange('fr')}
        >
          Français
        </Button>
        <Button
          variant={language === 'ar' ? 'default' : 'outline'}
          size="sm"
          onClick={() => onLanguageChange('ar')}
        >
          العربية
        </Button>
      </div>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-blue-600 mb-2">{t.title}</h1>
        <p className="text-gray-600">Premium cars exported from China to Algeria</p>
      </div>

      {/* Search and Custom Request */}
      <div className="mb-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            placeholder={t.search}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Dialog open={customOrderOpen} onOpenChange={setCustomOrderOpen}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              <Car className="w-4 h-4 mr-2" />
              {t.requestCustom}
            </Button>
          </DialogTrigger>
          <DialogContent className={`max-w-2xl max-h-[90vh] overflow-y-auto ${isRTL ? 'rtl' : 'ltr'}`}>
            <DialogHeader>
              <DialogTitle>{t.customOrder}</DialogTitle>
              <DialogDescription>
                Can't find what you're looking for? Submit a custom sourcing request
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCustomOrderSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Brand *</Label>
                  <Input
                    value={customOrderForm.brand}
                    onChange={(e) => setCustomOrderForm({ ...customOrderForm, brand: e.target.value })}
                    placeholder="Toyota, Honda, etc."
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Model *</Label>
                  <Input
                    value={customOrderForm.model}
                    onChange={(e) => setCustomOrderForm({ ...customOrderForm, model: e.target.value })}
                    placeholder="Camry, Accord, etc."
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Year *</Label>
                  <Input
                    type="number"
                    value={customOrderForm.year}
                    onChange={(e) => setCustomOrderForm({ ...customOrderForm, year: e.target.value })}
                    placeholder="2024"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Budget (DZD) *</Label>
                  <Input
                    type="number"
                    value={customOrderForm.budget}
                    onChange={(e) => setCustomOrderForm({ ...customOrderForm, budget: e.target.value })}
                    placeholder="5000000"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Mileage (km)</Label>
                  <Input
                    type="number"
                    value={customOrderForm.maxMileage}
                    onChange={(e) => setCustomOrderForm({ ...customOrderForm, maxMileage: e.target.value })}
                    placeholder="50000"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fuel Type</Label>
                  <Select
                    value={customOrderForm.fuelType}
                    onValueChange={(value) => setCustomOrderForm({ ...customOrderForm, fuelType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select fuel type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="petrol">Petrol</SelectItem>
                      <SelectItem value="diesel">Diesel</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                      <SelectItem value="electric">Electric</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Transmission</Label>
                  <Select
                    value={customOrderForm.transmission}
                    onValueChange={(value) => setCustomOrderForm({ ...customOrderForm, transmission: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select transmission" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="automatic">Automatic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Condition *</Label>
                  <Select
                    value={customOrderForm.condition}
                    onValueChange={(value) => setCustomOrderForm({ ...customOrderForm, condition: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">Brand New</SelectItem>
                      <SelectItem value="used">Used</SelectItem>
                      <SelectItem value="any">Any</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Preferred Port of Arrival *</Label>
                  <Select
                    value={customOrderForm.port}
                    onValueChange={(value) => setCustomOrderForm({ ...customOrderForm, port: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select port" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="algiers">Algiers Port</SelectItem>
                      <SelectItem value="oran">Oran Port</SelectItem>
                      <SelectItem value="annaba">Annaba Port</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Additional Requirements</Label>
                <Textarea
                  value={customOrderForm.additionalRequirements}
                  onChange={(e) => setCustomOrderForm({ ...customOrderForm, additionalRequirements: e.target.value })}
                  rows={4}
                  placeholder="Specific features, color preferences, delivery timeline, etc."
                />
              </div>
              <div className="bg-blue-50 p-4 rounded-lg text-sm text-gray-700">
                <p>Our sourcing team will:</p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Find the best suppliers in China</li>
                  <li>Negotiate competitive prices</li>
                  <li>Provide detailed quotation within 24-48 hours</li>
                  <li>Handle all export documentation and shipping</li>
                </ul>
              </div>
              <Button type="submit" className="w-full">
                Submit Custom Request
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Car Listings */}
      <Tabs defaultValue="company" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="company">{t.companyCars}</TabsTrigger>
          <TabsTrigger value="client">{t.clientCars}</TabsTrigger>
        </TabsList>
        <TabsContent value="company">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading vehicles...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600">{error}</p>
            </div>
          ) : companyCars.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No vehicles available</p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {companyCars.map(renderCarCard)}
          </div>
          )}
        </TabsContent>
        <TabsContent value="client">
          <div className="mb-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-700">
              <FileText className="w-4 h-4 inline mr-2" />
              {t.clientVehiclesNote}
            </p>
          </div>
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading vehicles...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600">{error}</p>
            </div>
          ) : clientCars.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No client vehicles available</p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clientCars.map(renderCarCard)}
          </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Car Detail Dialog */}
      {selectedCar && (
        <Dialog open={!!selectedCar} onOpenChange={() => setSelectedCar(null)}>
          <DialogContent className={`max-w-2xl ${isRTL ? 'rtl' : 'ltr'}`}>
            <DialogHeader>
              <DialogTitle>{selectedCar.brand} {selectedCar.model}</DialogTitle>
              <DialogDescription>{selectedCar.year}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <img src={selectedCar.image} alt={`${selectedCar.brand} ${selectedCar.model}`} className="w-full h-64 object-cover rounded-lg" />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-600 text-sm">{t.price}</p>
                  <p>{selectedCar.price.toLocaleString()} {t.currency}</p>
                </div>
                {selectedCar.mileage && (
                  <div>
                    <p className="text-gray-600 text-sm">{t.mileage}</p>
                    <p>{selectedCar.mileage.toLocaleString()} {t.km}</p>
                  </div>
                )}
                <div>
                  <p className="text-gray-600 text-sm">{t.fuelType}</p>
                  <p>{selectedCar.fuelType}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">{t.transmission}</p>
                  <p>{selectedCar.transmission}</p>
                </div>
                {selectedCar.source === 'company' && (
                  <div>
                    <p className="text-gray-600 text-sm">{t.inStock}</p>
                    <p>
                      {selectedCar.stock} {t.units}
                    </p>
                  </div>
                )}
              </div>
              <div>
                <p className="text-gray-600 text-sm mb-2">{t.descriptionLabel}</p>
                <p>{selectedCar.description}</p>
              </div>
              {selectedCar.seller && (
                <div>
                  <p className="text-gray-600 text-sm">{t.sellerLabel}</p>
                  <p>{selectedCar.seller}</p>
                  <p className="text-sm text-blue-600 mt-1">✓ {t.verifiedBySeller}</p>
                </div>
              )}
              <Button className="w-full" onClick={() => openOrderDialog(selectedCar)}>
                {t.orderNow}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Order Dialog */}
      <Dialog open={orderOpen} onOpenChange={setOrderOpen}>
        <DialogContent className={`max-w-xl ${isRTL ? 'rtl' : 'ltr'}`}>
          <DialogHeader>
            <DialogTitle>{t.placeOrder}</DialogTitle>
            <DialogDescription>
              {orderCar ? `${orderCar.brand} ${orderCar.model} (${orderCar.year})` : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t.shippingCostLabel}</Label>
              <Input
                type="number"
                min={0}
                value={orderForm.shippingCost}
                onChange={(e) => setOrderForm((s) => ({ ...s, shippingCost: e.target.value }))}
                placeholder="0"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.departurePortLabel}</Label>
                <Input
                  value={orderForm.departurePort}
                  onChange={(e) => setOrderForm((s) => ({ ...s, departurePort: e.target.value }))}
                  placeholder={t.exampleShanghai}
                />
              </div>
              <div className="space-y-2">
                <Label>{t.arrivalPortLabel}</Label>
                <Input
                  value={orderForm.arrivalPort}
                  onChange={(e) => setOrderForm((s) => ({ ...s, arrivalPort: e.target.value }))}
                  placeholder={t.exampleAlgiers}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.paymentStatusLabel}</Label>
                <Select
                  value={orderForm.paymentStatus}
                  onValueChange={(v) => setOrderForm((s) => ({ ...s, paymentStatus: v as any }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t.selectStatus} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">pending</SelectItem>
                    <SelectItem value="paid">paid</SelectItem>
                    <SelectItem value="refunded">refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.contractSignedLabel}</Label>
                <div className="flex items-center gap-2 h-10">
                  <input
                    type="checkbox"
                    checked={orderForm.contractSigned}
                    onChange={(e) => setOrderForm((s) => ({ ...s, contractSigned: e.target.checked }))}
                  />
                  <span className="text-sm text-gray-600">{t.yes}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <Button variant="outline" onClick={() => setOrderOpen(false)} disabled={!!orderingCarId}>
                {t.cancel}
              </Button>
              <Button onClick={handleCreateOrder} disabled={!!orderingCarId || !orderCar}>
                {t.createOrder}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
