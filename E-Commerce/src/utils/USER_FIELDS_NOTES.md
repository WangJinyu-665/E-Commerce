# 用户字段说明文档

## 已从注册表单移除但可能后续使用的字段

以下字段已从注册表单（`Register.tsx`）中移除，但可能在后续功能中使用（如客户资料完善、订单处理等场景）。

### 字段列表

1. **passportNumber** (护照号码)
   - 类型: `string`
   - 说明: 用户的护照号码

2. **nationalId** (身份证号码/国民身份证号)
   - 类型: `string`
   - 说明: 用户的身份证号码或国民身份证号

3. **passportFile** (护照文件)
   - 类型: `File | string` (文件名或文件URL)
   - 说明: 护照文件的副本

4. **nationalIdFile** (身份证文件)
   - 类型: `File | string` (文件名或文件URL)
   - 说明: 身份证文件的副本

### 当前状态

- ✅ 已从注册表单 (`src/components/Register.tsx`) 移除
- ✅ 已从 `transformUserToNocoly` 函数参数中移除（`src/utils/dataTransform.ts`）
- ⚠️ 仍保留在 `transformCustomerFromNocoly` 中（客户数据转换时可能需要）

### 后续使用建议

如果需要在后续功能中使用这些字段（例如：
- 客户资料完善页面
- 订单提交时收集证件信息
- 后台管理员查看客户完整信息
- 出口合规性验证等场景

可以：

1. **在 `transformUserToNocoly` 中恢复字段支持**：
```typescript
export const transformUserToNocoly = (userData: {
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  role?: string;
  // 可选字段，后续可能使用
  passportNumber?: string;
  nationalId?: string;
  passportFile?: string;
  nationalIdFile?: string;
}): Record<string, any> => {
  // ... 现有代码 ...
  return {
    // ... 现有字段 ...
    passportNumber: userData.passportNumber,
    nationalId: userData.nationalId,
    passportFile: userData.passportFile,
    nationalIdFile: userData.nationalIdFile,
    // ... 其他字段 ...
  };
};
```

2. **创建新的数据转换函数**用于客户资料完善等功能

3. **在 Customer 相关功能中使用**（`transformCustomerFromNocoly` 已保留这些字段）

### 相关文件位置

- 注册组件: `src/components/Register.tsx`
- 数据转换: `src/utils/dataTransform.ts`
  - `transformUserToNocoly`: 已移除这些字段
  - `transformCustomerFromNocoly`: 仍保留 `passportNumber` 和 `nationalId`
- Nocoly 工作表: Users 表和 Customers 表可能包含这些字段

---

**创建时间**: 2024
**最后更新**: 注册表单简化后

