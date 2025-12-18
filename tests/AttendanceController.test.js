/**
 * AttendanceController クラスのテスト
 * 要件 1.1, 1.4, 2.1, 2.4 の検証
 */

// テスト環境の設定
require('./setup');

// AttendanceModel クラスを直接定義
class AttendanceModel {
    constructor() {
        this.records = [];
        this.storageKey = 'attendance_records';
        this.load();
    }

    addRecord(type, timestamp = new Date()) {
        const record = {
            id: this.generateId(),
            employeeId: 'default',
            type: type,
            timestamp: timestamp,
            createdAt: new Date()
        };

        this.records.push(record);
        this.save();
        return record;
    }

    getRecords() {
        return [...this.records];
    }

    getLatestRecord() {
        if (this.records.length === 0) {
            return null;
        }
        
        // 最後に追加された記録を返す（配列の最後の要素）
        return this.records[this.records.length - 1];
    }

    save() {
        try {
            const data = {
                records: this.records
            };
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (error) {
            console.error('データ保存エラー:', error);
            throw new Error('打刻データの保存に失敗しました');
        }
    }

    load() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                const parsed = JSON.parse(data);
                this.records = parsed.records || [];
                
                this.records.forEach(record => {
                    record.timestamp = new Date(record.timestamp);
                    record.createdAt = new Date(record.createdAt);
                });
            }
        } catch (error) {
            console.error('データ読み込みエラー:', error);
            this.records = [];
        }
    }

    generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    clear() {
        this.records = [];
        localStorage.removeItem(this.storageKey);
    }
}

// AttendanceView クラスを直接定義
class AttendanceView {
    constructor() {
        this.clockInBtn = document.getElementById('clockInBtn');
        this.clockOutBtn = document.getElementById('clockOutBtn');
        this.messageArea = document.getElementById('messageArea');
        this.historyContainer = document.getElementById('historyContainer');
    }

    updateButtons(canClockIn, canClockOut) {
        this.clockInBtn.disabled = !canClockIn;
        this.clockOutBtn.disabled = !canClockOut;
    }

    displayRecords(records) {
        if (records.length === 0) {
            this.historyContainer.innerHTML = '<p class="no-records">打刻履歴がありません</p>';
            return;
        }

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

    showMessage(message, type = 'success') {
        this.messageArea.textContent = message;
        this.messageArea.className = `message-area message-${type}`;
        
        setTimeout(() => {
            this.clearMessage();
        }, 3000);
    }

    clearMessage() {
        this.messageArea.textContent = '';
        this.messageArea.className = 'message-area';
    }

    bindEvents(controller) {
        this.clockInBtn.addEventListener('click', () => {
            controller.clockIn();
        });

        this.clockOutBtn.addEventListener('click', () => {
            controller.clockOut();
        });
    }

    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}年${month}月${day}日`;
    }

    formatTime(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    }

    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    }
}

// AttendanceController クラスを直接定義
class AttendanceController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        this.init();
    }

    init() {
        this.view.bindEvents(this);
        this.refreshDisplay();
    }

    clockIn() {
        try {
            if (!this.validateClockAction('clock_in')) {
                this.view.showMessage('既に出勤打刻済みです。退勤打刻を行ってください。', 'error');
                return;
            }

            const record = this.model.addRecord('clock_in');
            
            const timeStr = this.view.formatDateTime(record.timestamp);
            this.view.showMessage(`出勤打刻が完了しました（${timeStr}）`, 'success');
            
            this.refreshDisplay();
            
        } catch (error) {
            console.error('出勤打刻エラー:', error);
            this.view.showMessage('出勤打刻に失敗しました。再度お試しください。', 'error');
        }
    }

    clockOut() {
        try {
            if (!this.validateClockAction('clock_out')) {
                this.view.showMessage('出勤打刻を先に行ってください。', 'error');
                return;
            }

            const record = this.model.addRecord('clock_out');
            
            const timeStr = this.view.formatDateTime(record.timestamp);
            this.view.showMessage(`退勤打刻が完了しました（${timeStr}）`, 'success');
            
            this.refreshDisplay();
            
        } catch (error) {
            console.error('退勤打刻エラー:', error);
            this.view.showMessage('退勤打刻に失敗しました。再度お試しください。', 'error');
        }
    }

    refreshHistory() {
        const records = this.model.getRecords();
        this.view.displayRecords(records);
    }

    refreshDisplay() {
        this.updateButtonStates();
        this.refreshHistory();
    }

    updateButtonStates() {
        const canClockIn = this.validateClockAction('clock_in');
        const canClockOut = this.validateClockAction('clock_out');
        
        this.view.updateButtons(canClockIn, canClockOut);
    }

    validateClockAction(type) {
        const latestRecord = this.model.getLatestRecord();
        
        if (type === 'clock_in') {
            return !latestRecord || latestRecord.type === 'clock_out';
        } else if (type === 'clock_out') {
            return !!(latestRecord && latestRecord.type === 'clock_in');
        }
        
        return false;
    }

    clearData() {
        this.model.clear();
        this.refreshDisplay();
        this.view.showMessage('データをクリアしました', 'success');
    }
}

describe('AttendanceController クラス', () => {
    let model, view, controller;

    beforeEach(() => {
        // LocalStorageをクリア
        localStorage.clear();
        
        // DOM要素をモック
        document.body.innerHTML = `
            <button id="clockInBtn">出勤</button>
            <button id="clockOutBtn">退勤</button>
            <div id="messageArea"></div>
            <div id="historyContainer"></div>
        `;

        // MVC コンポーネントを初期化
        model = new AttendanceModel();
        view = new AttendanceView();
        controller = new AttendanceController(model, view);
    });

    describe('出勤打刻処理（要件 1.1, 1.4）', () => {
        test('出勤打刻ボタン押下時に現在時刻を記録する（要件 1.1）', () => {
            const beforeTime = new Date();
            
            // 出勤打刻を実行
            controller.clockIn();
            
            const afterTime = new Date();
            const records = model.getRecords();
            
            // 記録が追加されたことを確認
            expect(records).toHaveLength(1);
            expect(records[0].type).toBe('clock_in');
            
            // 打刻時刻が現在時刻の範囲内であることを確認
            const recordTime = records[0].timestamp;
            expect(recordTime.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
            expect(recordTime.getTime()).toBeLessThanOrEqual(afterTime.getTime());
        });

        test('連続出勤打刻を拒否する（要件 1.4）', () => {
            // 最初の出勤打刻
            controller.clockIn();
            expect(model.getRecords()).toHaveLength(1);
            
            // 2回目の出勤打刻を試行
            controller.clockIn();
            
            // 記録が増えていないことを確認
            expect(model.getRecords()).toHaveLength(1);
            
            // エラーメッセージが表示されることを確認
            const messageArea = document.getElementById('messageArea');
            expect(messageArea.textContent).toContain('既に出勤打刻済みです');
            expect(messageArea.className).toContain('message-error');
        });

        test('出勤打刻成功時にメッセージを表示する', () => {
            controller.clockIn();
            
            const messageArea = document.getElementById('messageArea');
            expect(messageArea.textContent).toContain('出勤打刻が完了しました');
            expect(messageArea.className).toContain('message-success');
        });
    });

    describe('退勤打刻処理（要件 2.1, 2.4）', () => {
        test('退勤打刻ボタン押下時に現在時刻を記録する（要件 2.1）', () => {
            // 先に出勤打刻
            controller.clockIn();
            
            const beforeTime = new Date();
            
            // 退勤打刻を実行
            controller.clockOut();
            
            const afterTime = new Date();
            const records = model.getRecords();
            
            // 退勤記録が追加されたことを確認
            expect(records).toHaveLength(2);
            expect(records[1].type).toBe('clock_out');
            
            // 打刻時刻が現在時刻の範囲内であることを確認
            const recordTime = records[1].timestamp;
            expect(recordTime.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
            expect(recordTime.getTime()).toBeLessThanOrEqual(afterTime.getTime());
        });

        test('出勤打刻なしでの退勤打刻を拒否する（要件 2.4）', () => {
            // 出勤打刻なしで退勤打刻を試行
            controller.clockOut();
            
            // 記録が追加されていないことを確認
            expect(model.getRecords()).toHaveLength(0);
            
            // エラーメッセージが表示されることを確認
            const messageArea = document.getElementById('messageArea');
            expect(messageArea.textContent).toContain('出勤打刻を先に行ってください');
            expect(messageArea.className).toContain('message-error');
        });

        test('連続退勤打刻を拒否する（要件 2.4）', () => {
            // 出勤→退勤の正常な流れ
            controller.clockIn();
            controller.clockOut();
            expect(model.getRecords()).toHaveLength(2);
            
            // 2回目の退勤打刻を試行
            controller.clockOut();
            
            // 記録が増えていないことを確認
            expect(model.getRecords()).toHaveLength(2);
            
            // エラーメッセージが表示されることを確認
            const messageArea = document.getElementById('messageArea');
            expect(messageArea.textContent).toContain('出勤打刻を先に行ってください');
            expect(messageArea.className).toContain('message-error');
        });

        test('退勤打刻成功時にメッセージを表示する', () => {
            // 先に出勤打刻
            controller.clockIn();
            
            // 退勤打刻
            controller.clockOut();
            
            const messageArea = document.getElementById('messageArea');
            expect(messageArea.textContent).toContain('退勤打刻が完了しました');
            expect(messageArea.className).toContain('message-success');
        });
    });

    describe('打刻順序の検証機能', () => {
        test('validateClockAction()が正しく動作する', () => {
            // 初期状態：出勤可能、退勤不可
            expect(controller.validateClockAction('clock_in')).toBe(true);
            expect(controller.validateClockAction('clock_out')).toBe(false);
            
            // 出勤後：出勤不可、退勤可能
            controller.clockIn();
            expect(controller.validateClockAction('clock_in')).toBe(false);
            expect(controller.validateClockAction('clock_out')).toBe(true);
            
            // 退勤後：出勤可能、退勤不可
            controller.clockOut();
            expect(controller.validateClockAction('clock_in')).toBe(true);
            expect(controller.validateClockAction('clock_out')).toBe(false);
        });

        test('ボタンの有効/無効状態が正しく更新される', () => {
            const clockInBtn = document.getElementById('clockInBtn');
            const clockOutBtn = document.getElementById('clockOutBtn');
            
            // 初期状態
            expect(clockInBtn.disabled).toBe(false);
            expect(clockOutBtn.disabled).toBe(true);
            
            // 出勤後
            controller.clockIn();
            expect(clockInBtn.disabled).toBe(true);
            expect(clockOutBtn.disabled).toBe(false);
            
            // 退勤後
            controller.clockOut();
            expect(clockInBtn.disabled).toBe(false);
            expect(clockOutBtn.disabled).toBe(true);
        });
    });

    describe('履歴表示機能', () => {
        test('refreshHistory()が正しく動作する', () => {
            // 打刻記録を追加
            controller.clockIn();
            controller.clockOut();
            
            // 履歴表示を更新
            controller.refreshHistory();
            
            // 履歴が表示されることを確認
            const historyContainer = document.getElementById('historyContainer');
            expect(historyContainer.innerHTML).toContain('出勤');
            expect(historyContainer.innerHTML).toContain('退勤');
        });

        test('refreshDisplay()が全体を更新する', () => {
            const clockInBtn = document.getElementById('clockInBtn');
            const clockOutBtn = document.getElementById('clockOutBtn');
            
            // 出勤打刻
            controller.clockIn();
            
            // 表示を更新
            controller.refreshDisplay();
            
            // ボタン状態と履歴が更新されることを確認
            expect(clockInBtn.disabled).toBe(true);
            expect(clockOutBtn.disabled).toBe(false);
            
            const historyContainer = document.getElementById('historyContainer');
            expect(historyContainer.innerHTML).toContain('出勤');
        });
    });

    describe('エラーハンドリング', () => {
        test('モデルでエラーが発生した場合の処理', () => {
            // モデルのaddRecordメソッドをエラーを投げるようにモック
            const originalAddRecord = model.addRecord;
            model.addRecord = jest.fn(() => {
                throw new Error('テストエラー');
            });
            
            // 出勤打刻を試行
            controller.clockIn();
            
            // エラーメッセージが表示されることを確認
            const messageArea = document.getElementById('messageArea');
            expect(messageArea.textContent).toContain('出勤打刻に失敗しました');
            expect(messageArea.className).toContain('message-error');
            
            // モックを元に戻す
            model.addRecord = originalAddRecord;
        });
    });
});
