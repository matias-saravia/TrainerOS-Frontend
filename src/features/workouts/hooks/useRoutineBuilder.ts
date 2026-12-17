import { useState, useCallback } from 'react'
import type { Tables } from '../../../lib/supabase'
import {
  type Block,
  type BlockExercise,
  type BlockType,
  makeId,
  makeBlockLabel,
} from '../api/workouts.api'

/** The weekday being edited (0 = Monday), or null for a routine without days. */
export type BuilderDay = number | null

interface UseRoutineBuilderReturn {
  routineName: string
  setRoutineName: (name: string) => void
  /** Blocks of the day being edited */
  blocks: Block[]
  /** Every block of the routine, all days */
  allBlocks: Block[]
  day: BuilderDay
  setDay: (day: BuilderDay) => void
  /** Weekdays that have at least one block */
  daysWithBlocks: number[]
  addBlock: (exercise: Tables<'exercises'>, type?: BlockType) => void
  addExerciseToBlock: (blockId: string, exercise: Tables<'exercises'>) => void
  loadBlocks: (blocks: Block[]) => void
  removeBlock: (blockId: string) => void
  removeExerciseFromBlock: (blockId: string, exerciseId: string) => void
  updateSetsReps: (blockId: string, exerciseId: string, sets: number, reps: string) => void
  /** Updates an exercise across all blocks after the trainer edits or customizes it */
  replaceExercise: (previousId: string, updated: Tables<'exercises'>) => void
  /** Moves a block within the day being edited */
  moveBlock: (fromIndex: number, toIndex: number) => void
  /** Exercises and minutes of the day being edited */
  totalExercises: number
  estimatedMinutes: number
  /** Exercises of the whole routine */
  routineExercises: number
}

const sameDay = (block: Block, day: BuilderDay) => (block.dia ?? null) === day

/** Letters restart on each day: Monday has A, B; Wednesday has A, B again. */
function relabel(blocks: Block[]): Block[] {
  const counts = new Map<BuilderDay, number>()
  return blocks.map(b => {
    const key = b.dia ?? null
    const index = counts.get(key) ?? 0
    counts.set(key, index + 1)
    return { ...b, label: makeBlockLabel(index) }
  })
}

const minutesFor = (blocks: Block[]) => {
  const exercises = blocks.reduce((sum, b) => sum + b.exercises.length, 0)
  return exercises * 4 + blocks.length * 2
}

export function useRoutineBuilder(initialName = '', initialDay: BuilderDay = null): UseRoutineBuilderReturn {
  const [routineName, setRoutineName] = useState(initialName)
  const [allBlocks, setAllBlocks] = useState<Block[]>([])
  const [day, setDay] = useState<BuilderDay>(initialDay)

  const makeBlockExercise = (exercise: Tables<'exercises'>): BlockExercise => ({
    id: makeId(),
    exercise,
    sets: 3,
    reps: '10',
    tempo: '',
    notes: '',
  })

  // Replace the canvas with a routine being edited
  const loadBlocks = useCallback((loaded: Block[]) => setAllBlocks(relabel(loaded)), [])

  // Add a new block with one exercise, on the day being edited
  const addBlock = useCallback((exercise: Tables<'exercises'>, type: BlockType = 'single') => {
    setAllBlocks(prev =>
      relabel([...prev, { id: makeId(), label: '', type, dia: day, exercises: [makeBlockExercise(exercise)] }]),
    )
  }, [day])

  // Add exercise to existing block (turns it into a superset)
  const addExerciseToBlock = useCallback((blockId: string, exercise: Tables<'exercises'>) => {
    setAllBlocks(prev =>
      prev.map(b => (b.id === blockId ? { ...b, type: 'superset', exercises: [...b.exercises, makeBlockExercise(exercise)] } : b)),
    )
  }, [])

  const removeBlock = useCallback((blockId: string) => {
    setAllBlocks(prev => relabel(prev.filter(b => b.id !== blockId)))
  }, [])

  // Remove exercise from block; if it was the last one, the block goes too
  const removeExerciseFromBlock = useCallback((blockId: string, exerciseId: string) => {
    setAllBlocks(prev =>
      relabel(
        prev.flatMap(b => {
          if (b.id !== blockId) return [b]
          const remaining = b.exercises.filter(e => e.id !== exerciseId)
          if (remaining.length === 0) return []
          return [{ ...b, type: remaining.length === 1 ? 'single' : b.type, exercises: remaining }]
        }),
      ),
    )
  }, [])

  const updateSetsReps = useCallback((blockId: string, exerciseId: string, sets: number, reps: string) => {
    setAllBlocks(prev =>
      prev.map(b =>
        b.id === blockId ? { ...b, exercises: b.exercises.map(e => (e.id === exerciseId ? { ...e, sets, reps } : e)) } : b,
      ),
    )
  }, [])

  const replaceExercise = useCallback((previousId: string, updated: Tables<'exercises'>) => {
    setAllBlocks(prev =>
      prev.map(b => ({
        ...b,
        exercises: b.exercises.map(e =>
          e.exercise.id === previousId || e.exercise.id === updated.id
            ? { ...e, exercise: updated }
            : e,
        ),
      })),
    )
  }, [])

  // Reorder within the day: the indexes are positions in that day's list
  const moveBlock = useCallback((fromIndex: number, toIndex: number) => {
    setAllBlocks(prev => {
      const positions = prev.flatMap((b, i) => (sameDay(b, day) ? [i] : []))
      const from = positions[fromIndex]
      const to = positions[toIndex]
      if (from == null || to == null) return prev
      const arr = [...prev]
      ;[arr[from], arr[to]] = [arr[to], arr[from]]
      return relabel(arr)
    })
  }, [day])

  const blocks = allBlocks.filter(b => sameDay(b, day))
  const daysWithBlocks = [...new Set(allBlocks.flatMap(b => (b.dia == null ? [] : [b.dia])))].sort((a, b) => a - b)

  return {
    routineName,
    setRoutineName,
    blocks,
    allBlocks,
    day,
    setDay,
    daysWithBlocks,
    addBlock,
    addExerciseToBlock,
    loadBlocks,
    removeBlock,
    removeExerciseFromBlock,
    updateSetsReps,
    replaceExercise,
    moveBlock,
    totalExercises: blocks.reduce((sum, b) => sum + b.exercises.length, 0),
    estimatedMinutes: minutesFor(blocks),
    routineExercises: allBlocks.reduce((sum, b) => sum + b.exercises.length, 0),
  }
}
