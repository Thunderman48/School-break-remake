# School-break-remake
넥스트랩 2025의 학교 탈출의 2026 리메이크

### ▶ [지금 플레이 / Play now](https://thunderman48.github.io/School-break-remake/)

원작 / Original: [Thunderman48/SchoolBreak](https://github.com/Thunderman48/SchoolBreak)

---

## 한국어

### 소개
인천원당고등학교 2025 동아리 NEXTLAB의 게임 **학교탈출 (SchoolBreak)** 을 웹 브라우저에서 실행되도록 다시 만든 버전입니다. 원작은 Python(pygame)으로 만들어졌고, 이 리메이크는 HTML + JavaScript로 만들어져 GitHub Pages에서 바로 플레이할 수 있습니다.

### 조작
- 마우스(또는 손가락) 위치가 곧 캐릭터 위치입니다. 장애물과 선생님, 로봇을 피해 출구까지 이동하세요.
- 클릭(탭)으로 메뉴 선택, 컷신 넘기기, 재도전을 합니다.
- 마우스는 게임 화면 안에 고정됩니다 (첫 클릭 때). 게임이 그린 커서가 보입니다.
- ESC: 고정이 풀립니다. 스테이지 중이면 게임이 멈추고 "클릭하여 계속"이 나옵니다. 한 번 더 ESC를 누르면 타이틀 화면으로 돌아갑니다.
- QUIT: 타이틀 화면에서는 아무 일도 일어나지 않습니다.

### 원작과 달라진 점
- 브라우저 창 크기에 맞게 화면이 16:9 비율로 확대/축소됩니다.
- 터치스크린(휴대폰, 태블릿)을 지원합니다.
- 리스폰 박스: 죽은 뒤 다시 시작하거나 게임을 시작할 때, 마우스를 그 스테이지의 시작 지점에 있는 박스 안에 넣어야 게임이 진행됩니다. 그 전까지 적, 레이저, 타이머는 멈춰 있고 타이머는 보이지 않습니다. 원작에서는 다시 시작할 때 마우스가 있는 곳으로 순간이동할 수 있었습니다.
- 경로 검사: 마우스를 빠르게 움직이거나 화면이 끊겨도, 지난 위치와 지금 위치 사이에 장애물이 있으면 부딪힌 것으로 처리됩니다. 지나간 스위치(3·5·6스테이지)는 작동하지만, 출구는 그 위에 있어야 통과됩니다. 터치로 손가락을 떼었다 다른 곳을 눌러도 같은 검사를 합니다.
- 마우스 고정: 마우스가 게임 화면 밖으로 나갈 수 없습니다.
- 원작의 버그 3가지를 고쳤습니다.
  1. 게임을 클리어한 뒤 새로 시작하면 체크포인트(8스테이지), 적 위치, 5스테이지 배경이 초기화되지 않던 문제
  2. 2스테이지 학생이 왼쪽으로 걸을 때도 오른쪽을 보던 문제
  3. 엔딩 크레딧에서 "Dog" 앞 빈 줄이 빠져 있던 문제 (쉼표 누락)

### 로컬에서 실행하기
브라우저 보안 정책 때문에 `index.html`을 파일로 직접 열면 실행되지 않습니다. 저장소 폴더에서 간단한 웹 서버를 실행하세요.
```
python3 -m http.server 8000
```
그런 다음 브라우저에서 <http://localhost:8000> 을 엽니다.

### 폴더 구조
```
index.html          게임 페이지
css/style.css       화면 맞춤 스타일
js/main.js          게임 루프, 입력, 화면 상태
js/entities.js      적 (학생, 선생님, 거미 로봇)
js/stages.js        스테이지 데이터 (좌표, 출구, 크레딧)
js/geometry.js      pygame과 같은 방식의 충돌 판정
js/assets.js        이미지/글꼴 불러오기, 크기 조절
assets/backgrounds  스테이지 배경
assets/characters   플레이어, 학생, 선생님, 거미 로봇
assets/objects      책상, 의자, 쓰레기, 물웅덩이, 레이저, 해치
assets/cutscenes    컷신
assets/deaths       게임 오버 화면
assets/ui           타이틀 화면, 리스폰 박스, 커서
assets/fonts        글꼴 (FreeSansBold: GPL, Gaegu: OFL, 아래 참고)
assets/unused       원작에 있었지만 사용되지 않은 이미지
reference/main.py   원작 코드 (참고용, 수정하지 않음)
```

### 라이선스
MIT 라이선스(`LICENSE`)를 따릅니다. 단, 글꼴은 MIT 라이선스 대상이 아닙니다: `assets/fonts/freesansbold.ttf`는 GNU GPL, `assets/fonts/gaegu_bold_subset.ttf`는 SIL Open Font License 1.1을 따릅니다 (`assets/fonts/README.md` 참고).

---

## English

### About
A web remake of **SchoolBreak (학교탈출)**, a game by NEXTLAB, a 2025 club at Incheon Wondang High School. The original was written in Python (pygame); this remake is HTML + JavaScript and runs directly on GitHub Pages.

### Controls
- The character is wherever your mouse (or finger) is. Dodge obstacles, teachers and robots and reach the exit.
- Click (or tap) to choose menu items, skip cutscenes and retry.
- The mouse is locked inside the game (from the first click), and the game draws its own cursor.
- ESC: releases the lock. During a stage the game pauses with "클릭하여 계속" (click to continue); press ESC again to go back to the title screen.
- QUIT: does nothing on the title screen.

### Changes from the original
- The screen scales to fit the browser window at 16:9.
- Touchscreens (phones, tablets) are supported.
- Respawn box: after dying, and when the game starts, you have to put the mouse inside the box at the stage's starting point before play continues. Until then, enemies, lasers and the timer are frozen and the timer is hidden. In the original, respawning let you teleport to wherever the mouse was.
- Path check: fast mouse moves or lag can't skip hazards. Anything between the last position and the new one counts as touched. Passing over a switch (stages 3, 5, 6) triggers it, but exits only count when you are on them. Touch jumps (lifting your finger and touching elsewhere) are checked the same way.
- Mouse lock: the mouse can't leave the game area.
- Three bugs from the original are fixed:
  1. Starting a new game after finishing one kept the old checkpoint (stage 8), enemy positions and stage 5 background.
  2. Stage 2 students faced right even while walking left.
  3. The blank line before "Dog" in the ending credits was missing (missing comma).

### Running locally
Opening `index.html` directly as a file does not work because of browser security rules. Start a simple web server in the repository folder:
```
python3 -m http.server 8000
```
Then open <http://localhost:8000> in your browser.

### Folder layout
```
index.html          the game page
css/style.css       fit-to-window styles
js/main.js          game loop, input, screen states
js/entities.js      enemies (students, teachers, spider robots)
js/stages.js        stage data (positions, exits, credits)
js/geometry.js      pygame-style collision checks
js/assets.js        image/font loading and resizing
assets/backgrounds  stage backgrounds
assets/characters   player, students, teachers, spider robots
assets/objects      tables, chairs, trash, puddles, laser, hatch
assets/cutscenes    cutscenes
assets/deaths       game over screens
assets/ui           title screen, respawn box, cursor
assets/fonts        fonts (FreeSansBold: GPL, Gaegu: OFL, see below)
assets/unused       images from the original that it never used
reference/main.py   the original code (for reference, unchanged)
```

### License
MIT (`LICENSE`), except the fonts, which are not covered by the MIT license: `assets/fonts/freesansbold.ttf` is GNU GPL and `assets/fonts/gaegu_bold_subset.ttf` is SIL Open Font License 1.1 (see `assets/fonts/README.md`).
