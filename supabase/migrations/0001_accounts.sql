-- Thirteen: invite only accounts, blocks, reports and lifetime stats.

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  kind text not null check (kind in ('owner', 'personal', 'group')),
  label text not null default '' check (char_length(label) <= 40),
  max_uses int check (max_uses is null or max_uses > 0),
  uses int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_ ]{1,20}$' and username = btrim(username)),
  avatar int not null default 0 check (avatar between 0 and 7),
  is_admin boolean not null default false,
  wins int not null default 0,
  games int not null default 0,
  invite_id uuid references public.invites (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));
create index profiles_invite_idx on public.profiles (invite_id);

create table public.blocks (
  blocker uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index blocks_blocked_idx on public.blocks (blocked);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid default auth.uid() references public.profiles (id) on delete set null,
  reported uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  table_code text check (char_length(table_code) <= 6),
  created_at timestamptz not null default now()
);
create index reports_reporter_idx on public.reports (reporter);
create index reports_reported_idx on public.reports (reported);

-- Only reachable by security definer functions and the service role.
create table public.login_attempts (
  username text not null,
  at timestamptz not null default now()
);
create index login_attempts_idx on public.login_attempts (username, at);

-- Hashes of secrets that let the game server record results.
create table public.server_secrets (
  hash text primary key
);

alter table public.invites enable row level security;
alter table public.profiles enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.login_attempts enable row level security;
alter table public.server_secrets enable row level security;

revoke all on public.invites, public.login_attempts, public.server_secrets from anon, authenticated;
revoke all on public.profiles, public.blocks, public.reports from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (avatar) on public.profiles to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant insert on public.reports to authenticated;

create policy "signed in players see profiles" on public.profiles
  for select to authenticated using (true);
create policy "players edit their own avatar" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "players see their blocks" on public.blocks
  for select to authenticated using (blocker = (select auth.uid()));
create policy "players add blocks" on public.blocks
  for insert to authenticated with check (blocker = (select auth.uid()));
create policy "players remove blocks" on public.blocks
  for delete to authenticated using (blocker = (select auth.uid()));
create policy "players file reports" on public.reports
  for insert to authenticated with check (reporter = (select auth.uid()));

-- Invite only: every new auth user, however it is created, must consume a live invite.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  invite public.invites;
begin
  update public.invites i set uses = i.uses + 1
   where i.token = new.raw_user_meta_data ->> 'invite'
     and i.active
     and (i.expires_at is null or i.expires_at > now())
     and (i.max_uses is null or i.uses < i.max_uses)
  returning * into invite;
  if invite.id is null then
    raise exception 'invite_invalid';
  end if;
  insert into public.profiles (id, username, avatar, is_admin, invite_id)
  values (
    new.id,
    btrim(new.raw_user_meta_data ->> 'username'),
    coalesce((new.raw_user_meta_data ->> 'avatar')::int, 0),
    invite.kind = 'owner',
    invite.id
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.invite_is_open(p_token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.invites i
     where i.token = p_token and i.active
       and (i.expires_at is null or i.expires_at > now())
       and (i.max_uses is null or i.uses < i.max_uses)
  )
$$;

create function public.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin) then
    raise exception 'not_admin';
  end if;
end $$;

create function public.admin_create_invite(p_kind text, p_label text, p_max_uses int, p_expires_at timestamptz)
returns public.invites language plpgsql security definer set search_path = '' as $$
declare
  created public.invites;
begin
  perform public.require_admin();
  if p_kind not in ('personal', 'group') then
    raise exception 'bad_kind';
  end if;
  insert into public.invites (kind, label, max_uses, expires_at)
  values (p_kind, left(coalesce(p_label, ''), 40),
          case when p_kind = 'personal' then 1 else p_max_uses end, p_expires_at)
  returning * into created;
  return created;
end $$;

create function public.admin_set_invite(p_id uuid, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.invites set active = p_active where id = p_id and kind <> 'owner';
end $$;

-- Unused invites are deleted; used ones are only switched off, to keep the join history.
create function public.admin_revoke_invite(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  delete from public.invites where id = p_id and uses = 0 and kind <> 'owner';
  update public.invites set active = false where id = p_id;
end $$;

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'invites', coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at desc)
                           from public.invites i where i.kind <> 'owner'), '[]'::jsonb),
    'users', coalesce((select jsonb_agg(jsonb_build_object(
                 'id', p.id, 'username', p.username, 'email', u.email, 'avatar', p.avatar,
                 'isAdmin', p.is_admin, 'wins', p.wins, 'games', p.games, 'joinedAt', p.created_at,
                 'inviteKind', i.kind, 'inviteLabel', i.label) order by p.created_at)
               from public.profiles p
               join auth.users u on u.id = p.id
               left join public.invites i on i.id = p.invite_id), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(jsonb_build_object(
                 'id', r.id, 'reason', r.reason, 'tableCode', r.table_code, 'at', r.created_at,
                 'reporter', a.username, 'reported', b.username) order by r.created_at desc)
               from public.reports r
               left join public.profiles a on a.id = r.reporter
               join public.profiles b on b.id = r.reported), '[]'::jsonb)
  );
end $$;

create function public.record_game(p_secret text, p_winner uuid, p_players uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.server_secrets s
                  where s.hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')) then
    raise exception 'not_allowed';
  end if;
  if cardinality(p_players) <> 4 or not p_winner = any (p_players) then
    raise exception 'bad_game';
  end if;
  update public.profiles
     set games = games + 1, wins = wins + (id = p_winner)::int
   where id = any (p_players);
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.invite_is_open(text) to anon, authenticated;
grant execute on function public.record_game(text, uuid, uuid[]) to anon;
grant execute on function public.admin_create_invite(text, text, int, timestamptz) to authenticated;
grant execute on function public.admin_set_invite(uuid, boolean) to authenticated;
grant execute on function public.admin_revoke_invite(uuid) to authenticated;
grant execute on function public.admin_overview() to authenticated;
