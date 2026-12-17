school-proxy — MWS / Node.js ホスティング用メモ
==============================================

■ このZIPの構成（平坦配置 / server.js が一番上）
  server.js          Express + Wisp サーバー（PORT 環境変数に従う）
  package.json       依存パッケージ（起動時に npm install）
  package-lock.json
  mws.config         エントリポイント指定: main=server.js
  public/            サイト本体 + public/uv/uv.config.js（UV設定の上書き）
  README.md          詳細（ローカル起動・デプロイ・カスタマイズ）

■ 起動
  npm install
  npm start           -> http://localhost:8080 （PORT で変更可）

■ MWS に上げる場合の手順
  1. ダッシュボード → ＋ → Web サイトを追加 → 言語「Node.js」
  2. このZIPをそのままアップロード（展開不要）
  3. エントリポイントは mws.config の main=server.js で指定済み
  4. 依存は package.json の dependencies から自動 npm install
  5. ▶ 起動 → ログ確認、公開URL + /healthz が {"ok":true} なら起動

■ ただし MWS ではこのアプリは動きません
  1) MWS の Web サイト環境は外部通信が遮断されている（Discord 向け送信のみ許可）
     → Wisp は任意ホストへ TCP/UDP を張るのでプロキシ機能が成立しない
  2) MWS 運営は「プロキシ、VPN、中継サーバーなど、トラフィックを不正に転送・
     中継する目的での利用」を禁止し、アカウント停止（BAN）対象にしている
  3) 無料プランは外部通信 約2Mbps / 新規接続 60本/分、7日で休眠

  → 実際に動かすなら次のどれか:
     ・Render / Railway / Koyeb / Fly.io（Node.js、WebSocket 有効、PORT 自動）
     ・自宅PC + Cloudflare Tunnel:
         cloudflared tunnel --url http://localhost:8080
     ・VPS + Caddy / Nginx（WebSocket プロキシ設定あり） + 独自ドメイン

■ 動作要件
  ・Node.js 20+ (24 推奨)
  ・HTTPS 必須（Service Worker 登録のため）。localhost のみ HTTP 可
  ・Firefox は localhost 以外の平文 HTTP で epoxy が動かない → Chrome 推奨
  ・PaaS / リバースプロキシは WebSocket（/wisp/）が通ること
  ・COOP/COEP ヘッダが落とされないこと（server.js が全レスポンスに付与）
