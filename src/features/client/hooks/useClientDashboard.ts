import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../lib/supabase'
import type { Tables } from '../../../lib/supabase'
import { clientKeys, sessionKeys, clientRoutineKeys } from '../../../lib/queryKeys'
import type { RoutineBlockWithExercises, RoutineRow } from '../../workouts/hooks/useRoutines'
import { useAuth } from '../../auth'
import type { SessionExercise } from '../api/client.api'
import { useStudentArea } from './useStudentArea'
import { dayKey } from '../../../utils/dates'
import { useSearchParams } from 'react-router-dom'
import { dayTitle } from '../workouts'

export type ClientRow = Tables<'clients'>
export type WorkoutSessionRow = Tables<'workout_sessions'>
export type SessionExerciseRow = Tables<'session_exercises'>
export type ExerciseRow = Tables<'exercises'>
export type WeightEntryRow = Tables<'weight_entries'>

export type SessionExerciseWithExercise = SessionExerciseRow & {
  exercises: ExerciseRow | null
}

export type WorkoutSessionWithExercises = WorkoutSessionRow & {
  session_exercises: SessionExerciseWithExercise[]
}

export function toSessionExercise(row: SessionExerciseWithExercise): SessionExercise {
  const instrucciones = [
    ...(row.notes ? [row.notes] : []),
    ...(row.exercises?.instrucciones ?? []),
  ]

  return {
    id: row.id,
    ejercicioId: row.exercise_id,
    nombre: row.exercises?.nombre ?? 'Ejercicio',
    grupoMuscular: row.exercises?.grupo_muscular ?? '',
    categoria: row.categoria,
    series: row.series,
    reps: row.reps,
    descanso: row.descanso,
    pesoObjetivo: row.peso_objetivo ?? undefined,
    instrucciones,
    videoUrl: row.exercises?.video_url || undefined,
    setsCompletados: row.sets_completados,
    pesoRegistrado: row.peso_registrado ?? undefined,
  }
}

/**
 * Builds what the student would see when starting a routine, without creating a session.
 * Mirrors the copy made by start_workout_session.
 */
export function toPreviewSession(
  routine: RoutineRow,
  blocks: RoutineBlockWithExercises[],
  clientId: string,
): WorkoutSessionWithExercises {
  const exercises = blocks.flatMap(block => block.routine_block_exercises)

  return {
    id: routine.id,
    client_id: clientId,
    routine_id: routine.id,
    trainer_id: routine.trainer_id,
    nombre: routine.nombre,
    fecha: dayKey(new Date()),
    status: 'in-progress',
    notes: null,
    created_at: routine.created_at,
    started_at: null,
    completed_at: null,
    session_exercises: exercises.map((rbe, order_index) => ({
      id: rbe.id,
      session_id: routine.id,
      exercise_id: rbe.exercise_id,
      order_index,
      categoria: null,
      series: rbe.sets,
      reps: rbe.reps,
      descanso: rbe.rest_seconds ?? 90,
      peso_objetivo: null,
      sets_completados: 0,
      peso_registrado: null,
      notes: rbe.notes,
      exercises: rbe.exercises,
    })),
  } as WorkoutSessionWithExercises
}

/**
 * Hook to fetch the client row linked to the signed-in student, or the client
 * a trainer is previewing. Returns null when there is no such client.
 */
export function useMyClient() {
  const { user } = useAuth()
  const { previewClientId } = useStudentArea()
  const userId = user?.id ?? ''
  const column = previewClientId ? 'id' : 'user_id'
  const value = previewClientId ?? userId

  return useQuery({
    queryKey: clientKeys.me(value),
    queryFn: async (): Promise<ClientRow | null> => {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq(column, value)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) {
        throw error
      }

      return data
    },
    enabled: Boolean(value),
  })
}

/**
 * Hook to fetch one workout session with its exercises, in routine order.
 * In a preview, sessionId is a routine ID and nothing is written.
 */
export function useWorkoutSession(sessionId: string) {
  const { previewClientId } = useStudentArea()
  const [params] = useSearchParams()
  const previewDay = previewClientId && params.get('dia') != null ? Number(params.get('dia')) : null

  return useQuery({
    queryKey: previewClientId
      ? [...sessionKeys.detail(sessionId), 'preview', previewClientId, previewDay]
      : sessionKeys.detail(sessionId),
    queryFn: async (): Promise<WorkoutSessionWithExercises> => {
      if (previewClientId) {
        const { data: routine, error: routineError } = await supabase
          .from('routines')
          .select('*')
          .eq('id', sessionId)
          .single()

        if (routineError) {
          throw routineError
        }

        let query = supabase
          .from('routine_blocks')
          .select('*, routine_block_exercises(*, exercises(*))')
          .eq('routine_id', sessionId)
        if (previewDay != null) query = query.eq('dia', previewDay)
        const { data: blocks, error: blocksError } = await query
          .order('order_index')
          .order('order_index', { referencedTable: 'routine_block_exercises' })

        if (blocksError) {
          throw blocksError
        }

        const preview = toPreviewSession(routine, blocks as unknown as RoutineBlockWithExercises[], previewClientId)
        // Named like the real session: "Plan · Lunes: Pecho"
        if (previewDay != null) preview.nombre = `${routine.nombre} · ${dayTitle(previewDay, routine.dias_titulos)}`
        return preview
      }

      const { data, error } = await supabase
        .from('workout_sessions')
        .select('*, session_exercises(*, exercises(*))')
        .eq('id', sessionId)
        .order('order_index', { referencedTable: 'session_exercises' })
        .single()

      if (error) {
        throw error
      }

      return data as unknown as WorkoutSessionWithExercises
    },
    enabled: Boolean(sessionId),
  })
}

/**
 * Hook to fetch weight entries for a specific client + exercise combo,
 * ordered by date ascending.
 */
export function useWeightHistory(clientId: string, exerciseId: string) {
  return useQuery({
    queryKey: clientKeys.weightHistory(clientId, exerciseId),
    queryFn: async (): Promise<WeightEntryRow[]> => {
      const { data, error } = await supabase
        .from('weight_entries')
        .select('*')
        .eq('client_id', clientId)
        .eq('exercise_id', exerciseId)
        .order('fecha', { ascending: true })

      if (error) {
        throw error
      }

      return data ?? []
    },
    enabled: Boolean(clientId && exerciseId),
  })
}

/**
 * Mutation hook to start a session of an assigned routine, or resume the open one.
 * Returns the session ID.
 */
export function useStartWorkoutSession() {
  return useMutation({
    mutationFn: async ({ routineId, dia }: { routineId: string; dia: number | null }): Promise<string> => {
      const { data, error } = await supabase.rpc('start_workout_session', {
        p_routine_id: routineId,
        p_fecha: dayKey(new Date()),
        // The day of a weekly plan; routines without days take none
        ...(dia != null ? { p_dia: dia } : {}),
      })

      if (error) {
        throw error
      }

      return data
    },
  })
}

/**
 * Mutation hook to count one finished set. The server is the source of truth:
 * progress only moves on screen once it has been saved.
 */
export function useLogWorkoutSet(sessionId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, kg }: { id: string; kg?: number }): Promise<void> => {
      const { error } = await supabase.rpc('log_workout_set', {
        p_session_exercise_id: id,
        p_kg: kg,
      })

      if (error) {
        throw error
      }
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: clientKeys.all }),
      ]),
  })
}

/**
 * Mutation hook to take back the last set of an exercise, for a set marked by mistake.
 */
export function useUndoWorkoutSet(sessionId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.rpc('undo_workout_set', { p_session_exercise_id: id })

      if (error) {
        throw error
      }
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: clientKeys.all }),
      ]),
  })
}

export type RecentSessionRow = Pick<
  WorkoutSessionRow,
  'id' | 'routine_id' | 'dia' | 'nombre' | 'fecha' | 'status' | 'notes' | 'respuesta' | 'respuesta_at'
> & {
  session_exercises: Pick<SessionExerciseRow, 'series' | 'sets_completados'>[]
}

/**
 * Hook to fetch the client's latest sessions, newest first, with set counts
 * to tell how far each one got.
 */
export function useRecentSessions(clientId: string) {
  return useQuery({
    queryKey: sessionKeys.list(clientId),
    queryFn: async (): Promise<RecentSessionRow[]> => {
      const { data, error } = await supabase
        .from('workout_sessions')
        .select('id, routine_id, dia, nombre, fecha, status, notes, respuesta, respuesta_at, session_exercises(series, sets_completados)')
        .eq('client_id', clientId)
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(40)

      if (error) {
        throw error
      }

      return (data as unknown as RecentSessionRow[]) ?? []
    },
    enabled: Boolean(clientId),
  })
}

/**
 * Hook to fetch, for each exercise in a session, the weight last logged and the
 * heaviest one, from earlier sessions only. Both by exercise ID, in kg.
 */
export function usePreviousWeights(clientId: string, sessionId: string, exerciseIds: string[]) {
  const ids = [...new Set(exerciseIds)].sort()

  return useQuery({
    queryKey: [...clientKeys.detail(clientId), 'previous-weights', sessionId, ids],
    queryFn: async (): Promise<{ latest: Record<string, number>; best: Record<string, number> }> => {
      const { data, error } = await supabase
        .from('weight_entries')
        .select('exercise_id, kg, session_id')
        .eq('client_id', clientId)
        .in('exercise_id', ids)
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      const latest: Record<string, number> = {}
      const best: Record<string, number> = {}
      for (const entry of data ?? []) {
        if (entry.session_id === sessionId) continue
        const kg = Number(entry.kg)
        if (latest[entry.exercise_id] == null) latest[entry.exercise_id] = kg
        if (kg > (best[entry.exercise_id] ?? 0)) best[entry.exercise_id] = kg
      }
      return { latest, best }
    },
    enabled: Boolean(clientId && ids.length),
  })
}

/**
 * Mutation hook to mark a session as completed, with the effort (1 to 10)
 * and a comment for the trainer, both optional.
 */
export function useCompleteWorkoutSession(sessionId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ esfuerzo, comentario }: { esfuerzo?: number; comentario?: string } = {}): Promise<void> => {
      const { error } = await supabase.rpc('complete_workout_session', {
        p_session_id: sessionId,
        p_esfuerzo: esfuerzo,
        p_comentario: comentario?.trim() || undefined,
      })

      if (error) {
        throw error
      }
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.lists() }),
      ]),
  })
}

export type AssignedRoutineRow = {
  id: string
  client_id: string
  routine_id: string
  assigned_at: string
  routines: (RoutineRow & { routine_blocks: { dia: number | null; routine_block_exercises: { count: number }[] }[] }) | null
}

export function countRoutineExercises(routine: NonNullable<AssignedRoutineRow['routines']>): number {
  return (routine.routine_blocks ?? []).reduce((total, block) => total + (block.routine_block_exercises?.[0]?.count ?? 0), 0)
}

/**
 * Hook to fetch routines assigned to a client (for the alumno dashboard).
 * Joins client_routines with routines table to get full routine details.
 */
export function useClientAssignedRoutines(clientId: string) {
  return useQuery({
    queryKey: clientRoutineKeys.withDays(clientId),
    queryFn: async (): Promise<AssignedRoutineRow[]> => {
      const { data, error } = await supabase
        .from('client_routines')
        .select('*, routines(*, routine_blocks(dia, routine_block_exercises(count)))')
        .eq('client_id', clientId)
        .order('assigned_at', { ascending: false })

      if (error) {
        throw error
      }

      return (data as unknown as AssignedRoutineRow[]) ?? []
    },
    enabled: Boolean(clientId),
  })
}
