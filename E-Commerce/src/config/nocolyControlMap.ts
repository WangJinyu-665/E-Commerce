/**
 * Nocoly 私有化 - 工作表字段(前端key) <-> 控件ID 映射
 *
 * 说明：
 * - 这里的“前端key”指的是我们前端代码/transform 后使用的字段名（小驼峰）。
 * - 控件ID来自你提供的 HAP API 字段对照截图（第一列字段ID）。
 *
 * 后续你继续提供其它表（Customers/CustomRequests/SellListings）的字段截图，
 * 我再按同样方式补全映射即可。
 */

export type WorksheetKey =
  | 'users'
  | 'orders'
  | 'vehicles'
  | 'customers'
  | 'customRequests'
  | 'sellListings'
  | 'supportTickets'
  | 'employees'
  | 'bonuses';

/**
 * 前端字段 -> 控件ID
 */
export const controlIdByField: Partial<Record<WorksheetKey, Record<string, string>>> = {
  users: {
    name: '6947485c702d57e115bdf1fc',
    email: '694749bc702d57e115bdf206',
    password: '694749bc702d57e115bdf207',
    role: '694749bc702d57e115bdf209',
    whatsApp: '694749bc702d57e115bdf20a',
    passportNumber: '69474ffa702d57e115bdf21d',
    nationalId: '69474ffa702d57e115bdf21e',
    passportFile: '69474ffa702d57e115bdf21f',
    nationalIdFile: '69474ffa702d57e115bdf220',
    registeredDate: '69475041702d57e115bdf22c',
    lastLoginDate: '69475041702d57e115bdf22d',
    phone: '69475c48702d57e115bdf30f',
  },
  orders: {
    customerName: '69475383702d57e115bdf238',
    // OrdNumber 为自动编号，创建时通常无需传；读取时可做展示字段
    ordNumber: '694753e4702d57e115bdf242',
    // CustomerID（关联记录）
    customerId: '694bb36d702d57e115bdf3d7',
    carBrand: '69475499702d57e115bdf24e',
    carModel: '694754db702d57e115bdf254',
    orderType: '694754ff702d57e115bdf25b',
    price: '6947555e702d57e115bdf25f',
    ServicesGalore: '6947555e702d57e115bdf260',
    // TotalPrice（公式，只读）
    totalPrice: '694c99c4702d57e115bdf3fe',
    status: '694755a7702d57e115bdf26a',
    orderDate: '69475661702d57e115bdf270',
    paymentStatus: '69475682702d57e115bdf274',
    contractSigned: '69475700702d57e115bdf278',
    containerNumber: '6947570e702d57e115bdf279',
    vesselName: '6947570e702d57e115bdf27a',
    departurePort: '6947570e702d57e115bdf27b',
    // Preferred Port of Arrival（下拉）
    preferredPortOfArrival: '695b22fc702d57e115bdf60a',
    departureDate: '6947572c702d57e115bdf286',
    arrivalDate: '69475748702d57e115bdf28c',
    currentLocation: '694757a2702d57e115bdf290',
    // Identity documents（附件）
    identityDocuments: '695b23cb702d57e115bdf615',
    invoiceFile: '694757a2702d57e115bdf291',
    contractFile: '694757a2702d57e115bdf292',
    billOfLadingFile: '694757a2702d57e115bdf293',
    inspectionReportFile: '694757a2702d57e115bdf294',
    assignedTeam: '694757d6702d57e115bdf2a0',
    // AssignedSalesman（关联记录）
    assignedSalesman: '694d0671702d57e115bdf505',
    assignedLogistics: '694757d6702d57e115bdf2a2',
    // Payment Methods（下拉）
    paymentMethods: '695b237c702d57e115bdf610',
    // CarYear（日期）
    carYear: '69475930702d57e115bdf2c0',
  },
  vehicles: {
    // Car Category（下拉）
    carCategory: '6953a0c6702d57e115bdf5d3',
    brand: '6947581c702d57e115bdf2ae',
    model: '69475902702d57e115bdf2b8',
    year: '69475902702d57e115bdf2b9',
    // Car Color（下拉）
    carColor: '6953a132702d57e115bdf5d9',
    price: '69475971702d57e115bdf2c6',
    stock: '69475994702d57e115bdf2cc',
    type: '694759b6702d57e115bdf2d0',
    // source 字段已移除，Vehicles 表中的车辆都是公司库存
    fuelType: '69475a0d702d57e115bdf2d8',
    // Transmission（下拉）
    transmission: '6953a1a5702d57e115bdf5e1',
    // Engine（下拉）
    engine: '69475ace702d57e115bdf2f0',
    mileage: '69475a40702d57e115bdf2e0',
    description: '69475a84702d57e115bdf2e5',
    image: '69475a84702d57e115bdf2e6',
    // seller 字段已移除
  },
  customers: {
    name: '69475b93702d57e115bdf2f5',
    customerId: '69475bca702d57e115bdf2ff',
    email: '69475bec702d57e115bdf307',
    phone: '69475c21702d57e115bdf30b',
    registeredDate: '69475cb7702d57e115bdf31f',
    totalOrders: '69475ccc702d57e115bdf323',
    whatsApp: '695b305c702d57e115bdf63f',
  },
  customRequests: {
    // CustomerName - 关联记录
    customerName: '694ce19b702d57e115bdf47e',
    // Car Category - 下拉
    carCategory: '69535f89702d57e115bdf58f',
    // Brand - 文本框
    brand: '69475dc5702d57e115bdf330',
    // Model - 文本框
    model: '69475e39702d57e115bdf341',
    // Year - 日期
    year: '69475e70702d57e115bdf345',
    // Car Color - 下拉
    carColor: '69536019702d57e115bdf593',
    // MaxMileage - 数值
    maxMileage: '69475eb0702d57e115bdf34a',
    // FuelType - 文本框
    fuelType: '69475ed0702d57e115bdf350',
    // Transmission - 下拉
    transmission: '69536112702d57e115bdf598',
    // Type - 下拉
    type: '695b1a79702d57e115bdf5fe',
    // Preferred Port of Arrival - 下拉
    port: '69536348702d57e115bdf59d',
    // AdditionalRequirements - 文本框
    additionalRequirements: '69475dc5702d57e115bdf331',
    // Status - 下拉
    status: '69475fb3702d57e115bdf35a',
    // RequestDate - 日期
    requestDate: '69475fb3702d57e115bdf35b',
    // QuotedPrice - 数值
    quotedPrice: '69475fb3702d57e115bdf35c',
    // QuotedDate - 日期
    quotedDate: '69475fb3702d57e115bdf35d',
    // PassportNumber - 文本框
    passportNumber: '695363ef702d57e115bdf5ad',
    // PassportFile - 附件
    passportFile: '6953641f702d57e115bdf5b8',
    // NationalID - 文本框
    nationalId: '695363ef702d57e115bdf5ae',
    // NationalIdFile - 附件
    nationalIdFile: '6953643a702d57e115bdf5bc',
    // Notes - 文本框
    notes: '69475fc5702d57e115bdf36d',
  },
  sellListings: {
    // CustomerName - 关联记录
    customerName: '69476076702d57e115bdf37c',
    // OriginalOrderId - 关联记录
    originalOrderId: '6947611d702d57e115bdf382',
    // Car Category - 下拉
    carCategory: '695b2d6a702d57e115bdf621',
    // CarBrand - 文本框
    carBrand: '69476040702d57e115bdf372',
    // CarModel - 文本框
    carModel: '69476195702d57e115bdf38a',
    // Year - 日期
    year: '69476195702d57e115bdf38b',
    // Car Color - 下拉
    carColor: '695b2e2c702d57e115bdf627',
    // FuelType - 文本框
    fuelType: '69476200702d57e115bdf39b',
    // Price (DZD) - 数值
    askingPrice: '69476195702d57e115bdf38c',
    // Mileage - 数值
    mileage: '69476195702d57e115bdf38d',
    // Transmission - 下拉
    transmission: '695b2ec3702d57e115bdf630',
    // Engine - 下拉
    engine: '695b2f9a702d57e115bdf636',
    // Description - 文本框
    description: '69476040702d57e115bdf373',
    // Status - 下拉
    status: '69476306702d57e115bdf3a4',
    // SubmittedDate - 日期
    submittedDate: '69476306702d57e115bdf3a5',
    // Feedback - 文本框
    feedback: '69476306702d57e115bdf3a6',
    // Photos - 附件
    photos: '69476040702d57e115bdf374',
  },
  supportTickets: {
    // TicketNumber 为自动编号，创建/更新时通常无需传；读取时可用于展示
    ticketNumber: '694ccf5e702d57e115bdf437',
    // 关联记录
    customerName: '694ccf7c702d57e115bdf440',
    orderId: '694ccff1702d57e115bdf446',
    // 下拉/文本/日期
    issueType: '694ccff1702d57e115bdf448',
    status: '694ccff1702d57e115bdf449',
    message: '694ccef9702d57e115bdf42e',
    createdDate: '694cd020702d57e115bdf454',
    updatedDate: '694cd16d702d57e115bdf45b',
  },
  employees: {
    employeeName: '694d037b702d57e115bdf49b',
    employeeId: '694d03a5702d57e115bdf4a5', // 自动编号，只读
    department: '694d0404702d57e115bdf4ab',
    email: '694d0404702d57e115bdf4ac',
    phone: '694d0404702d57e115bdf4ad',
    status: '694d0404702d57e115bdf4ae',
    hireDate: '694d041c702d57e115bdf4b8',
    createdDate: '694d0430702d57e115bdf4bf',
    position: '694d0462702d57e115bdf4c3',
    baseSalary: '694d0462702d57e115bdf4c4',
    commissionRate: '694d0495702d57e115bdf4ca',
  },
  bonuses: {
    orderId: '694d05d8702d57e115bdf4da', // 关联记录（关联 Orders）
    employeeId: '694d05d8702d57e115bdf4dc', // 关联记录（关联 Employees）
    department: '694d05d8702d57e115bdf4de',
    bonusType: '694d05d8702d57e115bdf4df',
    bonusAmount: '694d05d8702d57e115bdf4e0',
    status: '694d05d8702d57e115bdf4e1',
    month: '694d05d8702d57e115bdf4e2', // 日期
    createdDate: '694d05d8702d57e115bdf4e3',
    updatedDate: '694d05d8702d57e115bdf4e4',
  },
};

export function getControlIdMap(worksheetKey: WorksheetKey): Record<string, string> | null {
  return controlIdByField[worksheetKey] || null;
}

export function buildReverseMap(map: Record<string, string>): Record<string, string> {
  const reverse: Record<string, string> = {};
  Object.entries(map).forEach(([field, controlId]) => {
    reverse[controlId] = field;
  });
  return reverse;
}


