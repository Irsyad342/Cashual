import { createClient } from '@/lib/supabase/client'
import type { TxType } from './types'
import { parseAmount, todayISO } from './utils'

export interface ParsedRow {
  type: TxType
  date: string
  amount: number
  category: string
  wallet: string
  destination: string
  note: string
}

function splitCSVLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (c === '"') {
        q = false
      } else {
        cur += c
      }
    } else if (c === '"') {
      q = true
    } else if (c === ',') {
      out.push(cur)
      cur = ''
    } else {
      cur += c
    }
  }
  out.push(cur)
  return out
}

function parseDate(raw: string): string {
  const s = (raw ?? '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (m) {
    const [, d, mo, y] = m
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`
  }
  return todayISO()
}

function parseType(raw: string): TxType {
  const s = (raw ?? '').toLowerCase()
  if (/pemasukan|income|masuk/.test(s)) return 'income'
  if (/transfer/.test(s)) return 'transfer'
  return 'expense'
}

export function parseCSVText(text: string): ParsedRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) return []
  const header = splitCSVLine(lines[0]).map((h) => h.trim().toLowerCase())
  const idx = (...names: string[]) => header.findIndex((h) => names.includes(h))
  const iDate = idx('tanggal', 'date', 'waktu')
  const iType = idx('jenis', 'type', 'tipe')
  const iAmount = idx('jumlah', 'nominal', 'amount', 'nilai')
  const iCat = idx('kategori', 'category')
  const iWallet = idx('dompet', 'wallet', 'akun')
  const iDest = idx('dompet tujuan', 'tujuan', 'destination')
  const iNote = idx('keterangan', 'deskripsi', 'catatan', 'note', 'description')

  const out: ParsedRow[] = []
  for (const line of lines.slice(1)) {
    const c = splitCSVLine(line)
    const amount = parseAmount(c[iAmount] ?? '')
    if (!amount) continue
    out.push({
      type: parseType(c[iType] ?? ''),
      date: parseDate(c[iDate] ?? ''),
      amount,
      category: (c[iCat] ?? '').trim(),
      wallet: (c[iWallet] ?? '').trim(),
      destination: (c[iDest] ?? '').trim(),
      note: (c[iNote] ?? '').trim(),
    })
  }
  return out
}

export async function importRows(rows: ParsedRow[]): Promise<{ imported: number; failed: number }> {
  const sb = createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) throw new Error('Sesi berakhir.')
  const uid = user.id

  const [{ data: wallets }, { data: cats }] = await Promise.all([
    sb.from('wallets').select('id,name'),
    sb.from('categories').select('id,name,kind'),
  ])

  const walletByName = new Map<string, string>()
  for (const w of (wallets ?? []) as { id: string; name: string }[]) {
    walletByName.set(w.name.toLowerCase(), w.id)
  }
  const catByName = new Map<string, string>()
  for (const c of (cats ?? []) as { id: string; name: string; kind: string }[]) {
    catByName.set(`${c.kind}:${c.name.toLowerCase()}`, c.id)
  }

  async function ensureWallet(name: string): Promise<string | null> {
    if (!name) return walletByName.get('tunai') ?? null
    const key = name.toLowerCase()
    if (walletByName.has(key)) return walletByName.get(key)! as string
    const { data: created, error } = await sb
      .from('wallets')
      .insert({ user_id: uid, name: name.slice(0, 60), type: 'other' })
      .select('id')
      .single()
    if (error || !created) return null
    const id = (created as { id: string }).id
    walletByName.set(key, id)
    return id
  }

  async function ensureCategory(name: string, kind: 'expense' | 'income'): Promise<string | null> {
    if (!name) return null
    const key = `${kind}:${name.toLowerCase()}`
    if (catByName.has(key)) return catByName.get(key)! as string
    const { data: created, error } = await sb
      .from('categories')
      .insert({ user_id: uid, name: name.slice(0, 60), kind, icon: 'tag' })
      .select('id')
      .single()
    if (error || !created) return null
    const id = (created as { id: string }).id
    catByName.set(key, id)
    return id
  }

  let imported = 0
  let failed = 0
  for (const r of rows) {
    try {
      const walletId = await ensureWallet(r.wallet)
      if (!walletId) throw new Error('dompet tidak valid')
      if (r.type === 'transfer') {
        const destId = await ensureWallet(r.destination)
        if (!destId || destId === walletId) throw new Error('tujuan transfer tidak valid')
        const { error } = await sb.rpc('transfer_funds', {
          p_from: walletId,
          p_to: destId,
          p_amount: r.amount,
          p_date: r.date,
          p_note: r.note || null,
        })
        if (error) throw error
      } else {
        const categoryId = await ensureCategory(r.category, r.type)
        const { error } = await sb.from('transactions').insert({
          user_id: uid,
          type: r.type,
          wallet_id: walletId,
          category_id: categoryId,
          amount: r.amount,
          date: r.date,
          note: r.note || null,
        })
        if (error) throw error
      }
      imported++
    } catch {
      failed++
    }
  }
  return { imported, failed }
}
