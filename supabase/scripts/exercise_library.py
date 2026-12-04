"""
TrainerOS: the library of general exercises, shared by every trainer.

Builds supabase/migrations/00020_exercise_library.sql. Each family is one
movement with its cues; its variants (equipment, grip, angle) become separate
exercises, each with the family's cues plus one for that variant.

Run from TrainerOS-Frontend:  python supabase/scripts/exercise_library.py
"""
from pathlib import Path

PRI, INT, AVA = 'Principiante', 'Intermedio', 'Avanzado'

# ── Variants: the suffix added to the name, and the cue it adds ──────────────
EQ = {
    'barra': ('con barra', 'Con barra, agarrala de forma pareja y mantené las muñecas firmes, en línea con los antebrazos.'),
    'mancuernas': ('con mancuernas', 'Con mancuernas, cuidá que los dos lados suban y bajen parejos.'),
    'mancuerna': ('con mancuerna', 'Sostené la mancuerna firme y cerca de la línea del movimiento.'),
    'unilateral': ('a una mano', 'Al trabajar un lado por vez, evitá que el torso rote o se incline para compensar.'),
    'alterno': ('alterno con mancuernas', 'Alterná los lados sin apurarte: terminá una repetición antes de empezar la otra.'),
    'maquina': ('en máquina', 'Ajustá el asiento y los apoyos para que el eje de la máquina quede alineado con la articulación que trabaja.'),
    'smith': ('en máquina Smith', 'En la Smith la barra sigue un riel: ubicá los pies para que el recorrido te quede natural.'),
    'polea': ('en polea', 'En polea mantené la tensión del cable todo el recorrido, sin dejar que las placas toquen abajo.'),
    'polea_baja': ('en polea baja', 'En polea baja, alejate lo suficiente para que el cable tire desde el inicio del movimiento.'),
    'polea_alta': ('en polea alta', 'En polea alta, alejate lo suficiente para que el cable tire desde el inicio del movimiento.'),
    'banda': ('con banda elástica', 'La banda es más dura al final del recorrido: controlá sobre todo la vuelta.'),
    'kettlebell': ('con kettlebell', 'La kettlebell tiene el peso desplazado del agarre: sostenela firme y cerca del cuerpo.'),
    'trx': ('en TRX', 'En TRX, cuanto más inclinado el cuerpo, más difícil: regulá la carga moviendo los pies.'),
    'landmine': ('con landmine', 'En landmine la barra describe un arco: acompañalo sin forzar la trayectoria.'),
    'disco': ('con disco', 'Agarrá el disco por los bordes, con los dedos firmes, para que no gire.'),
    'balon': ('con balón medicinal', 'Usá un balón medicinal que puedas controlar en toda la repetición.'),
    'ez': ('con barra Z', 'La barra Z deja las muñecas en una posición más cómoda: agarrala por las curvas.'),
    'sandbag': ('con bolsa de arena', 'La bolsa se mueve mientras la cargás: apretala contra el cuerpo y bracea el abdomen.'),
    'inclinado': ('en banco inclinado', 'Con el banco inclinado entre 30 y 45 grados, el trabajo se corre hacia la parte alta.'),
    'declinado': ('en banco declinado', 'En declinado trabá bien los pies en el soporte antes de tomar el peso.'),
    'sentado': ('sentado', 'Sentado, apoyá bien la espalda y no despegues los glúteos del asiento.'),
    'de_pie': ('de pie', 'De pie, apretá glúteos y abdomen para no arquear la zona lumbar.'),
    'prono': ('con agarre prono', 'Con agarre prono, las palmas miran hacia abajo o hacia atrás.'),
    'supino': ('con agarre supino', 'Con agarre supino, las palmas miran hacia vos: se suma más trabajo de bíceps.'),
    'neutro': ('con agarre neutro', 'Con agarre neutro, las palmas se miran entre sí: suele ser más cómodo para los hombros.'),
    'cerrado': ('con agarre cerrado', 'Con agarre cerrado, las manos van más juntas que el ancho de hombros.'),
    'abierto': ('con agarre abierto', 'Con agarre abierto, las manos van más separadas que el ancho de hombros.'),
    'pausa': ('con pausa', 'Hacé una pausa de 1 a 2 segundos en la posición más difícil, sin perder la tensión.'),
    'excentrica': ('con excéntrica lenta', 'Bajá en 3 a 5 segundos y subí a velocidad normal.'),
    'isometrico': ('isométrico', 'Sostené la posición el tiempo indicado, respirando sin soltar la tensión.'),
    'deficit': ('con déficit', 'Con déficit, el recorrido es más largo: bajá solo hasta donde mantengas la técnica.'),
    'banco': ('en banco', 'Apoyá bien el cuerpo en el banco antes de empezar.'),
    'pelota': ('en pelota suiza', 'Sobre la pelota suiza, el equilibrio suma trabajo de core: empezá con poco peso.'),
    'saltando': ('con salto', 'Aterrizá suave, con las rodillas apenas flexionadas y alineadas con los pies.'),
    'rodillas': ('con rodillas apoyadas', 'Con las rodillas apoyadas la carga es menor: mantené una línea recta de rodillas a cabeza.'),
}

# Difficulty of a variant relative to its family: machines make it easier
EASIER = {'maquina', 'smith', 'rodillas', 'banda'}
HARDER = {'pausa', 'excentrica', 'deficit', 'pelota', 'saltando', 'unilateral'}
LEVELS = [PRI, INT, AVA]


def shift(level, key):
    i = LEVELS.index(level)
    if key in EASIER:
        i = max(0, i - 1)
    if key in HARDER:
        i = min(2, i + 1)
    return LEVELS[i]


# ── Families ─────────────────────────────────────────────────────────────────
# (name, group, secondary groups, difficulty, cues, variants, series, seconds)
# A variant '' is the movement itself, named only by the family.
F = []


def fam(name, group, sec, diff, cues, variants, series=3, secs=40):
    F.append((name, group, sec, diff, cues, variants, series, secs))


# Pecho
fam('Press de banca', 'Pecho', ['Tríceps', 'Hombros'], INT,
    ['Retraé los omóplatos y mantenelos así durante toda la serie.', 'Bajá con control hasta rozar el pecho, con los codos a unos 45 grados del torso.', 'Empujá con los pies firmes en el piso, sin despegar los glúteos del banco.'],
    ['barra', 'mancuernas', 'maquina', 'smith', 'pausa', 'excentrica', 'abierto', 'neutro', 'unilateral', 'kettlebell', 'banda'], 4, 45)
fam('Press de banca inclinado', 'Pecho', ['Hombros', 'Tríceps'], INT,
    ['Regulá el banco entre 30 y 45 grados.', 'Bajá hacia la parte alta del pecho, con los codos por debajo de la línea de los hombros.', 'Empujá hacia arriba sin despegar los omóplatos del banco.'],
    ['barra', 'mancuernas', 'maquina', 'smith', 'pausa', 'neutro', 'unilateral', 'kettlebell'], 4, 45)
fam('Press de banca declinado', 'Pecho', ['Tríceps'], INT,
    ['Trabá los pies en el soporte antes de tomar el peso.', 'Bajá hacia la parte baja del pecho con control.', 'Empujá sin rebotar en el pecho.'],
    ['barra', 'mancuernas', 'maquina', 'smith'], 4, 45)
fam('Press de pecho', 'Pecho', ['Tríceps', 'Hombros'], PRI,
    ['Ajustá el asiento para que las manijas queden a la altura del medio del pecho.', 'Empujá hasta casi estirar los codos, sin trabarlos.', 'Volvé despacio hasta sentir el estiramiento del pecho.'],
    ['maquina', 'polea', 'banda', 'sentado', 'unilateral', 'inclinado', 'declinado'], 3, 40)
fam('Press de piso', 'Pecho', ['Tríceps'], INT,
    ['Acostado en el piso, apoyá los codos en cada repetición sin rebotar.', 'Mantené los codos a unos 45 grados del torso.', 'Empujá hasta estirar los brazos.'],
    ['barra', 'mancuernas', 'kettlebell', 'unilateral', 'pausa'], 4, 40)
fam('Press Svend', 'Pecho', ['Hombros'], PRI,
    ['Apretá uno o dos discos entre las palmas a la altura del pecho.', 'Extendé los brazos hacia adelante sin dejar de apretar.', 'Volvé al pecho con control.'],
    ['', 'inclinado'], 3, 30)
fam('Aperturas', 'Pecho', ['Hombros'], PRI,
    ['Mantené los codos apenas flexionados y fijos durante todo el movimiento.', 'Abrí los brazos hasta sentir el estiramiento del pecho, sin pasar la línea de los hombros.', 'Cerrá como si abrazaras un árbol.'],
    ['mancuernas', 'maquina', 'polea', 'polea_alta', 'polea_baja', 'banda', 'inclinado', 'declinado', 'unilateral', 'pelota'], 3, 35)
fam('Cruce de poleas', 'Pecho', ['Hombros'], PRI,
    ['Parate en el centro con un pie adelante para tener estabilidad.', 'Juntá las manos frente al cuerpo con los codos apenas flexionados.', 'Sostené un segundo la contracción antes de volver.'],
    ['', 'polea_alta', 'polea_baja', 'unilateral', 'pausa'], 3, 35)
fam('Pullover', 'Pecho', ['Espalda', 'Tríceps'], INT,
    ['Acostado, sostené el peso sobre el pecho con los brazos casi estirados.', 'Llevá el peso hacia atrás de la cabeza hasta sentir el estiramiento.', 'Volvé por el mismo arco, sin flexionar más los codos.'],
    ['mancuerna', 'barra', 'polea', 'ez', 'kettlebell', 'balon'], 3, 40)
fam('Flexiones de brazos', 'Pecho', ['Tríceps', 'Core'], PRI,
    ['Manos un poco más abiertas que los hombros y cuerpo en línea recta de talones a cabeza.', 'Bajá hasta que el pecho quede cerca del piso, con los codos a unos 45 grados.', 'Empujá el piso sin dejar caer la cadera.'],
    ['', 'rodillas', 'inclinado', 'declinado', 'cerrado', 'abierto', 'pausa', 'excentrica', 'saltando', 'trx', 'banda', 'deficit'], 3, 35)
fam('Flexiones diamante', 'Tríceps', ['Pecho'], INT,
    ['Juntá las manos bajo el pecho formando un rombo con pulgares e índices.', 'Bajá con los codos pegados al cuerpo.', 'Empujá hasta estirar los brazos sin dejar caer la cadera.'],
    ['', 'rodillas', 'inclinado', 'declinado'], 3, 35)
fam('Flexiones con manos en discos', 'Pecho', ['Tríceps'], INT,
    ['Apoyá cada mano sobre un disco o una superficie elevada para bajar más profundo.', 'Mantené el cuerpo en línea recta.', 'Bajá hasta sentir el estiramiento del pecho y empujá.'],
    ['', 'pausa'], 3, 35)
fam('Fondos en paralelas para pecho', 'Pecho', ['Tríceps', 'Hombros'], INT,
    ['Inclinate un poco hacia adelante para cargar más el pecho.', 'Bajá hasta que los hombros queden a la altura de los codos, sin pasarte si molesta.', 'Empujá hasta estirar los brazos.'],
    ['', 'maquina', 'banda', 'excentrica', 'pausa'], 3, 40)
fam('Press landmine', 'Pecho', ['Hombros', 'Tríceps'], INT,
    ['Sostené la punta de la barra a la altura del pecho.', 'Empujá hacia arriba y adelante siguiendo el arco de la barra.', 'Bajá con control hasta el pecho.'],
    ['', 'unilateral', 'de_pie', 'sentado'], 3, 40)
fam('Press de pecho squeeze', 'Pecho', ['Tríceps'], PRI,
    ['Juntá las mancuernas y apretalas entre sí durante todo el recorrido.', 'Bajá hasta el pecho sin separarlas.', 'Empujá apretando el pecho.'],
    ['', 'inclinado'], 3, 35)

# Espalda
fam('Dominadas', 'Espalda', ['Bíceps', 'Core'], AVA,
    ['Colgate con los brazos estirados y los hombros activos, lejos de las orejas.', 'Tirá llevando los codos hacia abajo hasta pasar el mentón por la barra.', 'Bajá con control hasta estirar los brazos.'],
    ['', 'prono', 'supino', 'neutro', 'abierto', 'cerrado', 'banda', 'maquina', 'excentrica', 'pausa'], 4, 45)
fam('Dominadas lastradas', 'Espalda', ['Bíceps'], AVA,
    ['Colgá el peso de un cinturón o sostené una mancuerna entre los pies.', 'Tirá hasta pasar el mentón por la barra sin balancearte.', 'Bajá completo en cada repetición.'],
    ['', 'supino', 'neutro'], 4, 45)
fam('Jalón al pecho', 'Espalda', ['Bíceps'], PRI,
    ['Trabá los muslos bajo el soporte y sacá un poco el pecho.', 'Tirá la barra hacia la parte alta del pecho llevando los codos hacia abajo.', 'Volvé despacio hasta estirar los brazos.'],
    ['prono', 'supino', 'neutro', 'abierto', 'cerrado', 'unilateral', 'banda', 'pausa', 'maquina'], 3, 40)
fam('Jalón con brazos rectos', 'Espalda', ['Tríceps'], PRI,
    ['De pie frente a la polea alta, inclinate un poco hacia adelante.', 'Con los brazos casi rectos, llevá la barra o la cuerda hasta los muslos.', 'Volvé despacio sin flexionar los codos.'],
    ['', 'unilateral', 'banda'], 3, 35)
fam('Remo', 'Espalda', ['Bíceps', 'Hombros'], INT,
    ['Inclinate con la espalda recta y las rodillas apenas flexionadas.', 'Llevá el peso hacia el ombligo, juntando los omóplatos.', 'Bajá con control sin perder la posición de la espalda.'],
    ['barra', 'mancuernas', 'supino', 'prono', 'neutro', 'kettlebell', 'landmine', 'smith', 'banda', 'pausa'], 4, 45)
fam('Remo a una mano', 'Espalda', ['Bíceps'], PRI,
    ['Apoyá una mano y una rodilla en el banco, con la espalda paralela al piso.', 'Llevá la mancuerna hacia la cadera, con el codo pegado al cuerpo.', 'Bajá hasta estirar el brazo sin rotar el torso.'],
    ['', 'kettlebell', 'polea', 'banda', 'pausa'], 3, 40)
fam('Remo sentado', 'Espalda', ['Bíceps'], PRI,
    ['Sentado, con el pecho alto, apoyá los pies y flexioná un poco las rodillas.', 'Tirá hacia el abdomen juntando los omóplatos, sin echar el torso atrás.', 'Volvé estirando los brazos y dejando que los omóplatos se separen.'],
    ['polea', 'neutro', 'abierto', 'unilateral', 'maquina', 'banda', 'pausa'], 3, 40)
fam('Remo con apoyo en el pecho', 'Espalda', ['Bíceps', 'Hombros'], PRI,
    ['Apoyá el pecho en el banco inclinado o en el respaldo de la máquina.', 'Tirá llevando los codos hacia atrás y juntando los omóplatos.', 'Bajá sin despegar el pecho del apoyo.'],
    ['mancuernas', 'maquina', 'barra', 'neutro', 'abierto'], 3, 40)
fam('Remo Pendlay', 'Espalda', ['Bíceps'], AVA,
    ['Con el torso paralelo al piso, apoyá la barra en el piso en cada repetición.', 'Tirá con fuerza hasta la parte baja del pecho.', 'Volvé a apoyar la barra sin rebotar.'],
    ['', 'pausa'], 4, 45)
fam('Remo Meadows', 'Espalda', ['Bíceps'], INT,
    ['Parado de costado a la landmine, agarrá la punta de la barra con una mano.', 'Tirá llevando el codo hacia arriba y atrás.', 'Bajá hasta estirar el brazo sin rotar la cadera.'],
    [''], 3, 40)
fam('Remo invertido', 'Espalda', ['Bíceps', 'Core'], PRI,
    ['Colgado bajo una barra baja, con el cuerpo recto de talones a cabeza.', 'Tirá el pecho hacia la barra juntando los omóplatos.', 'Bajá con control sin dejar caer la cadera.'],
    ['', 'supino', 'trx', 'pausa', 'rodillas'], 3, 35)
fam('Remo T', 'Espalda', ['Bíceps'], INT,
    ['Con la barra entre las piernas y la espalda recta, inclinate hacia adelante.', 'Tirá el peso hacia el pecho llevando los codos atrás.', 'Bajá sin redondear la espalda.'],
    ['', 'neutro', 'maquina'], 4, 45)
fam('Remo alto', 'Hombros', ['Espalda', 'Bíceps'], INT,
    ['Agarrá el peso con las manos un poco más abiertas que los hombros.', 'Subí llevando los codos hacia afuera hasta la altura del pecho.', 'Bajá con control, sin encoger los hombros.'],
    ['barra', 'mancuernas', 'polea', 'kettlebell', 'banda', 'ez'], 3, 35)
fam('Face pull', 'Hombros', ['Espalda'], PRI,
    ['Con la cuerda en polea alta, agarrala con las palmas mirándose.', 'Tirá hacia la cara separando las manos y llevando los codos alto.', 'Volvé despacio sin perder la postura.'],
    ['', 'banda', 'sentado', 'pausa'], 3, 35)
fam('Peso muerto', 'Espalda', ['Glúteos', 'Piernas', 'Core'], AVA,
    ['Pies al ancho de cadera y la barra sobre la mitad del pie.', 'Bracea el abdomen y mantené la espalda neutra al subir.', 'Empujá el piso con las piernas y terminá con la cadera extendida, sin echarte hacia atrás.'],
    ['barra', 'mancuernas', 'kettlebell', 'pausa', 'deficit', 'sandbag'], 4, 60)
fam('Peso muerto sumo', 'Glúteos', ['Piernas', 'Espalda'], AVA,
    ['Pies bien abiertos, puntas hacia afuera, y manos dentro de las piernas.', 'Empujá las rodillas hacia afuera mientras subís.', 'Mantené el pecho alto y la espalda neutra.'],
    ['barra', 'kettlebell', 'mancuerna', 'pausa'], 4, 55)
fam('Peso muerto con barra hexagonal', 'Piernas', ['Glúteos', 'Espalda'], INT,
    ['Parate en el centro de la barra hexagonal y agarrá las manijas.', 'Bajá con la espalda recta, flexionando cadera y rodillas.', 'Subí empujando el piso, con los hombros por encima de las manos.'],
    ['', 'pausa', 'deficit'], 4, 50)
fam('Rack pull', 'Espalda', ['Glúteos'], INT,
    ['Apoyá la barra en los soportes a la altura de las rodillas.', 'Subí extendiendo la cadera, con la espalda neutra.', 'Bajá con control hasta los soportes.'],
    ['', 'pausa'], 4, 45)
fam('Hiperextensiones', 'Espalda', ['Glúteos'], PRI,
    ['Apoyá la cadera en el banco y cruzá los brazos sobre el pecho.', 'Bajá el torso con la espalda recta.', 'Subí hasta que el cuerpo quede en línea, sin pasarte hacia atrás.'],
    ['', 'disco', 'banda', 'unilateral'], 3, 35)
fam('Buenos días', 'Piernas', ['Espalda', 'Glúteos'], INT,
    ['Con el peso sobre la espalda alta, flexioná apenas las rodillas.', 'Llevá la cadera hacia atrás bajando el torso con la espalda recta.', 'Volvé extendiendo la cadera.'],
    ['barra', 'banda', 'smith', 'sentado'], 3, 40)
fam('Encogimientos de hombros', 'Espalda', ['Hombros'], PRI,
    ['Con los brazos estirados, subí los hombros hacia las orejas.', 'Sostené un segundo arriba.', 'Bajá despacio sin rotar los hombros.'],
    ['barra', 'mancuernas', 'smith', 'maquina', 'kettlebell', 'polea', 'pausa'], 3, 30)
fam('Superman', 'Espalda', ['Glúteos'], PRI,
    ['Acostado boca abajo, con brazos y piernas estirados.', 'Despegá a la vez brazos, pecho y piernas del piso.', 'Sostené un momento y bajá despacio.'],
    ['', 'isometrico', 'alterno'], 3, 30)
fam('Pájaro perro', 'Core', ['Espalda', 'Glúteos'], PRI,
    ['En cuatro apoyos, con la espalda neutra.', 'Estirá a la vez el brazo y la pierna opuestos sin rotar la cadera.', 'Volvé al centro con control y cambiá de lado.'],
    ['', 'banda', 'pausa'], 3, 30)
fam('Pullover en máquina', 'Espalda', ['Pecho'], PRI,
    ['Apoyá los codos en las almohadillas y sujetá la barra.', 'Llevá los brazos hacia abajo hasta los muslos.', 'Volvé despacio hasta sentir el estiramiento.'],
    [''], 3, 35)
fam('Remo renegado', 'Core', ['Espalda', 'Pecho'], AVA,
    ['En posición de plancha con las manos en mancuernas o kettlebells.', 'Remá una por vez sin rotar la cadera.', 'Apoyá con control y cambiá de lado.'],
    ['', 'kettlebell'], 3, 40)
fam('Dominadas australianas con agarre abierto', 'Espalda', ['Hombros'], PRI,
    ['Colgate bajo una barra baja con las manos más abiertas que los hombros.', 'Tirá el pecho hacia la barra llevando los codos hacia afuera.', 'Bajá con control.'],
    [''], 3, 35)

# Hombros
fam('Press militar', 'Hombros', ['Tríceps', 'Core'], INT,
    ['Con el peso a la altura de los hombros, apretá glúteos y abdomen.', 'Empujá hacia arriba hasta estirar los brazos, pasando la cabeza adelante al final.', 'Bajá con control hasta los hombros.'],
    ['barra', 'mancuernas', 'smith', 'kettlebell', 'sentado', 'de_pie', 'unilateral', 'pausa', 'banda', 'landmine'], 4, 45)
fam('Press de hombros', 'Hombros', ['Tríceps'], PRI,
    ['Ajustá el asiento para que las manijas queden a la altura de los hombros.', 'Empujá hacia arriba sin trabar los codos.', 'Bajá hasta la altura de las orejas.'],
    ['maquina', 'neutro', 'unilateral', 'polea'], 3, 40)
fam('Press Arnold', 'Hombros', ['Tríceps'], INT,
    ['Empezá con las mancuernas frente a la cara y las palmas hacia vos.', 'Mientras subís, rotá las palmas hacia adelante.', 'Bajá rotando de vuelta a la posición inicial.'],
    ['', 'sentado', 'de_pie', 'unilateral'], 3, 40)
fam('Push press', 'Hombros', ['Piernas', 'Tríceps'], AVA,
    ['Con la barra en los hombros, hacé una flexión corta de rodillas.', 'Extendé las piernas con fuerza y usá ese impulso para empujar la barra arriba.', 'Bajá la barra a los hombros amortiguando con las piernas.'],
    ['barra', 'mancuernas', 'kettlebell'], 4, 45)
fam('Press Z', 'Hombros', ['Core', 'Tríceps'], AVA,
    ['Sentado en el piso con las piernas estiradas y sin apoyo en la espalda.', 'Empujá el peso arriba sin echar el torso atrás.', 'Bajá con control a los hombros.'],
    ['barra', 'mancuernas', 'kettlebell'], 3, 45)
fam('Press Bradford', 'Hombros', ['Tríceps'], AVA,
    ['Con la barra en los hombros, empujá apenas por encima de la cabeza.', 'Pasala por detrás hasta la nuca y volvé adelante.', 'Usá poco peso y un recorrido corto.'],
    [''], 3, 40)
fam('Elevaciones laterales', 'Hombros', [], PRI,
    ['Con los codos apenas flexionados, subí los brazos hacia los costados.', 'Llegá hasta la altura de los hombros, guiando con los codos.', 'Bajá despacio, en 2 o 3 segundos.'],
    ['mancuernas', 'polea', 'maquina', 'banda', 'unilateral', 'sentado', 'pausa', 'kettlebell', 'disco'], 3, 30)
fam('Elevaciones laterales inclinado', 'Hombros', [], INT,
    ['Acostado de costado en un banco inclinado, sostené la mancuerna con el brazo de arriba.', 'Subí el brazo hacia el techo hasta la vertical.', 'Bajá con control.'],
    [''], 3, 30)
fam('Elevaciones frontales', 'Hombros', ['Pecho'], PRI,
    ['De pie, con los brazos al frente y los codos apenas flexionados.', 'Subí hasta la altura de los hombros sin balancear el torso.', 'Bajá despacio.'],
    ['mancuernas', 'barra', 'disco', 'polea', 'banda', 'alterno', 'kettlebell'], 3, 30)
fam('Elevaciones Y', 'Hombros', ['Espalda'], PRI,
    ['Acostado boca abajo en un banco inclinado, con los brazos colgando.', 'Subí los brazos formando una Y con el cuerpo.', 'Bajá despacio.'],
    ['mancuernas', 'polea', 'banda'], 3, 30)
fam('Pájaros', 'Hombros', ['Espalda'], PRI,
    ['Inclinate con la espalda recta y los brazos colgando.', 'Abrí los brazos hacia los costados con los codos apenas flexionados.', 'Juntá los omóplatos arriba y bajá con control.'],
    ['mancuernas', 'polea', 'maquina', 'banda', 'sentado', 'unilateral'], 3, 30)
fam('Aperturas invertidas', 'Hombros', ['Espalda'], PRI,
    ['Agarrá las manijas con los brazos al frente.', 'Abrí los brazos hacia atrás hasta la línea del cuerpo.', 'Volvé despacio sin perder la tensión.'],
    ['maquina', 'polea', 'banda', 'trx'], 3, 30)
fam('Rotación externa de hombro', 'Hombros', [], PRI,
    ['Codo pegado al costado y flexionado a 90 grados.', 'Rotá el antebrazo hacia afuera sin despegar el codo.', 'Volvé despacio.'],
    ['polea', 'banda', 'mancuerna'], 3, 25)
fam('Rotación interna de hombro', 'Hombros', [], PRI,
    ['Codo pegado al costado y flexionado a 90 grados.', 'Rotá el antebrazo hacia adentro sin despegar el codo.', 'Volvé despacio.'],
    ['polea', 'banda'], 3, 25)
fam('Paso de banda por encima de la cabeza', 'Hombros', ['Espalda'], PRI,
    ['Agarrá la banda o un palo con las manos bien abiertas.', 'Pasalo por encima de la cabeza hasta atrás, con los brazos estirados.', 'Volvé despacio adelante.'],
    ['', 'disco'], 2, 30)
fam('Cuban press', 'Hombros', [], INT,
    ['Hacé un remo alto hasta que los codos queden a la altura de los hombros.', 'Rotá los antebrazos hacia arriba.', 'Empujá por encima de la cabeza y deshacé el recorrido.'],
    ['mancuernas', 'barra'], 3, 35)
fam('Paseo con peso sobre la cabeza', 'Hombros', ['Core'], INT,
    ['Sostené el peso con el brazo estirado por encima de la cabeza.', 'Caminá con pasos cortos sin arquear la espalda.', 'Mantené el bíceps cerca de la oreja.'],
    ['mancuerna', 'kettlebell', 'barra', 'disco'], 3, 40)
fam('Flexiones pica', 'Hombros', ['Tríceps'], INT,
    ['En V invertida, con la cadera alta y las manos al ancho de hombros.', 'Bajá la cabeza hacia el piso, entre las manos.', 'Empujá hasta estirar los brazos.'],
    ['', 'declinado'], 3, 35)
fam('Flexiones en vertical contra la pared', 'Hombros', ['Tríceps', 'Core'], AVA,
    ['Hacé la vertical con los pies apoyados en la pared.', 'Bajá con control hasta que la cabeza toque una colchoneta.', 'Empujá hasta estirar los brazos.'],
    ['', 'excentrica'], 3, 40)
fam('Vertical contra la pared', 'Hombros', ['Core'], AVA,
    ['Subí a la vertical con los pies apoyados en la pared.', 'Empujá el piso con los brazos estirados.', 'Mantené el abdomen apretado y respirá.'],
    [''], 3, 40)

# Bíceps
fam('Curl de bíceps', 'Bíceps', ['Antebrazos'], PRI,
    ['Codos pegados al torso durante todo el movimiento.', 'Subí sin balancear el cuerpo.', 'Bajá despacio, en unos 3 segundos.'],
    ['barra', 'mancuernas', 'ez', 'polea', 'banda', 'kettlebell', 'alterno', 'unilateral', 'maquina', 'sentado', 'pausa', 'excentrica', 'cerrado', 'abierto'], 3, 30)
fam('Curl martillo', 'Bíceps', ['Antebrazos'], PRI,
    ['Agarrá con las palmas mirándose.', 'Subí sin mover los codos de su lugar.', 'Bajá despacio.'],
    ['mancuernas', 'polea', 'alterno', 'sentado', 'banda', 'unilateral'], 3, 30)
fam('Curl martillo cruzado', 'Bíceps', ['Antebrazos'], PRI,
    ['Con agarre neutro, subí la mancuerna cruzando hacia el hombro opuesto.', 'Mantené el codo cerca del cuerpo.', 'Bajá despacio y cambiá de lado.'],
    [''], 3, 30)
fam('Curl predicador', 'Bíceps', [], PRI,
    ['Apoyá la parte de atrás de los brazos en el banco Scott.', 'Subí sin despegar los brazos del apoyo.', 'Bajá hasta casi estirar los codos, con control.'],
    ['barra', 'ez', 'mancuerna', 'maquina', 'polea', 'unilateral'], 3, 30)
fam('Curl inclinado', 'Bíceps', [], INT,
    ['Sentado en un banco inclinado a unos 45 grados, dejá los brazos colgando.', 'Subí sin adelantar los codos.', 'Bajá hasta estirar los brazos.'],
    ['mancuernas', 'alterno', 'polea'], 3, 30)
fam('Curl de concentración', 'Bíceps', [], PRI,
    ['Sentado, apoyá el codo en la parte interna del muslo.', 'Subí la mancuerna hacia el hombro.', 'Bajá despacio hasta estirar el brazo.'],
    ['', 'polea'], 3, 30)
fam('Curl araña', 'Bíceps', [], INT,
    ['Boca abajo en un banco inclinado, con los brazos colgando.', 'Subí sin mover los codos.', 'Apretá arriba y bajá despacio.'],
    ['barra', 'mancuernas', 'ez'], 3, 30)
fam('Curl Bayesian', 'Bíceps', [], INT,
    ['De espaldas a la polea baja, con el brazo estirado hacia atrás.', 'Subí la mano hacia el hombro sin adelantar el codo.', 'Volvé despacio hasta sentir el estiramiento.'],
    ['', 'unilateral'], 3, 30)
fam('Curl Zottman', 'Bíceps', ['Antebrazos'], INT,
    ['Subí con las palmas hacia arriba.', 'Arriba, girá las palmas hacia abajo.', 'Bajá despacio con agarre prono y volvé a girar abajo.'],
    [''], 3, 30)
fam('Curl de bíceps en polea alta', 'Bíceps', [], INT,
    ['Con los brazos abiertos a la altura de los hombros, agarrá las dos manijas.', 'Llevá las manos hacia la cabeza flexionando los codos.', 'Volvé despacio.'],
    ['', 'unilateral'], 3, 30)
fam('Curl drag', 'Bíceps', [], INT,
    ['Subí la barra rozando el cuerpo y llevando los codos hacia atrás.', 'Apretá arriba.', 'Bajá por el mismo camino.'],
    ['barra', 'mancuernas'], 3, 30)
fam('Curl 21', 'Bíceps', [], INT,
    ['Hacé 7 repeticiones de la mitad de abajo del recorrido.', 'Seguí con 7 de la mitad de arriba.', 'Terminá con 7 completas, sin descansar.'],
    ['barra', 'ez', 'mancuernas'], 3, 45)
fam('Dominadas supinas con agarre cerrado', 'Bíceps', ['Espalda'], AVA,
    ['Colgate con las palmas hacia vos y las manos juntas.', 'Tirá hasta pasar el mentón por la barra.', 'Bajá con control.'],
    ['', 'excentrica'], 3, 40)
fam('Curl isométrico', 'Bíceps', [], PRI,
    ['Sostené el peso con los codos a 90 grados.', 'Mantené la posición sin mover los hombros.', 'Respirá durante todo el tiempo indicado.'],
    ['mancuernas', 'barra', 'banda'], 3, 30)

# Tríceps
fam('Extensión de tríceps', 'Tríceps', [], PRI,
    ['Codos fijos cerca del cuerpo.', 'Extendé completamente los brazos sin mover los hombros.', 'Volvé con control sin dejar caer el peso.'],
    ['polea', 'banda', 'unilateral', 'maquina', 'neutro', 'supino', 'prono'], 3, 30)
fam('Extensión de tríceps con cuerda', 'Tríceps', [], PRI,
    ['Agarrá la cuerda con las palmas mirándose.', 'Extendé los brazos separando las puntas de la cuerda al final.', 'Volvé despacio.'],
    ['', 'polea_alta', 'polea_baja', 'pausa'], 3, 30)
fam('Extensión de tríceps sobre la cabeza', 'Tríceps', [], PRI,
    ['Con el peso por encima de la cabeza, apuntá los codos hacia adelante.', 'Bajá el peso por detrás de la cabeza.', 'Extendé los brazos sin abrir los codos.'],
    ['mancuerna', 'mancuernas', 'polea', 'ez', 'banda', 'unilateral', 'sentado', 'kettlebell'], 3, 30)
fam('Press francés', 'Tríceps', [], INT,
    ['Acostado, sostené el peso con los brazos verticales.', 'Flexioná solo los codos bajando hacia la frente.', 'Extendé sin mover los brazos.'],
    ['barra', 'ez', 'mancuernas', 'polea', 'declinado', 'inclinado', 'unilateral'], 3, 35)
fam('Patada de tríceps', 'Tríceps', [], PRI,
    ['Inclinado, con el brazo pegado al costado y el codo a 90 grados.', 'Extendé el antebrazo hacia atrás.', 'Volvé despacio sin mover el codo.'],
    ['mancuerna', 'polea', 'banda', 'kettlebell'], 3, 30)
fam('Fondos en paralelas', 'Tríceps', ['Pecho', 'Hombros'], INT,
    ['Con el torso vertical, bajá flexionando los codos hacia atrás.', 'Bajá hasta unos 90 grados de codo.', 'Empujá hasta estirar los brazos.'],
    ['', 'banda', 'maquina', 'excentrica', 'pausa'], 3, 40)
fam('Fondos lastrados', 'Tríceps', ['Pecho'], AVA,
    ['Colgá el peso de un cinturón.', 'Bajá con el torso vertical hasta unos 90 grados de codo.', 'Empujá sin balancearte.'],
    [''], 4, 45)
fam('Fondos en banco', 'Tríceps', ['Hombros'], PRI,
    ['Manos en el borde del banco, detrás de la cadera.', 'Bajá flexionando los codos hacia atrás, sin pasar los 90 grados.', 'Empujá hasta estirar los brazos.'],
    ['', 'rodillas', 'disco'], 3, 30)
fam('Press de banca con agarre cerrado', 'Tríceps', ['Pecho'], INT,
    ['Manos al ancho de hombros o un poco menos.', 'Bajá con los codos cerca del cuerpo.', 'Empujá extendiendo los codos.'],
    ['', 'smith', 'pausa'], 4, 40)
fam('Press JM', 'Tríceps', ['Pecho'], AVA,
    ['Agarre cerrado, bajá la barra hacia el mentón flexionando los codos.', 'Los codos bajan hacia adelante, no hacia los costados.', 'Empujá extendiendo los codos.'],
    ['', 'smith'], 3, 40)
fam('Press Tate', 'Tríceps', [], INT,
    ['Acostado, con las mancuernas arriba y las palmas hacia los pies.', 'Bajá las mancuernas hacia el pecho abriendo los codos.', 'Extendé hasta volver arriba.'],
    [''], 3, 35)
fam('Extensión de tríceps en rodillo', 'Tríceps', ['Core'], AVA,
    ['De rodillas, con los antebrazos sobre el rodillo o una barra apoyada.', 'Llevá los codos hacia adelante bajando el cuerpo.', 'Empujá con los tríceps para volver.'],
    [''], 3, 35)
fam('Flexiones de tríceps en la pared', 'Tríceps', ['Pecho'], PRI,
    ['Parado frente a la pared, con los antebrazos apoyados.', 'Empujá extendiendo los codos.', 'Volvé despacio.'],
    [''], 3, 25)

# Piernas
fam('Sentadilla', 'Piernas', ['Glúteos', 'Core'], INT,
    ['Pies al ancho de hombros, puntas apenas hacia afuera.', 'Bajá llevando la cadera atrás y abajo, con las rodillas en línea con los pies.', 'Subí empujando el piso con todo el pie, con el pecho alto.'],
    ['barra', 'mancuernas', 'kettlebell', 'smith', 'pausa', 'excentrica', 'banda', 'sandbag', 'landmine', 'balon'], 4, 50)
fam('Sentadilla con peso corporal', 'Piernas', ['Glúteos'], PRI,
    ['Pies al ancho de hombros y brazos al frente para equilibrarte.', 'Bajá hasta donde mantengas la espalda recta.', 'Subí empujando el piso.'],
    ['', 'pausa', 'trx'], 3, 35)
fam('Sentadilla frontal', 'Piernas', ['Core', 'Glúteos'], AVA,
    ['Barra apoyada en los hombros, con los codos altos.', 'Bajá con el torso lo más vertical posible.', 'Subí empujando con los codos arriba.'],
    ['barra', 'kettlebell', 'mancuernas', 'smith', 'pausa'], 4, 50)
fam('Sentadilla goblet', 'Piernas', ['Glúteos', 'Core'], PRI,
    ['Sostené el peso contra el pecho, con los codos hacia abajo.', 'Bajá con los codos por dentro de las rodillas.', 'Subí con el pecho alto.'],
    ['mancuerna', 'kettlebell', 'pausa', 'excentrica', 'disco'], 3, 40)
fam('Sentadilla búlgara', 'Piernas', ['Glúteos'], INT,
    ['Pie de atrás apoyado en un banco.', 'Bajá en vertical hasta que la rodilla de atrás quede cerca del piso.', 'Subí empujando con el pie de adelante.'],
    ['', 'mancuernas', 'barra', 'kettlebell', 'smith', 'pausa', 'saltando', 'landmine'], 3, 45)
fam('Sentadilla hack', 'Piernas', ['Glúteos'], INT,
    ['Espalda bien apoyada en el respaldo de la máquina.', 'Bajá hasta donde la espalda no se despegue.', 'Subí empujando con todo el pie.'],
    ['', 'pausa', 'barra'], 4, 45)
fam('Sentadilla sumo', 'Glúteos', ['Piernas'], PRI,
    ['Pies bien abiertos y puntas hacia afuera.', 'Bajá empujando las rodillas hacia afuera.', 'Subí apretando los glúteos.'],
    ['', 'mancuerna', 'kettlebell', 'barra', 'pausa'], 3, 40)
fam('Sentadilla Zercher', 'Piernas', ['Core', 'Espalda'], AVA,
    ['Sostené la barra en el pliegue de los codos.', 'Bajá con el torso erguido.', 'Subí sin soltar la tensión del abdomen.'],
    [''], 4, 50)
fam('Sentadilla con barra de seguridad', 'Piernas', ['Glúteos', 'Espalda'], INT,
    ['Apoyá la barra de seguridad en los trapecios y agarrá las manijas.', 'Bajá con el pecho alto.', 'Subí sin dejar que la barra te incline hacia adelante.'],
    ['', 'pausa'], 4, 50)
fam('Sentadilla de caja', 'Piernas', ['Glúteos'], INT,
    ['Ubicá un cajón detrás tuyo a la altura de la sentadilla paralela.', 'Sentate apenas en el cajón sin relajarte.', 'Subí con fuerza.'],
    ['barra', 'kettlebell', ''], 4, 45)
fam('Sentadilla pistol', 'Piernas', ['Glúteos', 'Core'], AVA,
    ['Parado en una pierna, con la otra estirada adelante.', 'Bajá lo más profundo que controles.', 'Subí sin apoyar la otra pierna.'],
    ['', 'trx', 'banco', 'kettlebell'], 3, 40)
fam('Sentadilla sissy', 'Piernas', [], AVA,
    ['Sujetate de un apoyo y subí a la punta de los pies.', 'Llevá las rodillas hacia adelante inclinando el cuerpo hacia atrás.', 'Volvé sin flexionar la cadera.'],
    ['', 'maquina'], 3, 35)
fam('Sentadilla cosaca', 'Piernas', ['Glúteos', 'Movilidad'], INT,
    ['Con las piernas bien abiertas, bajá hacia un costado.', 'La pierna del otro lado queda estirada con la punta hacia arriba.', 'Volvé al centro y cambiá de lado.'],
    ['', 'kettlebell', 'mancuerna'], 3, 40)
fam('Prensa de piernas', 'Piernas', ['Glúteos'], PRI,
    ['Pies al ancho de cadera en el centro de la plataforma.', 'Bajá hasta donde la cadera no se despegue del respaldo.', 'Empujá sin trabar las rodillas arriba.'],
    ['', 'unilateral', 'pausa', 'cerrado', 'abierto'], 4, 45)
fam('Prensa con pies altos', 'Glúteos', ['Piernas'], PRI,
    ['Apoyá los pies en la parte alta de la plataforma.', 'Bajá hasta donde la cadera no se despegue.', 'Empujá con los talones.'],
    [''], 4, 45)
fam('Extensión de cuádriceps', 'Piernas', [], PRI,
    ['Ajustá el respaldo para que la rodilla quede alineada con el eje.', 'Extendé las piernas hasta casi estirarlas.', 'Bajá despacio.'],
    ['maquina', 'unilateral', 'pausa', 'banda'], 3, 30)
fam('Curl femoral acostado', 'Piernas', ['Pantorrillas'], PRI,
    ['Acostado boca abajo, con el rodillo sobre los tobillos.', 'Flexioná las rodillas sin despegar la cadera.', 'Bajá despacio.'],
    ['maquina', 'unilateral', 'mancuerna', 'banda', 'pausa'], 3, 30)
fam('Curl femoral sentado', 'Piernas', [], PRI,
    ['Sentado, con el rodillo sobre los tobillos y los muslos trabados.', 'Flexioná las rodillas hacia abajo.', 'Volvé despacio.'],
    ['maquina', 'unilateral', 'pausa'], 3, 30)
fam('Curl femoral de pie', 'Piernas', [], PRI,
    ['De pie, con el rodillo detrás del tobillo.', 'Llevá el talón hacia el glúteo.', 'Bajá despacio sin mover la cadera.'],
    ['maquina', 'polea', 'banda'], 3, 30)
fam('Curl nórdico', 'Piernas', ['Glúteos'], AVA,
    ['De rodillas, con los tobillos sujetos.', 'Bajá el cuerpo hacia adelante lo más lento que puedas, con la cadera extendida.', 'Frená con las manos y empujá para volver.'],
    ['', 'banda', 'excentrica'], 3, 40)
fam('Curl femoral en pelota suiza', 'Piernas', ['Glúteos', 'Core'], INT,
    ['Acostado, con los talones sobre la pelota y la cadera arriba.', 'Llevá la pelota hacia vos flexionando las rodillas.', 'Volvé sin bajar la cadera.'],
    ['', 'unilateral'], 3, 35)
fam('Curl femoral deslizante', 'Piernas', ['Glúteos'], INT,
    ['Acostado, con los talones sobre discos deslizantes o una toalla.', 'Subí la cadera y llevá los talones hacia el glúteo.', 'Volvé despacio sin bajar la cadera.'],
    ['', 'unilateral'], 3, 35)
fam('Zancadas', 'Piernas', ['Glúteos'], PRI,
    ['Da un paso largo y bajá hasta que la rodilla de atrás quede cerca del piso.', 'Torso erguido y rodilla de adelante en línea con el pie.', 'Empujá con el pie de adelante para volver.'],
    ['', 'mancuernas', 'barra', 'kettlebell', 'smith', 'saltando', 'landmine', 'sandbag', 'disco'], 3, 40)
fam('Zancadas hacia atrás', 'Piernas', ['Glúteos'], PRI,
    ['Da un paso largo hacia atrás.', 'Bajá hasta que la rodilla de atrás quede cerca del piso.', 'Volvé empujando con el pie de adelante.'],
    ['', 'mancuernas', 'barra', 'kettlebell', 'deficit', 'smith'], 3, 40)
fam('Zancadas caminando', 'Piernas', ['Glúteos'], INT,
    ['Avanzá con pasos largos, bajando en cada uno.', 'Mantené el torso erguido.', 'Pasá el peso al pie de adelante y seguí caminando.'],
    ['', 'mancuernas', 'barra', 'kettlebell', 'sandbag'], 3, 45)
fam('Zancada lateral', 'Piernas', ['Glúteos'], PRI,
    ['Da un paso amplio al costado.', 'Bajá sobre esa pierna con la otra estirada.', 'Empujá para volver al centro.'],
    ['', 'mancuerna', 'kettlebell', 'disco'], 3, 40)
fam('Zancada cruzada', 'Glúteos', ['Piernas'], INT,
    ['Da un paso hacia atrás cruzando la pierna por detrás de la otra.', 'Bajá con el torso erguido.', 'Volvé empujando con el pie de adelante.'],
    ['', 'mancuernas', 'kettlebell'], 3, 40)
fam('Estocada estática', 'Piernas', ['Glúteos'], PRI,
    ['Con un pie adelante y otro atrás, en posición fija.', 'Bajá y subí en vertical sin mover los pies.', 'Terminá las repeticiones y cambiá de lado.'],
    ['', 'mancuernas', 'barra', 'smith'], 3, 40)
fam('Subida al cajón', 'Piernas', ['Glúteos'], PRI,
    ['Apoyá todo el pie sobre el cajón.', 'Subí empujando con esa pierna, sin impulsarte con la de abajo.', 'Bajá con control.'],
    ['', 'mancuernas', 'barra', 'kettlebell', 'saltando', 'sandbag'], 3, 40)
fam('Subida lateral al cajón', 'Piernas', ['Glúteos'], PRI,
    ['Parate de costado al cajón y apoyá el pie de ese lado.', 'Subí empujando con esa pierna.', 'Bajá despacio.'],
    ['', 'mancuernas'], 3, 40)
fam('Bajada desde el cajón', 'Piernas', [], INT,
    ['Parado en el cajón sobre una pierna.', 'Bajá el talón de la otra hacia el piso lo más lento que puedas.', 'Volvé sin apoyar el peso.'],
    ['', 'mancuerna'], 3, 35)
fam('Peso muerto rumano', 'Piernas', ['Glúteos', 'Espalda'], INT,
    ['Rodillas apenas flexionadas y fijas.', 'Llevá la cadera hacia atrás bajando el peso pegado a las piernas.', 'Bajá hasta sentir el estiramiento atrás y volvé extendiendo la cadera.'],
    ['barra', 'mancuernas', 'kettlebell', 'smith', 'polea', 'banda', 'pausa', 'deficit', 'landmine'], 4, 45)
fam('Peso muerto rumano a una pierna', 'Piernas', ['Glúteos', 'Core'], INT,
    ['Parado en una pierna, con la rodilla apenas flexionada.', 'Inclinate llevando la otra pierna hacia atrás, en línea con el torso.', 'Volvé apretando el glúteo, sin rotar la cadera.'],
    ['', 'mancuerna', 'mancuernas', 'kettlebell', 'landmine', 'polea'], 3, 40)
fam('Peso muerto con piernas rígidas', 'Piernas', ['Glúteos', 'Espalda'], INT,
    ['Piernas casi estiradas.', 'Bajá el peso con la espalda recta hasta donde llegues sin redondearla.', 'Subí extendiendo la cadera.'],
    ['barra', 'mancuernas', 'kettlebell'], 3, 45)
fam('Aductores', 'Piernas', [], PRI,
    ['Sentado en la máquina, con las almohadillas por dentro de las rodillas.', 'Cerrá las piernas apretando.', 'Abrí despacio.'],
    ['maquina', 'polea', 'banda'], 3, 30)
fam('Plancha Copenhague', 'Piernas', ['Core'], AVA,
    ['De costado, con la pierna de arriba apoyada sobre un banco.', 'Subí la cadera hasta que el cuerpo quede en línea.', 'Sostené sin dejar caer la cadera.'],
    ['', 'rodillas'], 3, 30)
fam('Saltos al cajón', 'Piernas', ['Glúteos', 'Cardio'], INT,
    ['Parate frente al cajón con los pies al ancho de cadera.', 'Saltá impulsándote con los brazos y aterrizá suave arriba.', 'Bajá caminando, no saltando.'],
    ['', 'unilateral', 'sentado'], 3, 30)
fam('Saltos en largo', 'Piernas', ['Glúteos'], INT,
    ['Flexioná la cadera y llevá los brazos atrás.', 'Saltá hacia adelante lo más lejos que puedas.', 'Aterrizá suave y estabilizate.'],
    ['', 'unilateral'], 3, 30)
fam('Sentadilla con salto', 'Piernas', ['Glúteos', 'Cardio'], INT,
    ['Bajá a media sentadilla.', 'Saltá lo más alto que puedas.', 'Aterrizá suave y encadená la siguiente.'],
    ['', 'mancuernas', 'balon'], 3, 30)
fam('Sentadilla contra la pared', 'Piernas', ['Glúteos'], PRI,
    ['Espalda apoyada en la pared y rodillas a 90 grados.', 'Repartí el peso en todo el pie.', 'Sostené el tiempo indicado.'],
    ['', 'disco', 'unilateral'], 3, 40)
fam('Spanish squat', 'Piernas', [], INT,
    ['Con una banda gruesa detrás de las rodillas, sujeta a un poste.', 'Bajá con el torso vertical, tirando contra la banda.', 'Subí sin perder la tensión.'],
    ['', 'isometrico'], 3, 40)
fam('Belt squat', 'Piernas', ['Glúteos'], INT,
    ['Colgá el peso de un cinturón en la cadera.', 'Bajá con el torso erguido.', 'Subí empujando el piso.'],
    ['', 'pausa'], 4, 45)
fam('Sentadilla en máquina péndulo', 'Piernas', ['Glúteos'], INT,
    ['Apoyá la espalda y los hombros en las almohadillas.', 'Bajá hasta donde la espalda no se despegue.', 'Subí empujando con todo el pie.'],
    [''], 4, 45)
fam('Step up de velocidad', 'Piernas', ['Cardio'], PRI,
    ['Alterná rápido las piernas subiendo a un escalón bajo.', 'Apoyá todo el pie en cada paso.', 'Mantené un ritmo constante.'],
    [''], 3, 30)

# Glúteos
fam('Hip thrust', 'Glúteos', ['Piernas'], INT,
    ['Espalda alta apoyada en el banco y pies al ancho de cadera.', 'Subí la cadera hasta que el torso quede paralelo al piso.', 'Apretá los glúteos arriba con el mentón hacia el pecho.'],
    ['barra', 'mancuerna', 'maquina', 'smith', 'banda', 'unilateral', 'pausa', 'kettlebell', 'disco'], 4, 45)
fam('Puente de glúteos', 'Glúteos', ['Piernas'], PRI,
    ['Acostado boca arriba, con los pies apoyados cerca de la cadera.', 'Subí la cadera apretando los glúteos.', 'Bajá despacio.'],
    ['', 'barra', 'mancuerna', 'banda', 'unilateral', 'isometrico', 'pausa', 'pelota', 'disco'], 3, 35)
fam('Patada de glúteo', 'Glúteos', ['Piernas'], PRI,
    ['Con el torso estable, llevá la pierna hacia atrás y arriba.', 'Apretá el glúteo sin arquear la zona lumbar.', 'Volvé despacio.'],
    ['polea', 'maquina', 'banda', ''], 3, 30)
fam('Patada de glúteo en cuadrupedia', 'Glúteos', [], PRI,
    ['En cuatro apoyos, con la rodilla flexionada a 90 grados.', 'Subí el talón hacia el techo.', 'Bajá sin apoyar la rodilla.'],
    ['', 'banda', 'mancuerna'], 3, 30)
fam('Abducción de cadera', 'Glúteos', [], PRI,
    ['Sentado en la máquina, con las almohadillas por fuera de las rodillas.', 'Abrí las piernas apretando los glúteos.', 'Cerrá despacio.'],
    ['maquina', 'banda', 'polea', 'de_pie', 'sentado'], 3, 30)
fam('Abducción de cadera acostado', 'Glúteos', [], PRI,
    ['Acostado de costado, con las piernas estiradas.', 'Subí la pierna de arriba sin rotar la cadera.', 'Bajá despacio.'],
    ['', 'banda'], 3, 30)
fam('Almeja', 'Glúteos', [], PRI,
    ['Acostado de costado, con las rodillas flexionadas.', 'Abrí la rodilla de arriba sin separar los pies.', 'Cerrá despacio.'],
    ['', 'banda'], 3, 25)
fam('Caminata lateral con banda', 'Glúteos', [], PRI,
    ['Con la banda en las rodillas o los tobillos, flexioná un poco las piernas.', 'Da pasos laterales sin juntar los pies.', 'Mantené la tensión de la banda.'],
    ['', 'cerrado'], 3, 30)
fam('Caminata de monstruo', 'Glúteos', [], PRI,
    ['Con la banda en los tobillos, en media sentadilla.', 'Caminá hacia adelante en diagonal con pasos amplios.', 'No dejes que las rodillas se vayan hacia adentro.'],
    [''], 3, 30)
fam('Pull through', 'Glúteos', ['Piernas'], PRI,
    ['De espaldas a la polea baja, con la cuerda entre las piernas.', 'Llevá la cadera atrás con la espalda recta.', 'Extendé la cadera apretando los glúteos.'],
    ['', 'banda', 'kettlebell'], 3, 35)
fam('Hiperextensión inversa', 'Glúteos', ['Espalda'], INT,
    ['Boca abajo en el banco, con las piernas colgando.', 'Subí las piernas hasta la línea del cuerpo.', 'Bajá despacio.'],
    ['', 'maquina', 'banda'], 3, 30)
fam('Frog pump', 'Glúteos', [], PRI,
    ['Acostado, con las plantas de los pies juntas y las rodillas abiertas.', 'Subí la cadera apretando los glúteos.', 'Bajá rápido sin apoyar del todo.'],
    ['', 'mancuerna'], 3, 30)
fam('Hip thrust con pies elevados', 'Glúteos', ['Piernas'], INT,
    ['Con la espalda en el piso y los pies sobre un banco.', 'Subí la cadera hasta que el cuerpo quede en línea.', 'Bajá con control.'],
    ['', 'unilateral'], 3, 35)
fam('Patada de burro en máquina Smith', 'Glúteos', [], INT,
    ['En cuatro apoyos bajo la barra, con un pie apoyado en ella.', 'Empujá la barra hacia arriba extendiendo la cadera.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Fire hydrant', 'Glúteos', [], PRI,
    ['En cuatro apoyos, con la rodilla flexionada.', 'Abrí la pierna hacia el costado sin rotar el torso.', 'Volvé despacio.'],
    ['', 'banda'], 3, 25)
fam('Sentadilla con banda en las rodillas', 'Glúteos', ['Piernas'], PRI,
    ['Con la banda sobre las rodillas, empujá hacia afuera.', 'Bajá manteniendo la tensión.', 'Subí sin dejar que las rodillas se junten.'],
    ['', 'pausa'], 3, 35)
fam('Kas glute bridge', 'Glúteos', [], INT,
    ['Con la espalda en el banco como en el hip thrust.', 'Hacé un recorrido corto, solo la parte de arriba.', 'Apretá los glúteos sin bajar del todo.'],
    ['barra', 'smith'], 3, 35)

# Pantorrillas
fam('Elevación de talones', 'Pantorrillas', [], PRI,
    ['Apoyá la punta de los pies en el borde de un escalón.', 'Subí lo más alto que puedas.', 'Bajá despacio hasta estirar la pantorrilla.'],
    ['de_pie', 'sentado', 'maquina', 'smith', 'mancuernas', 'barra', 'unilateral', 'pausa', 'excentrica', 'isometrico', 'disco'], 4, 30)
fam('Elevación de talones en prensa', 'Pantorrillas', [], PRI,
    ['Apoyá la punta de los pies en el borde de la plataforma.', 'Empujá con los dedos extendiendo los tobillos.', 'Volvé despacio sin flexionar las rodillas.'],
    ['', 'unilateral'], 4, 30)
fam('Elevación de talones tipo burro', 'Pantorrillas', [], INT,
    ['Inclinado hacia adelante, con la cadera flexionada.', 'Subí sobre la punta de los pies.', 'Bajá hasta estirar.'],
    ['', 'maquina'], 4, 30)
fam('Elevación de puntas', 'Pantorrillas', [], PRI,
    ['De pie, apoyado en los talones.', 'Subí la punta de los pies hacia las canillas.', 'Bajá despacio.'],
    ['', 'banda', 'disco'], 3, 25)
fam('Saltos de pantorrilla', 'Pantorrillas', ['Cardio'], PRI,
    ['Saltá en el lugar con las rodillas casi estiradas.', 'Impulsate con los tobillos.', 'Mantené un ritmo constante.'],
    ['', 'unilateral'], 3, 30)
fam('Caminata en puntas de pie', 'Pantorrillas', [], PRI,
    ['Subí a la punta de los pies.', 'Caminá sin bajar los talones.', 'Mantené el cuerpo erguido.'],
    ['', 'mancuernas'], 3, 30)

# Core
fam('Plancha', 'Core', ['Hombros'], PRI,
    ['Antebrazos apoyados debajo de los hombros.', 'Cuerpo en línea recta, apretando glúteos y abdomen.', 'Respirá sin dejar caer la cadera.'],
    ['', 'rodillas', 'disco', 'pelota', 'trx', 'unilateral'], 3, 40)
fam('Plancha alta', 'Core', ['Hombros', 'Pecho'], PRI,
    ['Manos debajo de los hombros y brazos estirados.', 'Cuerpo en línea recta.', 'Sostené sin hundir el pecho.'],
    ['', 'rodillas'], 3, 40)
fam('Plancha lateral', 'Core', [], PRI,
    ['Apoyado en un antebrazo, con el codo debajo del hombro.', 'Subí la cadera hasta que el cuerpo quede en línea.', 'Sostené sin dejar caer la cadera.'],
    ['', 'rodillas', 'disco', 'banda'], 3, 35)
fam('Plancha lateral con elevación de cadera', 'Core', [], INT,
    ['En plancha lateral, bajá la cadera sin tocar el piso.', 'Subila de nuevo hasta la línea.', 'Repetí sin rotar el torso.'],
    ['', 'disco'], 3, 30)
fam('Plancha con toque de hombro', 'Core', ['Hombros'], INT,
    ['En plancha alta, con los pies un poco abiertos.', 'Tocá el hombro opuesto con una mano.', 'Alterná sin balancear la cadera.'],
    ['', 'rodillas'], 3, 30)
fam('Plancha con arrastre', 'Core', ['Hombros'], INT,
    ['En plancha alta, con un peso al costado.', 'Pasá el peso al otro lado con la mano contraria.', 'Alterná sin rotar la cadera.'],
    ['kettlebell', 'disco', 'mancuerna'], 3, 35)
fam('Plancha con subida a manos', 'Core', ['Hombros', 'Tríceps'], INT,
    ['Empezá en plancha sobre los antebrazos.', 'Subí a las manos de a un brazo por vez.', 'Bajá y alterná el brazo que empieza.'],
    [''], 3, 30)
fam('Bicho muerto', 'Core', [], PRI,
    ['Boca arriba, con brazos al techo y rodillas a 90 grados.', 'Estirá el brazo y la pierna opuestos sin despegar la zona lumbar.', 'Volvé y cambiá de lado.'],
    ['', 'banda', 'mancuerna', 'pelota', 'isometrico'], 3, 30)
fam('Hollow hold', 'Core', [], INT,
    ['Boca arriba, con la zona lumbar pegada al piso.', 'Despegá hombros y piernas, con los brazos estirados atrás.', 'Sostené sin despegar la lumbar.'],
    ['', 'disco', 'rodillas'], 3, 30)
fam('Hollow rock', 'Core', [], AVA,
    ['En posición hollow, con la lumbar pegada al piso.', 'Balanceate adelante y atrás como una mecedora.', 'No pierdas la forma del cuerpo.'],
    [''], 3, 30)
fam('Abdominales crunch', 'Core', [], PRI,
    ['Boca arriba, con las rodillas flexionadas.', 'Despegá los hombros llevando las costillas hacia la cadera.', 'Bajá despacio sin tirar del cuello.'],
    ['', 'disco', 'maquina', 'pelota', 'banda', 'declinado', 'balon'], 3, 30)
fam('Crunch inverso', 'Core', [], PRI,
    ['Boca arriba, con las rodillas flexionadas en el aire.', 'Llevá las rodillas hacia el pecho despegando la cadera.', 'Bajá despacio.'],
    ['', 'banco', 'declinado'], 3, 30)
fam('Crunch con giro', 'Core', [], PRI,
    ['Boca arriba, con las manos detrás de la cabeza.', 'Despegá los hombros llevando un codo hacia la rodilla opuesta.', 'Alterná los lados.'],
    ['', 'polea', 'balon'], 3, 30)
fam('Bicicleta', 'Core', [], PRI,
    ['Boca arriba, con los hombros despegados.', 'Llevá un codo a la rodilla opuesta mientras estirás la otra pierna.', 'Alterná sin apurarte.'],
    [''], 3, 30)
fam('Abdominales en V', 'Core', [], INT,
    ['Boca arriba, con brazos y piernas estirados.', 'Subí a la vez el torso y las piernas, tocando los pies.', 'Bajá despacio.'],
    ['', 'balon', 'rodillas'], 3, 30)
fam('Sit up', 'Core', [], PRI,
    ['Boca arriba, con las rodillas flexionadas y los pies fijos.', 'Subí el torso hasta quedar sentado.', 'Bajá despacio.'],
    ['', 'balon', 'declinado', 'disco'], 3, 30)
fam('Elevación de piernas', 'Core', [], INT,
    ['Con las piernas estiradas, subilas hasta la vertical.', 'Bajá despacio sin despegar la zona lumbar.', 'Evitá el impulso.'],
    ['', 'banco', 'declinado', 'pausa'], 3, 30)
fam('Elevación de piernas colgado', 'Core', [], AVA,
    ['Colgate de la barra con los hombros activos.', 'Subí las piernas sin balancearte.', 'Bajá despacio.'],
    ['', 'rodillas', 'excentrica'], 3, 35)
fam('Elevación de rodillas colgado', 'Core', [], INT,
    ['Colgate de la barra.', 'Llevá las rodillas al pecho redondeando un poco la espalda.', 'Bajá despacio sin balancearte.'],
    ['', 'pausa'], 3, 30)
fam('Elevación de rodillas en paralelas', 'Core', [], PRI,
    ['Apoyado en los antebrazos en la silla romana.', 'Llevá las rodillas al pecho.', 'Bajá despacio.'],
    ['', 'mancuerna'], 3, 30)
fam('Toes to bar', 'Core', ['Espalda'], AVA,
    ['Colgado de la barra.', 'Llevá los pies hasta tocar la barra.', 'Bajá con control.'],
    [''], 3, 35)
fam('Rueda abdominal', 'Core', ['Hombros'], INT,
    ['De rodillas, con las manos en la rueda.', 'Rodá hacia adelante sin arquear la espalda.', 'Volvé con el abdomen, no con la cadera.'],
    ['', 'de_pie', 'rodillas'], 3, 35)
fam('Pallof press', 'Core', [], PRI,
    ['De costado a la polea o la banda, con el agarre en el pecho.', 'Empujá al frente sin dejar que el torso rote.', 'Volvé al pecho con control.'],
    ['polea', 'banda', 'isometrico', 'sentado'], 3, 30)
fam('Leñador', 'Core', ['Hombros'], INT,
    ['De costado a la polea, con los pies firmes.', 'Llevá el agarre en diagonal girando el torso.', 'Volvé con control.'],
    ['polea_alta', 'polea_baja', 'banda', 'balon', 'mancuerna'], 3, 30)
fam('Giro ruso', 'Core', [], PRI,
    ['Sentado, con el torso inclinado hacia atrás y los pies apoyados o en el aire.', 'Girá el torso de lado a lado.', 'Mantené la espalda recta.'],
    ['', 'disco', 'balon', 'mancuerna', 'kettlebell'], 3, 30)
fam('Escaladores', 'Core', ['Cardio', 'Hombros'], PRI,
    ['En plancha alta.', 'Llevá las rodillas al pecho alternando rápido.', 'Mantené la cadera baja.'],
    ['', 'cruzado'], 3, 30)
fam('Paseo del granjero', 'Core', ['Antebrazos', 'Espalda'], PRI,
    ['Agarrá un peso en cada mano.', 'Caminá erguido con pasos cortos.', 'Mantené los hombros abajo.'],
    ['mancuernas', 'kettlebell', 'unilateral', 'sandbag'], 3, 40)
fam('Paseo de maleta', 'Core', ['Antebrazos'], PRI,
    ['Agarrá un peso en una sola mano.', 'Caminá sin inclinarte hacia ese lado.', 'Cambiá de mano.'],
    ['', 'kettlebell'], 3, 40)
fam('Plancha sobre pelota con círculos', 'Core', ['Hombros'], AVA,
    ['Antebrazos sobre la pelota suiza.', 'Dibujá círculos chicos con los codos.', 'No dejes caer la cadera.'],
    [''], 3, 30)
fam('Navaja en pelota suiza', 'Core', ['Hombros'], AVA,
    ['En plancha alta, con los pies sobre la pelota.', 'Llevá las rodillas al pecho haciendo rodar la pelota.', 'Volvé a la plancha.'],
    ['', 'en pica'], 3, 30)
fam('Abdominales con rueda en TRX', 'Core', ['Hombros'], INT,
    ['En plancha, con los pies en las asas del TRX.', 'Llevá las rodillas al pecho.', 'Volvé a la plancha sin dejar caer la cadera.'],
    ['', 'en pica'], 3, 30)
fam('Bandera de dragón', 'Core', [], AVA,
    ['Acostado en un banco, agarrate por detrás de la cabeza.', 'Subí el cuerpo recto apoyado en los hombros.', 'Bajá lo más lento que puedas.'],
    ['', 'rodillas'], 3, 35)
fam('L-sit', 'Core', ['Tríceps'], AVA,
    ['Apoyado en paralelas o en el piso, con los brazos estirados.', 'Subí las piernas estiradas al frente.', 'Sostené el tiempo indicado.'],
    ['', 'rodillas'], 3, 30)
fam('Crunch en polea arrodillado', 'Core', [], INT,
    ['De rodillas frente a la polea alta, con la cuerda junto a la cabeza.', 'Redondeá el torso llevando los codos a los muslos.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Stir the pot', 'Core', ['Hombros'], AVA,
    ['Antebrazos sobre la pelota suiza en plancha.', 'Revolvé como en una olla, en círculos.', 'No rotes la cadera.'],
    [''], 3, 30)
fam('Plancha con peso en la espalda', 'Core', [], INT,
    ['En plancha, con un disco sobre la espalda.', 'Mantené la línea recta.', 'Respirá sin perder la tensión.'],
    [''], 3, 40)
fam('Sentadilla con press Pallof', 'Core', ['Piernas'], INT,
    ['De costado a la polea, con el agarre en el pecho.', 'Bajá a la sentadilla y empujá al frente.', 'Volvé sin dejar que el torso rote.'],
    [''], 3, 35)
fam('Rollout con barra', 'Core', ['Hombros'], AVA,
    ['De rodillas, con las manos en una barra con discos.', 'Rodá hacia adelante sin arquear la espalda.', 'Volvé con el abdomen.'],
    [''], 3, 35)

# Antebrazos
fam('Curl de muñeca', 'Antebrazos', [], PRI,
    ['Antebrazos apoyados en el banco y palmas hacia arriba.', 'Flexioná las muñecas hacia arriba.', 'Bajá despacio.'],
    ['barra', 'mancuernas', 'polea', 'unilateral'], 3, 25)
fam('Curl de muñeca invertido', 'Antebrazos', [], PRI,
    ['Antebrazos apoyados y palmas hacia abajo.', 'Subí el dorso de las manos.', 'Bajá despacio.'],
    ['barra', 'mancuernas', 'polea'], 3, 25)
fam('Curl invertido', 'Antebrazos', ['Bíceps'], PRI,
    ['Agarre prono, con los codos pegados al cuerpo.', 'Subí el peso flexionando los codos.', 'Bajá despacio.'],
    ['barra', 'ez', 'mancuernas', 'polea'], 3, 30)
fam('Colgado de barra', 'Antebrazos', ['Espalda'], PRI,
    ['Colgate de la barra con los brazos estirados.', 'Apretá fuerte el agarre.', 'Sostené el tiempo indicado.'],
    ['', 'unilateral', 'neutro'], 3, 40)
fam('Enrollador de muñeca', 'Antebrazos', [], PRI,
    ['Con los brazos al frente, sostené el rodillo con la cuerda y el peso.', 'Enrollá la cuerda girando las muñecas.', 'Desenrollá despacio.'],
    [''], 3, 40)
fam('Pinza de discos', 'Antebrazos', [], PRI,
    ['Agarrá dos discos juntos con los dedos, del lado liso.', 'Sostenelos con el brazo al costado.', 'Mantené el tiempo indicado.'],
    ['', 'unilateral'], 3, 30)
fam('Desviación radial', 'Antebrazos', [], PRI,
    ['Sostené la mancuerna de un extremo con el brazo al costado.', 'Subí la punta inclinando la muñeca.', 'Bajá despacio.'],
    ['', 'banda'], 3, 25)
fam('Pronación y supinación', 'Antebrazos', [], PRI,
    ['Sostené una mancuerna de un extremo con el codo a 90 grados.', 'Girá la muñeca de lado a lado.', 'Mantené el codo quieto.'],
    ['', 'banda'], 3, 25)
fam('Apretón de pinza', 'Antebrazos', [], PRI,
    ['Apretá la pinza de mano hasta cerrarla.', 'Sostené un segundo.', 'Abrí despacio.'],
    ['', 'isometrico'], 3, 25)
fam('Agarre de toalla en barra', 'Antebrazos', ['Espalda'], INT,
    ['Pasá dos toallas por la barra.', 'Colgate agarrando las toallas.', 'Sostené el tiempo indicado.'],
    [''], 3, 30)

# Cuerpo completo
fam('Cargada', 'Cuerpo completo', ['Piernas', 'Espalda', 'Hombros'], AVA,
    ['Empezá con la barra sobre la mitad del pie y la espalda recta.', 'Extendé la cadera con fuerza y tirá la barra cerca del cuerpo.', 'Recibila en los hombros con los codos al frente.'],
    ['barra', 'mancuernas', 'kettlebell', 'sandbag'], 4, 50)
fam('Cargada colgante', 'Cuerpo completo', ['Piernas', 'Espalda'], AVA,
    ['Empezá con la barra a la altura de los muslos.', 'Extendé la cadera con fuerza y tirá cerca del cuerpo.', 'Recibila en los hombros con los codos al frente.'],
    ['', 'mancuernas'], 4, 45)
fam('Cargada de potencia', 'Cuerpo completo', ['Piernas', 'Espalda'], AVA,
    ['Desde el piso, extendé la cadera con fuerza.', 'Recibí la barra en los hombros en media sentadilla.', 'Pará con la cadera extendida.'],
    [''], 4, 50)
fam('Arranque', 'Cuerpo completo', ['Piernas', 'Hombros', 'Espalda'], AVA,
    ['Agarre bien abierto y barra sobre la mitad del pie.', 'Extendé la cadera con fuerza llevando la barra cerca del cuerpo.', 'Recibila con los brazos estirados sobre la cabeza.'],
    ['barra', 'mancuerna', 'kettlebell'], 4, 50)
fam('Arranque colgante', 'Cuerpo completo', ['Piernas', 'Hombros'], AVA,
    ['Empezá con la barra a la altura de los muslos.', 'Extendé la cadera con fuerza.', 'Recibila con los brazos estirados sobre la cabeza.'],
    [''], 4, 45)
fam('Envión', 'Cuerpo completo', ['Piernas', 'Hombros'], AVA,
    ['Con la barra en los hombros, hacé una flexión corta de rodillas.', 'Empujá con las piernas y metete debajo de la barra en tijera.', 'Juntá los pies con la barra arriba.'],
    ['', 'mancuernas'], 4, 50)
fam('Cargada y envión', 'Cuerpo completo', ['Piernas', 'Hombros', 'Espalda'], AVA,
    ['Subí la barra a los hombros con una cargada.', 'Hacé el envión llevándola arriba.', 'Bajala con control.'],
    ['', 'mancuernas', 'kettlebell'], 4, 55)
fam('Thruster', 'Cuerpo completo', ['Piernas', 'Hombros'], INT,
    ['Con el peso en los hombros, bajá a una sentadilla.', 'Al subir, usá el impulso para empujar el peso arriba.', 'Volvé el peso a los hombros mientras bajás.'],
    ['barra', 'mancuernas', 'kettlebell', 'balon', 'sandbag'], 3, 45)
fam('Swing', 'Cuerpo completo', ['Glúteos', 'Espalda'], INT,
    ['Llevá la kettlebell entre las piernas con la cadera atrás.', 'Extendé la cadera con fuerza para subirla hasta el pecho.', 'Dejala bajar y encadená la siguiente.'],
    ['kettlebell', 'mancuerna', 'unilateral', 'alterno'], 3, 40)
fam('Swing americano', 'Cuerpo completo', ['Glúteos', 'Hombros'], INT,
    ['Hacé un swing con fuerza.', 'Llevá la kettlebell hasta arriba de la cabeza.', 'Controlá la bajada.'],
    [''], 3, 40)
fam('Levantada turca', 'Cuerpo completo', ['Core', 'Hombros'], AVA,
    ['Acostado, con el peso arriba y el brazo estirado.', 'Levantate paso a paso sin bajar el peso.', 'Volvé al piso deshaciendo los pasos.'],
    ['kettlebell', 'mancuerna', ''], 3, 60)
fam('Burpees', 'Cuerpo completo', ['Cardio', 'Pecho'], INT,
    ['Bajá a la plancha apoyando las manos.', 'Volvé los pies cerca de las manos.', 'Saltá con los brazos arriba.'],
    ['', 'saltando', 'mancuernas'], 3, 40)
fam('Burpee sin flexión', 'Cuerpo completo', ['Cardio'], PRI,
    ['Bajá apoyando las manos y llevá los pies atrás.', 'Volvé los pies hacia las manos.', 'Ponete de pie.'],
    [''], 3, 35)
fam('Man maker', 'Cuerpo completo', ['Pecho', 'Espalda', 'Hombros'], AVA,
    ['En plancha sobre las mancuernas, hacé una flexión y un remo con cada brazo.', 'Llevá los pies a las manos y subí las mancuernas a los hombros.', 'Terminá con un thruster.'],
    [''], 3, 60)
fam('Devil press', 'Cuerpo completo', ['Hombros', 'Glúteos'], AVA,
    ['Hacé un burpee con las manos en las mancuernas.', 'Subí las mancuernas por entre las piernas hasta arriba de la cabeza.', 'Bajá con control.'],
    [''], 3, 45)
fam('Wall ball', 'Cuerpo completo', ['Piernas', 'Hombros'], INT,
    ['Con el balón medicinal en el pecho, bajá a una sentadilla.', 'Al subir, lanzalo hacia un punto alto de la pared.', 'Atrapalo y encadená la siguiente.'],
    [''], 3, 40)
fam('Lanzamiento de balón al piso', 'Cuerpo completo', ['Core', 'Hombros'], PRI,
    ['Subí el balón por encima de la cabeza.', 'Lanzalo contra el piso con fuerza.', 'Agarralo y repetí.'],
    ['', 'unilateral'], 3, 30)
fam('Lanzamiento lateral de balón a la pared', 'Core', ['Hombros'], INT,
    ['De costado a la pared, con el balón a la altura de la cadera.', 'Girá con fuerza y lanzalo contra la pared.', 'Atrapalo y repetí.'],
    [''], 3, 30)
fam('Arrastre de trineo', 'Cuerpo completo', ['Piernas', 'Cardio'], INT,
    ['Inclinate hacia el trineo con los brazos estirados.', 'Empujá con pasos cortos y potentes.', 'Mantené la espalda recta.'],
    ['', 'de_pie'], 3, 40)
fam('Tirón de trineo hacia atrás', 'Piernas', ['Cardio'], INT,
    ['Con las manijas del trineo, caminá hacia atrás.', 'Pasos cortos con las rodillas flexionadas.', 'Mantené el pecho alto.'],
    [''], 3, 40)
fam('Volteo de neumático', 'Cuerpo completo', ['Piernas', 'Espalda'], AVA,
    ['Agarrá el neumático por abajo con la cadera baja.', 'Empujá con las piernas y la cadera para levantarlo.', 'Empujalo con las manos para darlo vuelta.'],
    [''], 3, 45)
fam('Golpe con maza al neumático', 'Cuerpo completo', ['Core', 'Hombros'], INT,
    ['Parado frente al neumático con la maza.', 'Subila por encima de la cabeza y golpeá.', 'Alterná el lado de las manos.'],
    [''], 3, 30)
fam('Cuerdas de batalla', 'Cuerpo completo', ['Hombros', 'Cardio'], INT,
    ['En media sentadilla, con una punta de cuerda en cada mano.', 'Hacé ondas alternando los brazos.', 'Mantené el ritmo sin pararte.'],
    ['', 'alterno', 'saltando'], 3, 30)
fam('Paseo del yugo', 'Cuerpo completo', ['Core', 'Piernas'], AVA,
    ['Ubicá el yugo en la espalda alta.', 'Levantalo y caminá con pasos cortos.', 'Mantené el abdomen apretado.'],
    [''], 3, 40)
fam('Carga de bolsa de arena al hombro', 'Cuerpo completo', ['Espalda', 'Piernas'], AVA,
    ['Abrazá la bolsa desde el piso.', 'Extendé la cadera con fuerza para subirla a un hombro.', 'Bajala y alterná el hombro.'],
    [''], 3, 45)
fam('Clean de bolsa de arena', 'Cuerpo completo', ['Piernas', 'Espalda'], INT,
    ['Abrazá la bolsa desde el piso.', 'Extendé la cadera y llevala al pecho.', 'Bajala con control.'],
    [''], 3, 40)
fam('Oso caminando', 'Cuerpo completo', ['Core', 'Hombros'], PRI,
    ['En cuatro apoyos, con las rodillas despegadas del piso.', 'Avanzá moviendo mano y pie opuestos.', 'Mantené la espalda plana.'],
    ['', 'de_pie'], 3, 30)
fam('Cangrejo caminando', 'Cuerpo completo', ['Tríceps', 'Glúteos'], PRI,
    ['Sentado, con las manos atrás y la cadera despegada.', 'Avanzá moviendo mano y pie opuestos.', 'Mantené la cadera alta.'],
    [''], 3, 30)
fam('Sentadilla con press de kettlebell', 'Cuerpo completo', ['Piernas', 'Hombros'], INT,
    ['Con la kettlebell en el hombro, bajá a una sentadilla.', 'Subí y empujá la kettlebell arriba.', 'Bajala al hombro y repetí.'],
    ['', 'unilateral'], 3, 40)
fam('Clean de kettlebell', 'Cuerpo completo', ['Glúteos', 'Hombros'], INT,
    ['Con la kettlebell entre las piernas, extendé la cadera.', 'Llevala al hombro cerca del cuerpo, sin que golpee el antebrazo.', 'Bajala y repetí.'],
    ['', 'unilateral'], 3, 40)
fam('Snatch de kettlebell', 'Cuerpo completo', ['Hombros', 'Glúteos'], AVA,
    ['Con la kettlebell entre las piernas, extendé la cadera con fuerza.', 'Llevala arriba de la cabeza en un solo movimiento.', 'Bajala con control.'],
    [''], 3, 40)
fam('Molino con kettlebell', 'Core', ['Hombros'], AVA,
    ['Con la kettlebell arriba de la cabeza, mirala.', 'Llevá la cadera hacia el costado y bajá la otra mano al pie.', 'Volvé sin bajar la kettlebell.'],
    [''], 3, 40)
fam('Halo con kettlebell', 'Hombros', ['Core'], PRI,
    ['Sostené la kettlebell de los cuernos frente al pecho.', 'Hacé un círculo alrededor de la cabeza.', 'Alterná el sentido.'],
    ['', 'disco'], 3, 30)

# Cardio
fam('Correr', 'Cardio', ['Piernas'], PRI,
    ['Pisá debajo de la cadera, sin estirar demasiado el paso.', 'Mantené los brazos relajados.', 'Ajustá el ritmo a la zona que indique el plan.'],
    ['', 'en cinta', 'intervalos', 'en cuesta'], 1, 600)
fam('Caminata', 'Cardio', ['Piernas'], PRI,
    ['Caminá a paso firme, con el cuerpo erguido.', 'Mové los brazos al ritmo de los pasos.', 'Mantené un ritmo que te permita hablar.'],
    ['', 'en cinta', 'en cuesta', 'con peso'], 1, 900)
fam('Bicicleta fija', 'Cardio', ['Piernas'], PRI,
    ['Ajustá el asiento para que la rodilla quede apenas flexionada abajo.', 'Pedaleá con un ritmo constante.', 'Regulá la resistencia según el plan.'],
    ['', 'intervalos', 'reclinada'], 1, 900)
fam('Bicicleta de aire', 'Cardio', ['Piernas', 'Hombros'], INT,
    ['Empujá y tirá de los brazos mientras pedaleás.', 'Cuanto más fuerte vas, más resistencia tenés.', 'Mantené el ritmo que pida el plan.'],
    ['', 'intervalos'], 1, 600)
fam('Remo ergómetro', 'Cardio', ['Espalda', 'Piernas'], PRI,
    ['Empujá primero con las piernas, después inclinate y tirá con los brazos.', 'Volvé en el orden inverso.', 'Mantené la espalda recta.'],
    ['', 'intervalos'], 1, 600)
fam('Elíptico', 'Cardio', ['Piernas'], PRI,
    ['Apoyá todo el pie en los pedales.', 'Mové brazos y piernas coordinados.', 'Regulá la resistencia según el plan.'],
    ['', 'intervalos'], 1, 900)
fam('Escaladora', 'Cardio', ['Piernas', 'Glúteos'], PRI,
    ['Subí apoyando todo el pie en cada escalón.', 'No te cuelgues de las barandas.', 'Mantené un ritmo constante.'],
    ['', 'intervalos'], 1, 600)
fam('Esquí ergómetro', 'Cardio', ['Espalda', 'Core'], INT,
    ['Tirá de las manijas hacia abajo flexionando cadera y rodillas.', 'Volvé estirándote arriba.', 'Mantené un ritmo constante.'],
    ['', 'intervalos'], 1, 600)
fam('Saltar la soga', 'Cardio', ['Pantorrillas'], PRI,
    ['Saltá apenas, sobre la punta de los pies.', 'Girá la soga con las muñecas, no con los brazos.', 'Mantené los codos cerca del cuerpo.'],
    ['', 'doble salto', 'alterno', 'intervalos'], 3, 60)
fam('Jumping jacks', 'Cardio', ['Hombros', 'Piernas'], PRI,
    ['Saltá abriendo piernas y brazos.', 'Volvé cerrando.', 'Mantené un ritmo constante.'],
    ['', 'sin salto'], 3, 45)
fam('Rodillas arriba', 'Cardio', ['Core'], PRI,
    ['Corré en el lugar subiendo las rodillas a la altura de la cadera.', 'Mové los brazos al ritmo.', 'Apoyá en la punta de los pies.'],
    [''], 3, 30)
fam('Talones al glúteo', 'Cardio', ['Piernas'], PRI,
    ['Corré en el lugar llevando los talones al glúteo.', 'Mantené el torso erguido.', 'Mové los brazos al ritmo.'],
    [''], 3, 30)
fam('Skipping', 'Cardio', ['Piernas'], PRI,
    ['Avanzá con pasos cortos y rápidos sobre la punta de los pies.', 'Subí un poco las rodillas.', 'Coordiná los brazos.'],
    [''], 3, 30)
fam('Saltos de patinador', 'Cardio', ['Glúteos', 'Piernas'], INT,
    ['Saltá hacia un costado cayendo sobre una pierna.', 'Llevá la otra pierna por detrás.', 'Saltá al otro lado.'],
    [''], 3, 30)
fam('Saltos estrella', 'Cardio', ['Piernas'], INT,
    ['Bajá a media sentadilla.', 'Saltá abriendo brazos y piernas.', 'Aterrizá suave.'],
    [''], 3, 30)
fam('Sprints', 'Cardio', ['Piernas', 'Glúteos'], AVA,
    ['Calentá bien antes.', 'Corré a máxima velocidad la distancia indicada.', 'Descansá completo entre cada uno.'],
    ['', 'en cuesta', 'con trineo'], 1, 30)
fam('Natación', 'Cardio', ['Espalda', 'Hombros'], PRI,
    ['Mantené el cuerpo alineado en el agua.', 'Respirá de forma regular.', 'Nadá al ritmo que indique el plan.'],
    ['', 'intervalos'], 1, 1200)
fam('Shadow boxing', 'Cardio', ['Hombros', 'Core'], PRI,
    ['En guardia, con los pies a la distancia de hombros.', 'Tirá golpes al aire, girando la cadera.', 'Movete sin parar.'],
    ['', 'mancuernas'], 3, 60)
fam('Circuito de escalera de coordinación', 'Cardio', ['Piernas'], PRI,
    ['Pasá la escalera con pasos rápidos y cortos.', 'Apoyá en la punta de los pies.', 'Cambiá el patrón según el plan.'],
    [''], 3, 30)
fam('Subir escaleras', 'Cardio', ['Piernas', 'Glúteos'], PRI,
    ['Subí apoyando todo el pie.', 'Mantené un ritmo constante.', 'Bajá caminando para recuperar.'],
    ['', 'de a dos escalones'], 1, 300)
fam('Shuttle run', 'Cardio', ['Piernas'], INT,
    ['Corré hasta una marca, tocala y volvé.', 'Bajá el centro de gravedad al girar.', 'Repetí la cantidad indicada.'],
    [''], 3, 30)

# Movilidad
fam('Estiramiento de isquiotibiales', 'Movilidad', ['Piernas'], PRI,
    ['Con la pierna estirada, inclinate desde la cadera con la espalda recta.', 'Llegá hasta sentir el estiramiento, sin dolor.', 'Respirá y sostené.'],
    ['de_pie', 'sentado', 'acostado con banda'], 2, 30)
fam('Estiramiento de cuádriceps', 'Movilidad', ['Piernas'], PRI,
    ['Agarrá el pie y llevá el talón al glúteo.', 'Mantené las rodillas juntas y la cadera hacia adelante.', 'Respirá y sostené.'],
    ['de_pie', 'acostado de costado', 'arrodillado'], 2, 30)
fam('Estiramiento de flexores de cadera', 'Movilidad', ['Piernas'], PRI,
    ['En posición de caballero, con una rodilla en el piso.', 'Llevá la cadera hacia adelante apretando el glúteo de atrás.', 'Respirá y sostené.'],
    ['', 'con brazo arriba'], 2, 30)
fam('Estiramiento de glúteo', 'Movilidad', ['Glúteos'], PRI,
    ['Acostado, cruzá un tobillo sobre la rodilla contraria.', 'Llevá las piernas hacia el pecho.', 'Respirá y sostené.'],
    ['', 'sentado', 'de_pie'], 2, 30)
fam('Postura de la paloma', 'Movilidad', ['Glúteos'], INT,
    ['Con una pierna flexionada adelante y la otra estirada atrás.', 'Bajá el torso hacia el piso.', 'Respirá y sostené.'],
    ['', 'en banco'], 2, 45)
fam('Estiramiento de pantorrilla', 'Movilidad', ['Pantorrillas'], PRI,
    ['Apoyá las manos en la pared y llevá una pierna atrás.', 'Mantené el talón apoyado.', 'Respirá y sostené.'],
    ['', 'con rodilla flexionada', 'en escalón'], 2, 30)
fam('Estiramiento de aductores', 'Movilidad', ['Piernas'], PRI,
    ['Con las piernas abiertas, inclinate hacia adelante con la espalda recta.', 'Llegá hasta sentir el estiramiento.', 'Respirá y sostené.'],
    ['sentado', 'de_pie', 'mariposa'], 2, 30)
fam('Estiramiento de pecho', 'Movilidad', ['Pecho'], PRI,
    ['Apoyá el antebrazo en el marco de una puerta.', 'Girá el cuerpo hacia el lado contrario.', 'Respirá y sostené.'],
    ['', 'con banda', 'en el piso'], 2, 30)
fam('Estiramiento de dorsal', 'Movilidad', ['Espalda'], PRI,
    ['Agarrate de un apoyo con los brazos estirados.', 'Llevá la cadera hacia atrás y sentí el estiramiento al costado.', 'Respirá y sostené.'],
    ['', 'colgado', 'arrodillado'], 2, 30)
fam('Estiramiento de tríceps', 'Movilidad', ['Tríceps'], PRI,
    ['Llevá la mano detrás de la cabeza, con el codo hacia arriba.', 'Con la otra mano, empujá suave el codo.', 'Respirá y sostené.'],
    ['', 'con banda'], 2, 30)
fam('Estiramiento de hombro cruzado', 'Movilidad', ['Hombros'], PRI,
    ['Cruzá el brazo estirado frente al pecho.', 'Con la otra mano, llevalo hacia vos.', 'Respirá y sostené.'],
    [''], 2, 30)
fam('Estiramiento de muñecas', 'Movilidad', ['Antebrazos'], PRI,
    ['Con el brazo estirado, llevá los dedos hacia atrás con la otra mano.', 'Repetí con la palma hacia abajo.', 'Respirá y sostené.'],
    ['', 'en cuatro apoyos'], 2, 30)
fam('Estiramiento de cuello', 'Movilidad', [], PRI,
    ['Inclinate la cabeza hacia un hombro.', 'Bajá el hombro contrario.', 'Respirá y sostené.'],
    ['', 'rotación'], 2, 30)
fam('Gato y camello', 'Movilidad', ['Espalda'], PRI,
    ['En cuatro apoyos.', 'Redondeá la espalda hacia arriba y después arqueala.', 'Movete despacio con la respiración.'],
    [''], 2, 45)
fam('Postura del niño', 'Movilidad', ['Espalda'], PRI,
    ['De rodillas, sentate sobre los talones.', 'Estirá los brazos adelante y bajá el pecho.', 'Respirá y relajá.'],
    ['', 'con brazos al costado'], 2, 45)
fam('Perro boca abajo', 'Movilidad', ['Pantorrillas', 'Hombros'], PRI,
    ['Formá una V invertida con la cadera alta.', 'Empujá el piso y llevá los talones hacia abajo.', 'Respirá y sostené.'],
    ['', 'pedaleando'], 2, 45)
fam('Cobra', 'Movilidad', ['Core', 'Espalda'], PRI,
    ['Boca abajo, con las manos debajo de los hombros.', 'Subí el pecho estirando los brazos, sin despegar la cadera.', 'Respirá y sostené.'],
    ['', 'esfinge'], 2, 30)
fam('Rotación torácica', 'Movilidad', ['Espalda'], PRI,
    ['En cuatro apoyos, con una mano detrás de la cabeza.', 'Girá el torso abriendo el codo hacia el techo.', 'Volvé despacio.'],
    ['', 'acostado de costado', 'sentado'], 2, 30)
fam('Libro abierto', 'Movilidad', ['Espalda', 'Pecho'], PRI,
    ['Acostado de costado, con las rodillas flexionadas y los brazos juntos al frente.', 'Abrí el brazo de arriba hacia el otro lado.', 'Volvé despacio.'],
    [''], 2, 30)
fam('Extensión torácica en rodillo', 'Movilidad', ['Espalda'], PRI,
    ['Con el rodillo debajo de la espalda alta, sostené la cabeza.', 'Extendé la espalda sobre el rodillo.', 'Movete por distintas alturas.'],
    [''], 2, 45)
fam('Rodillo de espuma', 'Movilidad', [], PRI,
    ['Apoyá la zona sobre el rodillo.', 'Rodá despacio buscando los puntos tensos.', 'Respirá y no aguantes dolor fuerte.'],
    ['en cuádriceps', 'en isquiotibiales', 'en pantorrillas', 'en glúteos', 'en espalda alta', 'en dorsales', 'en aductores', 'en banda iliotibial'], 2, 60)
fam('Pelota de masaje', 'Movilidad', [], PRI,
    ['Apoyá la zona sobre la pelota.', 'Presioná y rodá despacio.', 'Respirá y relajá.'],
    ['en planta del pie', 'en glúteos', 'en pecho', 'en espalda alta'], 2, 60)
fam('Movilidad de cadera 90/90', 'Movilidad', ['Glúteos'], PRI,
    ['Sentado con las dos piernas a 90 grados.', 'Girá las rodillas de un lado al otro.', 'Mantené el torso erguido.'],
    ['', 'con inclinación'], 2, 45)
fam('Círculos de cadera', 'Movilidad', ['Glúteos'], PRI,
    ['En cuatro apoyos o de pie.', 'Dibujá círculos grandes con la rodilla.', 'Alterná el sentido.'],
    ['', 'de_pie'], 2, 30)
fam('Sentadilla profunda sostenida', 'Movilidad', ['Piernas'], PRI,
    ['Bajá a una sentadilla profunda con los talones apoyados.', 'Empujá las rodillas hacia afuera con los codos.', 'Respirá y sostené.'],
    ['', 'con apoyo'], 2, 45)
fam('El más grande estiramiento del mundo', 'Movilidad', ['Piernas', 'Espalda'], PRI,
    ['Da un paso largo adelante y apoyá la mano del mismo lado en el piso.', 'Llevá el codo hacia el pie y después girá abriendo el brazo.', 'Cambiá de lado.'],
    [''], 2, 45)
fam('Gusano', 'Movilidad', ['Core', 'Hombros'], PRI,
    ['De pie, apoyá las manos en el piso.', 'Avanzá con las manos hasta la plancha.', 'Volvé caminando con los pies hacia las manos.'],
    ['', 'con flexión'], 2, 30)
fam('Movilidad de tobillo', 'Movilidad', ['Pantorrillas'], PRI,
    ['Con un pie adelante, frente a la pared.', 'Llevá la rodilla hacia la pared sin despegar el talón.', 'Volvé y repetí.'],
    ['', 'con banda'], 2, 30)
fam('Círculos de brazos', 'Movilidad', ['Hombros'], PRI,
    ['Con los brazos estirados a los costados.', 'Hacé círculos de chicos a grandes.', 'Cambiá el sentido.'],
    [''], 2, 30)
fam('Ángeles en la pared', 'Movilidad', ['Hombros', 'Espalda'], PRI,
    ['Espalda y brazos apoyados en la pared, con los codos a 90 grados.', 'Subí los brazos deslizando sin despegarlos.', 'Bajá despacio.'],
    ['', 'en el piso'], 2, 30)
fam('Dislocaciones de hombro con palo', 'Movilidad', ['Hombros'], PRI,
    ['Agarrá un palo con las manos bien abiertas.', 'Pasalo por encima de la cabeza hasta atrás.', 'Volvé adelante, sin flexionar los codos.'],
    ['', 'banda'], 2, 30)
fam('Balanceo de piernas', 'Movilidad', ['Piernas'], PRI,
    ['Apoyado en una pared, balanceá una pierna adelante y atrás.', 'Aumentá el recorrido de a poco.', 'Cambiá de pierna.'],
    ['', 'lateral'], 2, 30)
fam('Estiramiento del piriforme', 'Movilidad', ['Glúteos'], PRI,
    ['Acostado, con una pierna cruzada sobre la otra.', 'Llevá la rodilla hacia el hombro contrario.', 'Respirá y sostené.'],
    [''], 2, 30)
fam('Estiramiento de rana', 'Movilidad', ['Piernas'], INT,
    ['En cuatro apoyos, abrí las rodillas al máximo.', 'Llevá la cadera hacia atrás.', 'Respirá y sostené.'],
    [''], 2, 45)
fam('Respiración diafragmática', 'Movilidad', ['Core'], PRI,
    ['Acostado, con una mano en el pecho y otra en el abdomen.', 'Inhalá por la nariz inflando el abdomen.', 'Exhalá despacio por la boca.'],
    [''], 2, 60)
fam('Puente de glúteos con alcance', 'Movilidad', ['Glúteos', 'Hombros'], PRI,
    ['Subí la cadera en un puente.', 'Llevá un brazo por encima del cuerpo hacia el otro lado.', 'Volvé y cambiá de lado.'],
    [''], 2, 30)
fam('Bisagra de cadera con palo', 'Movilidad', ['Glúteos', 'Espalda'], PRI,
    ['Con un palo apoyado en la espalda, tocando cabeza, espalda alta y sacro.', 'Llevá la cadera atrás sin que el palo se despegue.', 'Volvé a la posición inicial.'],
    [''], 2, 30)

# ── Second batch ──
# Pecho
fam('Press guillotina', 'Pecho', ['Hombros'], AVA,
    ['Bajá la barra hacia el cuello con los codos abiertos, con poco peso.', 'Mantené los omóplatos retraídos.', 'Empujá con control.'],
    ['', 'smith'], 3, 40)
fam('Press hex', 'Pecho', ['Tríceps'], INT,
    ['Juntá las mancuernas y apretalas entre sí.', 'Bajá al pecho sin separarlas.', 'Empujá apretando.'],
    ['', 'inclinado'], 3, 35)
fam('Press con agarre inverso', 'Pecho', ['Tríceps', 'Hombros'], AVA,
    ['Agarrá la barra con las palmas hacia vos.', 'Bajá hacia la parte baja del pecho.', 'Empujá sin abrir los codos.'],
    ['', 'inclinado', 'mancuernas'], 3, 40)
fam('Aperturas en máquina contractora', 'Pecho', [], PRI,
    ['Ajustá el asiento para que las manijas queden a la altura del pecho.', 'Cerrá los brazos apretando el pecho.', 'Volvé despacio.'],
    ['', 'unilateral', 'pausa'], 3, 30)
fam('Flexiones arqueras', 'Pecho', ['Tríceps', 'Core'], AVA,
    ['Manos bien abiertas.', 'Bajá hacia un lado estirando el otro brazo.', 'Volvé al centro y alterná.'],
    ['', 'rodillas'], 3, 35)
fam('Flexiones con palmada', 'Pecho', ['Tríceps'], AVA,
    ['Bajá como en una flexión.', 'Empujá explosivo hasta despegar las manos y aplaudí.', 'Aterrizá suave con los codos flexionados.'],
    ['', 'rodillas'], 3, 30)
fam('Flexiones en anillas', 'Pecho', ['Core', 'Tríceps'], AVA,
    ['Con las manos en las anillas, cuerpo recto.', 'Bajá sin dejar que las anillas se abran.', 'Empujá girando un poco las palmas hacia afuera arriba.'],
    ['', 'rodillas'], 3, 35)
fam('Flexiones con balón medicinal', 'Pecho', ['Tríceps', 'Core'], INT,
    ['Una mano sobre el balón y otra en el piso.', 'Bajá sin perder la línea del cuerpo.', 'Empujá y cambiá de mano.'],
    [''], 3, 35)
fam('Press de pecho en suelo con kettlebells', 'Pecho', ['Tríceps'], INT,
    ['Acostado en el piso, con una kettlebell en cada mano.', 'Apoyá los codos en cada repetición.', 'Empujá manteniendo las muñecas rectas.'],
    [''], 3, 35)
fam('Pullover con mancuerna cruzado en banco', 'Pecho', ['Espalda'], INT,
    ['Apoyá solo la espalda alta en el banco, con la cadera baja.', 'Llevá la mancuerna atrás de la cabeza.', 'Volvé por el mismo arco.'],
    [''], 3, 40)
fam('Lanzamiento de balón al pecho', 'Pecho', ['Tríceps', 'Cardio'], INT,
    ['Con el balón en el pecho, frente a una pared.', 'Lanzalo con fuerza.', 'Atrapalo y repetí.'],
    ['', 'sentado'], 3, 30)

# Espalda
fam('Jalón al pecho arrodillado', 'Espalda', ['Bíceps'], PRI,
    ['De rodillas frente a la polea alta.', 'Tirá llevando los codos hacia las costillas.', 'Volvé estirando los brazos.'],
    ['', 'unilateral'], 3, 35)
fam('Jalón tras nuca', 'Espalda', ['Hombros'], AVA,
    ['Usá poco peso y solo si tenés buena movilidad de hombros.', 'Bajá la barra detrás de la cabeza sin forzar el cuello.', 'Volvé despacio.'],
    [''], 3, 40)
fam('Remo con banda sentado', 'Espalda', ['Bíceps'], PRI,
    ['Sentado, con la banda pasada por los pies.', 'Tirá juntando los omóplatos.', 'Volvé despacio.'],
    ['', 'unilateral'], 3, 30)
fam('Remo Kroc', 'Espalda', ['Bíceps', 'Antebrazos'], AVA,
    ['Con una mancuerna pesada, apoyado en un banco.', 'Tirá con algo de impulso del cuerpo, controlando la bajada.', 'Hacé muchas repeticiones.'],
    [''], 3, 45)
fam('Remo Seal', 'Espalda', ['Bíceps'], INT,
    ['Boca abajo en un banco alto, con los brazos colgando.', 'Tirá el peso hacia el banco.', 'Bajá hasta estirar los brazos.'],
    ['barra', 'mancuernas'], 3, 40)
fam('Remo Yates', 'Espalda', ['Bíceps'], INT,
    ['Con el torso más erguido que en el remo clásico.', 'Agarre supino y tirá hacia el abdomen.', 'Bajá con control.'],
    [''], 4, 40)
fam('Remo en anillas', 'Espalda', ['Bíceps', 'Core'], INT,
    ['Colgado de las anillas con el cuerpo recto.', 'Tirá el pecho hacia las manos.', 'Bajá con control.'],
    ['', 'unilateral'], 3, 35)
fam('Remo gorila', 'Espalda', ['Core'], INT,
    ['Con dos kettlebells en el piso, entre los pies.', 'Inclinate con la espalda recta y remá alternando.', 'Mantené la cadera quieta.'],
    [''], 3, 40)
fam('Dominadas en anillas', 'Espalda', ['Bíceps', 'Core'], AVA,
    ['Colgado de las anillas.', 'Tirá dejando que las palmas giren hacia vos.', 'Bajá con control.'],
    [''], 3, 40)
fam('Dominadas escapulares', 'Espalda', [], PRI,
    ['Colgado de la barra con los brazos estirados.', 'Bajá los hombros sin flexionar los codos.', 'Volvé despacio.'],
    ['', 'pausa'], 3, 30)
fam('Muscle up', 'Espalda', ['Tríceps', 'Pecho'], AVA,
    ['Colgado, tirá con fuerza llevando la barra hacia la cadera.', 'Pasá el pecho por encima de la barra.', 'Terminá con un fondo.'],
    ['', 'en anillas'], 3, 45)
fam('Remo en máquina de palanca', 'Espalda', ['Bíceps'], PRI,
    ['Apoyá el pecho en la almohadilla.', 'Tirá llevando los codos atrás.', 'Volvé despacio.'],
    ['', 'unilateral', 'neutro'], 3, 40)
fam('Jalón en máquina de palanca', 'Espalda', ['Bíceps'], PRI,
    ['Sentado, con los muslos trabados.', 'Tirá las manijas hacia abajo.', 'Volvé despacio.'],
    ['', 'unilateral'], 3, 40)
fam('Extensión de espalda en banco romano', 'Espalda', ['Glúteos'], PRI,
    ['Trabá los pies y apoyá la cadera.', 'Bajá el torso con la espalda recta.', 'Subí hasta la línea del cuerpo.'],
    ['', 'disco', 'barra'], 3, 35)
fam('Jefferson curl', 'Espalda', ['Movilidad'], AVA,
    ['Parado sobre un cajón, con poco peso.', 'Redondeá la espalda vértebra por vértebra hacia abajo.', 'Subí despacio desenrollando.'],
    [''], 2, 40)
fam('Natación en el piso', 'Espalda', ['Hombros', 'Glúteos'], PRI,
    ['Boca abajo, con brazos y piernas despegados.', 'Mové brazos y piernas opuestos como nadando.', 'Mantené la mirada al piso.'],
    [''], 3, 30)

# Hombros
fam('Press de hombros en landmine arrodillado', 'Hombros', ['Core'], INT,
    ['Arrodillado, con la barra en el hombro.', 'Empujá hacia arriba y adelante.', 'Bajá con control.'],
    ['', 'unilateral'], 3, 35)
fam('Press de hombros con kettlebell boca abajo', 'Hombros', ['Antebrazos'], INT,
    ['Sostené la kettlebell con la base hacia arriba.', 'Empujá arriba manteniéndola equilibrada.', 'Bajá despacio.'],
    [''], 3, 35)
fam('Press Scott', 'Hombros', ['Tríceps'], INT,
    ['Sentado, con las mancuernas a los costados de los hombros y los codos atrás.', 'Empujá hacia arriba y adelante.', 'Bajá con control.'],
    [''], 3, 35)
fam('Elevaciones laterales en polea por detrás', 'Hombros', [], INT,
    ['Con el cable pasando por detrás del cuerpo.', 'Subí el brazo al costado hasta la altura del hombro.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Elevaciones laterales parciales', 'Hombros', [], PRI,
    ['Hacé solo la mitad de abajo del recorrido.', 'Mantené la tensión todo el tiempo.', 'Muchas repeticiones sin parar.'],
    [''], 3, 30)
fam('Elevación lateral con codo flexionado', 'Hombros', [], PRI,
    ['Codos a 90 grados y antebrazos al frente.', 'Subí los codos a los costados.', 'Bajá despacio.'],
    ['', 'maquina'], 3, 30)
fam('Remo al mentón en polea con cuerda', 'Hombros', ['Espalda'], INT,
    ['Con la cuerda en polea baja.', 'Tirá hacia el pecho con los codos altos.', 'Bajá despacio.'],
    [''], 3, 35)
fam('Paso de disco alrededor de la cabeza', 'Hombros', ['Core'], PRI,
    ['Sostené el disco con las dos manos.', 'Pasalo alrededor de la cabeza cerca del cuerpo.', 'Alterná el sentido.'],
    [''], 3, 30)
fam('Elevación W', 'Hombros', ['Espalda'], PRI,
    ['Boca abajo en un banco inclinado, con los codos flexionados.', 'Subí formando una W con los brazos.', 'Bajá despacio.'],
    ['', 'banda'], 3, 30)
fam('Elevación T', 'Hombros', ['Espalda'], PRI,
    ['Boca abajo, con los brazos abiertos.', 'Subí los brazos formando una T.', 'Bajá despacio.'],
    ['', 'mancuernas'], 3, 30)
fam('Separación de banda', 'Hombros', ['Espalda'], PRI,
    ['Agarrá la banda frente al pecho con los brazos estirados.', 'Separá las manos juntando los omóplatos.', 'Volvé despacio.'],
    ['', 'supino', 'diagonal'], 3, 25)
fam('Press de hombros sentado en el piso', 'Hombros', ['Core'], INT,
    ['Sentado con las piernas cruzadas.', 'Empujá el peso arriba sin arquear la espalda.', 'Bajá con control.'],
    ['mancuernas', 'kettlebell'], 3, 35)

# Bíceps
fam('Curl de bíceps en banco Scott con cable', 'Bíceps', [], PRI,
    ['Apoyá los brazos en el banco frente a la polea baja.', 'Subí sin despegar los brazos.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Curl Waiter', 'Bíceps', [], INT,
    ['Sostené una mancuerna por un extremo con las dos manos, como una bandeja.', 'Subí sin mover los codos.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Curl con cuerda', 'Bíceps', ['Antebrazos'], PRI,
    ['Agarrá la cuerda en polea baja con agarre neutro.', 'Subí separando las puntas arriba.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Curl en TRX', 'Bíceps', [], PRI,
    ['Inclinado hacia atrás, con los brazos estirados.', 'Flexioná los codos llevando las manos a la frente.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Curl de bíceps acostado en polea', 'Bíceps', [], INT,
    ['Acostado frente a la polea alta.', 'Flexioná los codos hacia la frente.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Curl de bíceps en máquina con agarre neutro', 'Bíceps', ['Antebrazos'], PRI,
    ['Apoyá los brazos en la almohadilla.', 'Subí sin despegarlos.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Curl con kettlebell por los cuernos', 'Bíceps', [], PRI,
    ['Agarrá la kettlebell de los cuernos.', 'Subí con los codos pegados.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Curl de bíceps con toalla', 'Bíceps', ['Antebrazos'], PRI,
    ['Pasá una toalla por el agarre de una kettlebell o polea.', 'Subí apretando la toalla.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Chin up isométrico', 'Bíceps', ['Espalda'], INT,
    ['Con agarre supino, subí hasta tener el mentón sobre la barra.', 'Sostené la posición.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Curl Spider en banco Scott', 'Bíceps', [], INT,
    ['Apoyá el pecho en el lado vertical del banco Scott.', 'Subí con los brazos colgando verticales.', 'Bajá despacio.'],
    ['barra', 'mancuernas'], 3, 30)

# Tríceps
fam('Extensión de tríceps acostado en polea', 'Tríceps', [], INT,
    ['Acostado con la cabeza hacia la polea.', 'Extendé los brazos sin mover los codos.', 'Volvé despacio.'],
    ['', 'cuerda'], 3, 30)
fam('Extensión de tríceps cruzada', 'Tríceps', [], INT,
    ['Con dos poleas altas, agarrá los cables cruzados.', 'Extendé los brazos hacia abajo y afuera.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Extensión de tríceps en TRX', 'Tríceps', ['Core'], INT,
    ['Inclinado hacia adelante, con las manos frente a la frente.', 'Extendé los brazos alejando el cuerpo.', 'Volvé flexionando los codos.'],
    [''], 3, 30)
fam('Fondos en máquina asistida', 'Tríceps', ['Pecho'], PRI,
    ['Arrodillado en la plataforma, con las manos en las barras.', 'Bajá hasta unos 90 grados de codo.', 'Empujá hasta estirar.'],
    [''], 3, 35)
fam('Press de tríceps en máquina sentado', 'Tríceps', ['Pecho'], PRI,
    ['Sentado, con las manijas a los costados.', 'Empujá hacia abajo extendiendo los codos.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Extensión de tríceps con kettlebell sobre la cabeza', 'Tríceps', [], PRI,
    ['Sostené la kettlebell de los cuernos detrás de la cabeza.', 'Extendé los brazos.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Rompecráneos con barra en banco inclinado', 'Tríceps', [], INT,
    ['En banco inclinado, con la barra arriba.', 'Bajá por detrás de la cabeza flexionando los codos.', 'Extendé sin mover los brazos.'],
    [''], 3, 35)
fam('Extensión de tríceps con banda por encima de la cabeza', 'Tríceps', [], PRI,
    ['Pisá la banda y llevala detrás de la cabeza.', 'Extendé los brazos hacia arriba.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Patada de tríceps en banco inclinado', 'Tríceps', [], INT,
    ['Boca abajo en un banco inclinado, con los brazos pegados al cuerpo.', 'Extendé los antebrazos hacia atrás.', 'Volvé despacio.'],
    [''], 3, 30)

# Piernas
fam('Sentadilla con talones elevados', 'Piernas', [], INT,
    ['Apoyá los talones sobre una cuña o discos.', 'Bajá con el torso vertical y las rodillas hacia adelante.', 'Subí empujando con todo el pie.'],
    ['', 'mancuernas', 'barra', 'kettlebell'], 3, 40)
fam('Sentadilla Anderson', 'Piernas', ['Glúteos'], AVA,
    ['Empezá con la barra apoyada en los soportes, a la altura del fondo.', 'Subí desde abajo sin rebote.', 'Volvé a apoyar en cada repetición.'],
    [''], 4, 50)
fam('Sentadilla 1 y 1/4', 'Piernas', ['Glúteos'], AVA,
    ['Bajá completo, subí un cuarto y volvé a bajar.', 'Después subí completo.', 'Eso cuenta como una repetición.'],
    ['barra', 'mancuerna'], 3, 50)
fam('Sentadilla en landmine', 'Piernas', ['Glúteos', 'Core'], PRI,
    ['Sostené la punta de la barra frente al pecho.', 'Bajá con el torso erguido.', 'Subí empujando el piso.'],
    [''], 3, 40)
fam('Sentadilla split', 'Piernas', ['Glúteos'], PRI,
    ['Con un pie adelante y otro atrás.', 'Bajá en vertical.', 'Subí sin mover los pies.'],
    ['', 'mancuernas', 'kettlebell', 'barra'], 3, 40)
fam('Sentadilla de pared con pelota', 'Piernas', ['Glúteos'], PRI,
    ['Con una pelota suiza entre la espalda y la pared.', 'Bajá rodando la pelota.', 'Subí empujando el piso.'],
    ['', 'mancuernas'], 3, 35)
fam('Prensa horizontal', 'Piernas', ['Glúteos'], PRI,
    ['Sentado, con los pies en la plataforma.', 'Bajá hasta unos 90 grados de rodilla.', 'Empujá sin trabar las rodillas.'],
    ['', 'unilateral'], 3, 40)
fam('Zancada en reversa con déficit', 'Piernas', ['Glúteos'], INT,
    ['Parado sobre un disco o escalón.', 'Da un paso atrás bajando más que en la zancada común.', 'Volvé empujando con el pie de adelante.'],
    ['mancuernas'], 3, 40)
fam('Zancada en curtsy', 'Glúteos', ['Piernas'], INT,
    ['Cruzá una pierna por detrás en diagonal.', 'Bajá con el torso erguido.', 'Volvé y cambiá de lado.'],
    ['mancuerna', 'kettlebell'], 3, 40)
fam('Patinador en una pierna', 'Piernas', ['Glúteos'], AVA,
    ['Parado en una pierna, llevá la otra hacia atrás flexionada.', 'Bajá hasta que la rodilla de atrás toque una colchoneta.', 'Subí sin apoyar.'],
    ['', 'mancuernas'], 3, 40)
fam('Extensión de rodilla en banda', 'Piernas', [], PRI,
    ['Con la banda detrás de la rodilla, sujeta adelante.', 'Estirá la rodilla contra la banda.', 'Volvé despacio.'],
    [''], 3, 25)
fam('Puente isquiotibial con talones en banco', 'Piernas', ['Glúteos'], PRI,
    ['Acostado, con los talones sobre un banco y las rodillas casi estiradas.', 'Subí la cadera empujando con los talones.', 'Bajá despacio.'],
    ['', 'unilateral'], 3, 30)
fam('Good morning en polea', 'Piernas', ['Glúteos', 'Espalda'], INT,
    ['De espaldas a la polea baja, con la cuerda sobre los hombros.', 'Llevá la cadera atrás con la espalda recta.', 'Volvé extendiendo la cadera.'],
    [''], 3, 35)
fam('Peso muerto rumano con banda', 'Piernas', ['Glúteos'], PRI,
    ['Pisá la banda y agarrala con las dos manos.', 'Llevá la cadera atrás con la espalda recta.', 'Volvé apretando los glúteos.'],
    [''], 3, 35)
fam('Glute ham raise', 'Piernas', ['Glúteos'], AVA,
    ['En la máquina GHD, con los pies trabados.', 'Bajá el torso hasta la horizontal.', 'Subí flexionando las rodillas.'],
    ['', 'disco'], 3, 40)
fam('Sentadilla goblet con pausa abajo', 'Piernas', ['Glúteos'], PRI,
    ['Bajá a la sentadilla con el peso en el pecho.', 'Quedate 3 segundos abajo.', 'Subí sin perder la postura.'],
    [''], 3, 45)
fam('Saltos en profundidad', 'Piernas', ['Glúteos'], AVA,
    ['Dejate caer desde un cajón bajo.', 'Al tocar el piso, saltá lo más rápido y alto posible.', 'Aterrizá suave.'],
    [''], 3, 30)
fam('Saltos con rodillas al pecho', 'Piernas', ['Core', 'Cardio'], INT,
    ['Saltá llevando las rodillas al pecho.', 'Aterrizá suave.', 'Encadená los saltos.'],
    [''], 3, 30)
fam('Saltos laterales sobre valla', 'Piernas', ['Cardio'], INT,
    ['De costado a una valla baja.', 'Saltá de un lado al otro con los pies juntos.', 'Aterrizá suave.'],
    [''], 3, 30)
fam('Zancadas con salto alternado', 'Piernas', ['Glúteos', 'Cardio'], INT,
    ['En posición de zancada.', 'Saltá y cambiá de pierna en el aire.', 'Aterrizá suave en zancada.'],
    [''], 3, 30)
fam('Sentadilla búlgara con pie de adelante elevado', 'Piernas', ['Glúteos'], AVA,
    ['Con los dos pies elevados: el de atrás en el banco y el de adelante en un disco.', 'Bajá más profundo que en la búlgara común.', 'Subí empujando con el pie de adelante.'],
    ['', 'mancuernas'], 3, 45)
fam('Sentadilla en pared con elevación de pierna', 'Piernas', [], INT,
    ['En sentadilla contra la pared, con las rodillas a 90 grados.', 'Despegá un pie del piso unos segundos.', 'Alterná.'],
    [''], 3, 40)

# Glúteos
fam('Hip thrust con banda de resistencia', 'Glúteos', [], PRI,
    ['Con la banda sobre la cadera, sujeta al piso.', 'Subí la cadera contra la banda.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Puente de glúteos con marcha', 'Glúteos', ['Core'], INT,
    ['Arriba en el puente, despegá un pie.', 'Alterná sin bajar la cadera.', 'Mantené la pelvis nivelada.'],
    ['', 'banda'], 3, 30)
fam('Patada de glúteo de pie en máquina', 'Glúteos', [], PRI,
    ['Apoyado en la máquina, con el pie en la plataforma.', 'Empujá hacia atrás extendiendo la cadera.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Hip thrust a una pierna con pausa', 'Glúteos', [], AVA,
    ['Espalda apoyada en el banco y un solo pie en el piso.', 'Subí la cadera y sostené 2 segundos arriba.', 'Bajá despacio.'],
    [''], 3, 35)
fam('Elevación de cadera lateral', 'Glúteos', ['Core'], INT,
    ['En plancha lateral sobre las rodillas.', 'Subí y bajá la cadera.', 'Mantené la línea del cuerpo.'],
    [''], 3, 30)
fam('Sentadilla sumo con déficit', 'Glúteos', ['Piernas'], INT,
    ['Con los pies sobre dos cajones o discos.', 'Bajá con el peso entre las piernas más allá de los pies.', 'Subí apretando los glúteos.'],
    ['mancuerna', 'kettlebell'], 3, 40)
fam('Step up con rodilla arriba', 'Glúteos', ['Piernas'], PRI,
    ['Subí al cajón con una pierna.', 'Arriba, llevá la otra rodilla al pecho.', 'Bajá con control.'],
    ['', 'mancuernas'], 3, 35)
fam('Peso muerto a una pierna con apoyo', 'Glúteos', ['Piernas'], PRI,
    ['Apoyá una mano en la pared para equilibrarte.', 'Inclinate llevando la otra pierna atrás.', 'Volvé apretando el glúteo.'],
    [''], 3, 35)

# Core
fam('Plancha con caminata lateral', 'Core', ['Hombros'], INT,
    ['En plancha alta.', 'Mové manos y pies hacia un lado.', 'Volvé al otro lado.'],
    [''], 3, 30)
fam('Plancha con pierna elevada', 'Core', ['Glúteos'], INT,
    ['En plancha sobre antebrazos.', 'Despegá una pierna sin rotar la cadera.', 'Alterná.'],
    [''], 3, 30)
fam('Plancha con rodilla al codo', 'Core', [], INT,
    ['En plancha alta.', 'Llevá una rodilla hacia el codo del mismo lado.', 'Alterná.'],
    [''], 3, 30)
fam('Abdominales tijera', 'Core', [], PRI,
    ['Boca arriba, con las piernas estiradas y despegadas.', 'Cruzá las piernas alternando arriba y abajo.', 'Mantené la lumbar pegada.'],
    ['', 'vertical'], 3, 30)
fam('Patadas de aleteo', 'Core', [], PRI,
    ['Boca arriba, con las piernas despegadas.', 'Mové las piernas arriba y abajo alternando.', 'Mantené la lumbar pegada.'],
    [''], 3, 30)
fam('Abdominales con toque de talones', 'Core', [], PRI,
    ['Boca arriba, con las rodillas flexionadas y los hombros despegados.', 'Tocá un talón y después el otro inclinando el torso.', 'No apoyes los hombros.'],
    [''], 3, 30)
fam('Crunch con piernas elevadas', 'Core', [], PRI,
    ['Boca arriba, con las piernas en el aire a 90 grados.', 'Despegá los hombros hacia las rodillas.', 'Bajá despacio.'],
    ['', 'disco'], 3, 30)
fam('Navaja', 'Core', [], INT,
    ['Boca arriba, con brazos y piernas estirados.', 'Subí a la vez el torso y las piernas.', 'Bajá despacio.'],
    ['', 'alterna'], 3, 30)
fam('Abdominales en banco romano', 'Core', [], INT,
    ['Sentado en el banco romano, con los pies trabados.', 'Bajá el torso hacia atrás.', 'Subí con el abdomen.'],
    ['', 'disco'], 3, 30)
fam('Rotación de torso', 'Core', [], PRI,
    ['De costado a la polea o al anclaje, con el agarre a la altura del pecho.', 'Girá el torso con los brazos estirados.', 'Volvé despacio.'],
    ['polea', 'banda'], 3, 30)
fam('Flexión lateral de tronco', 'Core', [], PRI,
    ['De pie, con un peso en una mano.', 'Inclinate hacia ese lado.', 'Volvé con el oblicuo contrario.'],
    ['mancuerna', 'polea', 'kettlebell'], 3, 30)
fam('Abdominales en máquina de rotación', 'Core', [], PRI,
    ['Sentado, con el torso contra las almohadillas.', 'Girá hacia un lado.', 'Volvé despacio.'],
    [''], 3, 30)
fam('Plancha inversa', 'Core', ['Glúteos', 'Hombros'], INT,
    ['Sentado, con las manos atrás.', 'Subí la cadera hasta que el cuerpo quede en línea.', 'Sostené.'],
    [''], 3, 30)
fam('Plancha en antebrazos con rodillo', 'Core', ['Hombros'], AVA,
    ['En plancha con los antebrazos sobre un rodillo.', 'Llevá el rodillo adelante y atrás.', 'No dejes caer la cadera.'],
    [''], 3, 30)
fam('Paseo con kettlebell en rack', 'Core', ['Hombros'], INT,
    ['Con la kettlebell apoyada en el pecho y el hombro.', 'Caminá sin inclinarte.', 'Cambiá de lado.'],
    ['', 'unilateral'], 3, 40)
fam('Abdominales con pelota suiza', 'Core', [], PRI,
    ['Acostado sobre la pelota, con la zona lumbar apoyada.', 'Despegá los hombros.', 'Bajá despacio.'],
    ['', 'disco'], 3, 30)
fam('Pase de pelota de manos a pies', 'Core', [], INT,
    ['Boca arriba con una pelota en las manos.', 'Subí brazos y piernas y pasá la pelota a los pies.', 'Bajá y repetí.'],
    [''], 3, 30)
fam('Body saw', 'Core', ['Hombros'], AVA,
    ['En plancha sobre antebrazos, con los pies en deslizadores.', 'Movete hacia atrás y adelante.', 'Mantené la línea.'],
    [''], 3, 30)
fam('Bird dog con remo', 'Core', ['Espalda'], INT,
    ['En cuatro apoyos con una mancuerna.', 'Estirá la pierna opuesta y remá con la mano libre.', 'Volvé y repetí.'],
    [''], 3, 30)

# Antebrazos y agarre
fam('Paseo con agarre de pinza', 'Antebrazos', [], INT,
    ['Agarrá un disco con los dedos, del lado liso.', 'Caminá sin soltarlo.', 'Cambiá de mano.'],
    [''], 3, 30)
fam('Sostén de barra gruesa', 'Antebrazos', [], INT,
    ['Agarrá una barra con agarre grueso.', 'Sostené con los brazos estirados.', 'Mantené el tiempo indicado.'],
    [''], 3, 30)
fam('Curl de dedos', 'Antebrazos', [], PRI,
    ['Dejá rodar la barra hasta la punta de los dedos.', 'Cerrá la mano subiendo la barra.', 'Repetí despacio.'],
    [''], 3, 25)
fam('Palanca de muñeca', 'Antebrazos', [], PRI,
    ['Agarrá un martillo o una mancuerna de un extremo.', 'Inclinala adelante y atrás con la muñeca.', 'Mantené el codo quieto.'],
    [''], 3, 25)
fam('Extensión de dedos con banda', 'Antebrazos', [], PRI,
    ['Pasá una banda chica alrededor de los dedos.', 'Abrí la mano contra la banda.', 'Cerrá despacio.'],
    [''], 3, 20)
fam('Sostén de kettlebell boca abajo', 'Antebrazos', ['Hombros'], INT,
    ['Sostené la kettlebell con la base hacia arriba.', 'Mantenela equilibrada con el codo a 90 grados.', 'Sostené el tiempo indicado.'],
    [''], 3, 25)
fam('Paseo con barra en agarre de dedos', 'Antebrazos', [], AVA,
    ['Agarrá la barra solo con los dedos.', 'Caminá sin soltarla.', 'Bajá con control.'],
    [''], 3, 30)

# Pantorrillas
fam('Elevación de talones en Smith a una pierna', 'Pantorrillas', [], INT,
    ['Con la barra en la espalda y un solo pie en el escalón.', 'Subí lo más alto posible.', 'Bajá despacio.'],
    [''], 3, 30)
fam('Elevación de talones en escalón sin peso', 'Pantorrillas', [], PRI,
    ['Apoyá la punta de los pies en un escalón.', 'Subí y bajá despacio.', 'Agarrate de una baranda.'],
    ['', 'unilateral'], 3, 25)
fam('Elevación de talones sentado con mancuerna', 'Pantorrillas', [], PRI,
    ['Sentado, con la mancuerna sobre la rodilla.', 'Subí el talón.', 'Bajá despacio.'],
    [''], 3, 25)
fam('Saltos con soga en un pie', 'Pantorrillas', ['Cardio'], INT,
    ['Saltá la soga apoyando un solo pie.', 'Alterná cada cierta cantidad.', 'Aterrizá suave.'],
    [''], 3, 30)
fam('Elevación de tibial en pared', 'Pantorrillas', [], PRI,
    ['Espalda apoyada en la pared, con los pies adelante.', 'Subí la punta de los pies.', 'Bajá despacio.'],
    [''], 3, 25)

# Cuerpo completo
fam('Thruster con kettlebell doble', 'Cuerpo completo', ['Piernas', 'Hombros'], AVA,
    ['Con dos kettlebells en rack.', 'Bajá a la sentadilla y empujá arriba al subir.', 'Volvé al rack.'],
    [''], 3, 45)
fam('Sentadilla con press tras nuca', 'Cuerpo completo', ['Piernas', 'Hombros'], AVA,
    ['Con la barra en la espalda, agarre abierto.', 'Bajá a la sentadilla y al subir empujá la barra arriba.', 'Volvé a la espalda con control.'],
    [''], 3, 45)
fam('Burpee al cajón', 'Cuerpo completo', ['Cardio', 'Piernas'], AVA,
    ['Hacé un burpee frente al cajón.', 'Saltá arriba del cajón.', 'Bajá y repetí.'],
    [''], 3, 40)
fam('Burpee con dominada', 'Cuerpo completo', ['Espalda', 'Cardio'], AVA,
    ['Hacé un burpee debajo de la barra.', 'Saltá y hacé una dominada.', 'Bajá y repetí.'],
    [''], 3, 45)
fam('Clean and press', 'Cuerpo completo', ['Hombros', 'Piernas'], INT,
    ['Llevá el peso del piso al hombro.', 'Empujalo arriba.', 'Bajalo con control.'],
    ['mancuerna', 'kettlebell', 'sandbag'], 3, 40)
fam('Snatch alterno', 'Cuerpo completo', ['Hombros', 'Glúteos'], INT,
    ['Llevá el peso del piso a arriba de la cabeza en un solo movimiento.', 'Bajalo y cambiá de mano.', 'Mantené la espalda recta.'],
    ['mancuerna', 'kettlebell'], 3, 40)
fam('Del piso arriba de la cabeza', 'Cuerpo completo', ['Piernas', 'Hombros'], AVA,
    ['Llevá el peso del piso a arriba de la cabeza, con buena técnica.', 'Bloqueá arriba.', 'Bajá con control.'],
    ['barra', 'disco', 'mancuerna'], 3, 45)
fam('Bear complex', 'Cuerpo completo', ['Piernas', 'Hombros', 'Espalda'], AVA,
    ['Encadená cargada, sentadilla frontal, press, sentadilla trasera y press tras nuca.', 'Eso es una repetición.', 'Usá poco peso.'],
    [''], 3, 60)
fam('Complejo con barra', 'Cuerpo completo', ['Piernas', 'Espalda'], INT,
    ['Encadená remo, cargada, press, sentadilla y peso muerto sin soltar la barra.', 'Hacé las repeticiones de cada uno.', 'Descansá al final.'],
    [''], 3, 60)
fam('Complejo con mancuernas', 'Cuerpo completo', ['Piernas', 'Hombros'], INT,
    ['Encadená remo, cargada, press, sentadilla y zancada sin soltar las mancuernas.', 'Hacé las repeticiones de cada uno.', 'Descansá al final.'],
    [''], 3, 60)
fam('Lanzamiento de balón hacia atrás', 'Cuerpo completo', ['Glúteos', 'Hombros'], INT,
    ['Con el balón entre las piernas, en media sentadilla.', 'Extendé la cadera y lanzalo hacia atrás por encima de la cabeza.', 'Buscalo y repetí.'],
    [''], 3, 30)
fam('Arrastre de trineo con cuerda', 'Cuerpo completo', ['Espalda', 'Bíceps'], INT,
    ['Con una cuerda atada a un trineo, tirá mano sobre mano.', 'Mantené la cadera baja.', 'Seguí hasta traer el trineo.'],
    [''], 3, 40)
fam('Levantamiento de neumático', 'Cuerpo completo', ['Piernas', 'Espalda'], AVA,
    ['Agarrá el neumático por abajo, con la espalda recta.', 'Empujá con las piernas y llevalo al pecho.', 'Empujalo para darlo vuelta.'],
    [''], 3, 40)

# Cardio
fam('Intervalos en bicicleta', 'Cardio', ['Piernas'], INT,
    ['Hacé tramos cortos a máxima intensidad.', 'Recuperá pedaleando suave.', 'Repetí la cantidad indicada.'],
    ['', 'tabata'], 1, 600)
fam('Remo ergómetro por distancia', 'Cardio', ['Espalda', 'Piernas'], INT,
    ['Elegí la distancia del plan.', 'Mantené un ritmo constante.', 'Respirá con el movimiento.'],
    [''], 1, 900)
fam('Trote suave', 'Cardio', ['Piernas'], PRI,
    ['Trotá a un ritmo que te permita hablar.', 'Pasos cortos y relajados.', 'Mantené la postura erguida.'],
    ['', 'en cinta'], 1, 1200)
fam('Fartlek', 'Cardio', ['Piernas'], INT,
    ['Corré alternando ritmos sin parar.', 'Aumentá en tramos que elijas.', 'Volvé a un ritmo cómodo para recuperar.'],
    [''], 1, 1200)
fam('Bicicleta al aire libre', 'Cardio', ['Piernas'], PRI,
    ['Ajustá la altura del asiento antes de salir.', 'Pedaleá a ritmo constante.', 'Respetá las normas de tránsito.'],
    [''], 1, 2400)
fam('Rounds en bolsa de boxeo', 'Cardio', ['Hombros', 'Core'], INT,
    ['En guardia frente a la bolsa.', 'Combiná golpes girando la cadera.', 'Movete sin parar durante el round.'],
    [''], 3, 120)
fam('Marcha rápida en el lugar', 'Cardio', [], PRI,
    ['Marchá en el lugar subiendo las rodillas.', 'Mové los brazos.', 'Mantené el ritmo.'],
    [''], 3, 60)
fam('Escalador cruzado', 'Cardio', ['Core'], INT,
    ['En plancha alta.', 'Llevá cada rodilla hacia el codo opuesto, rápido.', 'Mantené la cadera baja.'],
    [''], 3, 30)
fam('Saltos de tijera', 'Cardio', ['Piernas'], INT,
    ['En posición de zancada.', 'Saltá cambiando las piernas.', 'Aterrizá suave.'],
    [''], 3, 30)
fam('Saltos con pies juntos', 'Cardio', ['Pantorrillas'], PRI,
    ['Saltá adelante y atrás con los pies juntos.', 'Aterrizá suave.', 'Mantené el ritmo.'],
    ['', 'de lado a lado'], 3, 30)
fam('Correr hacia atrás', 'Cardio', ['Piernas'], INT,
    ['Corré hacia atrás con pasos cortos.', 'Mirá por encima del hombro.', 'Mantené el torso apenas inclinado.'],
    [''], 3, 30)
fam('Desplazamiento lateral rápido', 'Cardio', ['Piernas'], PRI,
    ['En media sentadilla, desplazate de costado.', 'No cruces los pies.', 'Volvé al otro lado.'],
    [''], 3, 30)
fam('Burpee con salto lateral', 'Cardio', ['Cuerpo completo'], INT,
    ['Hacé un burpee.', 'Al subir, saltá de costado sobre una línea.', 'Repetí del otro lado.'],
    [''], 3, 40)
fam('Saltos de esquiador', 'Cardio', ['Piernas'], PRI,
    ['Saltá de un lado al otro con los pies juntos.', 'Flexioná las rodillas al caer.', 'Mantené el ritmo.'],
    [''], 3, 30)

# Movilidad
fam('Estiramiento de psoas en zancada', 'Movilidad', ['Piernas'], PRI,
    ['En zancada baja, con la rodilla de atrás apoyada.', 'Llevá la cadera adelante.', 'Respirá y sostené.'],
    [''], 2, 30)
fam('Estiramiento lateral de tronco', 'Movilidad', ['Core'], PRI,
    ['De pie, con un brazo arriba.', 'Inclinate hacia el lado contrario.', 'Respirá y sostené.'],
    ['', 'sentado'], 2, 30)
fam('Estiramiento de bíceps', 'Movilidad', ['Bíceps'], PRI,
    ['Apoyá la mano en la pared con el brazo estirado.', 'Girá el cuerpo hacia afuera.', 'Respirá y sostené.'],
    [''], 2, 30)
fam('Estiramiento de antebrazos en la pared', 'Movilidad', ['Antebrazos'], PRI,
    ['Apoyá la palma en la pared con los dedos hacia abajo.', 'Mantené el brazo estirado.', 'Respirá y sostené.'],
    [''], 2, 30)
fam('Estiramiento de espalda baja', 'Movilidad', ['Espalda'], PRI,
    ['Acostado, llevá las rodillas al pecho.', 'Abrazalas suave.', 'Respirá y sostené.'],
    ['', 'con giro'], 2, 30)
fam('Postura del bebé feliz', 'Movilidad', ['Glúteos'], PRI,
    ['Acostado, agarrá los pies con las rodillas abiertas.', 'Llevá las rodillas hacia las axilas.', 'Respirá y relajá.'],
    [''], 2, 45)
fam('Estiramiento de cuádriceps en sofá', 'Movilidad', ['Piernas'], INT,
    ['Con la rodilla en el piso y el empeine apoyado en un sofá o pared.', 'Subí el torso.', 'Respirá y sostené.'],
    [''], 2, 45)
fam('Movilidad de hombro con banda', 'Movilidad', ['Hombros'], PRI,
    ['Con la banda sujeta arriba, agarrala con una mano.', 'Alejate y dejá que estire el hombro.', 'Respirá y movete despacio.'],
    ['', 'por detrás'], 2, 45)
fam('Sentadilla goblet de movilidad', 'Movilidad', ['Piernas'], PRI,
    ['Bajá a la sentadilla con un peso liviano en el pecho.', 'Empujá las rodillas con los codos.', 'Movete despacio de un lado al otro.'],
    [''], 2, 45)
fam('Círculos de cadera en cuatro apoyos', 'Movilidad', ['Glúteos'], PRI,
    ['En cuatro apoyos.', 'Dibujá círculos con una rodilla.', 'Cambiá de sentido y de lado.'],
    [''], 2, 30)
fam('Estiramiento de isquiotibiales en puerta', 'Movilidad', ['Piernas'], PRI,
    ['Acostado en el marco de una puerta, con una pierna apoyada arriba.', 'Acercate hasta sentir el estiramiento.', 'Respirá y sostené.'],
    [''], 2, 45)
fam('Rodamiento de columna', 'Movilidad', ['Core'], PRI,
    ['Sentado, abrazá las rodillas.', 'Rodá hacia atrás sobre la espalda.', 'Volvé a sentarte.'],
    [''], 2, 30)
fam('Saludo al sol', 'Movilidad', ['Cuerpo completo'], PRI,
    ['Encadená las posturas con la respiración.', 'Movete despacio.', 'Repetí la secuencia.'],
    [''], 2, 90)
fam('Estiramiento de rotadores de hombro', 'Movilidad', ['Hombros'], PRI,
    ['Acostado de costado, con el brazo a 90 grados.', 'Bajá el antebrazo hacia el piso con la otra mano.', 'Respirá y sostené.'],
    [''], 2, 30)
fam('Rotación de tobillos', 'Movilidad', ['Pantorrillas'], PRI,
    ['Sentado o de pie, despegá un pie.', 'Dibujá círculos con el tobillo.', 'Cambiá de sentido.'],
    [''], 2, 30)
fam('Postura del guerrero', 'Movilidad', ['Piernas'], PRI,
    ['En zancada, con los brazos arriba.', 'Bajá la cadera.', 'Respirá y sostené.'],
    ['', 'II'], 2, 45)
fam('Postura del triángulo', 'Movilidad', ['Piernas', 'Core'], PRI,
    ['Con las piernas abiertas, inclinate hacia un lado.', 'Apoyá la mano en la pierna y el otro brazo arriba.', 'Respirá y sostené.'],
    [''], 2, 45)

# Variants that are words, not equipment keys: the suffix is the word itself
WORD_CUES = {
    'en cinta': 'En cinta, regulá la velocidad y la inclinación antes de empezar.',
    'intervalos': 'Alterná tramos rápidos y lentos según el plan.',
    'en cuesta': 'En cuesta, acortá el paso y mantené el torso apenas inclinado.',
    'con peso': 'Usá una mochila o un chaleco que no cambie tu postura.',
    'reclinada': 'En la reclinada, apoyá bien la espalda en el respaldo.',
    'doble salto': 'En el doble salto, la soga pasa dos veces por cada salto.',
    'sin salto': 'Sin salto, abrí un pie por vez: es de bajo impacto.',
    'con trineo': 'Con trineo, empezá con poca carga y aumentá de a poco.',
    'de a dos escalones': 'Subí de a dos escalones apoyando todo el pie.',
    'acostado con banda': 'Acostado, pasá una banda por la planta del pie y llevá la pierna hacia vos.',
    'acostado de costado': 'Acostado de costado, mantené la cadera apilada.',
    'arrodillado': 'Arrodillado, apoyá una colchoneta bajo la rodilla.',
    'con brazo arriba': 'Llevá el brazo del lado de atrás hacia arriba y hacia el otro lado.',
    'con rodilla flexionada': 'Con la rodilla flexionada, el estiramiento se corre hacia abajo.',
    'en escalón': 'En un escalón, dejá caer el talón por debajo del borde.',
    'mariposa': 'En mariposa, juntá las plantas de los pies y bajá las rodillas.',
    'con banda': 'Usá una banda para ayudarte a llegar más lejos sin forzar.',
    'en el piso': 'En el piso, apoyá toda la espalda y movete despacio.',
    'colgado': 'Colgado de la barra, relajá los hombros y respirá.',
    'rotación': 'Girá la cabeza hacia un lado y después hacia el otro.',
    'con brazos al costado': 'Con los brazos al costado del cuerpo, relajá los hombros.',
    'pedaleando': 'Alterná flexionando una rodilla y la otra.',
    'esfinge': 'En esfinge, apoyá los antebrazos: es una versión más suave.',
    'en cuádriceps': 'Boca abajo, con el rodillo bajo los muslos.',
    'en isquiotibiales': 'Sentado, con el rodillo bajo la parte de atrás de los muslos.',
    'en pantorrillas': 'Sentado, con el rodillo bajo las pantorrillas.',
    'en glúteos': 'Sentado sobre el rodillo, inclinado hacia un lado.',
    'en espalda alta': 'Boca arriba, con el rodillo bajo la espalda alta y los brazos cruzados.',
    'en dorsales': 'De costado, con el rodillo bajo la axila.',
    'en aductores': 'Boca abajo, con el rodillo bajo la cara interna del muslo.',
    'en banda iliotibial': 'De costado, con el rodillo bajo el costado del muslo.',
    'en planta del pie': 'Parado, rodá la pelota bajo la planta del pie.',
    'en pecho': 'Contra la pared, con la pelota bajo el pecho cerca del hombro.',
    'con inclinación': 'Inclinate hacia adelante sobre la pierna de adelante.',
    'con apoyo': 'Agarrate de un apoyo para mantener el equilibrio.',
    'con flexión': 'Al llegar a la plancha, hacé una flexión de brazos.',
    'en anillas': 'En anillas el agarre es libre: dejá que las muñecas giren.',
    'cuerda': 'Con cuerda, separá las puntas al final.',
    'diagonal': 'En diagonal, llevá una mano arriba y la otra abajo.',
    'vertical': 'En vertical, cruzá las piernas a los lados.',
    'tabata': 'En Tabata: 20 segundos fuerte y 10 suave, 8 veces.',
    'con giro': 'Dejá caer las rodillas hacia un lado y después hacia el otro.',
    'por detrás': 'Por detrás, la banda tira del brazo hacia atrás.',
    'II': 'En la II, los brazos van abiertos a la altura de los hombros.',
    'alterna': 'Alterna: subí una pierna por vez hacia la mano contraria.',
    'de lado a lado': 'De lado a lado, saltá sobre una línea de costado.',
    'en cuatro apoyos': 'En cuatro apoyos, con los dedos hacia las rodillas, llevá el peso atrás de a poco.',
    'lateral': 'Balanceá la pierna de un lado al otro, por delante del cuerpo.',
    'en banco': 'Apoyá la pierna de adelante sobre un banco.',
    'cruzado': 'Llevá cada rodilla hacia el codo contrario.',
    'en pica': 'Subí la cadera en pica, con las piernas estiradas.',
}


# On these, working one side means one leg
ONE_LEG_GROUPS = {'Piernas', 'Glúteos', 'Pantorrillas'}
ONE_LEG = {'Hiperextensiones', 'Saltos al cajón', 'Saltos en largo', 'Saltos de pantorrilla', 'Sentadilla contra la pared'}
ONE_LEG_HAND = {'Peso muerto rumano', 'Remo con apoyo en el pecho'}


def one_leg(base, group):
    return base in ONE_LEG or (group in ONE_LEG_GROUPS and base not in ONE_LEG_HAND)


def name_of(base, key, group=None):
    if key == '':
        return base
    if key == 'unilateral' and one_leg(base, group):
        return f'{base} a una pierna'
    if key in EQ:
        return f'{base} {EQ[key][0]}'
    return f'{base} {key}'


def cue_of(key, base=None, group=None):
    if key == '':
        return None
    if key == 'unilateral' and one_leg(base, group):
        return 'Al trabajar una pierna por vez, mantené la cadera nivelada y la rodilla alineada con el pie.'
    if key in EQ:
        return EQ[key][1]
    return WORD_CUES[key]


def build():
    rows, seen = [], set()
    for base, group, sec, diff, cues, variants, series, secs in F:
        for key in variants:
            name = name_of(base, key, group)
            low = name.lower()
            assert low not in seen, f'repeated: {name}'
            seen.add(low)
            extra = cue_of(key, base, group)
            rows.append((
                name, group, [g for g in sec if g != group], shift(diff, key) if key in EQ else diff,
                cues + ([extra] if extra else []), series, secs,
            ))
    return rows


def lit(s):
    return "'" + s.replace("'", "''") + "'"


def arr(items, cast):
    if not items:
        return f"ARRAY[]::{cast}[]"
    return 'ARRAY[' + ', '.join(lit(i) for i in items) + f']::{cast}[]'


def sql(rows):
    head = f"""-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — 00020: the library of general exercises ({len(rows)})
-- Generated by supabase/scripts/exercise_library.py: change that file and run
-- it again rather than editing this one.
-- Every trainer sees these (trainer_id NULL) and can add their own on top.
-- Safe to run more than once: a general exercise with the same name is skipped.
-- Run 00019 first, in its own run: it adds the new muscle groups.
-- ═══════════════════════════════════════════════════════════════════════

INSERT INTO public.exercises (trainer_id, nombre, grupo_muscular, grupos_secundarios, dificultad, instrucciones, series_default, duracion_estimada)
SELECT NULL, v.nombre, v.grupo::muscle_group, v.secundarios, v.dificultad::exercise_difficulty, v.instrucciones, v.series, v.segundos
FROM (VALUES
"""
    body = ',\n'.join(
        f"  ({lit(n)}, {lit(g)}, {arr(s, 'muscle_group')}, {lit(d)}, {arr(c, 'text')}, {se}, {sc})"
        for n, g, s, d, c, se, sc in rows
    )
    tail = """
) AS v(nombre, grupo, secundarios, dificultad, instrucciones, series, segundos)
WHERE NOT EXISTS (
  SELECT 1 FROM public.exercises e
  WHERE e.trainer_id IS NULL AND lower(e.nombre) = lower(v.nombre)
);
"""
    return head + body + tail


if __name__ == '__main__':
    rows = build()
    out = Path(__file__).resolve().parents[1] / 'migrations' / '00020_exercise_library.sql'
    out.write_text(sql(rows), encoding='utf-8')
    by_group = {}
    for r in rows:
        by_group[r[1]] = by_group.get(r[1], 0) + 1
    print(len(rows), 'exercises', dict(sorted(by_group.items(), key=lambda kv: -kv[1])))
