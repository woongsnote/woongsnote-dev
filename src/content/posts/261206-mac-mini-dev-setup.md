---
title: 'Mac mini M4 개발 환경 구성하기'
description: 'Mac mini M4를 메인 개발 환경으로 구성하면서 Homebrew, Git, mise, Node.js, VS Code, Xcode를 정리한 과정과 개발 환경 관리 기준을 소개한다.'
publishedDate: 2026-12-06
category: 'Tech'
tags: ['Mac', 'Tooling']
slug: mac-mini-dev-setup
---

## 개요

기존에는 Windows 환경을 중심으로 개발해 왔다.

MacBook Air도 사용하고 있었지만, 이동하면서 개발하는 것보다 한곳에서 안정적으로 작업할 수 있는 환경이 필요하다고 느꼈다.

이에 Mac mini M4를 메인 개발 장비로 사용하고, Windows PC는 게임과 Windows 환경이 필요한 작업에 활용하기로 했다.

MacBook Air는 외부에서도 개발할 수 있는 보조 장비로 활용할 예정이다.

이번 글에서는 Mac mini를 개발 환경으로 구성하면서 정리한 도구와 설정, 그리고 개발 환경을 관리하는 기준을 소개한다.

## 개발 환경 구성 방향

사용하는 장비와 주요 개발 환경의 구성 기준은 다음과 같다.

| 구분                   | 구성               |
| ---------------------- | ------------------ |
| 메인 개발 장비         | Mac mini M4        |
| 휴대용 개발 장비       | MacBook Air M4     |
| 패키지 관리            | Homebrew           |
| 런타임 관리            | mise               |
| JavaScript 패키지 관리 | npm                |
| 코드 에디터            | Visual Studio Code |
| 버전 관리              | Git, GitHub        |
| AI 개발 도구           | Codex              |
| iOS 개발               | Xcode, SwiftUI     |

개발 환경을 구성하면서 세 가지 기준을 정했다.

- 실제 개발에 필요한 도구만 설치한다.
- 프로젝트에서 사용하는 런타임 버전을 일관되게 관리한다.
- 다른 Mac에서도 동일한 개발 환경을 구성할 수 있도록 한다.

처음부터 모든 개발 도구를 설치하기보다는 현재 관리하는 프로젝트를 정상적으로 실행할 수 있는 환경을 만드는 데 집중했다.

아래 명령은 같은 환경을 다시 구성할 때 사용할 수 있도록 정리한 절차다.

## macOS 기본 설정

개발 도구를 설치하기 전에 macOS 기본 설정을 먼저 확인한다.

- macOS 소프트웨어 업데이트
- FileVault 및 시스템 보안 설정
- Finder 파일 확장자와 경로 표시
- 키보드 및 한영 전환 설정
- 디스플레이 해상도 설정

Windows와 macOS를 함께 사용하다 보니 키보드 단축키와 한영 전환 방식의 차이에도 적응할 필요가 있었다.

시스템 설정은 필요한 부분만 변경하고, 개발을 위해 macOS의 기본 보안 기능을 해제하지 않는 방향으로 구성한다.

## Homebrew 설치

macOS에서는 Homebrew를 이용해 개발 도구와 애플리케이션을 관리할 수 있다.

Homebrew를 설치하기 전에 Xcode Command Line Tools가 준비되어 있는지 확인한다.

```bash title="Command Line Tools 확인"
xcode-select -p
```

설치되어 있지 않다면 다음 명령을 실행한다.

```bash title="Command Line Tools 설치"
xcode-select --install
```

이후 Homebrew가 설치되어 있지 않다면 공식 설치 안내를 확인하고 다음 명령을 실행한다.

```bash title="Homebrew 설치"
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Apple Silicon 환경에서 Homebrew의 기본 설치 경로는 `/opt/homebrew`다.

설치 후 안내되는 경로 설정을 `~/.zprofile`에 반영한다. 이미 같은 설정이 있다면 중복해서 추가하지 않는다.

```bash title="Homebrew 환경 설정"
eval "$(/opt/homebrew/bin/brew shellenv)"
```

터미널을 다시 실행한 후 정상적으로 동작하는지 확인한다.

```bash title="Homebrew 확인"
brew --version
brew --prefix
```

Homebrew로 설치한 도구는 가급적 Homebrew를 통해 업데이트한다.

설치와 업데이트 방식을 혼용하지 않는 것이 개발 환경을 관리하기 편하다고 판단했다.

## Git과 GitHub 설정

개인 프로젝트의 소스 코드는 GitHub를 통해 관리하고 있다.

GitHub CLI를 사용하면 터미널에서도 저장소 조회, 인증, Pull Request 관리 등의 작업을 진행할 수 있다.

```bash title="GitHub CLI 설치"
brew install gh
```

Git 버전과 작성자 정보를 확인한다.

```bash title="Git 설정 확인"
git --version
git config --global --get user.name
git config --global --get user.email
```

작성자 정보가 설정되어 있지 않다면 자신의 이름과 이메일 주소를 설정한다.

```bash title="Git 작성자 설정 예시"
git config --global user.name "YOUR_NAME"
git config --global user.email "YOUR_EMAIL"
```

GitHub 인증이 필요한 경우 다음 명령을 사용한다.

```bash title="GitHub 로그인"
gh auth login --git-protocol ssh --web
```

인증이 완료되면 GitHub CLI와 SSH 연결 상태를 확인한다.

```bash title="GitHub 인증 확인"
gh auth status
ssh -T git@github.com
```

처음 SSH로 연결할 때는 터미널에 표시된 호스트 지문이 GitHub 공식 문서의 지문과 일치하는지 확인한 뒤 연결을 수락한다.

개발 장비가 여러 대라고 해서 SSH 개인 키까지 복제할 필요는 없다. 장비별로 인증 환경을 구성하는 편이 관리하기 좋다.

## mise와 Node.js 개발 환경

기존에는 Node.js 버전을 관리하기 위해 Volta를 사용했다.

이후 Volta의 유지보수 중단과 공식적인 mise 전환 권고를 계기로 런타임 관리 도구를 mise로 변경했다.

Mac mini에서도 동일한 런타임 관리 방식을 사용한다.

Homebrew를 이용하는 경우 다음과 같이 설치할 수 있다.

```bash title="mise 설치"
brew install mise
```

macOS 기본 셸인 zsh에서 mise가 활성화되도록 `~/.zshrc`에 다음 설정을 추가한다.

```bash title="mise 활성화"
eval "$(mise activate zsh)"
```

터미널을 다시 실행한 후 상태를 확인한다.

```bash title="mise 확인"
mise --version
mise doctor
```

현재 관리하는 Woongsnote 프로젝트는 Node.js 26 계열을 사용한다.

프로젝트 루트에는 다음과 같은 런타임 설정이 포함되어 있다.

```toml title="mise.toml"
[tools]
node = "26"
```

기존 프로젝트를 가져온 후에는 별도로 Node.js 버전을 지정하지 않고 프로젝트 설정에 따라 설치할 수 있다.

```bash title="런타임 설치"
mise install
node --version
npm --version
```

Node.js 버전은 mise에서 관리하고 JavaScript 프로젝트의 의존성은 npm을 통해 관리한다.

여러 패키지 매니저를 혼용하기보다는 기존 프로젝트에서 사용하던 npm 기반 환경을 유지하기로 했다.

Volta에서 mise로 전환한 과정은 이전 글에서 별도로 정리했다.

## 터미널과 Visual Studio Code

### 터미널

터미널은 개발 명령 실행과 Git 작업, 패키지 관리 등 다양한 작업에서 사용한다.

기본 터미널 외에 Ghostty와 같은 별도의 터미널도 사용할 수 있다. 별도의 터미널을 사용하더라도 VS Code의 통합 터미널은 기존처럼 사용할 수 있다.

터미널 자체를 꾸미는 데 시간을 많이 사용하기보다는 필요한 설정만 적용하고 개발 작업에 집중하려고 한다.

### Visual Studio Code

코드 에디터는 기존에 사용하던 Visual Studio Code를 유지했다.

운영체제가 변경되었다고 해서 개발 도구 전체를 변경할 필요는 없다고 생각했다.

Settings Sync를 활용하면 기존 환경에서 사용하던 설정, 확장 프로그램, 단축키 등을 동기화할 수 있다.

다만 Windows와 macOS는 키보드 구성이 다르기 때문에 단축키는 운영체제에 맞게 조정할 필요가 있다.

개발 환경에서 사용하지 않는 확장 프로그램을 계속 유지할 필요도 없다.

현재 프로젝트를 관리하는 데 필요한 기능을 중심으로 구성한다.

## Xcode와 iOS 개발 환경

Mac을 메인 개발 환경으로 사용하게 된 이유 중 하나는 iOS 네이티브 앱 개발이다.

웹 개발뿐만 아니라 Swift와 SwiftUI 기반의 개인 프로젝트도 진행하고 있기 때문에 Xcode도 개발 환경에 포함할 예정이다.

Xcode에서는 다음 항목을 확인한다.

- iOS Simulator 실행
- Swift 및 SwiftUI 프로젝트 빌드
- Apple 계정 및 Signing 설정
- 필요한 플랫폼 런타임

웹 개발에는 전체 Xcode가 반드시 필요한 것은 아니다.

하지만 웹과 iOS 개발을 함께 진행하는 환경에서는 Xcode까지 구성해 두는 것이 적합하다고 판단했다.

## 기존 프로젝트 실행 및 검증

개발 환경 구성이 완료되었다고 판단하는 기준은 도구의 설치 여부가 아니다.

기존 프로젝트를 실제로 실행하고 빌드할 수 있어야 한다.

Woongsnote 프로젝트를 기준으로 다음과 같은 절차를 사용할 수 있다. 이미 저장소가 있다면 다시 복제하지 않고 기존 디렉터리를 사용한다.

```bash title="프로젝트 가져오기"
gh repo clone woongsnote/woongsnote-dev
cd woongsnote-dev
```

프로젝트에서 사용하는 Node.js 버전과 의존성을 설치한다.

```bash title="프로젝트 환경 구성"
mise install
npm ci
```

개발 서버를 실행한다.

```bash title="개발 서버 실행"
npm run dev
```

브라우저에서 실제 화면을 확인하고 개발 서버를 종료한 후 전체 검증을 진행한다.

```bash title="프로젝트 검증"
npx playwright-core install chromium
npm run validate
```

Woongsnote의 검증 과정은 코드 포맷, 콘텐츠 검사, Astro 빌드, 빌드 결과 검사, 브라우저 테스트로 구성되어 있다.

설치한 도구가 정상적으로 동작하는지 확인하는 것보다 기존 프로젝트의 작업 흐름이 유지되는지를 확인하는 것이 중요하다.

## 다른 Mac에서도 사용할 수 있는 개발 환경

Mac mini를 메인 개발 장비로 구성한 후에는 MacBook Air에서도 동일한 프로젝트를 작업할 수 있는 환경을 만드는 것이 다음 목표다.

이를 위해 모든 시스템 설정을 복제하거나 별도의 dotfiles 저장소를 운영할 필요는 없다고 판단했다.

현재는 다음과 같은 방식으로 관리할 계획이다.

| 관리 대상          | 관리 방식             |
| ------------------ | --------------------- |
| 개발 도구          | Homebrew              |
| 프로젝트 소스 코드 | GitHub                |
| Node.js 버전       | mise.toml             |
| 프로젝트 의존성    | package-lock.json     |
| 에디터 설정        | VS Code Settings Sync |
| 인증 정보          | 장비별 설정           |

프로젝트에 필요한 설정은 저장소에서 관리하고, 장비에 종속되는 설정과 인증 정보는 각각 관리한다.

이렇게 하면 새로운 개발 장비를 사용하더라도 기존 환경을 비교적 쉽게 구성할 수 있다.

## 마무리

Mac mini를 개발 환경으로 구성하면서 중요하게 생각한 것은 많은 개발 도구를 설치하는 것이 아니었다.

기존에 사용하던 프로젝트를 정상적으로 실행하고, 필요한 작업을 일관된 방식으로 진행할 수 있는 환경을 만드는 것이 목적이었다.

Windows와 macOS의 사용 방식에는 차이가 있지만 Git, Node.js, npm, VS Code 등 기존 개발 흐름은 그대로 유지할 수 있다.

앞으로는 Mac mini를 메인 개발 장비로 활용하고, MacBook Air에서도 필요한 개발 작업을 이어갈 수 있도록 환경을 정리할 예정이다.

**개발 환경은 그 자체가 목적이 아니라 개발을 지속하기 위한 기반이다.**

환경을 구성하는 데 시간을 사용하는 것보다, 구성한 환경에서 실제 프로젝트를 만드는 데 더 많은 시간을 사용하려고 한다.

---

### 참고 자료

- [Apple — Installing the command-line tools](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools/)
- [Homebrew](https://brew.sh/)
- [GitHub CLI](https://cli.github.com/)
- [GitHub — SSH key fingerprints](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)
- [mise](https://mise.jdx.dev/)
- [Ghostty](https://ghostty.org/)
- [Visual Studio Code](https://code.visualstudio.com/)
- [Xcode](https://developer.apple.com/xcode/)
