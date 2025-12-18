/**
 * Jest テストセットアップファイル
 * 全てのテストで共通して使用される設定とモック
 */

// LocalStorage のモック
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  },
  writable: true,
});

// グローバルオブジェクトにも設定
global.localStorage = window.localStorage;

// console.error のモック（テスト中のエラーログを抑制）
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
};

// DOM要素のモック関数
global.createMockElement = (id, tagName = 'div') => {
  const element = document.createElement(tagName);
  element.id = id;
  return element;
};

// テスト用のDOM構造を作成
global.setupTestDOM = () => {
  document.body.innerHTML = `
    <div class="container">
      <button id="clockInBtn">出勤</button>
      <button id="clockOutBtn">退勤</button>
      <div id="messageArea"></div>
      <div id="historyContainer"></div>
    </div>
  `;
};

// 各テスト前にLocalStorageをクリア
beforeEach(() => {
  localStorage.getItem.mockClear();
  localStorage.setItem.mockClear();
  localStorage.removeItem.mockClear();
  localStorage.clear.mockClear();
  
  // DOM をクリア
  document.body.innerHTML = '';
});

// 日時のモック用ヘルパー
global.mockDate = (dateString) => {
  const mockDate = new Date(dateString);
  jest.spyOn(global, 'Date').mockImplementation(() => mockDate);
  return mockDate;
};

// 日時モックのリセット
global.resetDateMock = () => {
  if (global.Date.mockRestore) {
    global.Date.mockRestore();
  }
};
