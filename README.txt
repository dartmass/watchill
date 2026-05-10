Watchill for eBay

配置場所:
- manifest.json は watchill フォルダ直下
- JavaScript ファイルはすべて watchill/src/... の配下

主なJSファイルの場所:
- src/background/background.js
- src/content/content.js
- src/sidepanel/sidepanel.js
- src/pages/home.js
- src/pages/drafts.js
- src/pages/templates.js
- src/pages/csvImport.js
- src/services/storageService.js
- src/services/draftService.js
- src/services/templateService.js
- src/services/textBuilderService.js
- src/services/ebayDomService.js
- src/services/csvService.js
- src/utils/constants.js

読み込み方:
1. Chromeで chrome://extensions を開く
2. 右上の Developer mode をON
3. Load unpacked を押す
4. この watchill フォルダを選ぶ

まず確認すること:
- サイドパネルが開く
- 保存できる
- sample.csv が読み込める
- eBayページで Brand 入力を試せる
