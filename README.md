# 勤怠打刻システム

従業員の出勤・退勤時刻を記録し、打刻履歴を確認できるWebアプリケーションです。

## 機能概要

- **出勤打刻**: 勤務開始時刻の記録
- **退勤打刻**: 勤務終了時刻の記録  
- **打刻履歴**: 過去の打刻記録の確認
- **データ永続化**: ブラウザのLocalStorageを使用した自動保存

## 技術仕様

- **フロントエンド**: HTML/CSS/JavaScript (Vanilla JS)
- **アーキテクチャ**: MVC パターン
- **データ保存**: ブラウザ LocalStorage
- **テスト**: Jest + fast-check (プロパティベーステスト)

## プロジェクト構造

```
attendance-tracking-system/
├── index.html              # メインHTMLファイル
├── styles.css              # スタイルシート
├── js/                     # JavaScriptファイル
│   ├── AttendanceModel.js  # データモデル
│   ├── AttendanceView.js   # ビュー
│   ├── AttendanceController.js # コントローラー
│   └── app.js              # アプリケーション初期化
├── tests/                  # テストファイル
│   ├── setup.js            # テストセットアップ
│   └── utils/              # テストユーティリティ
├── package.json            # 依存関係管理
├── jest.config.js          # Jest設定
└── README.md               # このファイル
```

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. アプリケーションの起動

```bash
# Python 3を使用
npm run serve

# または Python 2を使用
npm run serve-alt
```

ブラウザで `http://localhost:8000` にアクセスしてください。

### 3. テストの実行

```bash
# 全テストを実行
npm test

# テストをウォッチモードで実行
npm run test:watch

# カバレッジレポート付きでテスト実行
npm run test:coverage
```

## 使用方法

1. **出勤打刻**: 「出勤」ボタンをクリックして勤務開始時刻を記録
2. **退勤打刻**: 「退勤」ボタンをクリックして勤務終了時刻を記録
3. **履歴確認**: 画面下部で過去の打刻履歴を確認

## 制約事項

- 出勤打刻は退勤後または初回のみ可能
- 退勤打刻は出勤後のみ可能
- データはブラウザのLocalStorageに保存（ブラウザデータクリア時に消失）

## 開発情報

### MVC アーキテクチャ

- **Model (AttendanceModel)**: 打刻データの管理と永続化
- **View (AttendanceView)**: ユーザーインターフェースの表示
- **Controller (AttendanceController)**: ビジネスロジックと操作制御

### テスト戦略

- **ユニットテスト**: 具体的な機能とエッジケースの検証
- **プロパティベーステスト**: 普遍的な正確性プロパティの検証
- **fast-check**: JavaScript用プロパティベーステストライブラリを使用
