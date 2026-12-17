-- Seu Forninho · migração 1 de 2: login pelo Supabase Auth + fotos no Storage.
-- Só acrescenta: o login antigo continua funcionando até o deploy do código novo.
-- Depois do deploy, rode a 20261217_02_limpeza.sql.

-- ---------------------------------------------------------------------------
-- 1. colunas novas
-- ---------------------------------------------------------------------------
-- a licença aponta pro usuário do Auth (vínculo feito só pelo servidor)
alter table public.licencas
  add column if not exists user_id uuid unique references auth.users (id) on delete set null,
  add column if not exists link_enviado_em timestamptz;

-- o cardápio passa a ter dona (usuário do Auth). token_hash fica só pra quem publicou antes
alter table public.cardapios
  add column if not exists dono uuid references auth.users (id) on delete set null,
  alter column token_hash drop not null;
create index if not exists cardapios_dono_idx on public.cardapios (dono);

-- ---------------------------------------------------------------------------
-- 2. ajudantes
-- ---------------------------------------------------------------------------
create or replace function public._slug_reservado(p_slug text)
 returns boolean language sql immutable set search_path to '' as $$
  select p_slug = any (array['api','assets','app','admin','c','www','fornada','appfornada','forninho','seuforninho',
                             'login','entrar','conta','suporte','ajuda','termos','privacidade'])
$$;

-- quem está logado tem licença ativa? (usado nas funções e na regra do Storage)
create or replace function public._licenca_ok()
 returns boolean language sql stable security definer set search_path to '' as $$
  select auth.uid() is not null
     and exists (select 1 from public.licencas l where l.user_id = auth.uid() and l.status = 'ativa')
$$;

-- ---------------------------------------------------------------------------
-- 3. funções do app (usuário logado)
-- ---------------------------------------------------------------------------
create or replace function public.minha_licenca()
 returns text language sql stable security definer set search_path to '' as $$
  select coalesce((select l.status from public.licencas l where l.user_id = auth.uid()), 'sem_licenca')
$$;

create or replace function public.cardapio_livre(p_slug text)
 returns boolean language sql stable security definer set search_path to '' as $$
  select lower(trim(p_slug)) ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$'
     and not public._slug_reservado(lower(trim(p_slug)))
     and not exists (select 1 from public.cardapios c where c.slug = lower(trim(p_slug)) and c.dono is distinct from auth.uid())
$$;

-- publica ou atualiza. Fotos vão pro Storage, então o JSON é pequeno (até 300 kB).
-- p_token: só pra assumir um cardápio publicado antes do login novo.
create or replace function public.publicar_meu_cardapio(p_slug text, p_dados jsonb, p_token text default null)
 returns text language plpgsql security definer set search_path to '' as $$
declare
  v_slug text := lower(trim(p_slug));
  v_uid uuid := auth.uid();
  c record;
begin
  if not public._licenca_ok() then raise exception 'sem_licenca'; end if;
  if v_slug !~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$' then raise exception 'endereco_invalido'; end if;
  if public._slug_reservado(v_slug) then raise exception 'endereco_reservado'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 300000 then
    raise exception 'dados_invalidos';
  end if;

  select * into c from public.cardapios where slug = v_slug for update;
  if not found then
    if (select count(*) from public.cardapios where dono = v_uid) >= 3 then raise exception 'limite_cardapios'; end if;
    insert into public.cardapios (slug, dados, dono) values (v_slug, p_dados, v_uid);
    return 'criado';
  end if;

  if c.dono = v_uid
     or (c.dono is null and p_token is not null and c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')) then
    update public.cardapios set dados = p_dados, dono = v_uid, atualizado_em = now() where slug = v_slug;
    return 'atualizado';
  end if;
  raise exception 'endereco_em_uso';
end $$;

create or replace function public.apagar_meu_cardapio(p_slug text, p_token text default null)
 returns boolean language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then return false; end if;
  delete from public.cardapios c
   where c.slug = lower(trim(p_slug))
     and (c.dono = auth.uid()
          or (c.dono is null and p_token is not null and c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')));
  return found;
end $$;

-- ---------------------------------------------------------------------------
-- 4. funções só do servidor (chave secreta)
-- ---------------------------------------------------------------------------
-- decide que link mandar: 'convite' (ainda sem usuário), 'recuperar', 'nada' ou 'espera' (anti-spam de 2 min)
create or replace function public.preparar_link(p_email text, p_motivo text)
 returns text language plpgsql security definer set search_path to '' as $$
declare
  v_email text := lower(trim(p_email));
  l record;
  v_existe boolean;
begin
  select * into l from public.licencas where email = v_email for update;
  if l.email is null or l.status <> 'ativa' then return 'nada'; end if;
  v_existe := exists (select 1 from auth.users u where lower(u.email) = v_email);
  if p_motivo = 'venda' and v_existe then return 'nada'; end if; -- renovação: não manda nada
  if l.link_enviado_em > now() - interval '2 minutes' then return 'espera'; end if;
  update public.licencas set link_enviado_em = now() where email = v_email;
  return case when v_existe then 'recuperar' else 'convite' end;
end $$;

create or replace function public.vincular_licenca(p_email text, p_user uuid)
 returns boolean language plpgsql security definer set search_path to '' as $$
begin
  update public.licencas set user_id = p_user, atualizado_em = now()
   where email = lower(trim(p_email)) and (user_id is null or user_id = p_user);
  return found;
end $$;

-- ---------------------------------------------------------------------------
-- 5. permissões: cada função só pra quem precisa
-- ---------------------------------------------------------------------------
revoke all on function public._slug_reservado(text), public._licenca_ok(), public.minha_licenca(),
  public.cardapio_livre(text), public.publicar_meu_cardapio(text, jsonb, text), public.apagar_meu_cardapio(text, text),
  public.preparar_link(text, text), public.vincular_licenca(text, uuid)
  from public, anon, authenticated;

grant execute on function public._licenca_ok(), public.minha_licenca(), public.cardapio_livre(text),
  public.publicar_meu_cardapio(text, jsonb, text), public.apagar_meu_cardapio(text, text)
  to authenticated;
grant execute on function public.preparar_link(text, text), public.vincular_licenca(text, uuid),
  public.registrar_venda(text, text, text, text, jsonb)
  to service_role;

-- ---------------------------------------------------------------------------
-- 6. fotos do cardápio no Storage (CDN, cache e carregamento sob demanda)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cardapios', 'cardapios', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- só envia quem tem licença ativa, e só na própria pasta (<user_id>/arquivo). Ninguém lista nem apaga.
drop policy if exists "cardapios: dona envia na propria pasta" on storage.objects;
create policy "cardapios: dona envia na propria pasta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cardapios'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public._licenca_ok())
  );

-- ---------------------------------------------------------------------------
-- 7. quem já tinha senha vira usuário do Auth com a MESMA senha (bcrypt é compatível)
-- ---------------------------------------------------------------------------
with novos as (
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change_token_new, email_change)
  select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
         l.email, l.senha_hash, now(),
         '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''
    from public.licencas l
   where l.senha_hash is not null and l.user_id is null
     and not exists (select 1 from auth.users u where lower(u.email) = l.email)
  returning id, email
), identidades as (
  insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select n.id, n.id::text,
         jsonb_build_object('sub', n.id::text, 'email', n.email, 'email_verified', true, 'phone_verified', false),
         'email', now(), now(), now()
    from novos n
  returning user_id
)
update public.licencas l set user_id = n.id from novos n where l.email = n.email;
