-- Seu Forninho · limpeza do login antigo.
-- SÓ RODE DEPOIS do deploy do código novo e de colocar SUPABASE_SECRET_KEY na Vercel:
-- antes disso, o site no ar ainda usa estas funções.

-- funções do login caseiro e da publicação sem login
drop function if exists
  public.entrar(text, text, text, text),
  public.definir_senha(text, text, text, text),
  public.conferir_licenca(text, text),
  public._registrar_aparelho(text, text),
  public.guardar_token_senha(text, text, text, integer),
  public.licenca_tem_senha(text, text),
  public.publicar_cardapio(text, text, jsonb),
  public.apagar_cardapio(text, text),
  public.endereco_livre(text, text),
  public._servidor_ok(text);

-- tabelas que o Supabase Auth substitui
drop table if exists public.aparelhos, public.tentativas_login, public.tokens_senha;

-- a senha agora mora só no Auth (o hash já foi copiado pra lá)
alter table public.licencas drop column if exists senha_hash;
delete from public.config where chave = 'servidor_hash';

-- webhook da venda: só o servidor (chave secreta)
revoke all on function public.registrar_venda(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.registrar_venda(text, text, text, text, jsonb) to service_role;

-- leitura do cardápio publicado: pública de propósito
revoke all on function public.ver_cardapio(text) from public;
grant execute on function public.ver_cardapio(text) to anon, authenticated, service_role;
