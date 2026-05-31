# 古代豆腐制作模拟系统

基于古代食品加工框架的全栈豆腐制作模拟应用。

## 项目简介

本项目模拟古代豆腐制作工艺，包含完整的蛋白质凝聚、水分排出和压榨物理模型。用户可以调节石膏用量、点浆温度和压榨压力，观察豆腐制作的完整过程，并查看最终的得率、嫩度、品质和成分分析。

## 技术栈

### 后端
- **运行时**: Node.js 16+
- **Web框架**: Express.js 4.x
- **数据库**: SQLite (sql.js - 纯JS实现)
- **架构**: MVC + Repository模式

### 前端
- **渲染**: HTML5 Canvas
- **动画**: requestAnimationFrame
- **状态管理**: 自定义Store (响应式)
- **API封装**: Fetch + Promise

## 项目结构

```
├── config/                 # 配置文件
│   └── index.js
├── public/                 # 静态资源
│   ├── framework/          # 古代食品加工框架
│   │   ├── ancient-food-framework.js
│   │   ├── protein-coagulation-model.js
│   │   ├── water-drainage-model.js
│   │   ├── pressing-model.js
│   │   └── tofu-recipe.js
│   └── index.html          # 入口页面
├── src/
│   ├── server/             # 后端代码
│   │   ├── controllers/    # 业务逻辑控制器
│   │   ├── database/       # 数据库模块
│   │   ├── middleware/     # 中间件
│   │   ├── models/         # 数据模型
│   │   ├── routes/         # API路由
│   │   └── utils/          # 工具函数
│   └── client/             # 前端代码
│       ├── css/            # 样式文件
│       └── js/
│           ├── animation/  # 动画模块
│           ├── components/ # UI组件
│           ├── utils/      # 工具函数
│           └── app.js      # 主应用入口
├── scripts/                # 辅助脚本
├── tests/                  # 测试文件
├── data/                   # 数据目录
├── docs/                   # 文档
├── server.js               # 服务入口
├── package.json
└── README.md
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 初始化数据库

```bash
npm run init-db
```

### 启动服务

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

### 访问应用

打开浏览器访问: `http://localhost:3002`

## 核心功能

### 1. 古代食品加工框架

可复用的食品加工模拟框架，包含：

- **Ingredient**: 原料类
- **Mixture**: 混合物类
- **ProcessStage**: 工艺阶段
- **PhysicalModel**: 物理模型基类
- **ProcessingPipeline**: 加工流水线
- **Recipe**: 配方类

### 2. 物理模型

#### 蛋白凝聚模型
- S型钙浓度效应曲线
- 温度影响因子（高斯分布）
- 过凝剂抑制因子
- 网络强度计算

#### 水分排出模型
- 压力-水分释放关系
- 凝聚效率-保水性关联
- 网络强度-持水性关联

#### 压榨模型
- 硬度-压力关系
- 嫩度-水分/蛋白比
- 得率-成分综合计算
- 品质分级判定

### 3. 豆腐制作流程

1. **加入石膏** (3s): 石膏颗粒落入豆浆
2. **搅拌点浆** (3.5s): 搅拌器旋转，豆浆混合
3. **蛋白质凝聚** (4s): 凝乳块逐渐形成
4. **压制成型** (4.5s): 压榨板下降，水分滴落

### 4. 数据库功能

- **古代工艺知识库**: 汉代到清代的5种传统豆腐工艺
- **快照存储**: 保存每次制作的参数和结果
- **石膏-得率关联**: 自动记录不同石膏用量的得率数据
- **样本计数**: 相同参数多次制作时自动累计

### 5. 数据分析

- 石膏-得率-含水率关系曲线
- 压力-得率关系曲线
- 温度-得率关系曲线
- 品质分布分析
- 历史工艺对比
- 最优参数推荐

### 6. 可视化特性

- 🔥 动态火焰（温度越高火焰越旺）
- 💨 蒸汽粒子（高温时产生）
- 🥣 旋转搅拌器
- 🌊 豆浆波纹效果
- 💧 压制时的水滴动画
- ✨ 极品豆腐特效

## API接口

完整API文档请查看 [API.md](./docs/API.md)

### 主要接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/snapshots | 获取快照列表 |
| POST | /api/snapshots | 保存快照 |
| GET | /api/gypsum-yield-moisture/curve | 获取得率曲线 |
| GET | /api/ancient-knowledge | 获取古代工艺 |
| GET | /api/optimal-parameters | 获取最优参数 |
| POST | /api/compare-historical | 对比历史工艺 |

## 脚本命令

```bash
npm start              # 启动服务
npm run dev            # 开发模式（文件变化自动重启）
npm run debug          # 调试模式
npm run init-db        # 初始化数据库
npm run backup-db      # 备份数据库
npm run seed-data      # 植入测试数据
npm test               # 运行所有测试
npm run test:models    # 运行模型测试
npm run lint           # 代码检查
npm run lint:fix       # 自动修复代码问题
npm run format         # 格式化代码
```

## 物理模型参数

### 豆浆成分
- 水分: 93.5%
- 蛋白质: 3.6%
- 脂肪: 2.9%

### 最优工艺参数
- 石膏用量: 2.8%
- 点浆温度: 80°C
- 压榨压力: 5

### 品质判定标准

| 品质 | 凝聚效率 | 嫩度 | 压力 |
|------|----------|------|------|
| 极品豆腐 | >85% | 40-75% | 4-7 |
| 上品豆腐 | >70% | >30% | 3-8 |
| 中品豆腐 | >40% | - | - |
| 下品豆腐 | ≤40% | - | - |

## 测试

运行模型测试套件（19项测试）：

```bash
npm run test:models
```

测试覆盖：
- 蛋白凝聚模型：钙效应、温度因子、效率计算
- 水分排出模型：压力因子、释放率、保水性
- 压榨模型：硬度、嫩度、品质判定
- 控制器：完整计算、曲线生成、最优参数
- 边界条件：极低/极高参数测试

## 开发规范

### 代码风格
- 使用ESLint进行代码检查
- 使用Prettier进行代码格式化
- 缩进2空格
- 行尾分号
- 单引号字符串

### 命名规范
- 类名：PascalCase (TofuController)
- 方法名：camelCase (computeTofu)
- 常量：UPPER_SNAKE_CASE (MAX_PRESSURE)
- 变量：camelCase (gypsumAmount)

### 提交规范
```
feat: 新增功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试相关
chore: 构建/工具链
```

## 浏览器兼容性

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

需要支持：
- HTML5 Canvas
- requestAnimationFrame
- Fetch API
- ES6+ 语法

## 数据库表结构

### ancient_tofu_knowledge
古代豆腐工艺知识库

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| dynasty | TEXT | 朝代 |
| region | TEXT | 地区 |
| method_name | TEXT | 工艺名称 |
| gypsum_range | TEXT | 石膏用量范围 |
| temperature_range | TEXT | 温度范围 |
| pressing_time | TEXT | 压榨时间 |
| yield_range | TEXT | 得率范围 |
| quality_characteristics | TEXT | 品质特点 |
| historical_reference | TEXT | 历史出处 |
| notes | TEXT | 备注 |
| created_at | DATETIME | 创建时间 |

### snapshots
豆腐制作快照

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| gypsum_amount | REAL | 石膏用量 |
| temperature | REAL | 温度 |
| pressure | INTEGER | 压力 |
| coagulation_efficiency | REAL | 凝聚效率 |
| water_retention | REAL | 保水率 |
| yield_percent | REAL | 得率 |
| tenderness | REAL | 嫩度 |
| hardness | REAL | 硬度 |
| quality | TEXT | 品质 |
| protein_g | REAL | 蛋白质含量 |
| fat_g | REAL | 脂肪含量 |
| moisture_g | REAL | 水分含量 |
| calcium_mg | REAL | 钙含量 |
| dry_matter_g | REAL | 干物质 |
| coagulated_protein | REAL | 凝聚蛋白 |
| trapped_fat | REAL | 包裹脂肪 |
| water_retained | REAL | 保留水分 |
| water_released | REAL | 排出水分 |
| created_at | DATETIME | 创建时间 |

### gypsum_yield_moisture
石膏-得率-含水率关联表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| gypsum_amount | REAL | 石膏用量 |
| temperature | REAL | 温度 |
| pressure | INTEGER | 压力 |
| yield_percent | REAL | 得率 |
| moisture_g | REAL | 含水率 |
| coagulation_efficiency | REAL | 凝聚效率 |
| tenderness | REAL | 嫩度 |
| quality | TEXT | 品质 |
| sample_count | INTEGER | 样本计数 |
| created_at | DATETIME | 创建时间 |

**唯一约束**: (gypsum_amount, temperature, pressure)

## 许可证

MIT License

## 作者

Ancient Food Technology Research

## 参考文献

1. 《淮南子》 - 汉代豆腐起源记载
2. 《本草纲目》 - 李时珍
3. 《随园食单》 - 袁枚
4. 《中国豆腐文化史》
5. 《食品化学》- 蛋白质凝聚原理
