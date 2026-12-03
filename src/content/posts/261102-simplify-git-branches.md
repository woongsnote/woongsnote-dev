---
title: '1인 개발 프로젝트에서 dev 브랜치를 제거한 이유'
description: '개인 프로젝트에서 장기 개발 브랜치인 dev를 제거하고 main 중심의 브랜치 운영 방식으로 변경한 이유와 GitHub Actions, 커밋 및 PR 운영 규칙을 정리했다.'
publishedDate: 2026-11-02
updatedDate: 2026-12-04
category: 'Project'
tags: ['Git', 'Blog']
---

## 개요

개인 블로그인 Woongsnote를 관리하면서 오랫동안 `main`과 `dev` 브랜치를 분리해서 사용했다.

`dev`에서 기능을 개발하고, 작업이 완료되면 Pull Request를 통해 `main`으로 병합하는 방식이었다.

일반적인 개발 워크플로와 비슷한 구조였지만, 혼자 개발하는 프로젝트에서 이 방식을 계속 유지할 필요가 있는지 고민하게 되었다.

최근 개발 환경을 정리하면서 Git 브랜치 운영 방식도 함께 검토했고, 최종적으로 `dev` 브랜치를 제거하고 `main` 중심으로 운영하기로 결정했다.

이번 글에서는 기존 브랜치 운영 방식과 변경 이유, 그리고 GitHub Actions 설정 및 Git 운영 규칙을 정리한다.

## 기존 브랜치 운영 방식

기존 Woongsnote는 두 개의 장기 유지 브랜치를 사용했다.

- `main`: 실제 배포에 사용하는 브랜치
- `dev`: 개발 및 검증을 진행하는 브랜치

작업 흐름은 다음과 같았다.

```text title="기존 워크플로"
dev
 ├─ 기능 개발
 ├─ 커밋 및 푸시
 ├─ GitHub Actions 검증
 └─ Pull Request
        ↓
      main
        ↓
   Vercel 배포
```

개발 작업과 배포 환경을 분리할 수 있다는 장점이 있었다.

하지만 프로젝트를 혼자 관리하다 보니 브랜치를 분리해서 얻는 이점보다 관리 과정이 더 크게 느껴지기 시작했다.

## dev 브랜치가 정말 필요할까?

브랜치를 분리하는 것 자체가 잘못된 방식은 아니다.

여러 사람이 동시에 작업하거나 개발 환경과 운영 환경을 명확하게 구분해야 하는 프로젝트라면 충분히 의미가 있다.

다만 Woongsnote는 혼자 개발하고 관리하는 개인 블로그다.

작은 UI 수정이나 콘텐츠 변경도 `dev`에 먼저 반영한 뒤 다시 `main`으로 병합해야 했다.

그 과정에서 브랜치 동기화, Pull Request 생성, 병합 등의 절차가 반복됐다.

특히 기능 개발보다 콘텐츠 작성과 유지보수가 중심인 프로젝트에서 두 개의 장기 브랜치를 계속 유지하는 것이 꼭 필요한지는 의문이었다.

결국 브랜치를 많이 유지하는 것보다 **프로젝트에 필요한 검증 과정을 유지하면서 작업 흐름을 단순화하는 것**이 더 중요하다고 판단했다.

## main 중심의 브랜치 운영으로 변경

최종적으로 `main`을 중심으로 작업 브랜치를 운영하는 방식으로 변경했다.

`main`은 기존과 동일하게 직접 푸시를 제한하고 있으며, 모든 변경 사항은 Pull Request를 통해 반영한다.

변경된 작업 흐름은 다음과 같다.

```text title="변경 후 워크플로"
main
 └─ 작업 브랜치
      ├─ 기능 및 콘텐츠 수정
      ├─ 커밋 및 푸시
      └─ Pull Request
             ↓
       검증 결과 확인
             ↓
        main 병합
             ↓
        Vercel 배포
```

기능 개발이나 콘텐츠 작성은 최신 `main`을 기준으로 작업 브랜치에서 진행한다.

작업이 완료되면 Pull Request를 생성하고, 검증 결과를 확인한 뒤 `main`으로 병합한다.

별도의 `dev` 브랜치를 거치지 않기 때문에 장기 개발 브랜치를 유지하거나 동기화할 필요가 없다.

브랜치 운영 방식을 단순화한다는 것은 모든 작업을 하나의 브랜치에서 진행한다는 의미가 아니다.

중요한 것은 **불필요한 장기 개발 브랜치를 제거하면서도 기존 검증 절차를 유지하는 것**이다.

## GitHub Actions 설정 변경

브랜치 전략을 변경하면서 GitHub Actions의 실행 조건도 수정했다.

기존에는 `dev` 브랜치에 푸시하거나 `dev`, `main`을 대상으로 Pull Request가 생성되면 검증을 실행했다.

```yaml title="기존 validate.yml"
on:
  push:
    branches: [dev]
  pull_request:
    branches: [dev, main]
  workflow_dispatch:
```

`dev` 브랜치를 제거한 뒤에도 이 설정을 유지하면 Pull Request 병합으로 `main`이 갱신되었을 때 `push` 이벤트에 따른 검증이 실행되지 않는다.

따라서 다음과 같이 변경했다.

```yaml title="변경 후 validate.yml"
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:
```

이제 `main`을 대상으로 Pull Request를 생성하거나 새로운 커밋을 추가하면 검증이 실행된다.

Pull Request가 병합되어 `main`이 갱신된 이후에도 `push` 이벤트를 통해 검증이 실행된다.

여기서 `push` 이벤트의 실행 대상으로 `main`을 지정하는 것은 직접 푸시를 허용한다는 의미가 아니다.

GitHub Actions의 실행 조건과 브랜치 보호 설정은 별도로 관리된다.

기존 테스트 스크립트는 그대로 유지했다.

```json title="package.json"
{
  "scripts": {
    "validate": "npm run format:check && npm run test:content && npm run build && npm run test:build && npm run test:browser"
  }
}
```

로컬에서 `npm run validate`를 실행해 변경 사항을 검증하고, Pull Request에서도 검증 결과를 확인한 뒤 병합하는 방식으로 운영한다.

## dev 브랜치 정리

이번 Node.js 개발 환경 전환 작업을 마지막 `dev → main` Pull Request로 사용했다.

기존 브랜치에서 필요한 변경 사항을 반영한 다음 GitHub Actions의 검증 결과를 확인하고 `main`으로 병합했다.

이후 원격 `dev` 브랜치를 삭제하고 로컬 저장소도 정리했다.

```bash title="로컬 브랜치 정리"
git switch main
git pull --ff-only origin main
git branch -d dev
git fetch --prune
```

이렇게 기존에 사용하던 장기 개발 브랜치를 정리했다.

## 앞으로의 Git 운영 규칙

브랜치를 단순화하면서 브랜치 관리, 커밋 및 Pull Request 작성 규칙도 함께 정리했다.

### 브랜치 관리

`main`을 기준으로 작업 목적에 맞는 브랜치를 사용한다.

| 브랜치       | 용도                     |
| ------------ | ------------------------ |
| `main`       | 운영 및 배포             |
| `content`    | 콘텐츠 작성 및 수정      |
| `feat/*`     | 기능 추가                |
| `fix/*`      | 오류 수정                |
| `refactor/*` | 코드 구조 개선           |
| `style/*`    | UI 및 디자인 변경        |
| `chore/*`    | 패키지 및 개발 환경 관리 |
| `docs/*`     | 프로젝트 문서 관리       |

서로 독립적인 작업은 별도의 브랜치와 Pull Request로 관리한다.

예를 들어 패키지 업데이트와 새로운 게시글 작성이 필요한 경우, 패키지 업데이트를 먼저 반영한 뒤 최신 `main`을 기준으로 콘텐츠 작성 작업을 진행한다.

하나의 기능을 완성하기 위한 여러 변경 사항은 동일한 Pull Request에서 관리할 수 있다.

작업의 개수보다는 변경 목적과 반영 단위를 기준으로 구분한다.

### 콘텐츠 작성

기술 블로그에서는 콘텐츠 작성이 반복적으로 이루어진다.

게시글을 작성할 때마다 새로운 이름의 브랜치를 생성하는 것도 관리 비용이 될 수 있다.

이를 줄이기 위해 로컬에 콘텐츠 작성 전용 `content` 브랜치를 유지하고 재사용하기로 했다.

```text title="콘텐츠 작성 워크플로"
최신 main 동기화
        ↓
     content
        ↓
  게시글 작성 및 검증
        ↓
   커밋 및 푸시
        ↓
   Pull Request
        ↓
     main 병합
        ↓
 원격 브랜치 정리
```

다음 게시글을 작성할 때는 이전 작업이 모두 반영되었는지 확인하고, 최신 `main`과 동기화한 뒤 작업을 시작한다.

이렇게 하면 별도의 장기 개발 브랜치를 운영하지 않으면서도 반복적인 콘텐츠 작성 과정을 단순화할 수 있다.

### 커밋 메시지

커밋 메시지는 영어와 Conventional Commits 형식을 사용한다.

```text title="커밋 메시지 예시"
feat: add new feature
fix: resolve navigation issue
refactor: simplify component structure
chore: update dependencies
docs: publish new blog post
```

작업 유형을 접두사로 구분하고, 메시지는 한 줄로 간결하게 작성한다.

커밋은 의미 있는 변경 단위로 작성하며, 하나의 게시글 작성처럼 독립적인 작업은 불필요하게 여러 커밋으로 나누지 않는다.

### Pull Request

Pull Request도 불필요하게 긴 설명을 작성하지 않기로 했다.

제목은 커밋 메시지와 같은 형식을 사용하고, 본문에는 변경 내용과 검증 결과를 간결하게 작성한다.

```markdown title="PR 본문 예시"
- [x] Update blog post.
- [x] Run local validation.
- [x] Pass GitHub Actions validation.
```

개인 프로젝트에서는 작업의 목적과 결과를 명확하게 남기는 것만으로도 충분하다고 판단했다.

Labels, Milestones, Projects 등의 GitHub 기능도 필요해지는 시점에 도입할 예정이다.

### 병합 및 브랜치 정리

Pull Request의 병합 방식은 기존에 사용하던 Merge Commit 방식을 유지한다.

작업 브랜치의 커밋 이력을 보존할 수 있고, 병합 이후 로컬 브랜치를 재사용하기에도 편리하기 때문이다.

병합이 완료된 원격 작업 브랜치는 GitHub의 자동 삭제 기능을 활성화해 정리할 예정이다.

로컬에서도 더 이상 사용하지 않는 작업 브랜치는 삭제하되, 반복적으로 사용하는 `content` 브랜치는 유지한다.

별도의 장기 개발 브랜치를 관리하지 않으면서 필요한 작업 브랜치만 사용하는 것이 기본 원칙이다.

## 마무리

이번 변경은 새로운 Git 전략을 도입했다기보다, 기존 운영 방식에서 불필요한 단계를 줄인 작업에 가깝다.

`main`과 `dev`를 분리해서 사용했던 경험도 의미가 있었지만, 현재의 Woongsnote에는 `main`을 중심으로 필요한 작업 브랜치를 사용하는 방식이 더 적합하다고 판단했다.

브랜치 관리 방식을 단순화하더라도 Pull Request를 통한 검증 절차는 유지한다.

Git 워크플로는 복잡할수록 좋은 것이 아니라, 프로젝트의 규모와 작업 방식에 맞는 것이 중요하다고 생각한다.

이번 정리를 계기로 브랜치 관리보다 실제 기능 개발과 글 작성에 더 집중할 수 있기를 기대한다.

---

### 관련 자료

- [GitHub — About branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/about-branches)
- [GitHub Actions — Triggering a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
- [Conventional Commits](https://www.conventionalcommits.org/)
