/**
 * エラーハンドリング機能のテスト
 * 要件 4.3: 保存失敗時の再試行、エラーメッセージ表示、データ読み込みエラーの復旧
 */

// AttendanceModel クラスを直接定義（エラーハンドリング機能付き）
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

describe('エラーハンドリング機能（要件 4.3）', () => {
    let model;
    let originalLocalStorage;

    beforeEach(() => {
        // LocalStorageのモックを設定
        originalLocalStorage = global.localStorage;
        global.localStorage = {
            getItem: jest.fn(),
            setItem: jest.fn(),
            removeItem: jest.fn()
        };
        
        model = new AttendanceModel();
    });

    afterEach(() => {
        global.localStorage = originalLocalStorage;
    });

    describe('データ読み込みエラーの復旧', () => {
        test('破損したJSONデータから復旧する', () => {
            localStorage.getItem.mockReturnValue('{invalid json}');
            
            const result = model.load();
            
            expect(result.success).toBe(false);
            expect(result.error).toBeDefined();
            expect(model.records).toEqual([]);
        });

        test('無効なデータ構造から復旧する', () => {
            localStorage.getItem.mockReturnValue(JSON.stringify({ invalid: 'structure' }));
            
            const result = model.load();
            
            expect(result.success).toBe(false);
            expect(model.records).toEqual([]);
        });

        test('一部破損したデータを修復する', () => {
            const partiallyCorruptData = {
                records: [
                    {
                        id: 'valid-1',
                        employeeId: 'default',
                        type: 'clock_in',
                        timestamp: '2024-01-15T09:00:00.000Z',
                        createdAt: '2024-01-15T09:00:00.000Z'
                    },
                    {
                        // IDなし
                        employeeId: 'default',
                        type: 'clock_out',
                        timestamp: '2024-01-15T18:00:00.000Z',
                        createdAt: '2024-01-15T18:00:00.000Z'
                    },
                    {
                        // 無効な打刻種別
                        id: 'invalid-type',
                        employeeId: 'default',
                        type: 'invalid_type',
                        timestamp: '2024-01-15T12:00:00.000Z',
                        createdAt: '2024-01-15T12:00:00.000Z'
                    }
                ]
            };
            
            localStorage.getItem.mockReturnValue(JSON.stringify(partiallyCorruptData));
            
            const result = model.load();
            
            expect(result.success).toBe(true);
            expect(result.recovered).toBe(true);
            expect(model.records.length).toBe(2); // 有効な2件のみ
            expect(model.records[0].id).toBe('valid-1');
            expect(model.records[1].id).toBeDefined(); // IDが自動生成される
        });

        test('バックアップから復旧する', () => {
            const backupData = {
                records: [
                    {
                        id: 'backup-1',
                        employeeId: 'default',
                        type: 'clock_in',
                        timestamp: '2024-01-15T09:00:00.000Z',
                        createdAt: '2024-01-15T09:00:00.000Z'
                    }
                ],
                backupDate: '2024-01-15T09:00:00.000Z'
            };
            
            localStorage.getItem.mockImplementation((key) => {
                if (key === 'attendance_records') {
                    return '{invalid json}';
                } else if (key === 'attendance_records_backup') {
                    return JSON.stringify(backupData);
                }
                return null;
            });
            
            const result = model.load();
            
            expect(result.success).toBe(true);
            expect(result.recovered).toBe(true);
            expect(model.records.length).toBe(1);
            expect(model.records[0].id).toBe('backup-1');
        });
    });

    describe('保存失敗時の再試行機能', () => {
        test('保存失敗時に再試行する', async () => {
            let attemptCount = 0;
            localStorage.setItem.mockImplementation(() => {
                attemptCount++;
                if (attemptCount < 3) {
                    throw new Error('QuotaExceededError');
                }
                // 3回目で成功
            });
            
            const result = await model.save();
            
            expect(result).toBe(true);
            expect(attemptCount).toBe(3);
        });

        test('最大再試行回数に達したらエラーをスローする', async () => {
            localStorage.setItem.mockImplementation(() => {
                throw new Error('QuotaExceededError');
            });
            
            await expect(model.save()).rejects.toThrow();
        });

        test('適切なエラーメッセージを返す', async () => {
            localStorage.setItem.mockImplementation(() => {
                const error = new Error('Quota exceeded');
                error.name = 'QuotaExceededError';
                throw error;
            });
            
            try {
                await model.save();
            } catch (error) {
                expect(error.message).toContain('ストレージ容量が不足');
            }
        });
    });

    describe('エラーメッセージの生成', () => {
        test('QuotaExceededErrorの場合、適切なメッセージを返す', () => {
            const error = new Error('Quota exceeded');
            error.name = 'QuotaExceededError';
            
            const message = model.getStorageErrorMessage(error);
            
            expect(message).toContain('ストレージ容量が不足');
        });

        test('SecurityErrorの場合、適切なメッセージを返す', () => {
            const error = new Error('Security error');
            error.name = 'SecurityError';
            
            const message = model.getStorageErrorMessage(error);
            
            expect(message).toContain('プライベートモード');
        });

        test('一般的なエラーの場合、デフォルトメッセージを返す', () => {
            const error = new Error('Unknown error');
            
            const message = model.getStorageErrorMessage(error);
            
            expect(message).toContain('保存に失敗');
        });
    });

    describe('バックアップ機能', () => {
        test('addRecord時にバックアップを作成する', async () => {
            localStorage.setItem.mockImplementation(() => {});
            
            await model.addRecord('clock_in', new Date());
            
            // バックアップキーで保存が呼ばれることを確認
            const calls = localStorage.setItem.mock.calls;
            const backupCall = calls.find(call => call[0] === 'attendance_records_backup');
            
            expect(backupCall).toBeDefined();
        });
    });
});
