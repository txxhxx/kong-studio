-- 검토: 요청(submit), 승인(approve), 돌려보내기(reject), 의견(comment). 상태와 기록을 한 번에 바꾼다.
-- 권한은 누르는 순간의 것으로 여기서 본다. 상태가 갈 수 있는 길은 guard_version이 막는다.
create function public.review_version(p_theme text, p_number integer, p_user uuid, p_action text, p_body text)
returns text language plpgsql set search_path = '' as $$
declare v_role text; v_owner uuid; v public.theme_versions; v_editor boolean; v_to text;
begin
  select role into v_role from public.profiles where id = p_user and active;
  if not found then raise exception '구성원이 아닙니다' using errcode = 'KK403'; end if;
  select owner_id into v_owner from public.themes where id = p_theme;
  -- 두 사람이 동시에 정하면 여기서 차례를 기다린다
  select * into v from public.theme_versions where theme_id = p_theme and number = p_number for update;
  if not found then raise exception '없는 버전입니다' using errcode = 'KK404'; end if;
  v_editor := v_role = 'admin' or v_owner = p_user or exists (select 1 from public.theme_members where theme_id = p_theme and user_id = p_user);
  if not v_editor and v_role <> 'reviewer' then raise exception '없는 버전입니다' using errcode = 'KK404'; end if;

  if p_action = 'submit' then
    if not v_editor then raise exception '이 테마를 고칠 수 없습니다' using errcode = 'KK403'; end if;
    if v.status <> 'draft' then raise exception '이미 요청했습니다' using errcode = 'KK409'; end if;
    v_to := 'submitted';
  elsif p_action in ('approve', 'reject') then
    if v_role not in ('reviewer', 'admin') then raise exception '검토할 수 없습니다' using errcode = 'KK403'; end if;
    -- 자기가 만든 버전은 스스로 승인하지 못한다. 혼자 운영할 수 있게 관리자만 예외다
    if p_action = 'approve' and v.created_by = p_user and v_role <> 'admin' then raise exception '자기 버전입니다' using errcode = 'KK403'; end if;
    if v.status <> 'submitted' then raise exception '검토를 기다리는 버전이 아닙니다' using errcode = 'KK409'; end if;
    v_to := case p_action when 'approve' then 'approved' else 'rejected' end;
  elsif p_action = 'comment' then
    v_to := v.status;
  else
    raise exception '모르는 동작입니다: %', p_action;
  end if;
  if p_action in ('reject', 'comment') and p_body !~ '\S' then raise exception '내용이 비었습니다' using errcode = 'KK400'; end if;

  if v_to <> v.status then update public.theme_versions set status = v_to where id = v.id; end if;
  if p_action <> 'submit' then
    insert into public.theme_reviews (version_id, author_id, decision, body) values (v.id, p_user, p_action, p_body);
  end if;
  return v_to;
end $$;
revoke all on function public.review_version(text, integer, uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_version(text, integer, uuid, text, text) to service_role;
