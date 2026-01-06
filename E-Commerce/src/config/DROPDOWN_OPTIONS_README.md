# 下拉选项配置说明

## 文件位置
`src/config/dropdownOptions.ts`

## 配置说明

此文件用于配置"Custom Sourcing Request"表单中下拉字段的选项值。这些选项必须与 Nocoly 系统中对应字段的配置完全一致。

## 需要配置的字段

### 1. Car Category (车辆类别)
- **控件ID**: `69535f89702d57e115bdf58f`
- **字段名**: `carCategory`
- **当前配置**: 请替换为 Nocoly 中实际的选项值

### 2. Car Color (车辆颜色)
- **控件ID**: `69536019702d57e115bdf593`
- **字段名**: `carColor`
- **当前配置**: 请替换为 Nocoly 中实际的选项值

### 3. Transmission (变速箱)
- **控件ID**: `69536112702d57e115bdf598`
- **字段名**: `transmission`
- **当前配置**: 请替换为 Nocoly 中实际的选项值

### 4. Preferred Port of Arrival (首选到达港口)
- **控件ID**: `69536348702d57e115bdf59d`
- **字段名**: `port`
- **当前配置**: 请替换为 Nocoly 中实际的选项值

## 如何配置

1. 登录 Nocoly 系统
2. 找到 `CustomRequests` 工作表
3. 查看每个下拉字段的配置选项
4. 将选项值（精确值，区分大小写）填入 `dropdownOptions.ts` 文件中对应的数组

## 注意事项

- 选项值必须与 Nocoly 系统中配置的**完全一致**（包括大小写）
- 选项值应该使用小写字母（显示时会自动首字母大写）
- 如果某个字段在 Nocoly 中是其他类型（如文本框），请从配置中移除该字段
- 修改配置后需要重新构建项目才能生效

