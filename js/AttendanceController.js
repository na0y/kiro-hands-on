/**
 * 勤怠打刻システム - コントローラー
 * ビジネスロジックとユーザー操作の制御を担当
 */
class AttendanceController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        
        // 初期化
        this.init();
    }

    /**
     * コントローラーの初期化
     */
    init() {
        // イベントリスナーを設定
        this.view.bindEvents(this);
        
        // 初期表示を更新
        this.refreshDisplay();
    }

    /**
     * 出勤打刻を処理
     */
    clockIn() {
        try {
            // 打刻可能性を検証
            if (!this.validateClockAction('clock_in')) {
                this.view.showMessage('既に出勤打刻済みです。退勤打刻を行ってください。', 'error');
                return;
            }

            // 打刻記録を追加
            const record = this.model.addRecord('clock_in');
            
            // 成功メッセージを表示
            const timeStr = this.view.formatDateTime(record.timestamp);
            this.view.showMessage(`出勤打刻が完了しました（${timeStr}）`, 'success');
            
            // 表示を更新
            this.refreshDisplay();
            
        } catch (error) {
            console.error('出勤打刻エラー:', error);
            this.view.showMessage('出勤打刻に失敗しました。再度お試しください。', 'error');
        }
    }

    /**
     * 退勤打刻を処理
     */
    clockOut() {
        try {
            // 打刻可能性を検証
            if (!this.validateClockAction('clock_out')) {
                this.view.showMessage('出勤打刻を先に行ってください。', 'error');
                return;
            }

            // 打刻記録を追加
            const record = this.model.addRecord('clock_out');
            
            // 成功メッセージを表示
            const timeStr = this.view.formatDateTime(record.timestamp);
            this.view.showMessage(`退勤打刻が完了しました（${timeStr}）`, 'success');
            
            // 表示を更新
            this.refreshDisplay();
            
        } catch (error) {
            console.error('退勤打刻エラー:', error);
            this.view.showMessage('退勤打刻に失敗しました。再度お試しください。', 'error');
        }
    }

    /**
     * 履歴表示を更新
     */
    refreshHistory() {
        const records = this.model.getRecords();
        this.view.displayRecords(records);
    }

    /**
     * 全体の表示を更新
     */
    refreshDisplay() {
        // ボタン状態を更新
        this.updateButtonStates();
        
        // 履歴を更新
        this.refreshHistory();
    }

    /**
     * ボタンの有効/無効状態を更新
     */
    updateButtonStates() {
        const canClockIn = this.validateClockAction('clock_in');
        const canClockOut = this.validateClockAction('clock_out');
        
        this.view.updateButtons(canClockIn, canClockOut);
    }

    /**
     * 打刻操作の妥当性を検証
     * @param {string} type - 打刻種別 ('clock_in' | 'clock_out')
     * @returns {boolean} 打刻可能かどうか
     */
    validateClockAction(type) {
        const latestRecord = this.model.getLatestRecord();
        
        if (type === 'clock_in') {
            // 出勤打刻の場合：最新が退勤または記録なしの場合のみ可能
            return !latestRecord || latestRecord.type === 'clock_out';
        } else if (type === 'clock_out') {
            // 退勤打刻の場合：最新が出勤の場合のみ可能
            return !!(latestRecord && latestRecord.type === 'clock_in');
        }
        
        return false;
    }

    /**
     * データをクリア（テスト用）
     */
    clearData() {
        this.model.clear();
        this.refreshDisplay();
        this.view.showMessage('データをクリアしました', 'success');
    }
}
