-- Reserva os endereços do blog e dos arquivos de SEO/IA, pra nenhum site publicado
-- tomar seuforninho.com.br/blog (e afins) como se fosse um cardápio.
create or replace function public._slug_reservado(p_slug text)
 returns boolean language sql immutable set search_path to '' as $$
  select p_slug = any (array['api','assets','app','admin','c','www','fornada','appfornada','forninho','seuforninho',
                             'login','entrar','conta','suporte','ajuda','termos','privacidade',
                             'blog','artigos','sitemap','llms','robots','marca','vendas'])
$$;
revoke all on function public._slug_reservado(text) from public, anon, authenticated;
