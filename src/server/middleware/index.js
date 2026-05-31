// 中间件模块
function noCacheJS(req, res, next) {
  if (req.url.endsWith('.js')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
}

function jsonErrorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: '无效的JSON数据' });
  }
  next(err);
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function validateTofuParams(req, res, next) {
  const { gypsum_amount, temperature, pressure } = req.body;

  if (gypsum_amount !== undefined) {
    const g = parseFloat(gypsum_amount);
    if (isNaN(g) || g < 0.5 || g > 5.0) {
      return res.status(400).json({ error: '石膏用量必须在0.5%-5.0%之间' });
    }
  }

  if (temperature !== undefined) {
    const t = parseInt(temperature);
    if (isNaN(t) || t < 50 || t > 100) {
      return res.status(400).json({ error: '温度必须在50-100°C之间' });
    }
  }

  if (pressure !== undefined) {
    const p = parseInt(pressure);
    if (isNaN(p) || p < 1 || p > 10) {
      return res.status(400).json({ error: '压力必须在1-10之间' });
    }
  }

  next();
}

function cors(req, res, next) {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
}

module.exports = {
  noCacheJS,
  jsonErrorHandler,
  asyncHandler,
  validateTofuParams,
  cors
};
