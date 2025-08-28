# 服薬管理＆リマインダーWebアプリケーション

ユーザーが自身の服薬スケジュールを登録し、飲み忘れ防止のためにリマインダー通知を受け取れるWebアプリケーションです。

## 機能

### 🚀 主要機能
- **認証・ユーザー管理**: Firebase Authenticationによる安全なログイン・登録
- **薬の管理**: 薬の情報（名前、服薬量、頻度など）の登録・編集・削除
- **服薬スケジュール**: 服薬時間と日を設定し、スケジュール管理
- **服薬履歴**: カレンダー形式での服薬実績の可視化
- **ダッシュボード**: 今日の服薬状況と達成率の表示
- **プッシュ通知**: Firebase Cloud Messagingによる服薬リマインダー

### 📱 対応デバイス
- PC（Webブラウザ）
- スマートフォン（PWA対応予定）

## 技術スタック

### フロントエンド
- **React 18** + **TypeScript**
- **Material-UI (MUI)** - モダンなUIコンポーネント
- **Redux Toolkit** - 状態管理
- **React Router** - ルーティング
- **date-fns** - 日付操作

### バックエンド・インフラ
- **Firebase Authentication** - ユーザー認証
- **Firebase Firestore** - データベース
- **Firebase Cloud Messaging** - プッシュ通知

## セットアップ

### 前提条件
- Node.js 16以上
- npm または yarn

### 1. リポジトリのクローン
```bash
git clone <repository-url>
cd medication-management-app
```

### 2. 依存関係のインストール
```bash
npm install
```

### 3. Firebase設定

#### 3.1 Firebaseプロジェクトの作成
1. [Firebase Console](https://console.firebase.google.com/)にアクセス
2. 新しいプロジェクトを作成
3. Authentication、Firestore、Cloud Messagingを有効化

#### 3.2 環境変数の設定
プロジェクトルートに`.env`ファイルを作成し、以下を設定：

```env
# Firebase設定
REACT_APP_FIREBASE_API_KEY=your_api_key_here
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id

# バックエンドAPI（将来的に使用）
REACT_APP_API_BASE_URL=http://localhost:8080/api
```

#### 3.3 Firestoreセキュリティルール
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // ユーザーは自分のデータのみアクセス可能
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /medications/{medicationId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /schedules/{scheduleId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /records/{recordId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
  }
}
```

### 4. アプリケーションの起動
```bash
npm start
```

ブラウザで `http://localhost:3000` にアクセスしてください。

## 使用方法

### 1. アカウント作成・ログイン
- メールアドレスとパスワード、またはGoogleアカウントでログイン
- 初回ログイン時は新規登録が必要

### 2. 薬の登録
1. 「薬の管理」メニューから「新しい薬を登録」
2. 薬の名前、服薬量、単位、頻度、開始日を入力
3. 必要に応じて終了日とメモを追加

### 3. 服薬スケジュールの作成
1. 「スケジュール」メニューから「新しいスケジュールを作成」
2. 登録済みの薬を選択
3. 服薬時間と服薬日を設定
4. 開始日を設定（終了日はオプション）

### 4. 服薬記録
- ダッシュボードで今日の服薬予定を確認
- 「服薬済みにする」または「スキップする」で記録
- カレンダーで過去の服薬履歴を確認

## プロジェクト構造

```
src/
├── components/          # Reactコンポーネント
│   ├── auth/           # 認証関連
│   ├── dashboard/      # ダッシュボード
│   ├── layout/         # レイアウト
│   ├── medication/     # 薬の管理
│   ├── schedule/       # スケジュール管理
│   └── record/         # 服薬履歴
├── store/              # Reduxストア
│   ├── slices/         # Reduxスライス
│   └── hooks.ts        # カスタムフック
├── firebase/           # Firebase設定
├── App.tsx             # メインアプリケーション
└── index.tsx           # エントリーポイント
```

## 今後の拡張予定

### 改善点
・アプリの動作が非常に重くなる原因の解明、改善
・薬の新規登録、スケジュールの新規作成にて、登録・作成成功時に即座にページ遷移せず、無限読み込み状態になる
・ダッシュボードにて、今日の服薬予定＞服薬済みボタンをクリックしても、服薬済みにならない問題

### 🚧 開発中
- プッシュ通知機能の実装
- 服薬実績のグラフ表示
- 家族アカウントとの連携

### 🔮 将来的な機能
- 医師・薬剤師向け管理機能
- メール・SMS通知
- 服薬分析レポート
- 薬の在庫管理
- 副作用の記録・管理

## 開発者向け

### 開発サーバーの起動
```bash
npm start
```

### ビルド
```bash
npm run build
```

### テスト
```bash
npm test
```

### コード品質チェック
```bash
npm run lint
```

## ライセンス

このプロジェクトはMITライセンスの下で公開されています。

## サポート

問題や質問がある場合は、GitHubのIssuesページでお知らせください。

---

**注意**: このアプリケーションは医療アドバイスを提供するものではありません。服薬に関する重要な決定は、必ず医師や薬剤師に相談してください。
