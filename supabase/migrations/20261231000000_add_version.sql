-- 새 버전 저장. 테마 자리, 번호, 에셋 목록을 한 번에 넣어서 중간에 실패하면 아무것도 남지 않는다.
-- 내용 검사는 서버(api/themes.mjs)가 먼저 한다. 권한은 저장하는 순간의 것으로 여기서도 본다.
create function public.add_version(p_theme text, p_user uuid, p_seen integer, p_base integer, p_json text, p_code text, p_checks jsonb, p_note text, p_assets jsonb)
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
  insert into public.theme_versions (theme_id, number, base_number, values_json, code, checks, note, created_by)
    values (p_theme, coalesce(v_latest, 0) + 1, p_base, p_json, p_code, p_checks, p_note, p_user) returning id into v_id;
  insert into public.theme_assets (version_id, path, sha256, size)
    select v_id, a.path, a.sha256, a.size from jsonb_to_recordset(p_assets) as a (path text, sha256 text, size integer);
  return coalesce(v_latest, 0) + 1;
end $$;
-- Supabase는 새 함수를 누구나 부를 수 있게 만든다. 서버만 남긴다
revoke all on function public.add_version(text, uuid, integer, integer, text, text, jsonb, text, jsonb) from public, anon, authenticated;
grant execute on function public.add_version(text, uuid, integer, integer, text, text, jsonb, text, jsonb) to service_role;
