import { agruparPorCpf, ehEventoHyrox, hyroxDoCpf } from '../hyrox'

describe('treinos de HYROX por CPF', () => {
  const eventos = [
    { id: 'h1', titulo: 'Treinão HYROX · Evolve Gama II', data_evento: '2026-12-15' },
    { id: 'h2', titulo: 'Treino hyrox Evolve SIA', data_evento: '2027-01-10' },
    { id: 'c1', titulo: 'Somma Day', data_evento: '2026-12-05' },
  ]

  it('reconhece HYROX no título, sem diferenciar maiúsculas', () => {
    expect(ehEventoHyrox('Treino hyrox')).toBe(true)
    expect(ehEventoHyrox('Somma Day')).toBe(false)
    expect(ehEventoHyrox(null)).toBe(false)
  })

  it('junta as duas grafias do CPF, ignora evento que não é HYROX e não repete evento', () => {
    const mapa = agruparPorCpf(eventos, [
      { cpf: '529.982.247-25', evento_id: 'h1' },
      { cpf: '52998224725', evento_id: 'h2' },
      { cpf: '52998224725', evento_id: 'h1' },
      { cpf: '52998224725', evento_id: 'c1' },
      { cpf: '11144477735', evento_id: 'c1' },
      { cpf: null, evento_id: 'h1' },
    ])
    expect(hyroxDoCpf(mapa, '529.982.247-25').map(i => i.evento_id)).toEqual(['h2', 'h1'])
    expect(hyroxDoCpf(mapa, '11144477735')).toEqual([])
    expect(mapa.size).toBe(1)
  })
})
