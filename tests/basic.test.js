/**
 * 基本的なテスト - テスト環境の動作確認
 */

const fc = require('fast-check');

describe('テスト環境の確認', () => {
  beforeEach(() => {
    setupTestDOM();
  });

  test('fast-checkライブラリが正常に動作する', () => {
    fc.assert(
      fc.property(fc.integer(), (n) => {
        return n + 0 === n;
      }),
      { numRuns: 100 }
    );
  });

  test('LocalStorageモックが正常に動作する', () => {
    localStorage.setItem('test', 'value');
    expect(localStorage.setItem).toHaveBeenCalledWith('test', 'value');
  });

  test('DOM要素が正常に作成される', () => {
    const element = createMockElement('testId', 'button');
    expect(element.id).toBe('testId');
    expect(element.tagName.toLowerCase()).toBe('button');
  });

  test('テスト用DOM構造が正常に設定される', () => {
    const clockInBtn = document.getElementById('clockInBtn');
    const clockOutBtn = document.getElementById('clockOutBtn');
    const messageArea = document.getElementById('messageArea');
    const historyContainer = document.getElementById('historyContainer');

    expect(clockInBtn).toBeTruthy();
    expect(clockOutBtn).toBeTruthy();
    expect(messageArea).toBeTruthy();
    expect(historyContainer).toBeTruthy();
  });

  test('日本語の日時フォーマットが正しく動作する', () => {
    const testDate = new Date('2024-01-15T09:30:45');
    const year = testDate.getFullYear();
    const month = String(testDate.getMonth() + 1).padStart(2, '0');
    const day = String(testDate.getDate()).padStart(2, '0');
    const hours = String(testDate.getHours()).padStart(2, '0');
    const minutes = String(testDate.getMinutes()).padStart(2, '0');
    const seconds = String(testDate.getSeconds()).padStart(2, '0');
    
    const dateStr = `${year}年${month}月${day}日`;
    const timeStr = `${hours}:${minutes}:${seconds}`;
    const dateTimeStr = `${dateStr} ${timeStr}`;
    
    expect(dateStr).toBe('2024年01月15日');
    expect(timeStr).toBe('09:30:45');
    expect(dateTimeStr).toBe('2024年01月15日 09:30:45');
  });
});
