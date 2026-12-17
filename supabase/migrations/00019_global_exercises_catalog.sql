-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Global Exercise Catalog (50 Preloaded Exercises)
-- All rows have trainer_id = NULL so they are visible and usable by all
-- trainers and students, and protected from modification by RLS.
-- ═══════════════════════════════════════════════════════════════════════

INSERT INTO public.exercises (
  id,
  trainer_id,
  nombre,
  grupo_muscular,
  grupos_secundarios,
  dificultad,
  instrucciones,
  video_url,
  duracion_estimada,
  series_default
)
VALUES
  -- ─── PECHO (7 ejercicios) ─────────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000001',
    NULL,
    'Press de Banca Plano con Barra',
    'Pecho',
    ARRAY['Tríceps', 'Hombros']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Apoyá los pies firmes en el suelo y retraé las escápulas contra el banco.',
      'Bajá la barra de forma controlada hasta rozar la línea media del pecho con los codos a unos 45°.',
      'Empujá con fuerza hacia arriba sin despegar los glúteos ni los hombros del banco.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000006',
    NULL,
    'Press Inclinado con Mancuernas',
    'Pecho',
    ARRAY['Hombros', 'Tríceps']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Ajustá el respaldo del banco a una inclinación de entre 30° y 45°.',
      'Bajá las mancuernas controlando el recorrido hasta los lados de la parte alta del pecho.',
      'Empujá hacia arriba acercando las mancuernas sin chocarlas arriba.'
    ],
    NULL,
    45,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000007',
    NULL,
    'Aperturas en Polea (Cruce de Poleas)',
    'Pecho',
    ARRAY['Hombros']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Colocá las poleas a media o alta altura y da un paso adelante para estabilizar el torso.',
      'Con los codos apenas flexionados, juntá las manos frente al pecho describiendo un arco.',
      'Sostené la contracción 1 segundo en el centro y abrí los brazos lentamente.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000011',
    NULL,
    'Press de Banca Plano con Mancuernas',
    'Pecho',
    ARRAY['Tríceps', 'Hombros']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Acostate en el banco plano con una mancuerna en cada mano y los pies bien apoyados.',
      'Descendé las mancuernas con los codos levemente cerrados hasta sentir el estiramiento del pectoral.',
      'Empujá hacia el techo manteniendo las muñecas firmes y alineadas con los antebrazos.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000012',
    NULL,
    'Press Inclinado con Barra',
    'Pecho',
    ARRAY['Hombros', 'Tríceps']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Regulá el banco a 30° y tomá la barra con un agarre un poco más ancho que los hombros.',
      'Bajá la barra en línea recta hacia la parte superior del pecho o clavícula.',
      'Empujá de manera fluida manteniendo los omóplatos juntos durante toda la serie.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000013',
    NULL,
    'Fondos en Paralelas para Pecho',
    'Pecho',
    ARRAY['Tríceps', 'Hombros']::public.muscle_group[],
    'Avanzado',
    ARRAY[
      'Sujetate de las barras paralelas e incliná ligeramente el torso hacia adelante.',
      'Flexioná los codos bajando el cuerpo hasta que los hombros queden a la altura de los codos.',
      'Empujá fuerte hasta extender los brazos sin perder la inclinación del torso.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000014',
    NULL,
    'Flexiones de Brazos (Push-ups)',
    'Pecho',
    ARRAY['Tríceps', 'Hombros', 'Core']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Apoyá las manos en el suelo un poco más abiertas que el ancho de hombros y activá el abdomen.',
      'Bajá el cuerpo en bloque hasta que el pecho quede a pocos centímetros del piso.',
      'Empujá el suelo extendiendo los brazos sin que se caiga la cadera.'
    ],
    NULL,
    35,
    3
  ),

  -- ─── ESPALDA (7 ejercicios) ───────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000002',
    NULL,
    'Jalón al Pecho Prono',
    'Espalda',
    ARRAY['Bíceps']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Sentate con los muslos bien trabados bajo las almohadillas y tomá la barra en agarre prono ancho.',
      'Llevá la barra hacia la parte alta del pecho bajando los hombros y llevando los codos hacia abajo.',
      'Subí la barra de forma controlada hasta estirar los dorsales sin soltar la tensión.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000015',
    NULL,
    'Dominadas con Agarre Prono',
    'Espalda',
    ARRAY['Bíceps', 'Core']::public.muscle_group[],
    'Avanzado',
    ARRAY[
      'Colgate de la barra con las palmas mirando hacia adelante y las manos más anchas que los hombros.',
      'Iniciá el tirón deprimiendo las escápulas y subí hasta que el mentón supere la barra.',
      'Descendé con control hasta extender los brazos por completo.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000016',
    NULL,
    'Remo con Barra Inclinado',
    'Espalda',
    ARRAY['Bíceps', 'Core', 'Hombros']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Incliná el torso a unos 45° con las rodillas semiflexionadas y la espalda neutra.',
      'Tirá de la barra hacia la parte baja del abdomen llevando los codos pegados al cuerpo.',
      'Bajá la barra controlando el peso sin redondear la zona lumbar.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000017',
    NULL,
    'Remo Unilateral con Mancuerna (Serrucho)',
    'Espalda',
    ARRAY['Bíceps', 'Hombros']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Apoyá una rodilla y la mano del mismo lado en un banco plano manteniendo la espalda paralela al piso.',
      'Llevá la mancuerna hacia la cadera pensando en tirar con el codo hacia atrás.',
      'Descendé la mancuerna estirando el dorsal sin rotar el tronco.'
    ],
    NULL,
    45,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000018',
    NULL,
    'Remo en Polea Baja con Triángulo',
    'Espalda',
    ARRAY['Bíceps']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Sentate con los pies en los soportes, las rodillas semiflexionadas y el pecho erguido.',
      'Traccioná el agarre hacia el abdomen juntando las escápulas al final del recorrido.',
      'Volvé hacia adelante despacio sin balancear el torso hacia atrás.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000019',
    NULL,
    'Jalón al Pecho con Agarre Neutro Cerrado',
    'Espalda',
    ARRAY['Bíceps']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Usá el triángulo o agarre neutro cerrado y fijá bien las piernas en el asiento.',
      'Incliná apenas el torso hacia atrás y traé el agarre hacia el esternón.',
      'Controlá la subida sintiendo el estiramiento completo de los dorsales.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000020',
    NULL,
    'Pull-over en Polea Alta con Soga',
    'Espalda',
    ARRAY['Core', 'Tríceps']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Parate frente a la polea alta, tomá la soga o barra e incliná el torso a 30°.',
      'Con los codos trabados en una leve flexión, llevá las manos en arco hasta los muslos.',
      'Subí lentamente los brazos hasta la altura de la cabeza manteniendo los dorsales activos.'
    ],
    NULL,
    35,
    3
  ),

  -- ─── PIERNAS (8 ejercicios) ───────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000003',
    NULL,
    'Sentadilla Libre con Barra',
    'Piernas',
    ARRAY['Glúteos', 'Core']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Apoyá la barra sobre los trapecios, separá los pies al ancho de hombros y activá el core.',
      'Bajá flexionando cadera y rodillas hasta romper el paralelo sin que las rodillas colapsen hacia adentro.',
      'Empujá el piso con toda la planta del pie para volver a la posición inicial.'
    ],
    NULL,
    50,c
    4
  ),
  (
    '10000000-0000-0000-0000-000000000008',
    NULL,
    'Sentadilla Frontal con Barra',
    'Piernas',
    ARRAY['Core', 'Glúteos', 'Hombros']::public.muscle_group[],
    'Avanzado',
    ARRAY[
      'Apoyá la barra sobre los deltoides anteriores manteniendo los codos bien altos hacia adelante.',
      'Descendé con el torso lo más vertical posible hasta que los muslos pasen el paralelo.',
      'Subí empujando fuerte sin dejar que los codos bajen durante el esfuerzo.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000021',
    NULL,
    'Prensa de Piernas a 45°',
    'Piernas',
    ARRAY['Glúteos']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Apoyá toda la espalda y la cadera contra el respaldo, con los pies al ancho de hombros en la plataforma.',
      'Destrabá los seguros y bajá la plataforma hasta formar 90° en las rodillas sin despegar la zona lumbar.',
      'Empujá la plataforma sin bloquear de golpe las rodillas al final.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000022',
    NULL,
    'Peso Muerto Rumano con Barra',
    'Piernas',
    ARRAY['Glúteos', 'Espalda', 'Core']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Sostené la barra pegada a los muslos con las rodillas desbloqueadas en una flexión fija.',
      'Llevá la cadera bien hacia atrás deslizando la barra por las piernas hasta mitad de las tibias.',
      'Extendé la cadera apretando glúteos e isquiotibiales para volver a pararte derecho.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000023',
    NULL,
    'Sentadilla Búlgara con Mancuernas',
    'Piernas',
    ARRAY['Glúteos', 'Core']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Apoyá el empeine del pie trasero sobre un banco y adelantá el pie de trabajo un paso largo.',
      'Bajá verticalmente hasta que la rodilla trasera quede cerca del suelo.',
      'Empujá con el talón y mediopié de la pierna delantera para subir.'
    ],
    NULL,
    50,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000024',
    NULL,
    'Sillón de Cuádriceps (Extensión de Piernas)',
    'Piernas',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Ajustá el respaldo para que tus rodillas coincidan con el eje de giro de la máquina.',
      'Extendé las piernas por completo y sostené 1 segundo apretando los cuádriceps arriba.',
      'Bajá el peso en 2 a 3 segundos sin dejar que los bloques golpeen.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000025',
    NULL,
    'Camilla de Isquiotibiales (Curl Femoral)',
    'Piernas',
    ARRAY['Glúteos']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Acostate boca abajo con el rodillo apoyado justo por encima de los talones.',
      'Flexioná las rodillas llevando el rodillo hacia los glúteos sin despegar la pelvis de la camilla.',
      'Extendé las piernas lentamente manteniendo la tensión en los isquiotibiales.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000026',
    NULL,
    'Elevación de Talones de Pie (Gemelos)',
    'Piernas',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Apoyá los metatarsos sobre el escalón dejando los talones libres en el aire.',
      'Bajá los talones todo lo posible para estirar bien los gemelos.',
      'Subí en puntas de pie al máximo recorrido y mantené una pausa de 1 segundo arriba.'
    ],
    NULL,
    30,
    4
  ),

  -- ─── GLÚTEOS (6 ejercicios) ───────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000027',
    NULL,
    'Hip Thrust con Barra',
    'Glúteos',
    ARRAY['Piernas', 'Core']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Apoyá la zona inferior de las escápulas en el banco y colocá la barra con almohadilla sobre la cadera.',
      'Empujá con los talones elevando la pelvis hasta que el torso quede paralelo al piso y las tibias verticales.',
      'Apretá los glúteos 1 segundo arriba con la mirada al frente y bajá de forma controlada.'
    ],
    NULL,
    45,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000028',
    NULL,
    'Peso Muerto Sumo con Barra',
    'Glúteos',
    ARRAY['Piernas', 'Espalda', 'Core']::public.muscle_group[],
    'Avanzado',
    ARRAY[
      'Separá los pies bastante más que el ancho de hombros con las puntas rotadas a 45° hacia afuera.',
      'Tomá la barra por dentro de las piernas con los brazos rectos y el pecho alto.',
      'Empujá el suelo abriendo las rodillas hasta extender por completo rodillas y cadera.'
    ],
    NULL,
    50,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000029',
    NULL,
    'Estocadas Caminando con Mancuernas',
    'Glúteos',
    ARRAY['Piernas', 'Core']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Sostené una mancuerna en cada mano y da una zancada larga hacia adelante.',
      'Flexioná ambas rodillas a 90° inclinando levemente el torso para enfatizar el glúteo.',
      'Impulsate con la pierna de adelante para avanzar directamente al siguiente paso.'
    ],
    NULL,
    45,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000030',
    NULL,
    'Patada de Glúteo en Polea Baja',
    'Glúteos',
    ARRAY['Piernas']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Colocate la tobillera enganchada a la polea baja e inclinate levemente sosteniéndote de la estructura.',
      'Llevá la pierna hacia atrás y apenas hacia afuera sin arquear la espalda baja.',
      'Volvé despacio hasta la altura de la pierna de apoyo.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000031',
    NULL,
    'Abducción de Cadera en Máquina',
    'Glúteos',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Sentate con la espalda apoyada o levemente inclinada hacia adelante y las piernas contra las almohadillas.',
      'Abrí las piernas empujando con la cara externa de las rodillas y mantené 1 segundo.',
      'Cerrá de manera controlada sin que las placas descansen.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000032',
    NULL,
    'Puente de Glúteos Unilateral',
    'Glúteos',
    ARRAY['Piernas', 'Core']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Acostate boca arriba con una planta del pie apoyada y la otra pierna elevada.',
      'Empujá con el talón de apoyo elevando la cadera hasta alinear rodilla, cadera y hombros.',
      'Sostené la contracción arriba y bajá sin apoyar del todo los glúteos entre repeticiones.'
    ],
    NULL,
    35,
    3
  ),

  -- ─── HOMBROS (6 ejercicios) ───────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000004',
    NULL,
    'Press Militar con Barra',
    'Hombros',
    ARRAY['Tríceps', 'Core']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'De pie, tomá la barra a la altura de las clavículas y contraé glúteos y abdomen.',
      'Empujá la barra verticalmente por encima de la cabeza metiendo apenas el torso al pasar la cara.',
      'Bajá la barra con control hasta la posición inicial sin tomar envión con las piernas.'
    ],
    NULL,
    40,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000005',
    NULL,
    'Elevaciones Laterales',
    'Hombros',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Sostené las mancuernas a los costados con los codos levemente flexionados.',
      'Elevá los brazos hacia afuera y un poco hacia adelante hasta la línea de los hombros.',
      'Bajá en 2 a 3 segundos evitando columpiar el torso.'
    ],
    NULL,
    30,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000033',
    NULL,
    'Press de Hombros Sentado con Mancuernas',
    'Hombros',
    ARRAY['Tríceps']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Sentate en un banco con respaldo a 75°-85° y llevá las mancuernas a la altura de las orejas.',
      'Empujá las mancuernas hacia arriba con los codos levemente adelantados.',
      'Bajá controlando el peso hasta que los codos pasen apenas la línea de los hombros.'
    ],
    NULL,
    40,
    4
  ),
  (
    '10000000-0000-0000-0000-000000000034',
    NULL,
    'Pájaros con Mancuernas (Vuelos Posteriores)',
    'Hombros',
    ARRAY['Espalda']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Incliná el torso hacia adelante casi paralelo al piso o apoyá el pecho en un banco inclinado.',
      'Abrí los brazos hacia los costados enfocándote en el deltoides posterior sin juntar las escápulas en exceso.',
      'Descendé las mancuernas de manera controlada.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000035',
    NULL,
    'Face Pull en Polea Alta con Soga',
    'Hombros',
    ARRAY['Espalda']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Regulá la polea a la altura de la cara y tomá la soga con los pulgares apuntando hacia atrás.',
      'Tirá de la soga hacia la frente separando las manos y llevando los codos altos.',
      'Mantené 1 segundo la rotación externa al final y volvé despacio.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000036',
    NULL,
    'Elevaciones Laterales en Polea Baja',
    'Hombros',
    ARRAY[]::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Parate de costado a la polea baja y tomá el estribo pasando el cable por delante o por detrás de las piernas.',
      'Elevá el brazo lateralmente hasta la altura del hombro manteniendo tensión constante.',
      'Bajá lentamente hasta cruzar apenas la línea media del cuerpo.'
    ],
    NULL,
    35,
    3
  ),

  -- ─── BÍCEPS (5 ejercicios) ────────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000009',
    NULL,
    'Curl de Bíceps con Barra',
    'Bíceps',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'De pie, tomá la barra recta o EZ en agarre supino al ancho de hombros con los codos pegados al torso.',
      'Flexioná los codos subiendo la barra sin balancear la espalda.',
      'Bajá en 2 a 3 segundos hasta extender casi por completo los brazos.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000037',
    NULL,
    'Curl Martillo con Mancuernas',
    'Bíceps',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Sostené las mancuernas con agarre neutro (palmas enfrentadas entre sí).',
      'Subí las mancuernas manteniendo los codos fijos a los costados del cuerpo.',
      'Descendé de forma controlada trabajando tanto el bíceps como el braquiorradial.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000038',
    NULL,
    'Curl de Bíceps en Banco Inclinado',
    'Bíceps',
    ARRAY[]::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Sentate en un banco a 45°-60° dejando caer los brazos totalmente perpendiculares al piso.',
      'Flexioná los codos sin adelantar los hombros para aprovechar el máximo estiramiento.',
      'Bajá despacio hasta que los brazos vuelvan a quedar completamente estirados.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000039',
    NULL,
    'Curl Predicador en Banco Scott',
    'Bíceps',
    ARRAY[]::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Apoyá la parte posterior de los brazos sobre el acolchado del banco Scott sin dejar espacio en las axilas.',
      'Subí la barra EZ o mancuerna apretando los bíceps en la parte alta.',
      'Bajá controlando la fase excéntrica sin hiperextender de golpe los codos abajo.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000040',
    NULL,
    'Curl de Bíceps en Polea Baja',
    'Bíceps',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Enganchá una barra corta o soga en la polea baja y parate a medio paso de distancia.',
      'Fijá los codos a las costillas y subí las manos hacia los hombros con tensión continua.',
      'Bajá lentamente resistiendo el tirón del cable.'
    ],
    NULL,
    30,
    3
  ),

  -- ─── TRÍCEPS (5 ejercicios) ───────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000010',
    NULL,
    'Extensión de Tríceps en Polea',
    'Tríceps',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Parate frente a la polea alta, tomá la barra y pegá los codos a los costados del torso.',
      'Extendé los antebrazos hacia abajo hasta bloquear suavemente los codos.',
      'Subí de forma controlada moviendo únicamente la articulación del codo.'
    ],
    NULL,
    30,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000041',
    NULL,
    'Extensión de Tríceps en Polea con Soga',
    'Tríceps',
    ARRAY[]::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Tomá los extremos de la soga en la polea alta con los codos fijos junto al cuerpo.',
      'Empujá hacia abajo y separá las puntas de la soga hacia afuera al final del recorrido.',
      'Mantené la contracción 1 segundo abajo y volvé hasta los 90° de flexión.'
    ],
    NULL,
    30,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000042',
    NULL,
    'Press Francés con Barra EZ',
    'Tríceps',
    ARRAY[]::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Acostate en un banco plano sosteniendo la barra EZ con los brazos levemente inclinados hacia atrás.',
      'Flexioná los codos bajando la barra hacia la frente o detrás de la cabeza sin abrir los codos.',
      'Extendé los brazos manteniendo los húmeros fijos en su posición.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000043',
    NULL,
    'Extensión de Tríceps Trasnuca con Mancuerna',
    'Tríceps',
    ARRAY[]::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Sentado o de pie, sujetá una mancuerna con ambas manos por encima de la cabeza.',
      'Bajá la mancuerna por detrás de la nuca flexionando los codos y apuntándolos hacia adelante.',
      'Extendé los brazos hacia el techo sintiendo el trabajo de la cabeza larga del tríceps.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000044',
    NULL,
    'Fondos para Tríceps',
    'Tríceps',
    ARRAY['Pecho', 'Hombros']::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'En barras paralelas o banco, mantené el torso lo más vertical posible y los codos cerrados.',
      'Bajá flexionando los codos hacia atrás hasta formar un ángulo de 90°.',
      'Empujá fuerte hasta extender por completo los brazos.'
    ],
    NULL,
    35,
    3
  ),

  -- ─── CORE (6 ejercicios) ──────────────────────────────────────────────
  (
    '10000000-0000-0000-0000-000000000045',
    NULL,
    'Plancha Abdominal Isométrica (Plank)',
    'Core',
    ARRAY['Hombros', 'Glúteos']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Apoyá los antebrazos en el suelo con los codos justo debajo de los hombros.',
      'Contraé fuerte el abdomen y los glúteos manteniendo el cuerpo en línea recta.',
      'Respirá de forma corta y constante sin dejar que se hunda la zona lumbar.'
    ],
    NULL,
    45,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000046',
    NULL,
    'Plancha Lateral Isométrica',
    'Core',
    ARRAY['Hombros', 'Glúteos']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Apoyate de costado sobre un antebrazo y el borde externo del pie.',
      'Elevá la cadera hasta formar una línea recta desde la cabeza hasta los tobillos.',
      'Mantené la posición el tiempo indicado y repetí del otro lado.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000047',
    NULL,
    'Elevación de Piernas Colgado',
    'Core',
    ARRAY[]::public.muscle_group[],
    'Avanzado',
    ARRAY[
      'Colgate de la barra de dominadas con agarre firme y evitá el balanceo del cuerpo.',
      'Elevá las piernas (extendidas o rodillas al pecho) enrollando la pelvis hacia arriba.',
      'Bajá las piernas despacio controlando el descenso con el abdomen.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000048',
    NULL,
    'Crunch Abdominal en Polea Alta',
    'Core',
    ARRAY[]::public.muscle_group[],
    'Intermedio',
    ARRAY[
      'Arrodillate frente a la polea alta sosteniendo la soga a los lados de la cabeza.',
      'Flexioná la columna llevando las costillas hacia la pelvis sin sentarte sobre los talones.',
      'Apretá el abdomen abajo 1 segundo y subí controlando el peso.'
    ],
    NULL,
    35,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000049',
    NULL,
    'Rueda Abdominal (Ab Wheel Rollout)',
    'Core',
    ARRAY['Hombros', 'Espalda']::public.muscle_group[],
    'Avanzado',
    ARRAY[
      'Arrodillate sobre una colchoneta, tomá la rueda y colocá la pelvis en ligera retroversión.',
      'Rodá hacia adelante hasta donde puedas mantener el abdomen firme sin arquear la espalda baja.',
      'Volvé traccionando desde el core hasta la posición inicial.'
    ],
    NULL,
    40,
    3
  ),
  (
    '10000000-0000-0000-0000-000000000050',
    NULL,
    'Press Pallof en Polea (Antirrotación)',
    'Core',
    ARRAY['Hombros', 'Glúteos']::public.muscle_group[],
    'Principiante',
    ARRAY[
      'Parate de costado a una polea a la altura del pecho y sujetá el estribo con ambas manos.',
      'Extendé los brazos al frente resistiendo la fuerza del cable que intenta rotar tu torso.',
      'Mantené 2 segundos con los brazos extendidos y volvé al pecho antes de cambiar de lado.'
    ],
    NULL,
    40,
    3
  )
ON CONFLICT (id) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  grupo_muscular = EXCLUDED.grupo_muscular,
  grupos_secundarios = EXCLUDED.grupos_secundarios,
  dificultad = EXCLUDED.dificultad,
  instrucciones = EXCLUDED.instrucciones,
  duracion_estimada = EXCLUDED.duracion_estimada,
  series_default = EXCLUDED.series_default
WHERE public.exercises.trainer_id IS NULL;
