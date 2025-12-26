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
    address: '694749bc702d57e115bdf20a',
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
    // CustomerID（关联记录）- 以你最新截图字段ID为准
    customerId: '694bb36d702d57e115bdf3d7',
    carBrand: '69475499702d57e115bdf24e',
    carModel: '694754db702d57e115bdf254',
    orderType: '694754ff702d57e115bdf25b',
    price: '6947555e702d57e115bdf25f',
    shippingCost: '6947555e702d57e115bdf260',
    // TotalPrice（公式，只读）- 以你最新截图字段ID为准
    totalPrice: '694c99c4702d57e115bdf3fe',
    status: '694755a7702d57e115bdf26a',
    orderDate: '69475661702d57e115bdf270',
    paymentStatus: '69475682702d57e115bdf274',
    // 以下字段按你最新截图字段ID更新（否则 Portal 明细里会为空）
    contractSigned: '6947570e702d57e115bdf278',
    containerNumber: '6947570e702d57e115bdf279',
    vesselName: '6947570e702d57e115bdf27a',
    departurePort: '6947570e702d57e115bdf27b',
    arrivalPort: '6947572c702d57e115bdf285',
    departureDate: '6947572c702d57e115bdf286',
    arrivalDate: '69475748702d57e115bdf28c',
    currentLocation: '694757a2702d57e115bdf290',
    invoiceFile: '694757a2702d57e115bdf291',
    contractFile: '694757a2702d57e115bdf292',
    billOfLadingFile: '694757a2702d57e115bdf293',
    inspectionReportFile: '694757a2702d57e115bdf294',
    assignedTeam: '694757d6702d57e115bdf2a0',
    assignedSalesman: '694757d6702d57e115bdf2a1',
    assignedLogistics: '694757d6702d57e115bdf2a2',
    // 截图显示 CarYear 为“日期”控件；我们先映射出来，后续按你口径决定传值格式
    carYear: '69475930702d57e115bdf2c0',
  },
  vehicles: {
    brand: '6947581c702d57e115bdf2ae',
    model: '69475902702d57e115bdf2b8',
    year: '69475902702d57e115bdf2b9',
    price: '69475971702d57e115bdf2c6',
    stock: '69475994702d57e115bdf2cc',
    type: '694759b6702d57e115bdf2d0',
    source: '694759d9702d57e115bdf2d4',
    fuelType: '69475a0d702d57e115bdf2d8',
    transmission: '69475a1d702d57e115bdf2dc',
    mileage: '69475a40702d57e115bdf2e0',
    description: '69475a84702d57e115bdf2e5',
    image: '69475a84702d57e115bdf2e6',
    seller: '69475aa5702d57e115bdf2ec',
    verified: '69475aec702d57e115bdf2f0',
  },
  customers: {
    name: '69475b93702d57e115bdf2f5',
    customerId: '69475bca702d57e115bdf2ff',
    email: '69475bec702d57e115bdf307',
    phone: '69475c21702d57e115bdf30b',
    passportNumber: '69475c6702d57e115bdf314',
    nationalId: '69475c9b702d57e115bdf319',
    registeredDate: '69475cb7702d57e115bdf31f',
    totalOrders: '69475ccc702d57e115bdf323',
    assignedTeam: '69475d0d702d57e115bdf328',
  },
  customRequests: {
    // 关联记录（截图字段名为 CustomerName）
    customerName: '694ce19b702d57e115bdf47e',
    brand: '69475dc5702d57e115bdf330',
    model: '69475e39702d57e115bdf341',
    year: '69475e70702d57e115bdf345',
    budget: '69475eb0702d57e115bdf349',
    maxMileage: '69475eb0702d57e115bdf34a',
    fuelType: '69475ed0702d57e115bdf350',
    transmission: '69475ee1702d57e115bdf354',
    condition: '69475fb3702d57e115bdf358',
    port: '69475fb3702d57e115bdf359',
    additionalRequirements: '69475dc5702d57e115bdf331',
    status: '69475fb3702d57e115bdf35a',
    requestDate: '69475fb3702d57e115bdf35b',
    quotedPrice: '69475fb3702d57e115bdf35c',
    quotedDate: '69475fb3702d57e115bdf35d',
    notes: '69475fc5702d57e115bdf36d',
  },
  sellListings: {
    // 关联记录（截图字段名为 CustomerName）
    customerName: '69476076702d57e115bdf37c',
    originalOrderId: '6947611d702d57e115bdf382',
    carBrand: '69476040702d57e115bdf372',
    carModel: '69476195702d57e115bdf38a',
    year: '69476195702d57e115bdf38b',
    askingPrice: '69476195702d57e115bdf38c',
    mileage: '69476195702d57e115bdf38d',
    fuelType: '69476200702d57e115bdf39b',
    transmission: '69476221702d57e115bdf3a0',
    condition: '694761df702d57e115bdf397',
    description: '69476040702d57e115bdf373',
    status: '69476306702d57e115bdf3a4',
    submittedDate: '69476306702d57e115bdf3a5',
    feedback: '69476306702d57e115bdf3a6',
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


