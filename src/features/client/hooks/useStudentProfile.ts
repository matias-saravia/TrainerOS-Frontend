import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../lib/supabase'
import { clientKeys } from '../../../lib/queryKeys'
import type { WeightEntry } from '../studentProgress'

export interface BodyWeight {
  fecha: string
  kg: number
}

const bodyWeightKey = (clientId: string) => [...clientKeys.detail(clientId), 'body-weights'] as const

/**
 * Hook to fetch a student's body weight log, oldest first. Both the student and
 * their trainer can read it.
 */
export function useBodyWeights(clientId: string) {
  return useQuery({
    queryKey: bodyWeightKey(clientId),
    queryFn: async (): Promise<BodyWeight[]> => {
      const { data, error } = await supabase
        .from('body_weights')
        .select('fecha, kg')
        .eq('client_id', clientId)
        .order('fecha', { ascending: true })

      if (error) {
        throw error
      }

      return (data ?? []).map(row => ({ fecha: row.fecha, kg: Number(row.kg) }))
    },
    enabled: Boolean(clientId),
  })
}

/** Mutation hook to save the student's weight for a day; the same day again replaces it. */
export function useLogBodyWeight(clientId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ kg, fecha }: { kg: number; fecha: string }): Promise<void> => {
      const { error } = await supabase.rpc('log_body_weight', { p_kg: kg, p_fecha: fecha })

      if (error) {
        throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bodyWeightKey(clientId) }),
  })
}

/** Mutation hook to remove the student's weight of a day. */
export function useDeleteBodyWeight(clientId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (fecha: string): Promise<void> => {
      const { error } = await supabase.rpc('delete_body_weight', { p_fecha: fecha })

      if (error) {
        throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bodyWeightKey(clientId) }),
  })
}

export interface ProfileUpdate {
  nombre: string
  apellido: string
  telefono: string | null
  fecha_nacimiento: string | null
  altura: number | null
  grasa_corporal: number | null
}

/** Mutation hook for the student to edit their own data. */
export function useUpdateMyProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: ProfileUpdate): Promise<void> => {
      const { error } = await supabase.rpc('update_my_profile', {
        p_nombre: data.nombre,
        p_apellido: data.apellido,
        p_telefono: data.telefono,
        p_fecha_nacimiento: data.fecha_nacimiento,
        p_altura: data.altura,
        p_grasa_corporal: data.grasa_corporal,
      })

      if (error) {
        throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientKeys.all }),
  })
}

/** Hook to fetch every weight a student lifted, with the exercise name, for their records. */
export function useLiftedWeights(clientId: string) {
  return useQuery({
    queryKey: [...clientKeys.detail(clientId), 'lifted'],
    queryFn: async (): Promise<WeightEntry[]> => {
      const all: WeightEntry[] = []
      // Supabase returns at most 1000 rows per request
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from('weight_entries')
          .select('exercise_id, kg, fecha, session_id, exercises(nombre)')
          .eq('client_id', clientId)
          .order('fecha', { ascending: true })
          .order('id', { ascending: true })
          .range(from, from + 999)

        if (error) {
          throw error
        }

        all.push(...((data as unknown as WeightEntry[]) ?? []))
        if (!data || data.length < 1000) return all
      }
    },
    enabled: Boolean(clientId),
  })
}
