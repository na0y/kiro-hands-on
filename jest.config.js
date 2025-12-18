module.exports = {
  // テスト環境の設定
  testEnvironment: 'jsdom',
  
  // テストファイルのパターン
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.spec.js'
  ],
  
  // セットアップファイル
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  
  // カバレッジ設定
  collectCoverageFrom: [
    'js/**/*.js',
    '!js/app.js', // メインアプリケーションファイルは除外
    '!**/node_modules/**'
  ],
  
  // カバレッジレポートの形式
  coverageReporters: ['text', 'lcov', 'html'],
  
  // カバレッジの閾値
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },
  
  // モジュール名のマッピング
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/js/$1'
  },
  
  // テスト実行前の設定
  verbose: true,
  
  // タイムアウト設定
  testTimeout: 10000
};
