module.exports = {
  server: {
    port: process.env.PORT || 3002,
    host: process.env.HOST || 'localhost'
  },
  database: {
    path: process.env.DB_PATH || './data/tofu.db',
    backupPath: process.env.DB_BACKUP_PATH || './data/backups'
  },
  tofu: {
    defaultGypsum: 2.5,
    defaultTemperature: 80,
    defaultPressure: 5,
    gypsumRange: { min: 0.5, max: 5.0, step: 0.1 },
    temperatureRange: { min: 50, max: 100, step: 1 },
    pressureRange: { min: 1, max: 10, step: 1 },
    optimalGypsum: 2.8,
    optimalTemperature: 80
  },
  animation: {
    stageDurations: {
      ADDING_GYPSUM: 3,
      STIRRING: 3.5,
      COAGULATING: 4,
      PRESSING: 4.5
    }
  },
  quality: {
    excellent: { minCoagEff: 0.85, minTenderness: 0.4, maxTenderness: 0.75, minPressure: 4, maxPressure: 7 },
    good: { minCoagEff: 0.7, minTenderness: 0.3, minPressure: 3, maxPressure: 8 },
    fair: { minCoagEff: 0.4 }
  },
  caching: {
    curveTTL: 3600000
  }
};
