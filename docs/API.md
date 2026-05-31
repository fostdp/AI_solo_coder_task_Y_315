# 古代豆腐制作模拟 - API文档

## 基础信息
- **服务地址**: `http://localhost:3002`
- **基础路径**: `/api`
- **数据格式**: JSON

## 健康检查

### GET /health
获取服务健康状态

**响应示例**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 3600,
  "database": "connected"
}
```

## 快照管理

### GET /api/snapshots
获取快照列表

**查询参数**:
- `limit` (可选, 默认50): 返回数量
- `offset` (可选, 默认0): 偏移量
- `quality` (可选): 按品质筛选

**响应示例**:
```json
[
  {
    "id": 1,
    "gypsum_amount": 2.5,
    "temperature": 80,
    "pressure": 5,
    "yield_percent": 55.42,
    "quality": "上品豆腐",
    "created_at": "2024-01-01 12:00:00"
  }
]
```

### POST /api/snapshots
保存快照

**请求体**:
```json
{
  "gypsum_amount": 2.5,
  "temperature": 80,
  "pressure": 5,
  "coagulation_efficiency": 0.85,
  "water_retention": 0.75,
  "yield_percent": 55.42,
  "tenderness": 0.55,
  "hardness": 1.8,
  "quality": "上品豆腐",
  "protein_g": 8.5,
  "fat_g": 4.2,
  "moisture_g": 85.0,
  "calcium_mg": 120,
  "dry_matter_g": 15.0,
  "coagulated_protein": 0.03,
  "trapped_fat": 0.02,
  "water_retained": 0.6,
  "water_released": 0.3
}
```

### DELETE /api/snapshots/:id
删除指定ID的快照

### GET /api/snapshots/statistics
获取快照统计信息

**响应示例**:
```json
{
  "total_snapshots": 50,
  "average_yield": 52.3,
  "quality_distribution": [
    { "quality": "极品豆腐", "count": 5, "avg_yield": 62.5 },
    { "quality": "上品豆腐", "count": 25, "avg_yield": 55.0 }
  ]
}
```

## 石膏-得率-含水率

### GET /api/gypsum-yield-moisture
获取存储的石膏-得率-含水率关联数据

**查询参数**:
- `temperature` (可选): 按温度筛选
- `pressure` (可选): 按压力筛选

### GET /api/gypsum-yield-moisture/curve
生成理论曲线数据

**查询参数**:
- `temperature` (默认80): 温度
- `pressure` (默认5): 压力

**响应示例**:
```json
[
  {
    "gypsum_amount": 0.5,
    "temperature": 80,
    "pressure": 5,
    "yield_percent": 19.85,
    "moisture_g": 90.44,
    "coagulation_efficiency": 0.25,
    "tenderness": 0.3,
    "quality": "下品豆腐"
  }
]
```

## 曲线数据

### GET /api/curves/pressure
获取压力-得率关系曲线

**查询参数**:
- `gypsum` (默认2.8): 石膏用量
- `temperature` (默认80): 温度

### GET /api/curves/temperature
获取温度-得率关系曲线

**查询参数**:
- `gypsum` (默认2.8): 石膏用量
- `pressure` (默认5): 压力

## 古代工艺知识库

### GET /api/ancient-knowledge
获取古代豆腐工艺列表

**查询参数**:
- `dynasty` (可选): 朝代筛选
- `region` (可选): 地区筛选
- `method_name` (可选): 工艺名称筛选

**响应示例**:
```json
[
  {
    "id": 1,
    "dynasty": "汉代",
    "region": "淮南",
    "method_name": "淮南古法豆腐",
    "gypsum_range": "2.0-3.0%",
    "temperature_range": "75-85°C",
    "pressing_time": "4-6小时",
    "yield_range": "50-65%",
    "quality_characteristics": "质地细腻，口感嫩滑",
    "historical_reference": "《淮南子》记载",
    "notes": "最早的豆腐制作工艺"
  }
]
```

### GET /api/ancient-knowledge/:id
获取指定工艺详情

## 最优参数

### GET /api/optimal-parameters
获取理论最优参数组合

**响应示例**:
```json
{
  "gypsum": 2.8,
  "temperature": 80,
  "pressure": 5,
  "yield_percent": 62.5,
  "tenderness": 0.55,
  "moisture_g": 86.2
}
```

## 得率分析

### GET /api/yield-analysis/trend
得率趋势分析

**响应示例**:
```json
{
  "trend": "increasing",
  "avg_yield": 52.3,
  "max_yield": 62.5,
  "min_yield": 19.8,
  "sample_count": 50,
  "optimal_record": { ... }
}
```

### GET /api/yield-analysis/by-parameter
按参数分析得率

**查询参数**:
- `parameter` (必需): `gypsum` | `temperature` | `pressure`

**响应示例**:
```json
{
  "parameter": "gypsum",
  "data": [
    { "parameter_value": 0.5, "avg_yield": 19.8, "max_yield": 20.0, "min_yield": 19.5, "sample_count": 5 },
    { "parameter_value": 2.5, "avg_yield": 55.4, "max_yield": 56.0, "min_yield": 54.8, "sample_count": 10 }
  ],
  "trend": "stable",
  "average_yield": 52.3,
  "optimal_value": 2.8,
  "max_avg_yield": 62.5
}
```

## 品质分布

### GET /api/quality-distribution
获取品质分布数据

**查询参数**:
- `temperature` (默认80): 温度
- `pressure` (默认5): 压力

**响应示例**:
```json
{
  "temperature": 80,
  "pressure": 5,
  "distribution": [
    { "gypsum": 0.5, "coagulationEfficiency": 0.25, "tenderness": 0.3, "yieldPercent": 19.8, "quality": "下品豆腐" }
  ]
}
```

## 历史工艺对比

### POST /api/compare-historical
对比当前参数与历史工艺

**请求体**:
```json
{
  "gypsum_amount": 2.5,
  "temperature": 80,
  "pressure": 5
}
```

**响应示例**:
```json
{
  "current_result": { ... },
  "comparisons": [
    {
      "method_name": "淮南古法豆腐",
      "dynasty": "汉代",
      "region": "淮南",
      "gypsum_match": true,
      "yield_match": true,
      "similarity_score": 85
    }
  ]
}
```

## 错误响应

```json
{
  "error": "错误描述信息"
}
```

**HTTP状态码**:
- `200`: 成功
- `400`: 请求参数错误
- `404`: 资源不存在
- `500`: 服务器错误
