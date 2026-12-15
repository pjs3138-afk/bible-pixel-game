# 게임 빌드 (택틱스 에피소드)

에덴 1화 택틱스 게임(`ep1-play-tactics.html`, 번들 파일)에서 엔진과 에피소드 데이터를 분리해,
같은 엔진으로 여러 에피소드를 만든다.

- `engine/bundle-raw.html`: 1화 번들에서 에피소드 설정과 그림을 뺀 원본.
- `tools/make_base.py`: 원본에 작은 패치(스크립트 동작 `act`, 선행 조건 `requires`, 순서표, 가이드 표시 등)를 적용해 `engine/base.html`을 만든다.
- `episodes/<ep>/episode.js` + `assets/`: 에피소드 설정, 대사, 교훈, 그림.
- `tools/build.py <ep> out.html "제목"`: 한 파일짜리 플레이 페이지를 만든다. 쓰인 글자만 골라 글꼴(갈무리11·9, 나눔명조 ExtraBold, OFL)을 넣는다.
- `tools/build_demo.py OUTDIR`: 세 편과 목록 페이지를 만든다.
- `tools/guide.js`: 칸 배치 가이드(GPT 맵 프롬프트 첨부용)와 임시 맵을 그린다.
- `tools/play.js`: Playwright로 에피소드를 처음부터 끝까지 진행하며 캡처한다.

```
python3 tools/make_base.py engine/bundle-raw.html engine/base.html
python3 tools/build_demo.py /tmp/demo
```

2화(삼손)와 3화(바다 위를 걷다)는 인물과 맵이 아직 임시 그림이다.
