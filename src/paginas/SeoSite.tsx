import { useRef } from 'react'
import { Check, ChevronRight, Search } from 'lucide-react'
import { useEstado } from '../store'
import type { CardapioPublico } from '../online'
import type { BlocoBanner, Site, TipoBloco } from '../tipos'
import { Chave } from './editoresBlocos'
import { LIMITE_DESCRICAO, LIMITE_TITULO, descricaoSeo, tituloSeo } from '../../api/_seo'
import type { Vai } from '../App'

/* Aba "Google" do editor de sites: como o site aparece na busca e no WhatsApp, e o que falta melhorar. */

type Acoes = { aba: (a: 'estilo' | 'contato') => void; bloco: (t: TipoBloco) => void; vai: Vai }

function Contador({ n, max }: { n: number; max: number }) {
  return <span className={`text-xs font-bold tabular-nums ${n > max ? '' : 'muted'}`} style={n > max ? { color: '#a26400' } : undefined}>{n}/{max}</span>
}

export function AbaGoogle({ site, dados, acoes }: { site: Site; dados: CardapioPublico; acoes: Acoes }) {
  const { estado, muda } = useEstado()
  const { marca } = estado
  const cidadeRef = useRef<HTMLInputElement>(null)
  const descRef = useRef<HTMLTextAreaElement>(null)
  const seo = site.seo
  const setSeo = (p: Partial<Site['seo']>) => muda((e) => ({ ...e, sites: e.sites.map((s) => (s.id === site.id ? { ...s, seo: { ...s.seo, ...p } } : s)) }))

  const titulo = tituloSeo(dados)
  const desc = descricaoSeo(dados)
  const tituloAuto = tituloSeo({ ...dados, seo: { ...seo, titulo: '' } })
  const descAuto = descricaoSeo({ ...dados, seo: { ...seo, descricao: '' } })
  const slug = site.pub?.slug ?? 'seu-endereco'
  const banner = (dados.blocos ?? []).find((b): b is BlocoBanner => b.tipo === 'banner' && !!b.imagem)
  const imagem = banner?.imagem || marca.capa || marca.logo

  // o que ajuda a aparecer melhor
  const produtos = estado.produtos.filter((p) => p.noCardapio)
  const vende = site.tipo !== 'links' && produtos.length > 0
  const comFoto = produtos.filter((p) => p.foto).length
  const comDesc = produtos.filter((p) => p.descricao.trim()).length
  const textoLongo = site.blocos.some((b) => b.tipo === 'texto' && !b.oculto && b.texto.trim().length >= 100)
  const itens: { ok: boolean; t: string; s: string; fazer?: () => void }[] = [
    { ok: !!site.pub, t: 'Site no ar', s: 'O Google só encontra o que está publicado. Use o “Colocar no ar” lá em cima.' },
    { ok: seo.indexar, t: 'Liberado pro Google', s: 'Ligue “Aparecer no Google” aqui embaixo.' },
    { ok: !!seo.cidade.trim(), t: 'Cidade ou bairro', s: 'Quem procura “salgados em Campinas” acha você.', fazer: () => cidadeRef.current?.focus() },
    { ok: desc.length >= 70, t: 'Descrição caprichada', s: 'Uma frase dizendo o que você vende e onde.', fazer: () => descRef.current?.focus() },
    { ok: !!marca.endereco.trim(), t: 'Endereço ou região', s: 'Ajuda o Google a mostrar você pra quem está perto.', fazer: () => acoes.aba('contato') },
    { ok: !!imagem, t: 'Foto de capa', s: 'É a foto que aparece quando mandam seu link no WhatsApp.', fazer: () => acoes.bloco('banner') },
    { ok: !!marca.logo, t: 'Logo', s: 'Vira o ícone do site na aba do navegador e no Google.', fazer: () => acoes.aba('estilo') },
    { ok: !!(marca.instagram || marca.facebook || marca.tiktok), t: 'Redes sociais', s: 'Liga o site ao seu Instagram e mostra que a loja é de verdade.', fazer: () => acoes.aba('contato') },
    ...(site.tipo !== 'links' ? [{ ok: textoLongo, t: 'Texto contando sobre você', s: 'Umas 3 linhas sobre sua história e seus produtos. O Google lê e entende melhor.', fazer: () => acoes.bloco('texto') }] : []),
    ...(vende ? [
      { ok: comFoto >= Math.ceil(produtos.length / 2), t: `Fotos nos produtos (${comFoto} de ${produtos.length})`, s: 'Pelo menos metade com foto.', fazer: () => acoes.vai('produtos') },
      { ok: comDesc >= Math.ceil(produtos.length / 2), t: `Descrição nos produtos (${comDesc} de ${produtos.length})`, s: 'Ex.: “massa caseira, recheio de frango com catupiry”. Isso vira palavra de busca.', fazer: () => acoes.vai('produtos') },
    ] : []),
  ]
  const feitos = itens.filter((i) => i.ok).length

  return (
    <div className="p-5 space-y-8">
      {/* prévias */}
      <div className="space-y-3">
        <h3 className="font-extrabold flex items-center gap-2"><Search size={18} className="tinta-c" /> Assim aparece no Google</h3>
        <div className="google-previa">
          <div className="flex items-center gap-2.5">
            <span className="google-icone">{marca.logo ? <img src={marca.logo} alt="" /> : (marca.nome || 'S')[0]}</span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[14px] text-[#202124] truncate">{marca.nome || 'Meu negócio'}</span>
              <span className="block text-[12px] text-[#4d5156] truncate">{location.host} › {slug}</span>
            </span>
          </div>
          <p className="text-[19px] leading-snug text-[#1a0dab] mt-1.5 line-clamp-1">{titulo}</p>
          <p className="text-[14px] leading-snug text-[#4d5156] mt-0.5 line-clamp-2">{desc}</p>
        </div>
        <h3 className="font-extrabold pt-2">E quando mandam o link no WhatsApp</h3>
        <div className="whats-previa">
          <div className="whats-previa-card">
            {imagem ? <img src={imagem} alt="" className="w-full aspect-[1.91/1] object-cover" /> : <div className="w-full aspect-[1.91/1] grid place-items-center text-sm text-[#667781]">Sem foto de capa</div>}
            <div className="px-2.5 py-2">
              <p className="text-[13.5px] font-bold text-[#111b21] line-clamp-1">{titulo}</p>
              <p className="text-[12.5px] text-[#667781] line-clamp-2">{desc}</p>
              <p className="text-[12px] text-[#667781] mt-0.5">{location.host}</p>
            </div>
          </div>
          <p className="text-[13.5px] text-[#027eb5] px-1 pt-1.5 break-all">{location.origin}/{slug}</p>
        </div>
      </div>

      {/* campos */}
      <div className="space-y-4">
        <div>
          <div className="flex items-end justify-between gap-2"><label className="rot" htmlFor="seo-titulo">Título na busca</label><Contador n={titulo.length} max={LIMITE_TITULO} /></div>
          <input id="seo-titulo" className="inp" value={seo.titulo} onChange={(e) => setSeo({ titulo: e.target.value })} placeholder={tituloAuto} maxLength={90} />
          <p className="dica">Vazio = automático. Coloque o nome, o que você vende e a cidade.</p>
        </div>
        <div>
          <div className="flex items-end justify-between gap-2"><label className="rot" htmlFor="seo-desc">Descrição na busca</label><Contador n={desc.length} max={LIMITE_DESCRICAO} /></div>
          <textarea id="seo-desc" ref={descRef} className="inp" value={seo.descricao} onChange={(e) => setSeo({ descricao: e.target.value })} placeholder={descAuto} maxLength={220} />
          <p className="dica">Vazio = automático (usa sua frase de apresentação e os produtos).</p>
        </div>
        <div>
          <label className="rot" htmlFor="seo-cidade">Cidade ou bairro</label>
          <input id="seo-cidade" ref={cidadeRef} className="inp" value={seo.cidade} onChange={(e) => setSeo({ cidade: e.target.value })} placeholder="Ex.: Campinas, ou Vila Mariana - SP" maxLength={60} />
          <p className="dica">Entra no título e nos dados que o Google lê. Quase toda busca de comida é “perto de mim”.</p>
        </div>
        <Chave rotulo="Aparecer no Google" dica="Desligado, o site continua funcionando pelo link, mas não aparece nas buscas." valor={seo.indexar} muda={(v) => setSeo({ indexar: v })} />
      </div>

      {/* checklist */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h3 className="font-extrabold">Pra aparecer melhor</h3>
          <span className="text-sm font-extrabold tinta-c tabular-nums">{feitos} de {itens.length}</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--line)' }} role="progressbar" aria-valuemin={0} aria-valuemax={itens.length} aria-valuenow={feitos} aria-label="Itens feitos">
          <div className="h-full rounded-full transition-[width]" style={{ width: `${(feitos / itens.length) * 100}%`, background: 'var(--c)' }} />
        </div>
        <ul className="space-y-2">
          {itens.map((i) => (
            <li key={i.t}>
              <button className={`seo-item ${i.ok ? 'ok' : ''}`} onClick={i.fazer} disabled={i.ok || !i.fazer}>
                <span className="seo-item-marca">{i.ok && <Check size={14} strokeWidth={3} />}</span>
                <span className="flex-1 min-w-0 text-left">
                  <span className="block font-bold leading-tight">{i.t}</span>
                  {!i.ok && <span className="block muted text-xs mt-0.5">{i.s}</span>}
                </span>
                {!i.ok && i.fazer && <ChevronRight size={17} className="muted shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
        <p className="dica">Mudou alguma coisa aqui? Toque em “Atualizar site” lá em cima. O Google costuma levar alguns dias pra mostrar as mudanças. Seu site já entra sozinho na lista que mandamos pra ele.</p>
      </div>
    </div>
  )
}
