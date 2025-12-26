
# DEMO_White

这是一个汽车出口电商平台的前端演示项目，用于从中国向阿尔及利亚出口汽车的业务流程管理。

## 功能特性

- 用户注册与登录系统（支持多角色：客户、管理员、销售、财务、物流）
- 汽车商城浏览与订购
- 订单跟踪与管理（10个状态流程）
- 客户仪表板
- 管理员后台管理
- 多语言支持（英语、法语、阿拉伯语）

## 技术栈

- React 18 + TypeScript
- Vite 6
- Tailwind CSS
- shadcn/ui 组件库
- Radix UI

## 运行项目

### 安装依赖

```bash
npm i
```

### 启动开发服务器

```bash
npm run dev
```

## Nocoly（私有化部署）集成配置

本项目对接的是 **Nocoly 私有化部署 OpenAPI**，用于数据持久化和业务管理。

### 配置步骤

1. **创建环境变量文件（可选）**

   推荐使用 `public/runtime-config.js` 做运行时配置；也支持在项目根目录创建 `.env`（参考下面的配置示例）：

```env
# Nocoly OpenAPI 完整前缀（也可只填域名端口并配合 runtime-config.js 的 openApiPath）
VITE_NOCOLY_API_BASE_URL=http://your-host:8880/api/v1/open

# Nocoly 应用密钥 (AppKey)
VITE_NOCOLY_APP_KEY=your_app_key_here

# Nocoly 签名密钥 (Sign)
VITE_NOCOLY_SIGN=your_sign_here

# Nocoly 应用ID (可选)
VITE_NOCOLY_APP_ID=your_app_id_here

# API请求超时时间（毫秒）
VITE_NOCOLY_TIMEOUT=30000

# Nocoly 工作表ID配置
VITE_NOCOLY_WORKSHEET_USERS=your_users_worksheet_id
VITE_NOCOLY_WORKSHEET_ORDERS=your_orders_worksheet_id
VITE_NOCOLY_WORKSHEET_VEHICLES=your_vehicles_worksheet_id
VITE_NOCOLY_WORKSHEET_CUSTOMERS=your_customers_worksheet_id
VITE_NOCOLY_WORKSHEET_CUSTOM_REQUESTS=your_custom_requests_worksheet_id
VITE_NOCOLY_WORKSHEET_SELL_LISTINGS=your_sell_listings_worksheet_id
```

2. **获取 Nocoly OpenAPI 凭证**

   - 登录私有化 Nocoly
   - 进入应用的 OpenAPI / 授权管理
   - 获取 `AppKey` 和 `Sign` 参数
   - 记录各工作表的ID

3. **在 Nocoly 中创建工作表**

   需要在 Nocoly 应用中创建以下工作表：
   - **用户表**：存储用户信息
   - **订单表**：存储订单数据
   - **车辆表**：存储车辆库存信息
   - **客户表**：存储客户详细信息
   - **定制请求表**：存储客户定制车辆请求
   - **出售车辆表**：存储客户出售的车辆信息

4. **使用API服务**

   在代码中导入并使用 Nocoly service：

```typescript
import { userService, orderService, vehicleService } from './services/nocoly.service';

// 获取用户列表
const users = await userService.getUsers();

// 创建订单
await orderService.createOrder({
  carBrand: 'Toyota',
  carModel: 'Land Cruiser',
  // ... 其他字段
});
```

### 配置文件说明

- `public/runtime-config.js` - 运行时配置（推荐，部署后无需重新 build）
- `src/config/nocoly.config.ts` - Nocoly 配置与工作表 ID
- `src/services/nocoly.service.ts` - Nocoly OpenAPI service（封装 worksheet 调用）

### 注意事项

#### 重要提醒

1. **文件上传功能**
   - 当前注册组件中的文件上传仅保存文件名
   - 实际应用中需要先上传文件获取URL，再保存到 Nocoly
   - 需要实现完整的文件上传流程

2. **密码验证安全**
   - 当前登录中的密码验证是前端演示代码
   - **生产环境必须在后端验证密码**，前端不应直接比较密码
   - 建议使用token认证机制

3. **API数据格式**
   - 如果 Nocoly API 返回的数据格式不同，需要调整 `src/utils/dataTransform.ts` 中的转换函数
   - 建议先测试少量数据，确认格式正确

4. **环境变量安全**
   - 确保 `.env` 文件已添加到 `.gitignore` 中
   - 不要将敏感信息提交到代码仓库

5. **API签名算法**
   - 如需自定义签名算法，请在 `src/services/nocoly.service.ts` 中调整（一般私有化直接使用授权管理生成的 Sign 即可）
   - 在配置API后，请根据官方文档实现正确的签名算法

6. **生产环境建议**
   - 生产环境建议将API调用逻辑移至后端，以增强安全性
   - 前端直接调用API时，确保使用HTTPS
   - 注意API调用频率限制

详细说明请参考 `MINGDAO_SETUP.md` 和 `MINGDAO_TABLES_AND_FIELDS.md` 文件

## 项目结构

```
src/
├── config/
│   └── nocoly.config.ts       # Nocoly 配置文件
├── services/
│   └── nocoly.service.ts      # Nocoly OpenAPI 服务层
├── components/
│   ├── Login.tsx              # 登录组件
│   ├── Register.tsx           # 注册组件
│   ├── CarEcommerce.tsx       # 汽车商城
│   ├── ClientDashboard.tsx    # 客户仪表板
│   └── AdminDashboard.tsx     # 管理员仪表板
└── App.tsx                    # 主应用组件
```

## 构建项目

```bash
npm run build
```

构建产物将输出到 `build` 目录。
  