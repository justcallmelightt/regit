# 개인정보 보호 및 보안 · Privacy & Security

한국어 · [English](#privacy--security)

본 서비스를 개발하는 Lightframe.(이하 권율)은 사용자의 GitHub 활동을 다루는 만큼, 보기 좋은 화면과 편리한 기능만큼이나 사용자의 데이터와 서비스의 안정성을 중요하게 생각합니다.

개인정보 보호와 보안은 Lightframe.과 re:git.이 매우 중요하게 생각하는 핵심 원칙이기에, README의 일부 항목으로만 다루지 않고 별도의 문서로 분리했습니다. 기능을 추가하거나 서비스를 확장할 때도 이 원칙을 뒤로 미루지 않고, 모든 설계와 기술적 결정에서 우선적으로 검토하겠다는 의미를 담고 있습니다.

이 문서는 re:git.이 개인정보와 보안을 어떻게 다루는지, 그리고 왜 그렇게 설계하는지를 설명합니다. 법률 약관을 대신하는 문서가 아니라, re:git.이 지키는 설계 기준을 투명하게 설명합니다.

## 결산을 만들기 위해 사용하는 정보

- GitHub 사용자 이름과 선택한 연도로 GitHub API를 조회합니다. 사용자의 GitHub 로그인, 비밀번호 또는 개인 액세스 토큰은 입력받지 않습니다.
- 기여 달력의 일별 기여 수와 색상, 저장소 이름·소유자·설명·대표 언어·커밋 기여 수, 공개 저장소의 Star 수와 외부 PR 기여 수를 활용합니다. 기여 달력의 집계 범위는 GitHub가 제공하는 정보와 공개 설정에 따라 달라질 수 있습니다.
- 기술 목록은 공개 저장소의 현재 `package.json`, `requirements.txt`에 선언된 의존성에서 분석합니다. GitHub에 파일 전체를 조회하지만 브라우저에는 분석한 결산 데이터와 기술 이름 등의 결과를 전달합니다. 저장소 상세 정보와 기술 분석에는 비공개 저장소를 제외하도록 구현되어 있습니다.
- Identity는 활동 기록을 정해진 기준에 따라 해석한 결과로, 사용자의 능력이나 인격을 평가하는 용도로 사용하지 않습니다.
- 샘플 결산은 서비스에 포함된 예시 데이터로 제공되며, GitHub 사용자 조회가 필요하지 않습니다.

## 데이터의 저장과 삭제

re:git.은 별도의 사용자 계정 데이터베이스나 결산 보관함을 구축하지 않았습니다.

- 생성한 결산은 서버 측 캐시에 저장되며, GitHub API의 불필요한 재호출을 줄이기 위해 1시간 기준으로 갱신합니다. 캐시 재검증 간격은 데이터의 확정적인 삭제 시한을 의미하지 않습니다.
- 서비스에서 특정 사용자의 캐시만 즉시 삭제하는 기능은 현재 제공하지 않습니다. 실제 캐시 및 호스팅 로그의 보존·삭제 범위는 운영 환경에 따라 달라지며 별도 확인이 필요합니다.
- 결산 이미지와 Identity 포스터는 브라우저에서 생성되고 사용자의 기기에 다운로드됩니다. iPhone과 iPad에서는 기기의 공유 화면을 열어 저장하거나 보낼 곳을 사용자가 직접 선택합니다. 사용자는 저장한 파일을 직접 삭제할 수 있습니다.
- 결산 공유 링크에는 GitHub 사용자 이름과 연도가 포함됩니다. 링크를 받은 사람은 해당 결산을 다시 요청할 수 있고, 공유한 링크나 이미지를 서비스에서 회수할 수는 없습니다.
- 결산을 보는 동안에는 새로고침하거나 언어를 바꿔도 이어서 볼 수 있도록 주소창에도 같은 정보가 표시되며, 방문 기록에 남을 수 있습니다. 결산을 닫으면 주소창에서 지워집니다. Chrome에서 열기를 선택하면 입력한 사용자 이름과 연도가 포함된 주소를 Chrome으로 전달합니다.

## 외부 서비스와의 통신

실제 결산 요청 또는 공유 링크 접속 시 사용자 이름과 선택한 연도가 re:git.의 Vercel 서버로 전달됩니다. 서버 캐시를 이용할 수 없는 경우 GitHub GraphQL API에 사용자 이름과 날짜 범위를 전송합니다.

서비스의 과도한 사용을 제한하기 위해 Upstash Redis가 설정된 환경에서는 서버가 접속 IP로부터 생성한 HMAC 해시와 요청 횟수, 제한 구간 정보를 Redis에 전달합니다. 원본 IP를 Redis 키에 저장하지 않으며, Redis의 제한 키에는 해당 구간의 남은 시간과 1초의 여유 시간을 합친 만료 시간을 적용합니다. Redis를 이용할 수 없는 상황에서는 서버 인스턴스의 메모리 제한으로 전환합니다. 메모리 항목은 만료 후 재사용되지 않지만 즉시 삭제되지는 않을 수 있습니다.

별도 방문 통계는 브라우저에 하루 단위의 무작위 식별자를 저장하고, 다음 방문 시 UTC 날짜가 바뀌면 교체합니다. 브라우저 저장소를 지우면 식별자도 삭제됩니다. 이 통계에는 사용자명이나 결산 주소를 전송하지 않습니다. 비공개 Vercel Blob 저장소에는 페이지 조회마다 날짜와 식별자의 일별 HMAC 해시를 포함하는 기록을 365일 동안 보관합니다. 운영자만 일별 방문 브라우저 수와 조회 수를 확인할 수 있습니다. 저장소의 무료 한도를 지키기 위해 기록 횟수를 제한하므로 실제보다 적게 집계될 수 있습니다.

Vercel Web Analytics가 활성화된 배포에서는 페이지 방문, 유입 경로, 브라우저 및 기기 정보 등 방문 통계에 필요한 정보가 Vercel로 전달될 수 있습니다. 분석 이벤트를 보내기 전에 주소에서 사용자 이름과 연도를 포함한 쿼리를 제거합니다. 운영 로그·분석 데이터의 보존 기간은 운영 설정을 확인해야 합니다.

- [GitHub 개인정보 보호 안내](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)
- [Vercel Web Analytics 개인정보 안내](https://vercel.com/docs/analytics/privacy-policy)
- [Upstash 개인정보 보호 안내](https://upstash.com/privacy)

## 보안과 서비스 안정성

re:git.은 빠르게 동작하는 화면뿐 아니라, 예측 가능하고 안전하게 동작하는 서비스를 지향합니다.

- 중요한 변경은 사용자가 이해하고 확인할 수 있게 합니다.
- 자동 처리보다 사용자의 선택을 우선합니다.
- 데이터가 어디에 저장되고 언제 전송되는지 가능한 한 명확히 보여줍니다.
- 보안과 개인정보 보호를 나중에 덧붙이는 기능이 아니라 서비스 설계의 기본 조건으로 다룹니다.

GitHub API 토큰과 Upstash Redis 접근 토큰은 Vercel 서버 환경 변수에서만 사용하도록 구성했습니다. 공개 저장소 읽기에 필요한 최소 권한을 부여하는 것을 원칙으로 하며, 실제 운영 토큰의 권한 범위는 별도 점검합니다.

API는 사용자 이름의 형식과 연도 범위를 검증하고, 잘못된 요청은 GitHub에 전달하지 않습니다. 글꼴은 서비스 자체에서 제공하여 외부 폰트 서버에 연결할 필요를 줄였습니다.

### 적용된 보안 기술

- **2FA · 개발 및 운영 계정 보호** — 프로젝트 개발과 운영에 사용하는 모든 관리자 외부 서비스 계정에는 2단계 인증(2FA)을 적용합니다.
- **Upstash Redis · 분산 호출 제한(Rate Limiting)** — Upstash Redis가 설정된 환경에서는 여러 서버 인스턴스에서 방문자별 및 서비스 전체의 요청량을 함께 집계합니다. 결산 API는 방문자별 분당 20회·시간당 100회, 서비스 전체 시간당 600회로 제한하여 한 방문자가 전체 한도를 모두 사용하지 못하게 합니다. 요청을 제한하면 HTTP 429 응답과 재시도 안내 시간을 반환합니다. Redis를 이용할 수 없는 경우 서버 인스턴스별로 더 낮은 시간당 한도를 적용하는 메모리 제한으로 전환하므로 전체 호출 한도의 일관성이 낮아질 수 있습니다.
- **CSP · 브라우저 보안 헤더** — Content Security Policy(CSP)의 `frame-ancestors`, `base-uri`, `object-src`, `form-action`과 X-Frame-Options를 적용합니다. X-Content-Type-Options, Referrer-Policy, Permissions-Policy로 MIME 유형 추측, 참조 주소 전달 및 일부 브라우저 기능을 제한합니다. 현재 CSP는 스크립트 및 스타일의 전체 출처 제한까지 적용하는 정책은 아닙니다.
- **HTTPS · 전송 구간 암호화** — 운영 사이트의 HTTP 접속은 HTTPS로 이동하며, 호스팅 플랫폼인 Vercel이 제공하는 HSTS로 브라우저가 이후에도 HTTPS로 접속하게 합니다.
- **의존성 보안 업데이트** — Next.js와 해당 프레임워크의 PostCSS 의존성에 대해 알려진 취약점에 대응하는 수정 버전을 지정했습니다. GitHub Dependabot 알림으로 새로 알려진 의존성 취약점을 확인합니다.
- **GitHub Secret Scanning · 비밀 키 유출 방지** — 저장소에 올라온 비밀 키를 검사하고, 지원되는 형식의 키가 포함된 push를 차단합니다.

## 보안 문제 제보

취약점이나 개인정보 처리 문제를 발견했다면 [권율의 GitHub 프로필](https://github.com/justcallmelightt)을 통해 연락 방법을 확인해 주세요. 저장소의 [Security 및 Advisories](https://github.com/justcallmelightt/regit/security/advisories)에서 비공개 제보 기능을 사용할 수 있는 경우 해당 경로를 이용해 주세요.

제보에는 문제의 발생 조건, 예상 영향과 재현 방법을 포함해 주세요. 공개 이슈에 실제 토큰이나 개인정보, 민감한 재현 자료를 첨부하지 말아 주세요. 현재 운영 배포의 최신 버전을 중심으로 보안 문제를 검토합니다.

### Lightframe. 우리의 기준.

> UI는 사용자가 서비스를 신뢰하게 되는 첫 경험입니다.\
> UX는 그 경험이 자연스럽게 이어지도록 만듭니다.\
> 개인정보 보호와 보안은 사용자가 보지 못하더라도 절대 타협하지 않는 기반입니다.

re:git.은 개발자로서 보낸 한 해를 돌아보고 각자의 기록을 기념하기 위해 존재합니다. 그 편리함이 사용자의 정보와 안정성을 희생해서 만들어져서는 안 된다고 믿습니다.

---

## Privacy & Security

[한국어](#개인정보-보호-및-보안--privacy--security) · English

Lightframe. (Yul Kwon) develops re:git. with care for the GitHub activity it handles, the quality of the experience, and the stability of the service. Privacy and security are fundamental to those decisions. This document explains our approach and how the current implementation processes information.

### Information used to create a recap

- re:git. requests GitHub data using a username and selected year. Visitors do not need to provide GitHub credentials or personal access tokens.
- The recap uses contribution calendar counts and colors, repository names, owners, descriptions, primary languages, commit contributions, public repository stars, and external pull request contributions. Calendar aggregates depend on information available from GitHub and its visibility settings.
- Technologies are inferred from dependencies in public repositories' current `package.json` and `requirements.txt`. The server retrieves the manifests and returns processed results, including technology names. Private repositories are excluded from the repository details and technology analysis.
- Developer Identities interpret activity patterns for the recap experience. The sample recap uses data bundled with the service and does not look up a GitHub account.

### Storage and deletion

There is no dedicated account database or saved-recap library in the application.

- Processed recaps are cached server-side and revalidated at a one-hour interval to reduce repeated GitHub requests. Revalidation does not establish a guaranteed deletion deadline.
- The application currently has no individual cache deletion control. Actual cache and hosting-log retention and deletion depend on the operating environment and require separate verification.
- Recap images and Identity posters are generated in the browser and downloaded to the visitor's device, where the files can be deleted directly. On iPhone and iPad, the system share sheet opens so the visitor chooses where to save or send the image.
- Shared links contain the username and selected year. Recipients can request the recap again. The service cannot recall links or images that have already been shared.
- While a recap is open, the address bar contains the same information so a refresh or language switch can continue from the same place, and it may remain in browser history. Closing the recap removes it from the address bar. Choosing Open in Chrome passes an address containing the entered username and year to Chrome.

### External services

When a visitor requests a real recap or opens a shared link, the username and year are sent to the re:git. server hosted on Vercel. If a cached result cannot be served, the server sends the username and date range to the GitHub GraphQL API.

When Upstash Redis is configured, the server sends a keyed HMAC representation of the connecting IP address, request counters, and rate-limit window information to Redis to limit excessive traffic. Redis keys do not contain raw IP addresses and expire at the end of the relevant window plus one second. If Redis is unavailable, request limits fall back to server-instance memory. Expired memory entries may remain until cleanup.

Separate visitor analytics stores a random identifier in the browser and replaces it on the next visit after the UTC date changes. Clearing site storage removes it. This counter sends neither GitHub usernames nor recap links. Private Vercel Blob storage retains a record with the date and a daily HMAC of the identifier per page view for 365 days. Only the operator can retrieve daily browser and page view counts. Recording is capped to stay within the free storage allowance, so the counts can be lower than actual traffic.

Deployments with Vercel Web Analytics enabled may send visit information such as page views, referrers, device and browser information to Vercel. The query string, including the username and year, is removed from the address before an analytics event is sent. Retention periods for operational logs and analytics remain subject to verification.

- [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)
- [Vercel Web Analytics privacy documentation](https://vercel.com/docs/analytics/privacy-policy)
- [Upstash privacy policy](https://upstash.com/privacy)

### Security and service stability

re:git. aims to make its behavior predictable and safe as well as responsive. We prioritize user choice, transparent data flows, and security throughout development.

GitHub API and Upstash Redis access tokens are configured for server-side use through Vercel environment variables. Our principle is to grant the minimum permissions needed, including public-repository read access for GitHub requests. Actual production credentials require separate review.

The API validates the username format and year range, and does not forward invalid requests to GitHub. Fonts are served by the application itself.

#### Implemented security technologies

- **2FA · Development and operational account protection** — Two-factor authentication is enabled for all administrators’ external service accounts used for development and operations.
- **Upstash Redis · Distributed rate limiting** — When Upstash Redis is configured, request budgets per visitor and across the service are shared across server instances. The recap API allows 20 requests per minute and 100 per hour for each visitor, and 600 per hour across the service, so one visitor cannot use up the whole budget. Requests above the limit receive HTTP 429 with a retry time. If Redis is unavailable, per-instance memory limits with lower hourly budgets apply and service-wide enforcement can be less consistent.
- **CSP · Browser security headers** — Content Security Policy (CSP) applies `frame-ancestors`, `base-uri`, `object-src`, and `form-action`, alongside X-Frame-Options. X-Content-Type-Options, Referrer-Policy, and Permissions-Policy restrict MIME sniffing, referrer disclosure, and selected browser capabilities. The current CSP does not restrict all script and style sources.
- **HTTPS · Encryption in transit** — The production site redirects HTTP to HTTPS, and HSTS provided by the hosting platform, Vercel, tells browsers to keep using HTTPS.
- **Dependency security updates** — Next.js and its PostCSS dependency use patched versions addressing known vulnerabilities. GitHub Dependabot alerts report newly disclosed dependency vulnerabilities.
- **GitHub Secret Scanning · Credential leak prevention** — The repository is scanned for committed credentials, and pushes containing supported credential formats are blocked.

### Reporting a security issue

For vulnerabilities or concerns about data processing, check [Yul Kwon's GitHub profile](https://github.com/justcallmelightt) for contact options. Use [Security and Advisories](https://github.com/justcallmelightt/regit/security/advisories) for confidential reports if private reporting is available.

Describe the conditions, impact and steps to reproduce the issue. Keep credentials, personal data and sensitive reproduction details out of public issues. We prioritize security reports concerning the current production version.

### Lightframe. Our principles.

> UI shapes the first experience of trust.\
> UX helps that experience continue naturally.\
> Privacy and security are the foundations we do not compromise, even when users cannot see them.

re:git. exists to help developers revisit and celebrate their own year. We believe that experience should respect their information and the stability of the service.
