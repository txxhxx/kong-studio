-- 콩 스튜디오 협업의 바탕: 계정, 테마, 버전, 에셋, 검토.
-- 읽기는 RLS로 거르고, 쓰기는 서버(secret 키)만 한다. 그래서 여기에는 쓰기 정책이 하나도 없다.
-- 스튜디오의 정식 테마는 여전히 Git의 themes/다. 여기에는 협업 중인 버전만 있다.

create schema if not exists private; -- API로 드러나지 않는 스키마
revoke all on schema private from public;

/* ---------- 테이블 ---------- */
-- 초대할 때 서버가 만든다. auth.users에만 있고 여기에 없는 계정은 아무것도 못 본다
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (display_name ~ '\S' and char_length(display_name) <= 40),
  role text not null default 'creator' check (role in ('creator', 'reviewer', 'admin')),
  active boolean not null default true, -- 내보낸 사람은 지우지 않고 끈다 (만든 테마의 기록이 남는다)
  created_at timestamptz not null default now()
);

create table public.themes (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 40), -- schema/theme.v1.json의 id와 같다
  owner_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

-- 소유자가 아닌 공동 편집자
create table public.theme_members (
  theme_id text not null references public.themes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (theme_id, user_id)
);

create table public.theme_versions (
  id uuid primary key default gen_random_uuid(),
  theme_id text not null references public.themes (id) on delete cascade,
  number integer not null check (number > 0),
  base_number integer, -- 고치기 시작한 버전. 그사이 새 버전이 생겼는지 볼 때 쓴다
  values_json text not null check (octet_length(values_json) <= 100000), -- 파일의 글 그대로 (Git에 옮길 때 모양이 바뀌지 않게)
  code text not null check (octet_length(code) <= 80000),
  status text not null default 'draft' check (status in ('draft', 'submitted', 'approved', 'rejected')),
  checks jsonb not null default '{}'::jsonb,
  note text not null default '' check (char_length(note) <= 2000),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (theme_id, number),
  foreign key (theme_id, base_number) references public.theme_versions (theme_id, number),
  check (base_number < number)
);

-- 파일은 Storage의 theme-assets/<theme_id>/<sha256>.<확장자>에 있다. 같은 파일은 버전이 달라도 한 번만 올린다
create table public.theme_assets (
  version_id uuid not null references public.theme_versions (id) on delete cascade,
  path text not null check (path ~ '^assets/[a-z0-9-]+/[a-z0-9][a-z0-9-]*\.(png|jpg|webp|wav)$'),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  size integer not null check (size > 0 and size <= 8000000),
  primary key (version_id, path)
);

create table public.theme_reviews (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.theme_versions (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  decision text not null check (decision in ('approve', 'reject', 'comment')),
  body text not null default '' check (char_length(body) <= 4000),
  created_at timestamptz not null default now()
);

create index on public.themes (owner_id);
create index on public.theme_members (user_id);
create index on public.theme_versions (created_by);
create index on public.theme_reviews (version_id);
create index on public.theme_reviews (author_id);

/* ---------- 버전은 고칠 수 없다. 고치면 새 버전이 된다. 서버(secret 키)도 예외가 아니다 ---------- */
create function private.guard_version() returns trigger language plpgsql set search_path = '' as $$
begin
  if (to_jsonb(new) - 'status' - 'checks') is distinct from (to_jsonb(old) - 'status' - 'checks') then
    raise exception '만든 버전의 내용은 고칠 수 없습니다';
  end if;
  if new.checks is distinct from old.checks and old.status <> 'draft' then
    raise exception '제출한 버전의 검사 결과는 고칠 수 없습니다';
  end if;
  if new.status is distinct from old.status and (old.status, new.status) not in (('draft', 'submitted'), ('submitted', 'approved'), ('submitted', 'rejected')) then
    raise exception '버전 상태를 %에서 %로 바꿀 수 없습니다', old.status, new.status;
  end if;
  return new;
end $$;
create trigger guard_version before update on public.theme_versions for each row execute function private.guard_version();

create function private.guard_asset() returns trigger language plpgsql set search_path = '' as $$
declare v record;
begin
  if tg_op = 'UPDATE' then raise exception '올린 에셋 기록은 고칠 수 없습니다'; end if;
  select status, theme_id into v from public.theme_versions where id = case when tg_op = 'DELETE' then old.version_id else new.version_id end;
  if tg_op = 'DELETE' then
    -- 버전이나 테마를 통째로 지울 때는 버전이 먼저 사라져 있다
    if found and v.status <> 'draft' then raise exception '제출한 버전의 에셋은 지울 수 없습니다'; end if;
    return old;
  end if;
  if v.status <> 'draft' then raise exception '제출한 버전에는 에셋을 더할 수 없습니다'; end if;
  if split_part(new.path, '/', 2) <> v.theme_id then raise exception '다른 테마의 에셋 경로입니다: %', new.path; end if;
  return new;
end $$;
create trigger guard_asset before insert or update or delete on public.theme_assets for each row execute function private.guard_asset();

/* ---------- 읽기 권한 ---------- */
-- 정책이 서로의 테이블을 다시 읽다가 끝없이 돌지 않게 security definer 함수로 본다. 켜진 계정이 아니면 null
create function private.my_role() returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid()) and active
$$;
create function private.can_read_theme(theme text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.my_role() in ('reviewer', 'admin')
    or (private.my_role() is not null and (
      exists (select 1 from public.themes t where t.id = theme and t.owner_id = (select auth.uid()))
      or exists (select 1 from public.theme_members m where m.theme_id = theme and m.user_id = (select auth.uid())))), false)
$$;
create function private.can_read_version(version uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.can_read_theme(v.theme_id) from public.theme_versions v where v.id = version), false)
$$;
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.my_role(), private.can_read_theme(text), private.can_read_version(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.themes enable row level security;
alter table public.theme_members enable row level security;
alter table public.theme_versions enable row level security;
alter table public.theme_assets enable row level security;
alter table public.theme_reviews enable row level security;

-- Supabase가 새 테이블에 기본으로 주는 권한을 거두고, 로그인한 사람의 읽기만 남긴다
revoke all on public.profiles, public.themes, public.theme_members, public.theme_versions, public.theme_assets, public.theme_reviews from anon, authenticated;
grant select on public.profiles, public.themes, public.theme_members, public.theme_versions, public.theme_assets, public.theme_reviews to authenticated;
grant all on public.profiles, public.themes, public.theme_members, public.theme_versions, public.theme_assets, public.theme_reviews to service_role;

create policy "구성원은 서로의 이름을 본다" on public.profiles for select to authenticated using ((select private.my_role()) is not null);
create policy "참여한 테마를 본다" on public.themes for select to authenticated using (private.can_read_theme(id));
create policy "참여한 테마의 편집자를 본다" on public.theme_members for select to authenticated using (private.can_read_theme(theme_id));
create policy "참여한 테마의 버전을 본다" on public.theme_versions for select to authenticated using (private.can_read_theme(theme_id));
create policy "참여한 테마의 에셋을 본다" on public.theme_assets for select to authenticated using (private.can_read_version(version_id));
create policy "참여한 테마의 검토를 본다" on public.theme_reviews for select to authenticated using (private.can_read_version(version_id));

/* ---------- 비공개 Storage. storage.objects에 정책을 두지 않으므로 서버가 만든 서명 주소로만 읽고 올린다 ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('theme-assets', 'theme-assets', false, 8000000, array['image/png', 'image/jpeg', 'image/webp', 'audio/wav'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
