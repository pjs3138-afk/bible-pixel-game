# Bible pixel game

성경 속 에피소드를 픽셀 아트 시뮬레이션 게임 스타일로 만드는 프로젝트.

## 그래픽 도구
- 장면은 `.claude/skills/diorama` 스킬(Three.js 픽셀 디오라마, MIT, sloemo01/diorama v5.7.0)로 만든다.
- 새 장면을 시작할 때는 스킬의 `SKILL.md`를 먼저 읽고, 그 안의 "Look" 게이트와 "Model Sourcing" 게이트 질문을 사용자에게 한다.
- 빌드/QA에는 Node와 `three`, `esbuild`, `playwright-core`가 필요하다. 장면 폴더별로 설치한다.
