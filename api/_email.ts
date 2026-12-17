// E-mails da Fornada pelo Resend (API HTTP). Arquivo com "_" na frente: não vira rota.
// Variáveis: RESEND_API_KEY e EMAIL_REMETENTE (ex.: "Fornada <acesso@appfornada.online>").
// Sem RESEND_API_KEY o e-mail não sai (só fica registrado que seria enviado).

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function enviar(para: string, assunto: string, html: string, texto: string): Promise<boolean> {
  const chave = process.env.RESEND_API_KEY
  if (!chave) { console.log(`[email:nao_configurado] assunto="${assunto}"`); return false }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_REMETENTE || 'Fornada <acesso@appfornada.online>', to: [para], subject: assunto, html, text: texto }),
  })
  if (!r.ok) console.log(`[email:erro] ${r.status} ${(await r.text()).slice(0, 200)}`)
  return r.ok
}

function modelo(o: { pre: string; titulo: string; paragrafos: string[]; botao: { texto: string; url: string } }) {
  const p = o.paragrafos.map((t) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#5d5049">${t}</p>`).join('')
  return `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;padding:0;background:#f6efe7;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6efe7;padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px">
      <tr><td style="padding:0 4px 18px;font-size:22px;font-weight:800;color:#2a1d18">Fornada<span style="color:#d9466f">.</span></td></tr>
      <tr><td style="background:#fffdf9;border:1px solid #eadfd6;border-top:4px solid #d9466f;border-radius:18px;padding:32px 28px">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#d9466f">${esc(o.pre)}</p>
        <h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:#2a1d18">${o.titulo}</h1>
        ${p}
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 8px"><tr><td style="border-radius:999px;background:#d9466f">
          <a href="${esc(o.botao.url)}" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${esc(o.botao.texto)}</a>
        </td></tr></table>
        <p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#8a7d75">Se o botão não abrir, copie este endereço no navegador:<br><span style="color:#d9466f;word-break:break-all">${esc(o.botao.url)}</span></p>
      </td></tr>
      <tr><td style="padding:18px 6px 0;font-size:11px;line-height:1.6;color:#8a7d75">Você recebeu este e-mail porque usou este endereço na compra ou no acesso ao Fornada.</td></tr>
    </table>
  </td></tr></table></body></html>`
}

export function emailBoasVindas(para: string, link: string) {
  return enviar(
    para,
    'Seu acesso ao Fornada está liberado — crie sua senha',
    modelo({
      pre: 'Acesso liberado',
      titulo: 'Boas-vindas à Fornada! 🧁',
      paragrafos: [
        'Sua compra foi aprovada e o seu app já está liberado.',
        `Pra entrar, crie sua senha no botão abaixo. Seu login é este e-mail: <b style="color:#2a1d18">${esc(para)}</b>.`,
        'O link vale por 7 dias e só pode ser usado uma vez. Depois, se precisar, use “Esqueci minha senha” na tela de entrada.',
      ],
      botao: { texto: 'Criar minha senha', url: link },
    }),
    `Boas-vindas à Fornada!\n\nSua compra foi aprovada. Crie sua senha (link válido por 7 dias):\n${link}\n\nSeu login é: ${para}`,
  )
}

export function emailNovaSenha(para: string, link: string) {
  return enviar(
    para,
    'Crie uma nova senha — Fornada',
    modelo({
      pre: 'Nova senha',
      titulo: 'Vamos criar uma nova senha',
      paragrafos: [
        'Recebemos um pedido pra trocar a senha da sua conta.',
        'O link abaixo vale por 2 horas e só pode ser usado uma vez. Se não foi você, é só ignorar este e-mail: sua senha continua a mesma.',
      ],
      botao: { texto: 'Criar nova senha', url: link },
    }),
    `Pra criar uma nova senha (vale por 2 horas):\n${link}\n\nSe não foi você, ignore este e-mail.`,
  )
}

/** cria um link de senha e manda por e-mail */
export async function mandarLinkSenha(origem: string, email: string, tipo: 'boasvindas' | 'nova') {
  const URL_BANCO = process.env.SUPABASE_URL, CHAVE = process.env.SUPABASE_KEY, SERVIDOR = process.env.SERVIDOR_CHAVE
  const b = new Uint8Array(32)
  crypto.getRandomValues(b)
  const token = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), (x) => x.toString(16).padStart(2, '0')).join('')
  const r = await fetch(`${URL_BANCO}/rest/v1/rpc/guardar_token_senha`, {
    method: 'POST',
    headers: { apikey: CHAVE!, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_servidor: SERVIDOR, p_email: email, p_token_hash: hash, p_horas: tipo === 'boasvindas' ? 24 * 7 : 2 }),
  })
  if (!r.ok || (await r.json()) !== 'ok') return false
  const link = `${origem}/app#/senha/${token}`
  return tipo === 'boasvindas' ? emailBoasVindas(email, link) : emailNovaSenha(email, link)
}
