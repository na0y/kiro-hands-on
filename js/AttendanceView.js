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
        
        // 日時フォーマッターを初期化
        this.dateTimeFormatter = new DateTimeFormatter();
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

        // 出勤・退勤ペアを作成
        const pairedRecords = this.createWorkDayPairs(sortedRecords);

        const historyHTML = pairedRecords.map(pair => {
            if (pair.type === 'pair') {
                // 出勤・退勤ペアの表示
                const date = this.formatDate(pair.clockIn.timestamp);
                const clockInTime = this.formatTime(pair.clockIn.timestamp);
                const clockOutTime = this.formatTime(pair.clockOut.timestamp);
                
                return `
                    <div class="history-pair">
                        <div class="pair-date">${date}</div>
                        <div class="pair-times">
                            <span class="pair-time clock-in">出勤: ${clockInTime}</span>
                            <span class="pair-time clock-out">退勤: ${clockOutTime}</span>
                        </div>
                    </div>
                `;
            } else {
                // 単独の打刻記録の表示
                const date = this.formatDate(pair.record.timestamp);
                const time = this.formatTime(pair.record.timestamp);
                const typeText = pair.record.type === 'clock_in' ? '出勤' : '退勤';
                const typeClass = pair.record.type === 'clock_in' ? 'clock-in' : 'clock-out';

                return `
                    <div class="history-item single">
                        <span class="history-date">${date}</span>
                        <span class="history-type ${typeClass}">${typeText}</span>
                        <span class="history-time">${time}</span>
                    </div>
                `;
            }
        }).join('');

        this.historyContainer.innerHTML = historyHTML;
    }

    /**
     * 打刻記録から出勤・退勤ペアを作成
     * @param {Array} sortedRecords - 日付降順でソートされた打刻記録
     * @returns {Array} ペア化された記録の配列
     */
    createWorkDayPairs(sortedRecords) {
        const pairs = [];
        const processedIndices = new Set();

        for (let i = 0; i < sortedRecords.length; i++) {
            if (processedIndices.has(i)) continue;

            const record = sortedRecords[i];
            
            if (record.type === 'clock_out') {
                // 退勤記録の場合、対応する出勤記録を探す
                const clockInRecord = this.findMatchingClockIn(sortedRecords, i);
                
                if (clockInRecord.index !== -1) {
                    // ペアが見つかった場合
                    pairs.push({
                        type: 'pair',
                        clockIn: clockInRecord.record,
                        clockOut: record,
                        date: this.getDateString(record.timestamp)
                    });
                    processedIndices.add(i);
                    processedIndices.add(clockInRecord.index);
                } else {
                    // 対応する出勤記録がない場合
                    pairs.push({
                        type: 'single',
                        record: record
                    });
                    processedIndices.add(i);
                }
            } else if (record.type === 'clock_in') {
                // 出勤記録で、まだペアになっていない場合
                pairs.push({
                    type: 'single',
                    record: record
                });
                processedIndices.add(i);
            }
        }

        return pairs;
    }

    /**
     * 退勤記録に対応する出勤記録を探す
     * @param {Array} records - 打刻記録の配列
     * @param {number} clockOutIndex - 退勤記録のインデックス
     * @returns {Object} 見つかった出勤記録とそのインデックス
     */
    findMatchingClockIn(records, clockOutIndex) {
        const clockOutRecord = records[clockOutIndex];
        const clockOutDate = this.getDateString(clockOutRecord.timestamp);

        // 退勤記録より後の記録から、同じ日の出勤記録を探す
        for (let i = clockOutIndex + 1; i < records.length; i++) {
            const record = records[i];
            if (record.type === 'clock_in') {
                const recordDate = this.getDateString(record.timestamp);
                if (recordDate === clockOutDate) {
                    return { record: record, index: i };
                }
                // 日付が異なる場合、それ以降は対象外
                if (recordDate < clockOutDate) {
                    break;
                }
            }
        }

        return { record: null, index: -1 };
    }

    /**
     * 日付を文字列として取得（YYYY-MM-DD形式）
     * @param {Date} date - 日付オブジェクト
     * @returns {string} 日付文字列
     */
    getDateString(date) {
        return this.dateTimeFormatter.getDateString(date);
    }

    /**
     * メッセージを表示
     * @param {string} message - 表示するメッセージ
     * @param {string} type - メッセージタイプ ('success' | 'error' | 'warning' | 'info')
     */
    showMessage(message, type = 'success') {
        this.messageArea.textContent = message;
        this.messageArea.className = `message-area message-${type}`;
        
        // エラーと警告は長めに表示、その他は3秒後にクリア
        const clearDelay = (type === 'error' || type === 'warning') ? 5000 : 3000;
        
        setTimeout(() => {
            this.clearMessage();
        }, clearDelay);
    }

    /**
     * 再試行オプションを表示
     * @param {string} operation - 失敗した操作名
     * @param {Function} retryCallback - 再試行時のコールバック
     */
    showRetryOptions(operation, retryCallback) {
        // 既存の再試行ボタンがあれば削除
        const existingRetryBtn = document.querySelector('.retry-button');
        if (existingRetryBtn) {
            existingRetryBtn.remove();
        }

        // 再試行ボタンを作成
        const retryButton = document.createElement('button');
        retryButton.textContent = `${operation}を再試行`;
        retryButton.className = 'retry-button';
        retryButton.onclick = () => {
            retryButton.remove();
            retryCallback();
        };

        // メッセージエリアの後に挿入
        this.messageArea.parentNode.insertBefore(retryButton, this.messageArea.nextSibling);

        // 10秒後に自動削除
        setTimeout(() => {
            if (retryButton.parentNode) {
                retryButton.remove();
            }
        }, 10000);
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
        return this.dateTimeFormatter.formatDate(date);
    }

    /**
     * 時刻を日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた時刻文字列
     */
    formatTime(date) {
        return this.dateTimeFormatter.formatTime(date);
    }

    /**
     * 日時を完全な日本標準形式でフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日時文字列
     */
    formatDateTime(date) {
        return this.dateTimeFormatter.formatDateTime(date);
    }
}
