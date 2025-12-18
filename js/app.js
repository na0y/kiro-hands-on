/**
 * 勤怠打刻システム - メインアプリケーション
 * アプリケーションの初期化と起動を担当
 */

/**
 * アプリケーション初期化クラス
 * システム全体の初期化プロセスを管理
 */
class AttendanceAppInitializer {
    constructor() {
        this.model = null;
        this.view = null;
        this.controller = null;
        this.initializationSteps = [];
        this.isInitialized = false;
    }

    /**
     * アプリケーションを初期化
     * @returns {Promise<boolean>} 初期化成功かどうか
     */
    async initialize() {
        try {
            console.log('勤怠打刻システムの初期化を開始します...');
            
            // 初期化ステップを定義
            this.initializationSteps = [
                { name: 'DOM要素の検証', method: this.validateDOMElements.bind(this) },
                { name: 'MVCコンポーネントの初期化', method: this.initializeMVCComponents.bind(this) },
                { name: 'イベントリスナーの設定', method: this.setupEventListeners.bind(this) },
                { name: '初期データの読み込み', method: this.loadInitialData.bind(this) },
                { name: 'UI状態の初期化', method: this.initializeUIState.bind(this) },
                { name: 'システム監視の開始', method: this.startSystemMonitoring.bind(this) }
            ];

            // 各ステップを順次実行
            for (const step of this.initializationSteps) {
                console.log(`初期化ステップ: ${step.name}`);
                await step.method();
            }

            this.isInitialized = true;
            console.log('勤怠打刻システムが正常に初期化されました');
            
            // 初期化完了イベントを発火
            this.dispatchInitializationComplete();
            
            return true;

        } catch (error) {
            console.error('アプリケーション初期化エラー:', error);
            this.handleInitializationError(error);
            return false;
        }
    }

    /**
     * DOM要素の存在を検証
     */
    validateDOMElements() {
        const requiredElements = [
            'clockInBtn',
            'clockOutBtn', 
            'messageArea',
            'historyContainer'
        ];

        const missingElements = requiredElements.filter(id => !document.getElementById(id));
        
        if (missingElements.length > 0) {
            throw new Error(`必要なDOM要素が見つかりません: ${missingElements.join(', ')}`);
        }
    }

    /**
     * MVCコンポーネントを初期化
     */
    initializeMVCComponents() {
        // モデルの初期化
        this.model = new AttendanceModel();
        
        // ビューの初期化
        this.view = new AttendanceView();
        
        // コントローラーの初期化
        this.controller = new AttendanceController(this.model, this.view);
        
        // グローバルスコープに公開（デバッグ用）
        window.attendanceApp = {
            model: this.model,
            view: this.view,
            controller: this.controller,
            initializer: this
        };
    }

    /**
     * イベントリスナーを設定
     */
    setupEventListeners() {
        // コントローラーでのイベントリスナー設定は既に完了
        // 追加のアプリケーションレベルのイベントリスナーを設定
        
        // キーボードショートカット
        document.addEventListener('keydown', (event) => {
            // Ctrl+1: 出勤打刻
            if (event.ctrlKey && event.key === '1') {
                event.preventDefault();
                if (this.controller.validateClockAction('clock_in')) {
                    this.controller.clockIn();
                }
            }
            // Ctrl+2: 退勤打刻
            else if (event.ctrlKey && event.key === '2') {
                event.preventDefault();
                if (this.controller.validateClockAction('clock_out')) {
                    this.controller.clockOut();
                }
            }
        });

        // ページの可視性変更時の処理
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isInitialized) {
                // ページが再表示された時にデータを再読み込み
                this.controller.refreshDisplay();
            }
        });
    }

    /**
     * 初期データを読み込み
     */
    loadInitialData() {
        // データ読み込み結果をチェック
        const loadResult = this.model.getLoadResult();
        if (!loadResult.success) {
            this.view.showMessage(loadResult.error, 'error');
        } else if (loadResult.recovered) {
            this.view.showMessage(loadResult.error, 'warning');
        }
    }

    /**
     * UI状態を初期化
     */
    initializeUIState() {
        // 初期表示を更新
        this.controller.refreshDisplay();
        
        // アクセシビリティ属性を設定
        this.setupAccessibility();
        
        // 初期フォーカスを設定
        const clockInBtn = document.getElementById('clockInBtn');
        if (clockInBtn && !clockInBtn.disabled) {
            clockInBtn.focus();
        }
    }

    /**
     * アクセシビリティ設定
     */
    setupAccessibility() {
        // ボタンにaria-labelを設定
        const clockInBtn = document.getElementById('clockInBtn');
        const clockOutBtn = document.getElementById('clockOutBtn');
        
        if (clockInBtn) {
            clockInBtn.setAttribute('aria-label', '出勤打刻ボタン - Ctrl+1でも実行可能');
        }
        
        if (clockOutBtn) {
            clockOutBtn.setAttribute('aria-label', '退勤打刻ボタン - Ctrl+2でも実行可能');
        }

        // メッセージエリアにaria-liveを設定
        const messageArea = document.getElementById('messageArea');
        if (messageArea) {
            messageArea.setAttribute('aria-live', 'polite');
            messageArea.setAttribute('aria-atomic', 'true');
        }
    }

    /**
     * システム監視を開始
     */
    startSystemMonitoring() {
        // 定期的なヘルスチェック（5分間隔）
        setInterval(() => {
            this.performHealthCheck();
        }, 5 * 60 * 1000);

        // LocalStorageの容量監視
        this.monitorStorageUsage();
    }

    /**
     * ヘルスチェックを実行
     */
    performHealthCheck() {
        try {
            // 基本的な機能が正常に動作するかチェック
            const testRecord = {
                id: 'health-check',
                type: 'clock_in',
                timestamp: new Date()
            };
            
            // LocalStorageへの書き込みテスト
            const testKey = 'health_check_test';
            localStorage.setItem(testKey, JSON.stringify(testRecord));
            const retrieved = JSON.parse(localStorage.getItem(testKey));
            localStorage.removeItem(testKey);
            
            if (!retrieved || retrieved.id !== testRecord.id) {
                throw new Error('LocalStorage機能に問題があります');
            }
            
            console.log('ヘルスチェック: 正常');
            
        } catch (error) {
            console.warn('ヘルスチェック警告:', error.message);
            if (this.view) {
                this.view.showMessage('システムの一部機能に問題が検出されました', 'warning');
            }
        }
    }

    /**
     * ストレージ使用量を監視
     */
    monitorStorageUsage() {
        try {
            const records = this.model.getRecords();
            const dataSize = JSON.stringify({ records }).length;
            const maxSize = 5 * 1024 * 1024; // 5MB
            const usagePercent = (dataSize / maxSize) * 100;
            
            if (usagePercent > 80) {
                console.warn(`ストレージ使用量が${usagePercent.toFixed(1)}%に達しています`);
                if (this.view) {
                    this.view.showMessage(
                        'データ容量が上限に近づいています。古いデータの削除を検討してください。',
                        'warning'
                    );
                }
            }
        } catch (error) {
            console.warn('ストレージ監視エラー:', error);
        }
    }

    /**
     * 初期化完了イベントを発火
     */
    dispatchInitializationComplete() {
        const event = new CustomEvent('attendanceAppInitialized', {
            detail: {
                model: this.model,
                view: this.view,
                controller: this.controller,
                timestamp: new Date()
            }
        });
        document.dispatchEvent(event);
    }

    /**
     * 初期化エラーを処理
     * @param {Error} error - 発生したエラー
     */
    handleInitializationError(error) {
        // エラー時の代替表示
        const messageArea = document.getElementById('messageArea');
        if (messageArea) {
            messageArea.textContent = 'システムの初期化に失敗しました。ページを再読み込みしてください。';
            messageArea.className = 'message-area message-error';
        }
        
        // 再試行ボタンを表示
        const retryButton = document.createElement('button');
        retryButton.textContent = 'システムを再初期化';
        retryButton.className = 'retry-button';
        retryButton.onclick = () => {
            location.reload();
        };
        
        if (messageArea && messageArea.parentNode) {
            messageArea.parentNode.insertBefore(retryButton, messageArea.nextSibling);
        }

        // エラー詳細をコンソールに出力
        console.error('初期化エラー詳細:', {
            message: error.message,
            stack: error.stack,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * アプリケーションを再初期化
     */
    async reinitialize() {
        console.log('アプリケーションを再初期化します...');
        this.isInitialized = false;
        
        // 既存のコンポーネントをクリーンアップ
        if (window.attendanceApp) {
            delete window.attendanceApp;
        }
        
        return await this.initialize();
    }
}

// DOM読み込み完了後にアプリケーションを初期化
document.addEventListener('DOMContentLoaded', async function() {
    const initializer = new AttendanceAppInitializer();
    await initializer.initialize();
});

// ページ離脱時の処理
window.addEventListener('beforeunload', function() {
    // 必要に応じて最終保存処理を実行
    if (window.attendanceApp && window.attendanceApp.model) {
        try {
            // 同期的な保存を試行（非同期は離脱時に完了しない可能性がある）
            const data = {
                records: window.attendanceApp.model.records
            };
            localStorage.setItem(window.attendanceApp.model.storageKey, JSON.stringify(data));
        } catch (error) {
            console.error('終了時保存エラー:', error);
        }
    }
});

// エラーハンドリング用のグローバルエラーハンドラー
window.addEventListener('error', function(event) {
    console.error('グローバルエラー:', event.error);
    
    const messageArea = document.getElementById('messageArea');
    if (messageArea && window.attendanceApp && window.attendanceApp.view) {
        window.attendanceApp.view.showMessage(
            '予期しないエラーが発生しました。操作を再試行してください。', 
            'error'
        );
    }
});

// Promise拒否のハンドリング
window.addEventListener('unhandledrejection', function(event) {
    console.error('未処理のPromise拒否:', event.reason);
    
    const messageArea = document.getElementById('messageArea');
    if (messageArea && window.attendanceApp && window.attendanceApp.view) {
        window.attendanceApp.view.showMessage(
            '処理中にエラーが発生しました。再度お試しください。', 
            'error'
        );
    }
    
    // デフォルトの処理を防ぐ
    event.preventDefault();
});
