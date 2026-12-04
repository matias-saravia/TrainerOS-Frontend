-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — 00019: more muscle groups for the exercise library
-- Run this alone, before 00020: Postgres can't use a new enum value in the
-- same transaction that adds it. Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════

ALTER TYPE public.muscle_group ADD VALUE IF NOT EXISTS 'Pantorrillas';
ALTER TYPE public.muscle_group ADD VALUE IF NOT EXISTS 'Antebrazos';
ALTER TYPE public.muscle_group ADD VALUE IF NOT EXISTS 'Cuerpo completo';
ALTER TYPE public.muscle_group ADD VALUE IF NOT EXISTS 'Cardio';
ALTER TYPE public.muscle_group ADD VALUE IF NOT EXISTS 'Movilidad';
