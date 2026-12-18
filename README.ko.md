<div align="center">
  <img src="images/cattv-logo-readme.jpg" width="168" alt="CatTV logo" />
  <h1>CatTV</h1>
  <p><strong>원하는 대로, 매일 즐기다</strong></p>
  <p>로컬 재생과 사용자가 직접 설정하는 VOD·라이브 소스를 지원하는 Android 경량 동영상 플레이어입니다. 콘텐츠 소스는 기본 제공되지 않습니다.</p>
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
    <a href="#스크린샷"><img src="images/badge-platforms.svg" height="66" alt="Phone, Tablet and TV" /></a>
  </p>

  <br />

  <p>
    <a href="README.md">简体中文</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.en.md">English</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.zh-TW.md">繁體中文</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.ja.md">日本語</a> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <strong>한국어</strong> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <a href="README.es.md">Español</a>
  </p>

  <p>
    <a href="https://github.com/cx342662/CatTV/releases">다운로드</a> &middot; <a href="README.md">전체 문서（简体中文）</a> &middot; <a href="#disclaimer">면책</a> &middot; <a href="#acknowledgements">감사</a> &middot; <a href="#star-history">Star History</a>
  </p>
</div>

---
## CatTV 소개

CatTV는 AVBox를 기반으로 한 오픈소스 셸 플레이어로, 재생 UI·소스 설정 관리·로컬 재생만 제공합니다.

- 영화, 라이브 채널, 편성표, 서드파티 파싱 엔드포인트를 기본 제공하지 않습니다.
- 재생 기록·소스 설정·시청 기록은 기기에만 저장되며 서버로 전송되지 않습니다.
- 광고, 분석, 추적 SDK가 없습니다.
- AGPL-3.0 라이선스로 공개되었습니다.

## 스크린샷

<div align="center">

### 휴대폰

<table>
  <tr>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-home.jpg" alt="Home" width="150" /><br />홈</td>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-detail.jpg" alt="Player" width="150" /><br />재생 화면</td>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-pip.jpg" alt="PiP" width="150" /><br />작은 창</td>
    <td align="center"><img src="images/phone-history.jpg" alt="History" width="150" /><br />기록</td>
    <td align="center"><img src="images/screenshots/2026-12-18/phone-settings.jpg" alt="Settings" width="150" /><br />설정</td>
  </tr>
</table>

### 태블릿

<p align="center">
  <img src="images/screenshots/2026-12-18/tablet-home.jpg" alt="Tablet home" width="70%" />
  <br />홈
</p>

<p align="center">
  <img src="images/screenshots/2026-12-18/tablet-detail.jpg" alt="Tablet · 상세 화면" width="70%" />
  <br />상세 화면
</p>

### TV

<p align="center">
  <img src="images/screenshots/2026-12-18/tv-home.jpg" alt="TV home" width="100%" />
  <br />홈
</p>

<p align="center">
  <img src="images/screenshots/2026-12-18/tv-detail.jpg" alt="TV · 상세 화면" width="100%" />
  <br />상세 화면
</p>

### Windows

<p align="center">
  <img src="images/screenshots/2026-12-18/windows-home.png" alt="Windows · 홈" width="100%" />
  <br />홈
</p>

<p align="center">
  <img src="images/screenshots/2026-12-18/windows-detail.png" alt="Windows · 상세 화면" width="100%" />
  <br />상세 화면
</p>

</div>

<a id="disclaimer"></a>
## 면책 조항 및 이용 약관

> **번역 안내**: 본 페이지는 [간체 중국어 원문](README.md#免责声明与用户协议)의 번역본이며, 읽기 편의를 위해 제공됩니다. 번역문과 원문 사이에 차이나 해석상의 의문이 생길 경우 간체 중국어 원문이 법적 효력을 가지며 우선합니다.

> **중요 안내**: 본 소프트웨어를 다운로드, 설치 또는 사용하기 전에 아래 내용을 모두 읽어 주십시오. 다운로드, 설치 또는 사용한 시점에 본 조항 전체를 읽고 이해하고 동의한 것으로 간주됩니다.

### 1. 소프트웨어의 성격

1. CatTV는 오픈소스 프로젝트 **AVBox**를 기반으로 브랜드 조정과 2차 개발을 거친 Android 동영상 플레이어입니다. 재생 UI, 소스 설정 관리, 로컬 재생만 제공합니다.
2. 기본 상태에서 영화·드라마, 라이브 채널, 편성표, 구독 서비스, 서드파티 파싱 엔드포인트를 **일절 내장·제공하지 않습니다**.
3. 개발자는 어떠한 콘텐츠의 제작, 업로드, 저장, 배포, 운영에도 관여하지 않습니다.

### 2. 서드파티 콘텐츠 및 소스 설정

1. 사용자는 제3자가 공유한 재생 소스(이하 "소스")를 직접 추가·가져오기·이용할 수 있습니다. 해당 소스의 적법성, 내용 정확성, 적합성은 제공자와 사용자가 판단하고 책임집니다.
2. 소스를 통해 서드파티 사이트에 접속할 때 네트워크 요청은 사용자 기기에서 대상 사이트로 직접 전송됩니다. 본 소프트웨어는 로컬 파싱과 재생 표시만 수행하며, 제3자 콘텐츠를 수정·편집·재배포하지 않습니다.
3. 제3자가 구축하거나 운영하는 소스 공유 사이트, 포럼, 커뮤니티, 채팅 그룹 등은 독립적으로 운영되며 본 소프트웨어 개발자와 어떠한 소속 관계도 없습니다.

### 3. 사용자 행위 규범

사용자는 거주 국가 또는 지역의 법령을 준수해야 하며, 본 소프트웨어를 다음 목적으로 이용하지 않을 것을 약속합니다.

1. 타인의 지식재산권을 침해하는 콘텐츠에 접근·전파·다운로드하는 행위;
2. 음란·폭력·테러·국가안보 위해 등 불법 정보를 유포하는 행위;
3. 정식 콘텐츠의 기술적 보호 조치나 유료 결제 체계를 우회·해제하는 행위;
4. 본 소프트웨어를 리버스 엔지니어링하거나 불법 목적으로 악의적으로 변형하는 행위;
5. 기타 법령을 위반하거나 타인의 적법한 권익을 침해하는 행위.

### 4. 지식재산권

1. 본 소프트웨어의 소스 코드는 **GNU Affero General Public License v3.0(AGPL-3.0)** 으로 공개됩니다. 자세한 내용은 저장소 루트의 `LICENSE` 파일을 참조하십시오.
2. 본 소프트웨어는 다음 상류 프로젝트를 기반으로 하며 관련 권리는 원작자에게 있습니다: [AVBox(XiaochangXu)](https://github.com/XiaochangXu/AVBox), [TVBoxOS](https://github.com/q215613905/TVBoxOS), [FongMi/TV](https://github.com/FongMi/TV).
3. 2차 개발 또는 재배포 시에는 AGPL-3.0을 준수하여 원 저작권 표시와 출처 링크를 유지하고, 파생 저작물의 소스 코드를 동일 라이선스로 공개해야 합니다.
4. 본 소프트웨어의 명칭, 로고 및 관련 표지의 권리는 개발자에게 있으며, 허가 없이 상업적 홍보나 오해를 유발하는 용도로 사용할 수 없습니다.

<a id="acknowledgements"></a>
### 감사의 말

**[XiaochangXu](https://github.com/XiaochangXu)** 님이 [AVBox](https://github.com/XiaochangXu/AVBox) 프로젝트를 개발하고 꾸준히 유지보수해 주신 데에 특별히 감사드립니다. CatTV는 AVBox의 오픈소스 코드를 바탕으로 브랜드 조정, 적응 및 후속 개선을 진행했습니다. 원 프로젝트의 저작권 표시, 출처 및 AGPL-3.0 라이선스 요건을 존중하고 유지합니다.

### 5. 보증 부인 및 책임 제한

1. 본 소프트웨어는 "있는 그대로" 제공되며, 적합성, 안정성, 오류 없음, 중단 없음에 대해 명시적 또는 묵시적 보증을 하지 않습니다.
2. 사용자가 직접 설정한 서드파티 소스나 서드파티 사이트 접속으로 발생하는 법적 분쟁, 데이터 보안 위험, 경제적 손실은 사용자 및 해당 제3자가 부담하며 개발자는 책임지지 않습니다.
3. 개발자는 본 소프트웨어 사용으로 발생한 직접 또는 간접 손실에 대해 책임지지 않습니다. 다만 강행법규에 별도 규정이 있는 경우는 예외로 합니다.
4. 본 소프트웨어에 내장된 EPG(전자 프로그램 가이드) 데이터는 채널명 매칭에만 사용되며, 관련 로고 이미지는 공개 자료에서 가져온 것으로 권리는 원 권리자에게 있습니다. 권리 침해가 있다고 판단되면 아래 통지 절차로 삭제를 요청해 주십시오.

### 6. 통지 및 삭제 (권리자 신고)

1. 권리자로서 본 소프트웨어를 통해 접근한 콘텐츠가 권익을 침해한다고 판단되는 경우, GitHub Issue(`[저작권 신고]` 표시) 또는 프로젝트 페이지에 게시된 연락처로 개발자에게 연락해 주십시오.
2. 신고 시 권리자 신분 증명, 침해 콘텐츠 링크 또는 소스 주소, 권리 증명, 연락처, 진술의 진실성 확인을 함께 제출해 주십시오.
3. 유효한 신고를 접수한 후 개발자는 합리적인 기간 내에 조사하고, 침해가 확인된 내장 설정이나 관련 콘텐츠에 대해 삭제·비활성화 등 필요한 조치를 취합니다.

### 7. 개인정보 및 데이터

1. 본 소프트웨어는 개인 식별 정보를 수집하지 않습니다. 재생 기록, 소스 설정, 시청 기록은 사용자 기기에만 저장되며 어떤 서버로도 전송되지 않습니다.
2. 본 소프트웨어에는 사용자 통계, 텔레메트리, 광고 추적 SDK가 일절 포함되어 있지 않습니다.
3. 서드파티 소스를 통해 접속한 사이트가 자체적으로 데이터를 수집할 수 있으며, 해당 개인정보 처리 방침은 그 제3자의 책임이며 본 소프트웨어와 무관합니다.

### 8. 기타

1. 본 조항의 해석, 효력 및 분쟁 해결에는 중화인민공화국 법률이 적용됩니다(중국 홍콩, 중국 마카오, 중국 타이완 지역의 법률은 적용되지 않습니다).
2. 본 조항의 일부가 무효 또는 집행 불가로 판정되더라도 나머지 조항의 효력에는 영향을 미치지 않습니다.
3. 개발자는 본 조항을 언제든지 개정할 권리를 보유하며, 개정된 조항은 게시한 날부터 효력이 발생합니다.

## Star History

[View the live chart on star-history.com](https://star-history.com/#cx342662/CatTV&Date)
