/**
 * テスト用ヘルパー関数
 * プロパティベーステストで使用する共通機能
 */

const fc = require('fast-check');

/**
 * 有効な打刻種別を生成するArbitrary
 */
const clockTypeArbitrary = () => fc.constantFrom('clock_in', 'clock_out');

/**
 * 有効な日時を生成するArbitrary
 * @param {Date} minDate - 最小日時
 * @param {Date} maxDate - 最大日時
 */
const dateArbitrary = (minDate = new Date('2020-01-01'), maxDate = new Date('2030-12-31')) => {
  return fc.integer({ min: minDate.getTime(), max: maxDate.getTime() })
    .map(timestamp => new Date(timestamp));
};

/**
 * 打刻記録を生成するArbitrary
 */
const attendanceRecordArbitrary = () => {
  return fc.record({
    id: fc.uuid(),
    employeeId: fc.constant('default'),
    type: clockTypeArbitrary(),
    timestamp: dateArbitrary(),
    createdAt: dateArbitrary()
  });
};

/**
 * 打刻記録の配列を生成するArbitrary
 * @param {number} minLength - 最小配列長
 * @param {number} maxLength - 最大配列長
 */
const attendanceRecordsArbitrary = (minLength = 0, maxLength = 20) => {
  return fc.array(attendanceRecordArbitrary(), { minLength, maxLength });
};

/**
 * 有効な打刻シーケンスを生成するArbitrary
 * 出勤 -> 退勤 -> 出勤 -> 退勤 の順序を保つ
 */
const validClockSequenceArbitrary = () => {
  return fc.array(fc.boolean()).map(boolArray => {
    const sequence = [];
    let expectingClockIn = true;
    
    for (const shouldClock of boolArray) {
      if (shouldClock) {
        sequence.push(expectingClockIn ? 'clock_in' : 'clock_out');
        expectingClockIn = !expectingClockIn;
      }
    }
    
    return sequence;
  });
};

/**
 * 日本語の日時フォーマットをテストするためのヘルパー
 */
const japaneseTimeFormatRegex = /^\d{4}年\d{2}月\d{2}日 \d{2}:\d{2}:\d{2}$/;

/**
 * LocalStorageのモックデータを設定
 * @param {Array} records - 設定する打刻記録
 */
const setMockLocalStorageData = (records) => {
  const data = { records };
  localStorage.getItem.mockReturnValue(JSON.stringify(data));
};

/**
 * LocalStorageのモックをクリア
 */
const clearMockLocalStorage = () => {
  localStorage.getItem.mockReturnValue(null);
};

/**
 * 打刻記録が有効かどうかを検証
 * @param {Object} record - 検証する打刻記録
 */
const isValidAttendanceRecord = (record) => {
  return (
    record &&
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.employeeId === 'string' &&
    (record.type === 'clock_in' || record.type === 'clock_out') &&
    record.timestamp instanceof Date &&
    record.createdAt instanceof Date
  );
};

/**
 * 日時が日本標準形式かどうかを検証
 * @param {string} dateTimeString - 検証する日時文字列
 */
const isJapaneseTimeFormat = (dateTimeString) => {
  return japaneseTimeFormatRegex.test(dateTimeString);
};

module.exports = {
  clockTypeArbitrary,
  dateArbitrary,
  attendanceRecordArbitrary,
  attendanceRecordsArbitrary,
  validClockSequenceArbitrary,
  japaneseTimeFormatRegex,
  setMockLocalStorageData,
  clearMockLocalStorage,
  isValidAttendanceRecord,
  isJapaneseTimeFormat
};
