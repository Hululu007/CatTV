<div align="center">
  <img src="images/cattv-logo-readme.jpg" width="168" alt="CatTV logo" />
  <h1>CatTV</h1>
  <p><strong>思いのままに、毎日を楽しむ</strong></p>
  <p>Android 向けの軽量動画プレーヤー。ローカル再生と、ユーザー自身が設定する VOD／ライブ配信ソースに対応します。コンテンツソースは同梱していません。</p>
  <p>
    <a href="https://github.com/cx342662/CatTV/releases"><img src="https://img.shields.io/github/v/release/cx342662/CatTV?color=fe7d37&logo=github&logoColor=ffffff&style=flat" alt="release" /></a>
    <a href="https://github.com/cx342662/CatTV/stargazers"><img src="https://img.shields.io/github/stars/cx342662/CatTV?style=flat&logo=github&logoColor=ffca28&label=Stars&color=ff6b81" alt="stars" /></a>
    <a href="https://github.com/cx342662/CatTV/blob/main/LICENSE"><img src="https://img.shields.io/github/license/cx342662/CatTV?logo=gnu&logoColor=white&color=fe7d37&style=flat" alt="license" /></a>
    <a href="https://kotlinlang.org/"><img src="https://img.shields.io/badge/language-Kotlin-7F52FF?logo=kotlin&logoColor=7F52FF&style=flat" alt="Kotlin" /></a>
  </p>

  <p>
    <a href="https://github.com/cx342662/CatTV/stargazers"><img src="images/badge-stars.svg" height="66" alt="538 stars on GitHub" /></a>
    <a href="#disclaimer"><img src="images/badge-privacy.svg" height="66" alt="Privacy first: 100% local, no ads or tracking" /></a>
    <br />
    <a href="https://kotlinlang.org/"><img src="images/badge-kotlin.svg" height="66" alt="Top language Kotlin" /></a>
    <a href="#スクリーンショット"><img src="images/badge-platforms.svg" height="66" alt="Phone, Tablet and TV" /></a>
  </p>

  <br />

  <p>
    <a href="README.md">简体中文</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.en.md">English</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.zh-TW.md">繁體中文</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <strong>日本語</strong> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.ko.md">한국어</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.es.md">Español</a>
  </p>

  <p>
    <a href="https://github.com/cx342662/CatTV/releases">ダウンロード</a> &middot; <a href="README.md">完全版ドキュメント（简体中文）</a> &middot; <a href="#disclaimer">免責事項</a> &middot; <a href="#acknowledgements">謝辞</a> &middot; <a href="#star-history">Star History</a>
  </p>
</div>

---
## CatTV について

CatTV は AVBox をベースにしたオープンソースのシェルプレーヤーです。再生 UI、ソース設定管理、ローカル再生のみを提供します。

- 映画・ライブチャンネル・番組表・サードパーティ解析エンドポイントは一切同梱していません。
- 再生履歴・ソース設定・視聴記録は端末内にのみ保存され、サーバーへ送信されません。
- 広告・アナリティクス・トラッキング SDK は含まれていません。
- AGPL-3.0 ライセンスで公開されています。

## スクリーンショット

<div align="center">

### スマートフォン

<table>
  <tr>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-home.jpg" alt="Home" width="150" /><br />ホーム</td>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-detail.jpg" alt="Player" width="150" /><br />再生画面</td>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-pip.jpg" alt="PiP" width="150" /><br />ピクチャーインピクチャー</td>
    <td align="center"><img src="images/phone-history.jpg" alt="History" width="150" /><br />履歴</td>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-settings.jpg" alt="Settings" width="150" /><br />設定</td>
  </tr>
</table>

### タブレット

<p align="center">
  <img src="images/screenshots/2026-12-18/tablet-home.jpg" alt="Tablet home" width="70%" />
  <br />ホーム
</p>

<p align="center">
  <img src="images/screenshots/2026-12-18/tablet-detail.jpg" alt="Tablet · 詳細画面" width="70%" />
  <br />詳細画面
</p>

### TV

<p align="center">
  <img src="images/screenshots/2026-12-18/tv-home.jpg" alt="TV home" width="100%" />
  <br />ホーム
</p>

<p align="center">
  <img src="images/screenshots/2026-12-18/tv-detail.jpg" alt="TV · 詳細画面" width="100%" />
  <br />詳細画面
</p>

### Windows 版

<p align="center">
  <img src="images/screenshots/2026-12-18/windows-home.png" alt="Windows · ホーム" width="100%" />
  <br />ホーム
</p>

<p align="center">
  <img src="images/screenshots/2026-12-18/windows-detail.png" alt="Windows · 詳細画面" width="100%" />
  <br />詳細画面
</p>

</div>

<a id="disclaimer"></a>
## 免責事項および利用規約

> **翻訳に関する注記**：本ページは[簡体字中国語の原文](README.md#免责声明与用户协议)の翻訳であり、閲覧の便宜のために提供しています。原文と訳文の間に相違または疑義が生じた場合は、簡体字中国語の原文が法的に優先し、効力を有します。

> **重要なお知らせ**：本ソフトウェアをダウンロード、インストールまたは使用する前に、以下の内容をすべてお読みください。ダウンロード、インストールまたは使用をもって、本声明の全条項を読み、理解し、同意したものとみなされます。

### 一、ソフトウェアの性質

1. CatTV はオープンソースプロジェクト **AVBox** をベースに、ブランド調整と二次開発を行った Android 向け動画プレーヤーです。再生 UI、ソース設定管理、ローカル再生のみを提供します。
2. 初期状態では、映画・ドラマ、ライブチャンネル、番組表、サブスクリプションサービス、サードパーティ解析エンドポイントを**一切同梱・内蔵・提供しません**。
3. 開発者はコンテンツの制作、アップロード、保存、配信、運営には一切関与しません。

### 二、サードパーティ製コンテンツとソース設定

1. ユーザーは第三者が共有する再生ソース（以下「ソース」）を自由に追加・インポート・利用できます。ソースの合法性、内容の正確性、適合性は提供者およびユーザー自身が判断し、責任を負います。
2. ソース経由でサードパーティサイトにアクセスする際、ネットワーク要求はユーザーの端末から直接送信されます。本ソフトウェアはローカルでの解析と再生表示のみを行い、第三者のコンテンツを改変・編集・再配布しません。
3. 第三者が運営するソース共有サイト、フォーラム、コミュニティ、チャットグループ等は独立して運営されており、本ソフトウェアの開発者とは一切の隶属関係がありません。

### 三、ユーザーの行為規範

ユーザーは所在国・地域の法令を遵守し、本ソフトウェアを以下の目的で利用しないことを約束します。

1. 他人の知的財産権を侵害するコンテンツへのアクセス、頒布、ダウンロード；
2. わいせつ・暴力・テロ・国家安全を脅かす違法情報の頒布；
3. 正規コンテンツの技術的保護措置や課金機構の回避・解除；
4. 本ソフトウェアのリバースエンジニアリング、違法目的での悪意ある改変；
5. その他、法令に違反し、または他人の適法な権益を侵害する行為。

### 四、知的財産権

1. 本ソフトウェアのソースコードは **GNU Affero General Public License v3.0（AGPL-3.0）** の下で公開されています。詳細はリポジトリ直下の `LICENSE` を参照してください。
2. 本ソフトウェアは以下の上流プロジェクトをベースとしており、関連する権利は原作者に帰属します：[AVBox（XiaochangXu）](https://github.com/XiaochangXu/AVBox)、[TVBoxOS](https://github.com/q215613905/TVBoxOS)、[FongMi/TV](https://github.com/FongMi/TV)。
3. 二次開発または再配布を行う場合は AGPL-3.0 を遵守し、原著作権表示と出典リンクを保持し、派生作品のソースコードを同一ライセンスで公開しなければなりません。
4. 本ソフトウェアの名称、ロゴおよび関連標識の権利は開発者に帰属し、許諾なく商業宣伝または誤解を招く用途に使用してはなりません。

<a id="acknowledgements"></a>
### 謝辞

**[XiaochangXu](https://github.com/XiaochangXu)** 氏が [AVBox](https://github.com/XiaochangXu/AVBox) を開発し、継続してメンテナンスされていることに心より感謝いたします。CatTV は AVBox のオープンソースコードを基に、ブランド調整・適応・その後の改善を行っています。原プロジェクトの著作権表示、出典および AGPL-3.0 の要件を尊重し、保持しています。

### 五、保証の否認および責任の制限

1. 本ソフトウェアは「現状のまま」提供され、適合性、安定性、エラーがないこと、中断がないことについて、明示または黙示の保証は一切行いません。
2. ユーザー自身が設定したサードパーティソースや、サードパーティサイトへのアクセスに起因する法的紛争、データセキュリティ上のリスク、経済的損失は、ユーザーおよび当該第三者が負い、開発者は責任を負いません。
3. 開発者は本ソフトウェアの利用により生じた直接的または間接的損害について責任を負いません。ただし、強行法規に別段の定めがある場合はこの限りではありません。
4. 本ソフトウェアに同梱される EPG（電子番組ガイド）データはチャンネル名の照合にのみ使用されます。関連するロゴ画像は公開情報に由来し、その権利は原権利者に帰属します。権利侵害と考えられる場合は、下記の通知手続きにより削除を申請してください。

### 六、通知および削除（権利者からの申立て）

1. 権利者であり、本ソフトウェア経由でアクセスされたコンテンツが権益を侵害していると判断される場合は、GitHub Issue（`[著作権申立て]` と明記）またはプロジェクトページ掲載の連絡先より開発者にご連絡ください。
2. 申立てには、権利者の身分証明、侵害コンテンツのリンクまたはソースアドレス、権利証明、連絡先、および真実性の表明をご用意ください。
3. 有効な申立てを受領後、開発者は合理的な期間内に調査し、侵害が確認された内蔵設定または関連コンテンツについて、削除・無効化等の必要な措置を講じます。

### 七、プライバシーとデータ

1. 本ソフトウェアは個人を特定できる情報を収集しません。再生履歴、ソース設定、視聴記録はユーザーの端末内にのみ保存され、いかなるサーバーにも送信されません。
2. 本ソフトウェアには、ユーザー統計、テレメトリ、広告トラッキング SDK は一切含まれていません。
3. サードパーティソース経由でアクセスしたサイトが独自にデータを収集する場合があります。そのプライバシー方針は当該第三者の責任であり、本ソフトウェアとは無関係です。

### 八、その他

1. 本声明の解釈、効力および紛争解決には中華人民共和国の法律が適用されます（中国香港、中国マカオ、中国台湾地域の法律は適用されません）。
2. 本声明の一部条項が無効または執行不能と判断された場合でも、残りの条項の効力は影響を受けません。
3. 開発者は本声明を随時改訂する権利を留保し、改訂後の声明は公開時点から効力を生じます。

## Star History

[View the live chart on star-history.com](https://star-history.com/#cx342662/CatTV&Date)
