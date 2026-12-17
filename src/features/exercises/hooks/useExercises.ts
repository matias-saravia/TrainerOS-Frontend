import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../lib/supabase'
import type { Tables, InsertTables, UpdateTables } from '../../../lib/supabase'
import { exerciseKeys, routineKeys, sessionKeys } from '../../../lib/queryKeys'
import type { Database } from '../../../types/database.types'
import { fetchAllPages } from '../../../utils/pages'

export type ExerciseRow = Tables<'exercises'>
export type ExerciseInsert = InsertTables<'exercises'>
export type ExerciseUpdate = UpdateTables<'exercises'>

export interface UpdateExerciseInput {
  id: string
  data: ExerciseUpdate
}

export interface SaveTrainerExerciseInput {
  id: string
  nombre: string
  grupo_muscular: Database['public']['Enums']['muscle_group']
  dificultad: Database['public']['Enums']['exercise_difficulty']
  instrucciones: string[]
  video_url: string | null
}

// The API caps each response (max_rows, 1000 by default), and the general
// library alone is over 1000: read it in pages.
const PAGE_SIZE = 1000

/**
 * Hook to fetch all exercises, optionally filtered by muscle group.
 * Ordered by exercise name ascending.
 */
export function useExercises(muscleGroup?: string) {
  return useQuery({
    queryKey: exerciseKeys.list(muscleGroup),
    queryFn: (): Promise<ExerciseRow[]> =>
      fetchAllPages(async (from, to) => {
        // Ordered by id too, so a page boundary never splits two equal names
        let query = supabase
          .from('exercises')
          .select('*', { count: 'exact' })
          .order('nombre')
          .order('id')
          .range(from, to)

        if (muscleGroup && muscleGroup !== 'todos') {
          query = query.eq(
            'grupo_muscular',
            muscleGroup as Database['public']['Enums']['muscle_group']
          )
        }

        const { data, count, error } = await query
        if (error) {
          throw error
        }
        return { data, count }
      }, PAGE_SIZE),
    // The library changes rarely: don't refetch a thousand rows on every visit
    staleTime: 5 * 60_000,
  })
}

/**
 * Hook to fetch a single exercise by ID.
 */
export function useExercise(id: string) {
  return useQuery({
    queryKey: exerciseKeys.detail(id),
    queryFn: async (): Promise<ExerciseRow> => {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        throw error
      }

      return data
    },
    enabled: Boolean(id),
  })
}

/**
 * Mutation hook to create a new exercise.
 * Invalidates exercise queries on success.
 */
export function useCreateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (newExercise: ExerciseInsert): Promise<ExerciseRow> => {
      const { data, error } = await supabase
        .from('exercises')
        .insert(newExercise)
        .select()
        .single()

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: exerciseKeys.all })
    },
  })
}

/**
 * Mutation hook to update an existing exercise by ID.
 * Invalidates exercise queries on success.
 */
export function useUpdateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data: updateData }: UpdateExerciseInput): Promise<ExerciseRow> => {
      const { data, error } = await supabase
        .from('exercises')
        .update(updateData)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: exerciseKeys.all })
    },
  })
}

/**
 * Mutation hook to save edits to either a trainer's own exercise or a preloaded
 * global exercise. For global exercises, creates/updates a per-trainer customized
 * copy and re-points the trainer's routines, sessions, and client weight history.
 */
export function useSaveTrainerExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: SaveTrainerExerciseInput): Promise<ExerciseRow> => {
      const { data, error } = await supabase.rpc('save_trainer_exercise', {
        p_exercise_id: input.id,
        p_nombre: input.nombre,
        p_grupo_muscular: input.grupo_muscular,
        p_dificultad: input.dificultad,
        p_instrucciones: input.instrucciones,
        p_video_url: input.video_url ?? undefined,
      })

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: exerciseKeys.all })
      queryClient.invalidateQueries({ queryKey: routineKeys.all })
      queryClient.invalidateQueries({ queryKey: sessionKeys.all })
    },
  })
}

/**
 * Mutation hook to delete an exercise by ID.
 * Invalidates exercise queries on success.
 */
export function useDeleteExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<string> => {
      const { error } = await supabase
        .from('exercises')
        .delete()
        .eq('id', id)

      if (error) {
        throw error
      }

      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: exerciseKeys.all })
    },
  })
}
