const path = require('path');
process.chdir(path.resolve(__dirname, '..'));

const ProteinCoagulationModel = require('../src/server/models/ProteinCoagulationModel');
const WaterDrainageModel = require('../src/server/models/WaterDrainageModel');
const PressingModel = require('../src/server/models/PressingModel');
const tofuController = require('../src/server/controllers/tofuController');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ❌ ${name}: ${err.message}`);
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || '断言失败');
  }
}

function assertCloseTo(actual, expected, delta = 0.01, message) {
  if (Math.abs(actual - expected) > delta) {
    throw new Error(message || `期望值 ${expected}, 实际值 ${actual}, 差值超过 ${delta}`);
  }
}

console.log('\n╔══════════════════════════════════════════════════════════════╗');
console.log('║                  古代豆腐制作模型测试套件                      ║');
console.log('╚══════════════════════════════════════════════════════════════╝\n');

console.log('1. ProteinCoagulationModel 测试:');
const coagModel = new ProteinCoagulationModel();

test('钙浓度效应计算', () => {
  const effect1 = coagModel.computeCalciumEffect(0.5);
  const effect2 = coagModel.computeCalciumEffect(2.8);
  const effect3 = coagModel.computeCalciumEffect(5.0);
  assert(effect1 < effect2, '低石膏应有较低的钙效应');
  assert(effect2 > effect1 && effect2 < 1, '最优石膏应有较高的钙效应');
  assertCloseTo(effect3, 1, 0.1, '高石膏钙效应应接近1');
});

test('温度因子计算', () => {
  const factor80 = coagModel.computeTemperatureFactor(80);
  const factor50 = coagModel.computeTemperatureFactor(50);
  const factor100 = coagModel.computeTemperatureFactor(100);
  assertCloseTo(factor80, 1, 0.01, '最优温度80°C时温度因子应为1');
  assert(factor50 < factor80, '低温应有较低的温度因子');
  assert(factor100 < factor80, '高温应有较低的温度因子');
});

test('凝聚效率计算 - 低石膏', () => {
  const efficiency = coagModel.computeEfficiency(0.5, 80);
  assert(efficiency > 0 && efficiency < 0.3, `低石膏(0.5%)凝聚效率应较低，实际: ${efficiency}`);
});

test('凝聚效率计算 - 最优石膏', () => {
  const efficiency = coagModel.computeEfficiency(2.8, 80);
  assert(efficiency > 0.7, `最优石膏(2.8%)凝聚效率应较高，实际: ${efficiency}`);
});

test('网络强度计算', () => {
  const strength1 = coagModel.computeNetworkStrength(0.2);
  const strength2 = coagModel.computeNetworkStrength(0.9);
  assertCloseTo(strength1, 0, 0.01, '低凝聚效率网络强度应为0');
  assertCloseTo(strength2, 0.875, 0.1, '高凝聚效率网络强度应较高');
});

console.log('\n2. WaterDrainageModel 测试:');
const drainModel = new WaterDrainageModel();

test('压力因子计算', () => {
  const factor1 = drainModel.computePressureFactor(1);
  const factor10 = drainModel.computePressureFactor(10);
  assert(factor1 < factor10, '高压应有更高的压力因子');
  assertCloseTo(factor1, 0.37, 0.01);
  assertCloseTo(factor10, 1.0, 0.01);
});

test('水分释放率计算', () => {
  const releaseLow = drainModel.computeWaterReleaseRate(1, 0.7);
  const releaseHigh = drainModel.computeWaterReleaseRate(10, 0.7);
  assert(releaseLow < releaseHigh, '高压应有更高的水分释放率');
});

test('水分保持能力计算', () => {
  const holding1 = drainModel.computeWaterHoldingCapacity(0.1);
  const holding9 = drainModel.computeWaterHoldingCapacity(0.9);
  assert(holding1 < holding9, '高网络强度应有更高的水分保持能力');
});

console.log('\n3. PressingModel 测试:');
const pressModel = new PressingModel();

test('硬度计算', () => {
  const soft = pressModel.computeHardness(1, 0.8);
  const hard = pressModel.computeHardness(10, 0.8);
  assert(soft < hard, '高压应有更高的硬度');
});

test('嫩度计算', () => {
  const tender = pressModel.computeTenderness(1, 0.5, 0.02);
  const tough = pressModel.computeTenderness(10, 0.5, 0.02);
  assert(tender > tough, '低压应有更高的嫩度');
});

test('品质判定 - 极品豆腐', () => {
  const quality = PressingModel.determineQuality(0.9, 0.6, 5);
  assert(quality === '极品豆腐', `应为极品豆腐，实际: ${quality}`);
});

test('品质判定 - 下品豆腐', () => {
  const quality = PressingModel.determineQuality(0.1, 0.1, 5);
  assert(quality === '下品豆腐', `应为下品豆腐，实际: ${quality}`);
});

console.log('\n4. TofuController 测试:');

test('完整豆腐计算', () => {
  const result = tofuController.computeTofu(2.5, 80, 5);
  assert(result.yield_percent > 30 && result.yield_percent < 80, `得率应在合理范围，实际: ${result.yield_percent}`);
  assert(result.moisture_g > 70 && result.moisture_g < 95, `含水率应在合理范围，实际: ${result.moisture_g}`);
  assert(result.protein_g > 5 && result.protein_g < 15, `蛋白质应在合理范围，实际: ${result.protein_g}`);
  assert(result.quality && result.quality.includes('品'), `品质应有意义，实际: ${result.quality}`);
});

test('低石膏得率应较低', () => {
  const lowGypsum = tofuController.computeTofu(0.5, 80, 5);
  const normalGypsum = tofuController.computeTofu(2.8, 80, 5);
  assert(lowGypsum.yield_percent < normalGypsum.yield_percent * 0.65,
    `低石膏得率应显著低于正常，低石膏: ${lowGypsum.yield_percent}%, 正常: ${normalGypsum.yield_percent}%`);
});

test('得率曲线生成', () => {
  const curve = tofuController.getYieldCurve(80, 5);
  assert(curve.length === 46, `曲线点数应为46，实际: ${curve.length}`);
  assert(curve[0].gypsum_amount === 0.5, '起始石膏应为0.5%');
  assert(curve[curve.length - 1].gypsum_amount === 5.0, '终止石膏应为5.0%');
});

test('最优参数获取', () => {
  const optimal = tofuController.getOptimalParameters();
  assert(optimal.gypsum >= 2.0 && optimal.gypsum <= 3.5, `最优石膏应在合理范围，实际: ${optimal.gypsum}`);
  assert(optimal.yield_percent > 50, `最优得率应大于50%，实际: ${optimal.yield_percent}`);
});

test('历史工艺对比', () => {
  const result = tofuController.computeTofu(2.5, 80, 5);
  const method = {
    method_name: '测试古法',
    dynasty: '测试',
    region: '测试',
    gypsum_range: '2.0-3.0%',
    yield_range: '50-65%',
    quality_characteristics: '嫩滑'
  };
  const comparison = tofuController.compareWithHistoricalMethod(result, method);
  assert(comparison.similarity_score >= 0, '相似度分数应非负');
  assert(comparison.method_name === '测试古法', '方法名应正确');
});

console.log('\n5. 边界条件测试:');

test('极低石膏', () => {
  const result = tofuController.computeTofu(0.5, 50, 1);
  assert(result.yield_percent >= 5, '得率不应低于5%');
  assert(result.quality === '下品豆腐', '极端条件应为下品豆腐');
});

test('极高石膏', () => {
  const result = tofuController.computeTofu(5.0, 100, 10);
  assert(result.yield_percent >= 10, '得率不应过低');
  assert(result.tenderness < 0.5, '极端高压和高温应导致低嫩度');
});

console.log('\n╔══════════════════════════════════════════════════════════════╗');
console.log(`║  测试结果: 通过 ${passed} / ${passed + failed} 项                       ║`);
console.log('╚══════════════════════════════════════════════════════════════╝\n');

if (failed > 0) {
  process.exit(1);
}

process.exit(0);
