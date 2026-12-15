import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Quem se inscreveu em treino de HYROX.
 *
 * Treino de HYROX é todo evento com "HYROX" no título (mesma regra do
 * /check-in do site). A pessoa é ligada pelo CPF, nas duas grafias, então a
 * coluna aparece em qualquer evento: dá para ver quais corredores do sábado
 * também foram ao HYROX.
 */

export interface InscricaoHyrox {
  evento_id: string
  titulo: string
  /** Dia do evento, AAAA-MM-DD. */
  data: string
}

const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '')

export function ehEventoHyrox(titulo: string | null | undefined): boolean {
  return !!titulo && /hyrox/i.test(titulo)
}

/** Agrupa as inscrições por CPF (só dígitos), sem repetir evento, da mais recente para a mais antiga. */
export function agruparPorCpf(
  eventos: { id: string; titulo: string; data_evento: string }[],
  checkins: { cpf: string | null; evento_id: string | null }[],
): Map<string, InscricaoHyrox[]> {
  const porId = new Map(eventos.filter(e => ehEventoHyrox(e.titulo)).map(e => [e.id, e]))
  const mapa = new Map<string, InscricaoHyrox[]>()
  for (const c of checkins) {
    const cpf = soDigitos(c.cpf)
    const ev = c.evento_id ? porId.get(c.evento_id) : undefined
    if (!cpf || !ev) continue
    const lista = mapa.get(cpf) ?? []
    if (!lista.some(i => i.evento_id === ev.id)) {
      lista.push({ evento_id: ev.id, titulo: ev.titulo, data: ev.data_evento })
    }
    mapa.set(cpf, lista)
  }
  for (const lista of mapa.values()) lista.sort((a, b) => b.data.localeCompare(a.data))
  return mapa
}

/**
 * Lê os eventos de HYROX e os check-ins deles. Se der erro, devolve o mapa
 * vazio: a coluna fica sem marcação, mas a lista de check-in não cai.
 */
export async function inscricoesHyroxPorCpf(supabase: SupabaseClient): Promise<Map<string, InscricaoHyrox[]>> {
  const { data: eventos, error: evErr } = await supabase
    .from('eventos')
    .select('id, titulo, data_evento')
    .ilike('titulo', '%hyrox%')
  if (evErr || !eventos?.length) {
    if (evErr) console.error('[checkin] Erro ao buscar eventos de HYROX:', evErr.message)
    return new Map()
  }

  const { data: checkins, error: ckErr } = await supabase
    .from('checkins')
    .select('cpf, evento_id')
    .in('evento_id', eventos.map(e => e.id))
    .or('status.is.null,status.eq.ativo')
    .limit(5000)
  if (ckErr) {
    console.error('[checkin] Erro ao buscar inscritos de HYROX:', ckErr.message)
    return new Map()
  }

  return agruparPorCpf(eventos, checkins ?? [])
}

export function hyroxDoCpf(mapa: Map<string, InscricaoHyrox[]>, cpf: string | null | undefined): InscricaoHyrox[] {
  return mapa.get(soDigitos(cpf)) ?? []
}
