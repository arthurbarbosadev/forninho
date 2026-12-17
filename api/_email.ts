// E-mails do Seu Forninho pelo Resend (API HTTP). Arquivo com "_" na frente: não vira rota.
// Variáveis: RESEND_API_KEY e EMAIL_REMETENTE (ex.: "Seu Forninho <acesso@appfornada.online>").
// Sem RESEND_API_KEY o e-mail não sai (só fica registrado que seria enviado).

import { gerarLink, rpcServidor } from './_supabase.js'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function enviar(para: string, assunto: string, html: string, texto: string): Promise<boolean> {
  const chave = process.env.RESEND_API_KEY
  if (!chave) { console.log(`[email:nao_configurado] assunto="${assunto}"`); return false }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_REMETENTE || 'Seu Forninho <acesso@appfornada.online>', to: [para], subject: assunto, html, text: texto }),
  })
  if (!r.ok) console.log(`[email:erro] ${r.status} ${(await r.text()).slice(0, 200)}`)
  return r.ok
}

function modelo(o: { pre: string; titulo: string; paragrafos: string[]; botao: { texto: string; url: string } }) {
  const p = o.paragrafos.map((t) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#5d5049">${t}</p>`).join('')
  return `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;padding:0;background:#f6efe7;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6efe7;padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px">
      <tr><td style="padding:0 4px 18px;font-size:22px;font-weight:800;color:#2a1d18">Seu Forninho<span style="color:#d9466f">.</span></td></tr>
      <tr><td style="background:#fffdf9;border:1px solid #eadfd6;border-top:4px solid #d9466f;border-radius:18px;padding:32px 28px">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#d9466f">${esc(o.pre)}</p>
        <h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:#2a1d18">${o.titulo}</h1>
        ${p}
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 8px"><tr><td style="border-radius:999px;background:#d9466f">
          <a href="${esc(o.botao.url)}" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${esc(o.botao.texto)}</a>
        </td></tr></table>
        <p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#8a7d75">Se o botão não abrir, copie este endereço no navegador:<br><span style="color:#d9466f;word-break:break-all">${esc(o.botao.url)}</span></p>
      </td></tr>
      <tr><td style="padding:18px 6px 0;font-size:11px;line-height:1.6;color:#8a7d75">Você recebeu este e-mail porque usou este endereço na compra ou no acesso ao Seu Forninho.</td></tr>
    </table>
  </td></tr></table></body></html>`
}

export function emailBoasVindas(para: string, link: string) {
  return enviar(
    para,
    'Seu acesso ao Seu Forninho está liberado — crie sua senha',
    modelo({
      pre: 'Acesso liberado',
      titulo: 'Boas-vindas ao Seu Forninho! 🧁',
      paragrafos: [
        'Sua compra foi aprovada e o seu app já está liberado.',
        `Pra entrar, crie sua senha no botão abaixo. Seu login é este e-mail: <b style="color:#2a1d18">${esc(para)}</b>.`,
        'O link só pode ser usado uma vez e vence em algumas horas. Se vencer, é só tocar em “Esqueci minha senha” na tela de entrada que chega outro.',
      ],
      botao: { texto: 'Criar minha senha', url: link },
    }),
    `Boas-vindas ao Seu Forninho!\n\nSua compra foi aprovada. Crie sua senha (se o link vencer, use “Esqueci minha senha”):\n${link}\n\nSeu login é: ${para}`,
  )
}

export function emailNovaSenha(para: string, link: string) {
  return enviar(
    para,
    'Crie uma nova senha — Seu Forninho',
    modelo({
      pre: 'Nova senha',
      titulo: 'Vamos criar uma nova senha',
      paragrafos: [
        'Recebemos um pedido pra trocar a senha da sua conta.',
        'O link abaixo vale por pouco tempo e só pode ser usado uma vez. Se não foi você, é só ignorar este e-mail: sua senha continua a mesma.',
      ],
      botao: { texto: 'Criar nova senha', url: link },
    }),
    `Pra criar uma nova senha (vale por pouco tempo):\n${link}\n\nSe não foi você, ignore este e-mail.`,
  )
}

/**
 * Manda o link de criar senha. motivo 'venda': só pra quem ainda não tem conta (renovação não manda nada).
 * motivo 'esqueci': convite (se nunca criou a conta) ou nova senha. Nada sai se a compra não estiver ativa.
 */
export async function mandarLinkSenha(origem: string, email: string, motivo: 'venda' | 'esqueci') {
  const p = await rpcServidor('preparar_link', { p_email: email, p_motivo: motivo })
  if (!p.ok) { console.log(`[link:preparar] ${p.status}`); return false }
  if (p.dados !== 'convite' && p.dados !== 'recuperar') return false
  const tipo = p.dados === 'convite' ? 'invite' : 'recovery'
  const g = await gerarLink(tipo, email)
  if (!g) return false
  await rpcServidor('vincular_licenca', { p_email: email, p_user: g.userId })
  const link = `${origem}/app#/senha/${tipo}/${g.tokenHash}`
  return tipo === 'invite' ? emailBoasVindas(email, link) : emailNovaSenha(email, link)
}
