-- ao vincular a licença a uma conta pela primeira vez, derruba qualquer sessão que já existia nela
-- (fecha a brecha de alguém criar conta com o e-mail do comprador antes dele)
create or replace function public.vincular_licenca(p_email text, p_user uuid)
 returns boolean language plpgsql security definer set search_path to '' as $$
declare v_antes uuid;
begin
  select user_id into v_antes from public.licencas where email = lower(trim(p_email)) for update;
  if not found or (v_antes is not null and v_antes <> p_user) then return false; end if;
  if v_antes is null then
    delete from auth.sessions where user_id = p_user;
    update public.licencas set user_id = p_user, atualizado_em = now() where email = lower(trim(p_email));
  end if;
  return true;
end $$;
revoke all on function public.vincular_licenca(text, uuid) from public, anon, authenticated;
grant execute on function public.vincular_licenca(text, uuid) to service_role;
