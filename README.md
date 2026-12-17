# school-proxy — Ultraviolet + Wisp 自作プロキシサイト

ブラウザ側で動くプロキシエンジン **Ultraviolet (v3)** と、サーバー側の WebSocket トンネル **Wisp** を組み合わせた自己ホスト型プロキシサイト。

```
ブラウザ
  ├─ uv.bundle.js / uv.config.js  … URL の encode/decode とクライアント書き換え
  ├─ /uv/sw.js (Service Worker)   … /uv/service/ へのリクエストを横取り
  ├─ bare-mux + epoxy-transport   … 転送レイヤー (SharedArrayBuffer 使用)
  └─ /wisp/ (WebSocket)           … サーバーの Wisp に接続
サーバー (server.js)
  ├─ express                       … サイト + ベンダーバンドルの配信
  └─ @mercuryworkshop/wisp-js      … 実際のアウトバウンド接続 (TCP/UDP)
```

## 起動

必要: Node.js 20+ (24 推奨)

```bash
cd school-proxy
npm install
npm start
# http://localhost:8080
```

開発時は `npm run dev` (`node --watch`)。

- `PORT` 環境変数でポート変更可 (デフォルト 8080)
- `http://<PCのIP>:8080` で同一 LAN の別端末からもアクセス可
- **Service Worker は HTTPS か localhost でしか動かない**。LAN の他端末が `http://192.168.x.x` で開くと登録に失敗する。Firefox は localhost 以外の平文 HTTP では epoxy の接続も弾く。→ Chrome で localhost、または下のデプロイで HTTPS にする

## 学校ネットワークで使う (HTTPS 化)

学校のフィルタはドメイン / SNI 単位で遮断することが多い。VPS や PaaS に上げて HTTPS + 独自ドメインにするのが本線。

1. **PaaS にそのまま置く** — Render / Railway / Koyeb / Fly.io など。ビルド `npm install`、起動 `npm start`、ポートは `PORT` に従う。WebSocket が使えるプランを選ぶ (無料枠でも可)
2. **自宅 PC + Cloudflare Tunnel** — `cloudflared tunnel --url http://localhost:8080` で即 HTTPS の URL が取れる。`wss://.../wisp/` もそのまま通る
3. ドメインがブロックされたら別ドメインで再デプロイ。PaaS のサブドメイン (`*.onrender.com` など) はブロックリストに入りやすいので、カスタムドメインの方が長持ちする

デプロイ後の確認: `https://<domain>/healthz` が `{"ok":true}` を返す、`https://<domain>/uv/uv.config.js` が `prefix: "/uv/service/"` を返す。

## ファイル構成

| パス | 役割 |
|---|---|
| `server.js` | Express 静的配信 + COOP/COEP ヘッダ + `/wisp/` upgrade ハンドラ |
| `public/index.html` | ランディングページ。検索フォーム・クイックリンク・iframe |
| `public/uv/uv.config.js` | **自前の UV 設定**。ベンダーの既定より優先される |
| `public/js/register-sw.js` | `/uv/sw.js` の登録。active になるまで待つ |
| `public/js/search.js` | 入力 → URL / 検索クエリの解決 |
| `public/js/main.js` | フォーム送信、Epoxy transport 設定、iframe 遷移、`?q=` プリフィル |
| `public/js/cloak.js` | タブ名・favicon・ブランド表示の偽装切替、about:blank ポップアップ |
| `public/css/style.css` | ダーク/ライト自動切替のスタイル |
| `public/404.html` | 404 |

ベンダーファイル (`/uv/*`, `/epoxy/*`, `/baremux/*`) は `node_modules` から `server.js` がそのまま配信する。`public/` を先にマウントしているので、同名の `public/uv/uv.config.js` だけ上書きできる。

## カスタマイズ

- **検索エンジン**: `public/index.html` の `#uv-search-engine` の value を変更。Google (`https://www.google.com/search?q=%s`) はプロキシ経由だと CAPTCHA になりやすいので既定は Bing。DuckDuckGo にするなら `https://duckduckgo.com/?q=%s`
- **サイト名**: `index.html` の `<title>` と `#brand`、`404.html`
- **シークレット表示の偽装先**: `public/js/cloak.js` の `cloaked` オブジェクト (`title` / `brand` / `hero`) と `CLOAK_FAVICON`
- **URL プレフィックス**: `public/uv/uv.config.js` の `prefix`。変えるなら SW のスコープ (`/uv/`) の内側に置くこと
- **クイックリンク**: `index.html` の `.chip[data-url]` を増やすだけ
- **共有 URL**: `https://<domain>/?q=https://example.com` で直接開ける

## つまずきポイント

| 症状 | 原因 / 対処 |
|---|---|
| Service Worker 登録失敗 | HTTPS / localhost 以外、またはブラウザ設定で SW 無効。証明書エラーも不可 |
| `Failed to construct 'SharedArrayBuffer'` 系 | COOP/COEP ヘッダ欠落。プロキシの背後に置くとヘッダが落ちるので `server.js` を直接公開する |
| 検索結果が CAPTCHA | 既定エンジンを Bing / DuckDuckGo に変更 |
| iframe が真っ白 | DevTools の Console で Wisp (`ws://.../wisp/`) の接続失敗を確認。PaaS 側で WebSocket 無効だと起きる |
| 初回だけ真っ白、2回目で動く | SW の activation 待ち。`register-sw.js` で待機済みなので通常出ない |
| 特定サイトだけ動かない | UV 側の既知の制約 (一部の CSP や WASM サイト)。`wisp.options` の制限で弾かれている場合はサーバーログを見る |
| ローカル以外から使えない | `HOST=0.0.0.0` が既定。OS のファイアウォールで 8080 を許可 |

## Wisp サーバー設定

`server.js` でストリーム上限を設定済み (接続あたり `/接続` 64、全体 512)。`@mercuryworkshop/wisp-js` の既定でプライベート IP・ループバックへの接続は拒否される。ホスト名やポートを制限したい場合は `wisp.options.hostname_blacklist` / `port_whitelist` を追加する。

```js
wisp.options.hostname_blacklist = [/localhost$/];
wisp.options.port_whitelist = [80, 443];
```

## クレジット

- [Ultraviolet](https://github.com/titaniumnetwork-dev/Ultraviolet) (AGPL-3.0)
- [Epoxy](https://github.com/MercuryWorkshop/epoxy-tls) / [bare-mux](https://github.com/MercuryWorkshop/bare-mux)
- [wisp-js](https://github.com/MercuryWorkshop/wisp-js) (LGPL-3.0)
