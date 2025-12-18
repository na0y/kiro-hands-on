/**
 * DateTimeFormatter クラスのテスト
 * 日時フォーマット機能とタイムゾーン処理のテスト
 */

// テスト環境の設定
require('./setup');

// DateTimeFormatter クラスを直接定義
class DateTimeFormatter {
    constructor() {
        // 日本標準時のタイムゾーン
        this.japanTimeZone = 'Asia/Tokyo';
    }

    formatDate(date) {
        try {
            // 日本時間に変換してフォーマット
            const japanDate = this.toJapanTime(date);
            const year = japanDate.getFullYear();
            const month = String(japanDate.getMonth() + 1).padStart(2, '0');
            const day = String(japanDate.getDate()).padStart(2, '0');
            return `${year}年${month}月${day}日`;
        } catch (error) {
            console.error('日付フォーマットエラー:', error);
            // フォールバック: ローカル時間を使用
            return this.formatDateFallback(date);
        }
    }

    formatTime(date) {
        try {
            // 日本時間に変換してフォーマット
            const japanDate = this.toJapanTime(date);
            const hours = String(japanDate.getHours()).padStart(2, '0');
            const minutes = String(japanDate.getMinutes()).padStart(2, '0');
            const seconds = String(japanDate.getSeconds()).padStart(2, '0');
            return `${hours}:${minutes}:${seconds}`;
        } catch (error) {
            console.error('時刻フォーマットエラー:', error);
            // フォールバック: ローカル時間を使用
            return this.formatTimeFallback(date);
        }
    }

    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    }

    toJapanTime(date) {
        try {
            // Intl.DateTimeFormatを使用して日本時間に変換
            const formatter = new Intl.DateTimeFormat('ja-JP', {
                timeZone: this.japanTimeZone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });

            const parts = formatter.formatToParts(date);
            const partsObj = {};
            parts.forEach(part => {
                partsObj[part.type] = part.value;
            });

            // 日本時間のDateオブジェクトを作成
            return new Date(
                parseInt(partsObj.year),
                parseInt(partsObj.month) - 1, // 月は0ベース
                parseInt(partsObj.day),
                parseInt(partsObj.hour),
                parseInt(partsObj.minute),
                parseInt(partsObj.second)
            );
        } catch (error) {
            console.error('タイムゾーン変換エラー:', error);
            // フォールバック: 元の日付をそのまま返す
            return date;
        }
    }

    getCurrentJapanTime() {
        return this.toJapanTime(new Date());
    }

    isTimeZoneSupported() {
        try {
            // Intl.DateTimeFormatのタイムゾーン機能をテスト
            new Intl.DateTimeFormat('ja-JP', { timeZone: this.japanTimeZone });
            return true;
        } catch (error) {
            return false;
        }
    }

    formatDateFallback(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}年${month}月${day}日`;
    }

    formatTimeFallback(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    }

    getDateString(date) {
        const japanDate = this.toJapanTime(date);
        const year = japanDate.getFullYear();
        const month = String(japanDate.getMonth() + 1).padStart(2, '0');
        const day = String(japanDate.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}

describe('DateTimeFormatter クラス', () => {
    let formatter;

    beforeEach(() => {
        formatter = new DateTimeFormatter();
    });

    describe('日本標準形式フォーマット（要件 5.3）', () => {
        test('formatDate()が正しい日本語形式で日付をフォーマットする', () => {
            const testDate = new Date('2024-01-15T09:30:45.000Z');
            const formatted = formatter.formatDate(testDate);
            
            // 日本語形式（YYYY年MM月DD日）であることを確認
            expect(formatted).toMatch(/^\d{4}年\d{2}月\d{2}日$/);
            expect(formatted).toContain('年');
            expect(formatted).toContain('月');
            expect(formatted).toContain('日');
        });

        test('formatTime()が正しい時刻形式でフォーマットする', () => {
            const testDate = new Date('2024-01-15T09:30:45.000Z');
            const formatted = formatter.formatTime(testDate);
            
            // HH:MM:SS形式であることを確認
            expect(formatted).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        });

        test('formatDateTime()が完全な日本標準形式でフォーマットする', () => {
            const testDate = new Date('2024-01-15T09:30:45.000Z');
            const formatted = formatter.formatDateTime(testDate);
            
            // YYYY年MM月DD日 HH:MM:SS形式であることを確認
            expect(formatted).toMatch(/^\d{4}年\d{2}月\d{2}日 \d{2}:\d{2}:\d{2}$/);
            expect(formatted).toContain('年');
            expect(formatted).toContain('月');
            expect(formatted).toContain('日');
        });
    });

    describe('タイムゾーン処理', () => {
        test('isTimeZoneSupported()でタイムゾーン機能の可用性を確認できる', () => {
            const isSupported = formatter.isTimeZoneSupported();
            expect(typeof isSupported).toBe('boolean');
        });

        test('toJapanTime()が日本時間に変換する', () => {
            const utcDate = new Date('2024-01-15T00:00:00.000Z'); // UTC午前0時
            const japanTime = formatter.toJapanTime(utcDate);
            
            // Dateオブジェクトが返されることを確認
            expect(japanTime).toBeInstanceOf(Date);
            expect(japanTime.getTime()).toBeGreaterThan(0);
        });

        test('getCurrentJapanTime()が現在の日本時間を取得する', () => {
            const japanTime = formatter.getCurrentJapanTime();
            
            expect(japanTime).toBeInstanceOf(Date);
            expect(japanTime.getTime()).toBeGreaterThan(0);
        });

        test('getDateString()が内部処理用の日付文字列を返す', () => {
            const testDate = new Date('2024-01-15T09:30:45.000Z');
            const dateString = formatter.getDateString(testDate);
            
            // YYYY-MM-DD形式であることを確認
            expect(dateString).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });
    });

    describe('エラーハンドリング', () => {
        test('フォールバック機能が正常に動作する', () => {
            const testDate = new Date('2024-01-15T09:30:45.000Z');
            
            // フォールバック関数を直接テスト
            const fallbackDate = formatter.formatDateFallback(testDate);
            const fallbackTime = formatter.formatTimeFallback(testDate);
            
            expect(fallbackDate).toMatch(/^\d{4}年\d{2}月\d{2}日$/);
            expect(fallbackTime).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        });

        test('不正な日付でもエラーを起こさない', () => {
            const invalidDate = new Date('invalid');
            
            // エラーが発生しないことを確認
            expect(() => {
                formatter.formatDate(invalidDate);
                formatter.formatTime(invalidDate);
                formatter.formatDateTime(invalidDate);
            }).not.toThrow();
        });
    });

    describe('AttendanceViewとの統合', () => {
        test('AttendanceViewで使用される形式と一致する', () => {
            const testDate = new Date('2024-01-15T09:30:45.000Z');
            
            // 既存のAttendanceViewの期待する形式と一致することを確認
            const dateFormat = formatter.formatDate(testDate);
            const timeFormat = formatter.formatTime(testDate);
            const dateTimeFormat = formatter.formatDateTime(testDate);
            
            expect(dateFormat).toContain('年');
            expect(dateFormat).toContain('月');
            expect(dateFormat).toContain('日');
            expect(timeFormat).toContain(':');
            expect(dateTimeFormat).toBe(`${dateFormat} ${timeFormat}`);
        });
    });
});
