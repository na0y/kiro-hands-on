/**
 * 勤怠打刻システム - データモデル
 * 打刻データの管理と永続化を担当
 */
class AttendanceModel {
    constructor() {
        this.records = [];
        this.storageKey = 'attendance_records';
        this.load();
    }

    /**
     * 打刻記録を追加
     * @param {string} type - 打刻種別 ('clock_in' | 'clock_out')
     * @param {Date} timestamp - 打刻日時
     * @returns {Object} 追加された打刻記録
     */
    addRecord(type, timestamp = new Date()) {
        const record = {
            id: this.generateId(),
            employeeId: 'default', // 将来の拡張用
            type: type,
            timestamp: timestamp,
            createdAt: new Date()
        };

        this.records.push(record);
        this.save();
        return record;
    }

    /**
     * 全ての打刻記録を取得
     * @returns {Array} 打刻記録の配列
     */
    getRecords() {
        return [...this.records];
    }

    /**
     * 最新の打刻記録を取得
     * @returns {Object|null} 最新の打刻記録、または null
     */
    getLatestRecord() {
        if (this.records.length === 0) {
            return null;
        }
        
        // 日時順でソートして最新を取得
        const sortedRecords = [...this.records].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );
        
        return sortedRecords[0];
    }

    /**
     * データをLocalStorageに保存
     */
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

    /**
     * LocalStorageからデータを読み込み
     */
    load() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                const parsed = JSON.parse(data);
                this.records = parsed.records || [];
                
                // 日時文字列をDateオブジェクトに変換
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

    /**
     * 一意のIDを生成
     * @returns {string} UUID形式のID
     */
    generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * 全データをクリア（テスト用）
     */
    clear() {
        this.records = [];
        localStorage.removeItem(this.storageKey);
    }
}
