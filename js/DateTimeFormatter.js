/**
 * 日時フォーマット機能
 * 日本標準時での日時表示とタイムゾーン処理を担当
 */
class DateTimeFormatter {
    constructor() {
        // 日本標準時のタイムゾーン
        this.japanTimeZone = 'Asia/Tokyo';
    }

    /**
     * 日付を日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日付文字列（YYYY年MM月DD日）
     */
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

    /**
     * 時刻を日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた時刻文字列（HH:MM:SS）
     */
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

    /**
     * 日時を完全な日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日時文字列（YYYY年MM月DD日 HH:MM:SS）
     */
    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    }

    /**
     * 日付を日本標準時に変換
     * @param {Date} date - 変換する日付
     * @returns {Date} 日本標準時の日付オブジェクト
     */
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

    /**
     * 現在の日本標準時を取得
     * @returns {Date} 現在の日本標準時
     */
    getCurrentJapanTime() {
        return this.toJapanTime(new Date());
    }

    /**
     * タイムゾーン対応が利用可能かチェック
     * @returns {boolean} タイムゾーン機能が利用可能かどうか
     */
    isTimeZoneSupported() {
        try {
            // Intl.DateTimeFormatのタイムゾーン機能をテスト
            new Intl.DateTimeFormat('ja-JP', { timeZone: this.japanTimeZone });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * フォールバック用の日付フォーマット（ローカル時間使用）
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日付文字列
     */
    formatDateFallback(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}年${month}月${day}日`;
    }

    /**
     * フォールバック用の時刻フォーマット（ローカル時間使用）
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた時刻文字列
     */
    formatTimeFallback(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    }

    /**
     * 日付文字列を取得（YYYY-MM-DD形式、内部処理用）
     * @param {Date} date - 日付オブジェクト
     * @returns {string} 日付文字列
     */
    getDateString(date) {
        const japanDate = this.toJapanTime(date);
        const year = japanDate.getFullYear();
        const month = String(japanDate.getMonth() + 1).padStart(2, '0');
        const day = String(japanDate.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}
