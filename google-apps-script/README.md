# PolarBearDiving — Google Apps Script (`@google/clasp`) 部署指南

使用 `@google/clasp` 直接從終端機推送 `PolarBearDiving_Mobile.html` 與 `Code.gs`，完全不需要用記事本全選貼上：

## 1. 建置並同步單檔 HTML 到 `google-apps-script/`
在專案根目錄執行：
```powershell
npm.cmd run build:mobile
```
這會自動產出：
- `dist-standalone/PolarBearDiving_Mobile.html`
- `google-apps-script/PolarBearDiving_Mobile.html`

## 2. 登入並連結或建立 `PolarBearDiving` GAS 專案
```powershell
cd google-apps-script
npx.cmd @google/clasp login
```
- **若尚未建立專案（自動建 Google 試算表＋排行榜）：**
  ```powershell
  npx.cmd @google/clasp create --title "PolarBearDiving" --type sheets
  ```
- **若已在 GAS 建好 `PolarBearDiving` 專案：**
  ```powershell
  npx.cmd @google/clasp clone <您的_SCRIPT_ID>
  ```

## 3. 一鍵推送並發佈取得可執行網址
```powershell
npx.cmd @google/clasp push --force
npx.cmd @google/clasp deploy --description "PolarBearDiving Mobile"
```
終端機最後會顯示產生的 Web App 網址（`https://script.google.com/macros/s/.../exec`），直接分享給朋友即可在手機、平板與電腦遊玩並共用好友排行榜！
