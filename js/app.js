/**
 * 勤怠打刻システム - メインアプリケーション
 * アプリケーションの初期化と起動を担当
 */

// DOM読み込み完了後にアプリケーションを初期化
document.addEventListener('DOMContentLoaded', function() {
    try {
        // MVC コンポーネントを初期化
        const model = new AttendanceModel();
        const view = new AttendanceView();
        const controller = new AttendanceController(model, view);
        
        // データ読み込み結果をチェック
        const loadResult = model.getLoadResult();
        if (!loadResult.success) {
            view.showMessage(loadResult.error, 'error');
        } else if (loadResult.recovered) {
            view.showMessage(loadResult.error, 'warning');
        }
        
        // グローバルスコープに公開（デバッグ用）
        window.attendanceApp = {
            model: model,
            view: view,
            controller: controller
        };
        
        console.log('勤怠打刻システムが正常に初期化されました');
        
    } catch (error) {
        console.error('アプリケーション初期化エラー:', error);
        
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
    }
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
