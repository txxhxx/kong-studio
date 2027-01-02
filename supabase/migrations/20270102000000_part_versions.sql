-- 항목(소리, 마스코트, 키캡…)별 버전과 승인본의 공개 CDN.
-- 원본은 여전히 테마 전체의 버전 하나다. parts에는 그 버전에서 항목마다 몇 번째 모습인지만 적는다: { "sound": { "n": 4, "hash": "…" }, … }
-- 배포보다 먼저 실행한다. 예전 서버도 새 add_version을 그대로 부를 수 있다 (p_parts의 기본값이 null이다).

alter table public.theme_versions
  add column parts jsonb check (parts is null or (jsonb_typeof(parts) = 'object' and octet_length(parts::text) <= 4000)),
  add column published boolean not null default false; -- 에셋이 공개 버킷에 다 올라갔는지

-- parts는 아래의 비교에 저절로 들어가므로 만든 뒤에 고칠 수 없다. published는 승인본만, 한 방향으로만 바뀐다
create or replace function private.guard_version() returns trigger language plpgsql set search_path = '' as $$
begin
  if (to_jsonb(new) - 'status' - 'checks' - 'published') is distinct from (to_jsonb(old) - 'status' - 'checks' - 'published') then
    raise exception '만든 버전의 내용은 고칠 수 없습니다';
  end if;
  if new.checks is distinct from old.checks and old.status <> 'draft' then
    raise exception '제출한 버전의 검사 결과는 고칠 수 없습니다';
  end if;
  if new.status is distinct from old.status and (old.status, new.status) not in (('draft', 'submitted'), ('submitted', 'approved'), ('submitted', 'rejected')) then
    raise exception '버전 상태를 %에서 %로 바꿀 수 없습니다', old.status, new.status;
  end if;
  if new.published is distinct from old.published and not (new.published and new.status = 'approved') then
    raise exception '승인한 버전만 공개할 수 있습니다';
  end if;
  return new;
end $$;

-- 인수를 더하면 같은 이름의 함수가 둘이 되어 부를 수 없게 되므로, 지우고 다시 만든다
drop function public.add_version(text, uuid, integer, integer, text, text, jsonb, text, jsonb);
create function public.add_version(p_theme text, p_user uuid, p_seen integer, p_base integer, p_json text, p_code text, p_checks jsonb, p_note text, p_assets jsonb, p_parts jsonb default null)
returns integer language plpgsql set search_path = '' as $$
declare v_role text; v_owner uuid; v_latest integer; v_id uuid;
begin
  select role into v_role from public.profiles where id = p_user and active;
  if not found then raise exception '구성원이 아닙니다' using errcode = 'KK403'; end if;
  insert into public.themes (id, owner_id) values (p_theme, p_user) on conflict (id) do nothing;
  -- 같은 테마에 동시에 저장하면 여기서 차례를 기다린다
  select owner_id into v_owner from public.themes where id = p_theme for update;
  if v_owner <> p_user and v_role <> 'admin' and not exists (select 1 from public.theme_members where theme_id = p_theme and user_id = p_user) then
    raise exception '이 테마를 고칠 수 없습니다' using errcode = 'KK403';
  end if;
  select max(number) into v_latest from public.theme_versions where theme_id = p_theme;
  -- 화면을 연 뒤에 다른 사람이 새 버전을 올렸으면 덮지 않고 알려 준다
  if v_latest is distinct from p_seen then raise exception '그사이 새 버전이 생겼습니다' using errcode = 'KK409'; end if;
  insert into public.theme_versions (theme_id, number, base_number, values_json, code, checks, note, created_by, parts)
    values (p_theme, coalesce(v_latest, 0) + 1, p_base, p_json, p_code, p_checks, p_note, p_user, p_parts) returning id into v_id;
  insert into public.theme_assets (version_id, path, sha256, size)
    select v_id, a.path, a.sha256, a.size from jsonb_to_recordset(p_assets) as a (path text, sha256 text, size integer);
  return coalesce(v_latest, 0) + 1;
end $$;
revoke all on function public.add_version(text, uuid, integer, integer, text, text, jsonb, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.add_version(text, uuid, integer, integer, text, text, jsonb, text, jsonb, jsonb) to service_role;

/* ---------- 공개 Storage: 승인한 버전의 에셋만 서버가 복사해 둔다. 주소를 아는 사람은 누구나 읽는다.
   storage.objects에 정책을 두지 않으므로 올리고 지우는 것은 서버만 한다 ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('theme-public', 'theme-public', true, 8000000, array['image/png', 'image/jpeg', 'image/webp', 'audio/wav'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
