-- Seu Forninho · os dados do painel ficam na conta (antes ficavam só no navegador).
-- Um registro por usuária: o estado inteiro do app em JSON (as fotos vão pro Storage, só o endereço fica aqui).
-- "versao" evita que um aparelho apague sem querer o que outro acabou de salvar.

create table if not exists public.estados (
  dono uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null,
  versao bigint not null default 1,
  atualizado_em timestamptz not null default now()
);

-- ninguém mexe direto na tabela: só pelas funções abaixo
alter table public.estados enable row level security;
revoke all on table public.estados from public, anon, authenticated;

-- lê os dados de quem está logado (null se ainda não salvou nada)
create or replace function public.meu_estado()
 returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('dados', e.dados, 'versao', e.versao, 'atualizado_em', e.atualizado_em)
    from public.estados e
   where e.dono = auth.uid()
$$;

-- salva. p_versao = a versão que o aparelho tinha (0 = primeira vez).
-- Se outro aparelho salvou no meio do caminho, dá 'conflito' e o app busca a versão nova.
create or replace function public.salvar_meu_estado(p_dados jsonb, p_versao bigint)
 returns bigint language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := auth.uid();
  v_nova bigint;
begin
  if not public._licenca_ok() then raise exception 'sem_licenca'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then raise exception 'dados_invalidos'; end if;
  if octet_length(p_dados::text) > 8000000 then raise exception 'grande_demais'; end if;

  if coalesce(p_versao, 0) = 0 then
    insert into public.estados (dono, dados) values (v_uid, p_dados)
    on conflict (dono) do nothing
    returning versao into v_nova;
  else
    update public.estados
       set dados = p_dados, versao = versao + 1, atualizado_em = now()
     where dono = v_uid and versao = p_versao
    returning versao into v_nova;
  end if;

  if v_nova is null then raise exception 'conflito'; end if;
  return v_nova;
end
$$;

revoke all on function public.meu_estado(), public.salvar_meu_estado(jsonb, bigint) from public, anon;
grant execute on function public.meu_estado(), public.salvar_meu_estado(jsonb, bigint) to authenticated;
