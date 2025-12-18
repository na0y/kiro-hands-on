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
     * データ読み込み結果を処理
     * @param {Object} result - 読み込み結果
     */
    handleLoadResult(result) {
        if (!result.success) {
            this.view.showMessage(result.error, 'error');
        } else if (result.recovered) {
            this.view.showMessage(result.error, 'warning');
        }
    }

    /**
     * 保存エラーを処理
     * @param {Error} error - 発生したエラー
     * @param {string} operation - 実行していた操作名
     */
    handleSaveError(error, operation) {
        const errorMessage = error.message || `${operation}に失敗しました。`;
        
        // エラーの種類に応じて対応を変える
        if (errorMessage.includes('ストレージ容量が不足')) {
            this.view.showMessage(
                `${errorMessage} 古いデータを削除しますか？`, 
                'error'
            );
            this.view.showRetryOptions(operation, () => this.handleStorageCleanup());
        } else if (errorMessage.includes('再度お試しください')) {
            this.view.showMessage(errorMessage, 'error');
            this.view.showRetryOptions(operation, () => this.retryLastOperation(operation));
        } else {
            this.view.showMessage(errorMessage, 'error');
        }
    }

    /**
     * ストレージクリーンアップを処理
     */
    async handleStorageCleanup() {
        try {
            // 30日以前のデータを削除
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            
            const records = this.model.getRecords();
            const recentRecords = records.filter(record => 
                new Date(record.timestamp) > thirtyDaysAgo
            );
            
            if (recentRecords.length < records.length) {
                this.model.records = recentRecords;
                await this.model.save();
                this.view.showMessage(
                    `古いデータを削除しました（${records.length - recentRecords.length}件）`, 
                    'success'
                );
                this.refreshDisplay();
            } else {
                this.view.showMessage('削除可能な古いデータがありません', 'warning');
            }
        } catch (error) {
            console.error('クリーンアップエラー:', error);
            this.view.showMessage('データクリーンアップに失敗しました', 'error');
        }
    }

    /**
     * 最後の操作を再試行
     * @param {string} operation - 再試行する操作
     */
    retryLastOperation(operation) {
        if (operation === '出勤打刻') {
            this.clockIn();
        } else if (operation === '退勤打刻') {
            this.clockOut();
        }
    }

    /**
     * 出勤打刻を処理
     */
    async clockIn() {
        try {
            // 打刻可能性を検証
            if (!this.validateClockAction('clock_in')) {
                this.view.showMessage('既に出勤打刻済みです。退勤打刻を行ってください。', 'error');
                return;
            }

            // 処理中メッセージを表示
            this.view.showMessage('出勤打刻を処理中...', 'info');

            // 打刻記録を追加
            const record = await this.model.addRecord('clock_in');
            
            // 成功メッセージを表示
            const timeStr = this.view.formatDateTime(record.timestamp);
            this.view.showMessage(`出勤打刻が完了しました（${timeStr}）`, 'success');
            
            // 表示を更新
            this.refreshDisplay();
            
        } catch (error) {
            console.error('出勤打刻エラー:', error);
            this.handleSaveError(error, '出勤打刻');
        }
    }

    /**
     * 退勤打刻を処理
     */
    async clockOut() {
        try {
            // 打刻可能性を検証
            if (!this.validateClockAction('clock_out')) {
                this.view.showMessage('出勤打刻を先に行ってください。', 'error');
                return;
            }

            // 処理中メッセージを表示
            this.view.showMessage('退勤打刻を処理中...', 'info');

            // 打刻記録を追加
            const record = await this.model.addRecord('clock_out');
            
            // 成功メッセージを表示
            const timeStr = this.view.formatDateTime(record.timestamp);
            this.view.showMessage(`退勤打刻が完了しました（${timeStr}）`, 'success');
            
            // 表示を更新
            this.refreshDisplay();
            
        } catch (error) {
            console.error('退勤打刻エラー:', error);
            this.handleSaveError(error, '退勤打刻');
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
