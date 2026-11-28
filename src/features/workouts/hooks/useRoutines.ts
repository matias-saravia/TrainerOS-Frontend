import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../lib/supabase'
import type { Tables, InsertTables } from '../../../lib/supabase'
import { routineKeys } from '../../../lib/queryKeys'

export type RoutineRow = Tables<'routines'>
export type RoutineInsert = InsertTables<'routines'>
export type RoutineBlockRow = Tables<'routine_blocks'>
export type RoutineBlockExerciseRow = Tables<'routine_block_exercises'>
export type ExerciseRow = Tables<'exercises'>

export type RoutineBlockExerciseWithExercise = RoutineBlockExerciseRow & {
  exercises: ExerciseRow | null
}

export type RoutineBlockWithExercises = RoutineBlockRow & {
  routine_block_exercises: RoutineBlockExerciseWithExercise[]
}

export type RoutineDetail = RoutineRow & {
  blocks: RoutineBlockWithExercises[]
}

/**
 * Hook to fetch all routines ordered by creation date descending.
 */
export function useRoutines() {
  return useQuery({
    queryKey: routineKeys.list(),
    queryFn: async (): Promise<RoutineRow[]> => {
      const { data, error } = await supabase
        .from('routines')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      return data ?? []
    },
  })
}

/**
 * Hook to fetch a single routine by ID with its blocks and block exercises.
 * Uses a multi-step query approach:
 * 1. Fetches routine row
 * 2. Fetches routine blocks with nested exercises ordered by order_index
 * 3. Combines into a single nested data structure
 */
export function useRoutine(id: string) {
  return useQuery({
    queryKey: routineKeys.detail(id),
    queryFn: async (): Promise<RoutineDetail> => {
      const { data: routine, error: routineError } = await supabase
        .from('routines')
        .select('*')
        .eq('id', id)
        .single()

      if (routineError) {
        throw routineError
      }

      const { data: blocks, error: blocksError } = await supabase
        .from('routine_blocks')
        .select('*, routine_block_exercises(*, exercises(*))')
        .eq('routine_id', id)
        .order('order_index')
        .order('order_index', { referencedTable: 'routine_block_exercises' })

      if (blocksError) {
        throw blocksError
      }

      return {
        ...routine,
        blocks: (blocks as unknown as RoutineBlockWithExercises[]) ?? [],
      }
    },
    enabled: Boolean(id),
  })
}

/**
 * Mutation hook to create a new routine.
 * Invalidates all routine queries on success.
 */
export function useCreateRoutine() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (newRoutine: RoutineInsert): Promise<RoutineRow> => {
      const { data, error } = await supabase
        .from('routines')
        .insert(newRoutine)
        .select()
        .single()

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: routineKeys.all })
    },
  })
}

export interface SaveRoutineInput {
  id?: string
  nombre: string
  descripcion: string | null
  /** Days it is trained, as written, like "Lunes y jueves" */
  dia?: string | null
  /** Split by weekday: each block carries its day */
  por_dias?: boolean
  /** Optional title per weekday, keyed "0" (Monday) to "6" */
  dias_titulos?: Record<string, string>
  blocks: {
    label: string
    type: 'single' | 'superset'
    dia?: number | null
    exercises: {
      exercise_id: string
      sets: number
      reps: string
      tempo?: string | null
      rest_seconds?: number | null
      notes?: string | null
    }[]
  }[]
}

/**
 * Mutation hook to create or replace a routine with its blocks and exercises.
 * Runs in one database transaction: a failure leaves the routine untouched.
 */
export function useSaveRoutine() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, nombre, descripcion, dia, por_dias, dias_titulos, blocks }: SaveRoutineInput): Promise<string> => {
      const { data, error } = await supabase.rpc('save_routine', {
        p_por_dias: por_dias,
        p_dias_titulos: dias_titulos,
        p_routine_id: (id ?? null) as string,
        p_nombre: nombre,
        p_descripcion: descripcion as string,
        p_blocks: blocks,
        p_dia: dia ?? undefined,
      })

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: routineKeys.all })
    },
  })
}

/**
 * Mutation hook to copy a routine with all its blocks, as "<name> (copia)".
 * Returns the new routine's ID. Assignments to students are not copied.
 */
export function useDuplicateRoutine() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<string> => {
      const [{ data: routine, error: routineError }, { data: blocks, error: blocksError }] = await Promise.all([
        supabase.from('routines').select('*').eq('id', id).single(),
        supabase
          .from('routine_blocks')
          .select('label, type, dia, routine_block_exercises(exercise_id, sets, reps, tempo, rest_seconds, notes)')
          .eq('routine_id', id)
          .order('order_index')
          .order('order_index', { referencedTable: 'routine_block_exercises' }),
      ])

      if (routineError) {
        throw routineError
      }
      if (blocksError) {
        throw blocksError
      }

      const { data, error } = await supabase.rpc('save_routine', {
        p_routine_id: null as unknown as string,
        p_nombre: `${routine.nombre} (copia)`,
        p_descripcion: routine.descripcion as string,
        p_dia: routine.dia ?? undefined,
        p_por_dias: routine.por_dias,
        p_dias_titulos: routine.dias_titulos,
        p_blocks: blocks.map(b => ({ label: b.label, type: b.type, dia: b.dia, exercises: b.routine_block_exercises })),
      })

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: routineKeys.all })
    },
  })
}

/**
 * Mutation hook to delete a routine by ID.
 * Invalidates all routine queries on success.
 */
export function useDeleteRoutine() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<string> => {
      const { error } = await supabase
        .from('routines')
        .delete()
        .eq('id', id)

      if (error) {
        throw error
      }

      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: routineKeys.all })
    },
  })
}
