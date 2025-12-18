/**
 * 勤怠打刻システム - データモデル
 * 打刻データの管理と永続化を担当
 */
class AttendanceModel {
    constructor() {
        this.records = [];
        this.storageKey = 'attendance_records';
        this.loadResult = this.load();
    }

    /**
     * 読み込み結果を取得
     * @returns {Object} 読み込み結果
     */
    getLoadResult() {
        return this.loadResult;
    }

    /**
     * 打刻記録を追加
     * @param {string} type - 打刻種別 ('clock_in' | 'clock_out')
     * @param {Date} timestamp - 打刻日時
     * @returns {Promise<Object>} 追加された打刻記録
     */
    async addRecord(type, timestamp = new Date()) {
        const record = {
            id: this.generateId(),
            employeeId: 'default', // 将来の拡張用
            type: type,
            timestamp: timestamp,
            createdAt: new Date()
        };

        // バックアップを作成
        await this.createBackup();

        this.records.push(record);
        
        try {
            await this.save();
            return record;
        } catch (error) {
            // 保存に失敗した場合、追加した記録を削除
            this.records.pop();
            throw error;
        }
    }

    /**
     * データのバックアップを作成
     * @returns {Promise<void>}
     */
    async createBackup() {
        try {
            const backupKey = this.storageKey + '_backup';
            const data = {
                records: this.records,
                backupDate: new Date().toISOString()
            };
            localStorage.setItem(backupKey, JSON.stringify(data));
        } catch (error) {
            console.warn('バックアップ作成に失敗:', error);
            // バックアップ失敗は致命的ではないため、処理を継続
        }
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
        
        // 最後に追加された記録を返す（配列の最後の要素）
        // これにより、同じタイムスタンプでも正しい順序が保たれる
        return this.records[this.records.length - 1];
    }

    /**
     * データをLocalStorageに保存
     * @param {number} retryCount - 再試行回数（内部使用）
     * @returns {Promise<boolean>} 保存成功かどうか
     */
    async save(retryCount = 0) {
        const maxRetries = 3;
        const retryDelay = 1000; // 1秒

        try {
            const data = {
                records: this.records
            };
            
            // LocalStorageの容量チェック
            const dataString = JSON.stringify(data);
            if (dataString.length > 5 * 1024 * 1024) { // 5MB制限
                throw new Error('データサイズが制限を超えています');
            }

            localStorage.setItem(this.storageKey, dataString);
            return true;
            
        } catch (error) {
            console.error(`データ保存エラー (試行 ${retryCount + 1}/${maxRetries + 1}):`, error);
            
            if (retryCount < maxRetries) {
                // 再試行
                console.log(`${retryDelay}ms後に再試行します...`);
                await new Promise(resolve => setTimeout(resolve, retryDelay));
                return this.save(retryCount + 1);
            } else {
                // 最大再試行回数に達した場合
                const errorMessage = this.getStorageErrorMessage(error);
                throw new Error(errorMessage);
            }
        }
    }

    /**
     * ストレージエラーメッセージを取得
     * @param {Error} error - 発生したエラー
     * @returns {string} ユーザー向けエラーメッセージ
     */
    getStorageErrorMessage(error) {
        if (error.name === 'QuotaExceededError' || error.message.includes('quota')) {
            return 'ストレージ容量が不足しています。ブラウザのデータを整理してください。';
        } else if (error.message.includes('データサイズが制限を超えています')) {
            return 'データが大きすぎます。古い記録を削除してください。';
        } else if (error.name === 'SecurityError') {
            return 'プライベートモードでは保存できません。通常モードでご利用ください。';
        } else {
            return '打刻データの保存に失敗しました。再度お試しください。';
        }
    }

    /**
     * LocalStorageからデータを読み込み
     * @returns {Object} 読み込み結果 {success: boolean, error?: string, recovered?: boolean}
     */
    load() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (!data) {
                this.records = [];
                return { success: true };
            }

            const parsed = JSON.parse(data);
            
            // データ構造の検証
            if (!parsed || typeof parsed !== 'object') {
                throw new Error('無効なデータ形式です');
            }

            if (!Array.isArray(parsed.records)) {
                throw new Error('打刻記録が配列ではありません');
            }

            // 各記録の検証と修復
            const validRecords = [];
            let hasInvalidRecords = false;

            parsed.records.forEach((record, index) => {
                try {
                    const validatedRecord = this.validateAndRepairRecord(record, index);
                    if (validatedRecord) {
                        validRecords.push(validatedRecord);
                    } else {
                        hasInvalidRecords = true;
                    }
                } catch (recordError) {
                    console.warn(`記録 ${index} をスキップしました:`, recordError.message);
                    hasInvalidRecords = true;
                }
            });

            this.records = validRecords;

            if (hasInvalidRecords) {
                // 修復されたデータを保存
                this.save().catch(error => {
                    console.error('修復データの保存に失敗:', error);
                });
                return { 
                    success: true, 
                    recovered: true, 
                    error: '一部の破損したデータを修復しました' 
                };
            }

            return { success: true };

        } catch (error) {
            console.error('データ読み込みエラー:', error);
            
            // バックアップからの復旧を試行
            const backupResult = this.tryBackupRecovery();
            if (backupResult.success) {
                return backupResult;
            }

            // 完全な復旧失敗の場合、空の状態で初期化
            this.records = [];
            const errorMessage = this.getLoadErrorMessage(error);
            
            return { 
                success: false, 
                error: errorMessage 
            };
        }
    }

    /**
     * 記録の検証と修復
     * @param {Object} record - 検証する記録
     * @param {number} index - 記録のインデックス
     * @returns {Object|null} 検証済み記録、または null（修復不可能）
     */
    validateAndRepairRecord(record, index) {
        if (!record || typeof record !== 'object') {
            throw new Error(`記録 ${index}: オブジェクトではありません`);
        }

        // 必須フィールドの検証
        if (!record.id) {
            record.id = this.generateId(); // IDを自動生成
        }

        if (!record.employeeId) {
            record.employeeId = 'default'; // デフォルト値を設定
        }

        if (!record.type || !['clock_in', 'clock_out'].includes(record.type)) {
            throw new Error(`記録 ${index}: 無効な打刻種別`);
        }

        // 日時の検証と修復
        try {
            record.timestamp = new Date(record.timestamp);
            if (isNaN(record.timestamp.getTime())) {
                throw new Error('無効なタイムスタンプ');
            }
        } catch (e) {
            throw new Error(`記録 ${index}: 無効なタイムスタンプ`);
        }

        try {
            record.createdAt = new Date(record.createdAt);
            if (isNaN(record.createdAt.getTime())) {
                record.createdAt = record.timestamp; // タイムスタンプで代用
            }
        } catch (e) {
            record.createdAt = record.timestamp; // タイムスタンプで代用
        }

        return record;
    }

    /**
     * バックアップからの復旧を試行
     * @returns {Object} 復旧結果
     */
    tryBackupRecovery() {
        try {
            const backupKey = this.storageKey + '_backup';
            const backupData = localStorage.getItem(backupKey);
            
            if (backupData) {
                const parsed = JSON.parse(backupData);
                if (parsed && Array.isArray(parsed.records)) {
                    this.records = parsed.records.map(record => ({
                        ...record,
                        timestamp: new Date(record.timestamp),
                        createdAt: new Date(record.createdAt)
                    }));
                    
                    // バックアップから復旧したデータを保存
                    this.save().catch(error => {
                        console.error('復旧データの保存に失敗:', error);
                    });
                    
                    return { 
                        success: true, 
                        recovered: true, 
                        error: 'バックアップデータから復旧しました' 
                    };
                }
            }
        } catch (error) {
            console.error('バックアップ復旧エラー:', error);
        }
        
        return { success: false };
    }

    /**
     * 読み込みエラーメッセージを取得
     * @param {Error} error - 発生したエラー
     * @returns {string} ユーザー向けエラーメッセージ
     */
    getLoadErrorMessage(error) {
        if (error.message.includes('JSON')) {
            return 'データが破損しています。新しく開始します。';
        } else if (error.name === 'SecurityError') {
            return 'データへのアクセスが制限されています。';
        } else {
            return 'データの読み込みに失敗しました。新しく開始します。';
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
