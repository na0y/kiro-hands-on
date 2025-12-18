/**
 * 勤怠打刻システム - ビュー
 * ユーザーインターフェースの表示と更新を担当
 */
class AttendanceView {
    constructor() {
        this.clockInBtn = document.getElementById('clockInBtn');
        this.clockOutBtn = document.getElementById('clockOutBtn');
        this.messageArea = document.getElementById('messageArea');
        this.historyContainer = document.getElementById('historyContainer');
    }

    /**
     * 打刻ボタンの表示状態を更新
     * @param {boolean} canClockIn - 出勤打刻が可能かどうか
     * @param {boolean} canClockOut - 退勤打刻が可能かどうか
     */
    updateButtons(canClockIn, canClockOut) {
        this.clockInBtn.disabled = !canClockIn;
        this.clockOutBtn.disabled = !canClockOut;
    }

    /**
     * 打刻履歴を表示
     * @param {Array} records - 打刻記録の配列
     */
    displayRecords(records) {
        if (records.length === 0) {
            this.historyContainer.innerHTML = '<p class="no-records">打刻履歴がありません</p>';
            return;
        }

        // 日付降順でソート
        const sortedRecords = [...records].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );

        const historyHTML = sortedRecords.map(record => {
            const date = this.formatDate(record.timestamp);
            const time = this.formatTime(record.timestamp);
            const typeText = record.type === 'clock_in' ? '出勤' : '退勤';
            const typeClass = record.type === 'clock_in' ? 'clock-in' : 'clock-out';

            return `
                <div class="history-item">
                    <span class="history-date">${date}</span>
                    <span class="history-type ${typeClass}">${typeText}</span>
                    <span class="history-time">${time}</span>
                </div>
            `;
        }).join('');

        this.historyContainer.innerHTML = historyHTML;
    }

    /**
     * メッセージを表示
     * @param {string} message - 表示するメッセージ
     * @param {string} type - メッセージタイプ ('success' | 'error')
     */
    showMessage(message, type = 'success') {
        this.messageArea.textContent = message;
        this.messageArea.className = `message-area message-${type}`;
        
        // 3秒後にメッセージをクリア
        setTimeout(() => {
            this.clearMessage();
        }, 3000);
    }

    /**
     * メッセージをクリア
     */
    clearMessage() {
        this.messageArea.textContent = '';
        this.messageArea.className = 'message-area';
    }

    /**
     * イベントリスナーを設定
     * @param {AttendanceController} controller - コントローラーインスタンス
     */
    bindEvents(controller) {
        this.clockInBtn.addEventListener('click', () => {
            controller.clockIn();
        });

        this.clockOutBtn.addEventListener('click', () => {
            controller.clockOut();
        });
    }

    /**
     * 日付を日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日付文字列
     */
    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}年${month}月${day}日`;
    }

    /**
     * 時刻を日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた時刻文字列
     */
    formatTime(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    }

    /**
     * 日時を完全な日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日時文字列
     */
    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    }
}
