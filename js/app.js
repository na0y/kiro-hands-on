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
    }
});

// ページ離脱時の処理
window.addEventListener('beforeunload', function() {
    // 必要に応じて最終保存処理を実行
    if (window.attendanceApp && window.attendanceApp.model) {
        try {
            window.attendanceApp.model.save();
        } catch (error) {
            console.error('終了時保存エラー:', error);
        }
    }
});
