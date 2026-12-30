# 협업 기능 설정 (Supabase)

정식 테마의 원본은 Git의 `themes/`다. Supabase에는 협업 중인 버전과 계정만 둔다. 아래 값이 없으면 협업 기능만 꺼지고 스튜디오는 그대로 쓸 수 있다.

개발용과 운영용 프로젝트를 따로 만들고, 각각 아래를 한 번씩 한다.

1. **프로젝트 만들기**: https://supabase.com/dashboard 에서 새 프로젝트를 만든다.
2. **테이블 만들기**: SQL Editor에 `migrations/`의 파일을 이름 순서대로 붙여 넣고 실행한다. 이미 실행한 파일은 고치지 않고 새 파일을 더한다.
3. **가입 막기**: Authentication > Sign In / Providers에서 "Allow new users to sign up"을 끄고 Save changes를 누른다. 꺼도 초대는 된다. 켜져 있어도 초대받지 않은 계정은 아무것도 볼 수 없지만, 계정이 쌓이지 않게 한다.
4. **키 넣기**: Settings > API Keys의 publishable 키와 secret 키를 로컬은 `.env`, 배포는 Vercel의 Environment Variables에 넣는다. 이름은 `.env.example`에 있다. Vercel에서는 Production에 운영용, Preview에 개발용 값을 넣는다.
   secret 키는 모든 권한 검사를 건너뛴다. 채팅, Git, 브라우저에 절대 올리지 않는다.
5. **첫 관리자**: `node tools/invite.mjs <이메일> <이름> admin [스튜디오 주소]`가 로그인 링크를 만든다. 그다음부터는 `/team.html`에서 초대한다.

## 로그인 메일 (선택)

초대 링크는 관리자가 직접 전하므로 메일 설정 없이도 쓸 수 있다. 로그인이 풀린 사람에게는 같은 이메일로 다시 초대하면 새 로그인 링크가 나온다.

사람들이 스스로 로그인 메일을 받게 하려면 둘 다 필요하다.

- **SMTP 연결**: 기본 메일은 프로젝트 팀원에게만, 한 시간에 몇 통만 간다.
- **메일 틀**: Authentication > Email Templates의 Magic Link에서 링크 주소를 아래로 바꾸고, URL Configuration의 Site URL을 스튜디오 주소(끝에 `/` 없이)로 둔다.

  ```html
  <a href="{{ .SiteURL }}/team.html#token_hash={{ .TokenHash }}&type=email">로그인하기</a>
  ```

## 업로드와 버전

`/themes.html`에서 `<id>.json`, `<id>.js`, 에셋을 올린다. 올릴 때는 코드를 실행하지 않고 `npm run check`와 같은 규격 검사만 한다. 통과해야 저장된다.

- 저장할 때마다 새 버전이 되고, 만든 버전은 고칠 수 없다. 바꾼 파일만 올리면 나머지는 고치기 시작한 버전의 것을 쓴다.
- 화면을 연 뒤에 다른 사람이 저장했으면 덮어쓰지 않고 알려 준다.
- 에셋은 브라우저가 두 시간짜리 서명 주소로 Storage에 바로 올리고, 저장할 때 서버가 내용의 해시를 다시 잰다. 올리기만 하고 저장하지 않은 파일은 Storage에 남는다.
- 처음 올린 사람이 만든 사람이 되어 편집자를 넣고 뺀다. `themes/`에 이미 있는 id는 관리자만 처음 올릴 수 있다.
- 내려받은 ZIP은 저장소와 폴더 구조가 같다. 정식 테마로 옮기는 일은 아직 사람이 한다.

## 격리 미리보기

버전의 **미리보기**와 AI가 만든 테마는 `studio/preview.html` 안에서만 실행한다. 스튜디오 화면은 받은 코드를 직접 실행하지 않는다.

- `sandbox="allow-scripts"`인 iframe이라 출처가 없다. 로그인 쿠키, 저장소, 바깥 화면에 닿지 못한다. **`allow-same-origin`을 넣으면 격리가 풀린다.**
- CSP가 네트워크를 막는다. 필요한 파일은 바깥 화면(`preview-host.js`)이 받아서 건네준다. 값은 `server/headers.mjs`, `vercel.json`, `preview.html` 세 곳이 같아야 하고 `npm test`가 확인한다. 미리보기를 여는 화면에는 `frame-src 'self'`도 있어야 한다.
- 안에서 나온 자동 검사 결과는 테마 코드가 꾸며 낼 수 있다. 참고로만 보고, 승인은 사람이 코드를 읽고 정한다.
- 불러오자마자 멈추는 코드는 먼저 걸러낸다. 효과 안에서 일부러 멈추는 코드는 막지 못하고, 그러면 브라우저를 껐다 켤 때까지 다른 미리보기도 열리지 않을 수 있다.

## 권한

| 역할 | 볼 수 있는 것 |
|---|---|
| 제작자 `creator` | 만들었거나 편집자로 참여한 테마 |
| 검토자 `reviewer` | 모든 테마 |
| 관리자 `admin` | 모든 테마, 구성원 관리 |

브라우저는 Supabase를 직접 부르지 않는다. `api/`가 로그인한 사람의 권한(RLS)으로 읽고, 쓰기는 권한을 확인한 뒤 secret 키로 한다. 테이블에 쓰기 정책이 없으므로 다른 길로는 쓸 수 없다. `npm test`가 이 규칙을 확인한다.
