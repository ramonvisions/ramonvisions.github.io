/* ==========================================================================
   TARIFAS DE RAMONVISIONS
   Este es el único archivo que hay que tocar para cambiar precios, servicios,
   packs o condiciones. Las fichas y la calculadora se montan con lo que pone aquí.

   CAMBIAR UN PRECIO   Busca el servicio y cambia el número de «precio».
                       Los decimales van con punto: 2.5
   CAMBIAR UN PACK     En «packs», n es la cantidad y total lo que cuesta el pack entero.
                       El precio por unidad se calcula solo.
   AÑADIR UN SERVICIO  Copia un bloque entero, desde su { hasta su }, y pégalo debajo.
                       El «id» no se puede repetir. No olvides la coma entre bloques.
   QUITAR UN SERVICIO  Borra su bloque entero.

   Si al guardar falta una coma o unas comillas, la página te dice en qué línea.
   Otros datos que puedes usar en una opción:
     minimo: 2       cantidad mínima          viajes: 2      desplazamientos por unidad
     mensual: true   es una cuota al mes      contiene: {…}  piezas de un pack mensual
   Y en un servicio:  sinUrgencia: true       no admite recargo por urgencia

   El archivo es público, como el resto de la web: no apuntes aquí nada privado.
   ========================================================================== */
window.TARIFAS = {

  general: {
    actualizado: "2027-01-01",   // fecha de la última revisión de precios (año-mes-día)
    validez: 30,                 // días que vale un presupuesto
    iva: 21,                     // % que suma el botón «Añadir IVA»
    correo: "ramonvisions@gmail.com",
    whatsapp: "34637016483",     // adonde llega «Enviar a Ramón»: con 34 delante, sin espacios ni +
    web: "ramonvisions.github.io",
    salida: "Langreo",           // desde dónde se cuentan los kilómetros
    km: { incluidos: 25, precio: 0.35 },   // km de ida sin coste y precio de cada km de más
    horaExtra: 30,               // trabajo fuera de presupuesto, por hora
    clienteHabitual: 10,         // % de descuento; no se aplica a packs ni a cuotas mensuales
    duracion: [                  // % de descuento de una cuota mensual según los meses
      { meses: 3, dto: 0 },
      { meses: 6, dto: 5 },
      { meses: 10, dto: 10 },
    ],
    urgencia: {                  // % de recargo; no se aplica al desplazamiento
      foto:   [{ id: "24h", nombre: "En 24 horas", recargo: 25 }, { id: "dia", nombre: "El mismo día", recargo: 50 }],
      diseno: [{ id: "48h", nombre: "En 48 horas", recargo: 25 }, { id: "24h", nombre: "En 24 horas", recargo: 50 }],
    },
  },

  /* Extras: se pueden usar en varios servicios. «precio» es por unidad; «porcentaje» se calcula sobre el trabajo. */
  extras: {
    jugador:    { nombre: "Jugador destacado", detalle: "15 fotos suyas aparte, en el mismo partido", precio: 30 },
    descanso:   { nombre: "Adelanto en el descanso", detalle: "5 fotos listas para redes durante el partido", precio: 25 },
    fotoextra:  { nombre: "Foto editada de más", detalle: "sobre las que incluye el trabajo", precio: 5 },
    retoque:    { nombre: "Retoque avanzado", detalle: "por foto: piel, fondo, elementos que sobran", precio: 15 },
    persona:    { nombre: "Persona de más", detalle: "en la misma sesión", precio: 15 },
    fichajugador: { nombre: "Jugador de más", detalle: "sobre los 20 incluidos", precio: 9 },
    horaevento: { nombre: "Hora de más", detalle: "si el evento se alarga", precio: 65 },
    seleccion:  { nombre: "Selección previa", detalle: "por cada 500 fotos sin seleccionar", precio: 20 },
    formato:    { nombre: "Adaptación a otro formato", detalle: "story, post, banner, cabecera…", precio: 8 },
    imprenta:   { nombre: "Archivo para imprenta", detalle: "PDF con sangrado, hasta A2", precio: 12 },
    animado:    { nombre: "Versión animada", detalle: "5 segundos, para reel o story", precio: 25 },
    ronda:      { nombre: "Ronda de cambios de más", detalle: "sobre las incluidas", precio: 15 },
    editable:   { nombre: "Archivos editables", detalle: "PSD por capas, sobre el precio del diseño", porcentaje: 30 },
  },

  categorias: [

    /* ------------------------------------------------------------------ A */
    {
      id: "fotografia", nombre: "Fotografía", corto: "Foto",
      texto: "Partidos, equipos, eventos y sesiones. La selección y el revelado van siempre incluidos.",
      urgencia: "foto", desplazamiento: true,
      reserva: 30,                // % que se paga para reservar la fecha
      servicios: [
        {
          id: "partido", icono: "balon", nombre: "Partidos de fútbol",
          texto: "El juego, los gestos y el ambiente, desde el calentamiento hasta que se va el equipo.",
          opciones: [
            { id: "completo", nombre: "Partido completo", precio: 120, unidad: "partido", tiempo: "2 h 15 min en el campo", entrega: "60-80 fotos",
              packs: [{ n: 4, total: 440 }, { n: 10, total: 1000 }] },
            { id: "parte", nombre: "Una parte", precio: 75, unidad: "partido", tiempo: "calentamiento y 45 min", entrega: "25-30 fotos" },
            { id: "jugador", nombre: "Un solo jugador", precio: 75, unidad: "partido", tiempo: "partido completo", entrega: "20-25 fotos suyas" },
          ],
          incluye: ["Selección y revelado de cada foto", "5 fotos la misma tarde para publicar", "Galería privada con descarga"],
          plazo: "3 días",
          extras: ["descanso", "jugador", "retoque"],
          condiciones: ["Hace falta el permiso del club para estar en la banda.", "Con menores, autorización firmada de la familia.", "Si se suspende el partido, la reserva pasa a la nueva fecha."],
        },
        {
          id: "entrenamiento", icono: "cono", nombre: "Entrenamientos",
          texto: "Lo que no se ve el día del partido: trabajo, técnica y vestuario.",
          opciones: [
            { id: "sesion", nombre: "Entrenamiento completo", precio: 85, unidad: "sesión", tiempo: "hasta 2 h", entrega: "40-50 fotos",
              packs: [{ n: 3, total: 225 }] },
            { id: "hora", nombre: "Una hora", precio: 60, unidad: "sesión", tiempo: "1 h", entrega: "25 fotos" },
          ],
          incluye: ["Selección y revelado de cada foto", "Planos de grupo e individuales", "Galería privada con descarga"],
          plazo: "4 días",
          extras: ["fotoextra", "retoque"],
          condiciones: ["Se acuerda antes con el entrenador dónde me puedo mover.", "Con menores, autorización firmada de la familia."],
        },
        {
          id: "equipo", icono: "equipo", nombre: "Reportaje de equipo",
          texto: "La foto oficial y el retrato de cada jugador, hechos en una sola tarde.",
          opciones: [
            { id: "plantilla", nombre: "Equipo completo", precio: 240, unidad: "equipo", tiempo: "3 h con la plantilla", entrega: "foto oficial y 2 retratos de cada uno, hasta 20 jugadores",
              packs: [{ n: 4, total: 800, nombre: "Club con 4 equipos" }] },
            { id: "oficial", nombre: "Solo la foto oficial", precio: 90, unidad: "equipo", tiempo: "1 h", entrega: "3 fotos de grupo" },
          ],
          incluye: ["Misma luz y mismo encuadre para todos", "Fotos nombradas por dorsal", "Versión para ficha, web y redes"],
          plazo: "7 días",
          extras: ["fichajugador", "retoque"],
          condiciones: ["El club reúne a la plantilla, equipada, a la hora acordada.", "El pack de 4 equipos se hace en un mismo día.", "Con menores, autorización firmada de la familia."],
        },
        {
          id: "evento", icono: "evento", nombre: "Eventos y celebraciones",
          texto: "Actos, conciertos, cumpleaños, entregas de premios o inauguraciones.",
          opciones: [
            { id: "horas", nombre: "Por horas", precio: 65, unidad: "hora", minimo: 2, tiempo: "mínimo 2 h", entrega: "35-40 fotos por hora",
              packs: [{ n: 4, total: 230, nombre: "Medio evento, 4 h", entrega: "120-150 fotos" }, { n: 8, total: 420, nombre: "Evento completo, 8 h", entrega: "250-300 fotos" }] },
            { id: "bono", nombre: "Bono de 10 horas", precio: 550, unidad: "bono", tiempo: "a gastar en un año, mínimo 2 h por acto", entrega: "35-40 fotos por hora" },
          ],
          incluye: ["Selección y revelado de cada foto", "10 fotos la misma noche para publicar", "Galería privada con descarga"],
          plazo: "5 días",
          extras: ["horaevento", "retoque"],
          condiciones: ["El organizador avisa a los asistentes de que habrá fotos.", "En eventos de más de 5 horas, un descanso para comer."],
        },
        {
          id: "individual", icono: "persona", nombre: "Sesiones individuales",
          texto: "Retrato de deportistas, músicos o cualquiera que necesite buenas fotos suyas.",
          opciones: [
            { id: "normal", nombre: "Sesión de 1 hora", precio: 95, unidad: "sesión", tiempo: "1 h, una localización", entrega: "20 fotos",
              packs: [{ n: 3, total: 250 }] },
            { id: "larga", nombre: "Sesión de 2 horas", precio: 150, unidad: "sesión", tiempo: "2 h, dos localizaciones o cambios", entrega: "40 fotos" },
            { id: "expres", nombre: "Sesión exprés", precio: 60, unidad: "sesión", tiempo: "30 min, una localización", entrega: "10 fotos" },
          ],
          incluye: ["Idea y localización habladas antes", "Revelado y retoque ligero", "Galería privada con descarga"],
          plazo: "7 días",
          extras: ["fotoextra", "persona", "retoque"],
          condiciones: ["Si llueve, se cambia de día sin coste.", "El alquiler de estudio, si hace falta, va aparte."],
        },
        {
          id: "competicion", icono: "trofeo", nombre: "Competición y torneos",
          texto: "Torneos, carreras y jornadas con varias pruebas o varios equipos.",
          opciones: [
            { id: "horas", nombre: "Por horas", precio: 65, unidad: "hora", minimo: 2, tiempo: "mínimo 2 h", entrega: "35-40 fotos por hora",
              packs: [{ n: 4, total: 230, nombre: "Media jornada, 4 h", entrega: "120-150 fotos" }, { n: 8, total: 420, nombre: "Jornada completa, 8 h", entrega: "250-300 fotos" }] },
            { id: "finde", nombre: "Torneo de fin de semana", precio: 750, unidad: "torneo", viajes: 2, tiempo: "2 jornadas de 8 h", entrega: "500-600 fotos" },
            { id: "deportista", nombre: "Reportaje de un deportista", precio: 170, unidad: "reportaje", viajes: 2, tiempo: "un entrenamiento y una competición", entrega: "50 fotos" },
          ],
          incluye: ["Fotos ordenadas por equipo o prueba", "10 fotos al terminar cada jornada", "Galería privada con descarga"],
          plazo: "5 días",
          extras: ["horaevento", "retoque"],
          condiciones: ["La organización facilita la acreditación y los horarios.", "Con menores, autorización firmada de la familia."],
        },
      ],
    },

    /* ------------------------------------------------------------------ B */
    {
      id: "edicion", nombre: "Edición y retoque", corto: "Edición",
      texto: "Para fotos que ya están hechas. Por foto suelta, por lote o a medida.",
      urgencia: "foto",
      reserva: 30,
      minimo: 25,                 // pedido mínimo de esta categoría, en euros
      servicios: [
        {
          id: "basica", icono: "ajustes", nombre: "Edición básica",
          texto: "Luz, color y encuadre corregidos para que la foto quede lista.",
          opciones: [
            { id: "foto", nombre: "Por foto", precio: 2.5, unidad: "foto", tiempo: "3 min por foto", entrega: "JPG en alta",
              packs: [{ n: 25, total: 45 }, { n: 50, total: 70 }] },
          ],
          incluye: ["Exposición, contraste y color", "Encuadre y horizonte", "JPG en alta y para redes"],
          plazo: "3 días",
          extras: ["seleccion"],
          condiciones: ["Una ronda de ajustes incluida."],
        },
        {
          id: "revelado", icono: "gota", nombre: "Revelado y color",
          texto: "A partir del RAW, con un mismo acabado en todo el reportaje.",
          opciones: [
            { id: "foto", nombre: "Por foto", precio: 4, unidad: "foto", tiempo: "6 min por foto", entrega: "JPG en alta",
              packs: [{ n: 25, total: 85 }, { n: 50, total: 150 }] },
          ],
          incluye: ["Revelado desde RAW", "Ajustes por zonas", "Prueba de color con 3 fotos antes de empezar"],
          plazo: "4 días",
          extras: ["seleccion"],
          condiciones: ["Hacen falta los archivos RAW.", "Una ronda de ajustes incluida."],
        },
        {
          id: "avanzado", icono: "varita", nombre: "Retoque avanzado",
          texto: "Trabajo a mano: piel, fondos, objetos que sobran y recortes.",
          opciones: [
            { id: "foto", nombre: "Por foto", precio: 18, unidad: "foto", tiempo: "35 min por foto", entrega: "JPG en alta",
              packs: [{ n: 5, total: 75 }] },
            { id: "montaje", nombre: "Fotomontaje", precio: 60, unidad: "imagen", tiempo: "2 h por imagen", entrega: "JPG en alta" },
          ],
          incluye: ["Piel natural, sin plastificar", "Limpieza de fondo y objetos", "Recorte en PNG si hace falta"],
          plazo: "4 días",
          extras: ["ronda", "editable"],
          condiciones: ["Dos rondas de cambios incluidas."],
        },
        {
          id: "lotes", icono: "capas", nombre: "Grandes cantidades",
          texto: "Reportajes enteros para otros fotógrafos, clubes o empresas.",
          opciones: [
            { id: "lote", nombre: "Lote desde 100 fotos", precio: 1.1, unidad: "foto", minimo: 100, tiempo: "4 h por cada 100", entrega: "JPG en alta",
              packs: [{ n: 250, total: 225 }, { n: 500, total: 375 }] },
          ],
          incluye: ["Edición básica y mismo acabado", "Revisión foto a foto", "Entrega por partes si corre prisa"],
          plazo: "7 días",
          extras: ["seleccion"],
          condiciones: ["Fotos de un mismo reportaje o con luz parecida.", "Una ronda de ajustes incluida."],
        },
        {
          id: "deportiva", icono: "silbato", nombre: "Edición deportiva",
          texto: "Partidos con mala luz, focos, ruido y encuadres a la carrera.",
          opciones: [
            { id: "partido", nombre: "Partido entero", precio: 75, unidad: "partido", tiempo: "2 h 30 min", entrega: "hasta 80 fotos",
              packs: [{ n: 4, total: 260 }] },
            { id: "foto", nombre: "Por foto", precio: 3, unidad: "foto", tiempo: "4 min por foto", entrega: "JPG en alta" },
          ],
          incluye: ["Selección entre un máximo de 600 disparos", "Reducción de ruido y color de la equipación", "Encuadres para redes"],
          plazo: "2 días",
          extras: ["retoque"],
          condiciones: ["Una ronda de ajustes incluida."],
        },
        {
          id: "creativo", icono: "paleta", nombre: "Tratamiento creativo",
          texto: "Color, textura y ambiente propios para portadas, carteles o campañas.",
          opciones: [
            { id: "foto", nombre: "Por foto", precio: 30, unidad: "foto", tiempo: "1 h por foto", entrega: "JPG en alta",
              packs: [{ n: 5, total: 125 }] },
            { id: "medida", nombre: "A medida", precio: 30, unidad: "hora", tiempo: "horas habladas antes", entrega: "según el encargo" },
          ],
          incluye: ["Dos propuestas de estilo sobre una foto", "Mismo acabado en toda la serie", "Versiones para redes e impresión"],
          plazo: "5 días",
          extras: ["ronda", "editable"],
          condiciones: ["Dos rondas de cambios incluidas."],
        },
      ],
    },

    /* ------------------------------------------------------------------ C */
    {
      id: "carteles", nombre: "Carteles y diseño", corto: "Carteles",
      texto: "Diseño para clubes, torneos, fiestas y negocios. Dos rondas de cambios en todos.",
      urgencia: "diseno",
      reserva: 50,
      servicios: [
        {
          id: "cartelpartido", icono: "cartel", nombre: "Carteles deportivos",
          texto: "El cartel del día de partido, con foto, escudos, hora y campo.",
          opciones: [
            { id: "suelto", nombre: "Cartel a medida", precio: 50, unidad: "cartel", tiempo: "1 h 45 min de trabajo", entrega: "1 diseño para post",
              packs: [{ n: 4, total: 160, nombre: "Un mes, 4 jornadas" }] },
            { id: "temporada", nombre: "Media temporada", precio: 390, unidad: "pack", tiempo: "15 jornadas", entrega: "diseño propio del club y 15 carteles" },
          ],
          incluye: ["Recorte y retoque de la foto", "PNG y JPG para redes", "2 rondas de cambios"],
          plazo: "4 días",
          extras: ["formato", "animado", "imprenta", "ronda", "editable"],
          condiciones: ["El club manda los datos con 4 días de antelación.", "En el pack de temporada cambian los datos y la foto, no el diseño."],
        },
        {
          id: "fichaje", icono: "fichaje", nombre: "Fichajes y presentaciones",
          texto: "Anuncios de altas, renovaciones y presentación de la plantilla.",
          opciones: [
            { id: "suelto", nombre: "Cartel de fichaje", precio: 55, unidad: "cartel", tiempo: "1 h 50 min de trabajo", entrega: "1 diseño para post",
              packs: [{ n: 5, total: 225 }, { n: 10, total: 400 }] },
            { id: "plantilla", nombre: "Plantilla completa", precio: 320, unidad: "pack", tiempo: "11 h de trabajo", entrega: "hasta 20 fichas con un mismo diseño" },
          ],
          incluye: ["Recorte y retoque del jugador", "PNG y JPG para redes", "2 rondas de cambios"],
          plazo: "4 días",
          extras: ["formato", "animado", "ronda", "editable"],
          condiciones: ["Una buena foto de cada jugador, o sesión de equipo aparte."],
        },
        {
          id: "resultado", icono: "marcador", nombre: "Resultados y jornadas",
          texto: "El marcador al acabar el partido y el resumen de la jornada.",
          opciones: [
            { id: "suelto", nombre: "Resultado o jornada", precio: 30, unidad: "diseño", tiempo: "1 h de trabajo", entrega: "1 diseño para post",
              packs: [{ n: 4, total: 95, nombre: "Un mes, 4 resultados" }] },
            { id: "doble", nombre: "Previa y resultado", precio: 65, unidad: "jornada", tiempo: "2 h 15 min de trabajo", entrega: "2 diseños a juego" },
            { id: "temporada", nombre: "Media temporada", precio: 290, unidad: "pack", tiempo: "15 jornadas", entrega: "diseño propio y 15 resultados" },
          ],
          incluye: ["Escudos, goleadores y próximo rival", "Entrega la misma noche del partido", "2 rondas de cambios en el primer diseño"],
          plazo: "el mismo día", sinUrgencia: true,
          extras: ["formato", "animado", "editable"],
          condiciones: ["El club manda el resultado y los goleadores al terminar."],
        },
        {
          id: "promocional", icono: "megafono", nombre: "Carteles promocionales",
          texto: "Ofertas, campañas de socios, patrocinadores y negocios.",
          opciones: [
            { id: "suelto", nombre: "Cartel promocional", precio: 80, unidad: "cartel", tiempo: "2 h 45 min de trabajo", entrega: "1 diseño para imprimir y para redes",
              packs: [{ n: 3, total: 205, nombre: "Serie de 3" }] },
          ],
          incluye: ["PDF para imprenta hasta A2", "Versión para redes", "2 rondas de cambios"],
          plazo: "5 días",
          extras: ["formato", "animado", "ronda", "editable"],
          condiciones: ["La impresión va aparte.", "El cliente entrega los textos y los logos."],
        },
        {
          id: "disenoevento", icono: "entrada", nombre: "Diseños para eventos",
          texto: "Torneos, conciertos, fiestas y actos, con todo a juego.",
          opciones: [
            { id: "cartel", nombre: "Cartel del evento", precio: 95, unidad: "cartel", tiempo: "3 h 15 min de trabajo", entrega: "1 diseño para imprimir y para redes" },
            { id: "pack", nombre: "Evento completo", precio: 160, unidad: "pack", tiempo: "5 h 15 min de trabajo", entrega: "cartel, story, cabecera y entrada" },
          ],
          incluye: ["PDF para imprenta hasta A2", "Versión para redes", "2 rondas de cambios"],
          plazo: "6 días",
          extras: ["formato", "animado", "ronda", "editable"],
          condiciones: ["La impresión va aparte.", "El cliente entrega el programa cerrado."],
        },
        {
          id: "club", icono: "escudo", nombre: "Diseño para clubes",
          texto: "Plantillas con los colores del club para que las use su propia gente.",
          opciones: [
            { id: "kit6", nombre: "6 plantillas editables", precio: 270, unidad: "pack", tiempo: "9 h de trabajo", entrega: "previa, once, gol, resultado, fichaje y aviso, en post y story" },
            { id: "kit3", nombre: "3 plantillas editables", precio: 150, unidad: "pack", tiempo: "5 h de trabajo", entrega: "previa, once y resultado, en post y story" },
            { id: "medida", nombre: "A medida", precio: 30, unidad: "hora", tiempo: "horas habladas antes", entrega: "según el encargo" },
          ],
          incluye: ["Archivos editables", "Explicación en vídeo para usarlas", "2 rondas de cambios"],
          plazo: "10 días",
          extras: ["formato", "ronda"],
          condiciones: ["El club entrega el escudo en buena calidad.", "Las plantillas son para uso del club, no para revender."],
        },
      ],
    },

    /* ------------------------------------------------------------------ D */
    {
      id: "redes", nombre: "Redes sociales", corto: "Redes",
      texto: "Piezas sueltas o una cuota al mes, con un diseño que se reconoce.",
      urgencia: "diseno",
      reserva: 50,
      servicios: [
        {
          id: "mensual", icono: "calendario", nombre: "Packs mensuales",
          texto: "Contenido todos los meses a precio cerrado. Mínimo 3 meses.",
          opciones: [
            { id: "club", nombre: "Club", precio: 460, unidad: "mes", mensual: true, viajes: 2, tiempo: "17 h al mes", entrega: "fotos de 2 partidos, previa y resultado de 4 jornadas y 8 stories" },
            { id: "activo", nombre: "Activo", precio: 330, unidad: "mes", mensual: true, tiempo: "12 h al mes", entrega: "8 publicaciones, 8 stories y 2 carruseles",
              contiene: { post: 8, story: 8, carrusel: 2 } },
            { id: "esencial", nombre: "Esencial", precio: 175, unidad: "mes", mensual: true, tiempo: "6 h al mes", entrega: "4 publicaciones, 4 stories y 1 carrusel",
              contiene: { post: 4, story: 4, carrusel: 1 } },
          ],
          incluye: ["Calendario del mes", "Diseño base propio, hecho el primer mes", "2 rondas de cambios por entrega"],
          plazo: "entregas semanales", sinUrgencia: true,
          extras: ["formato", "animado"],
          condiciones: ["Se paga por adelantado, los 5 primeros días del mes.", "Lo que no se use en un mes pasa al siguiente, no más allá.", "No incluye publicar ni contestar mensajes."],
        },
        {
          id: "post", icono: "imagen", nombre: "Publicaciones de Instagram",
          texto: "Un diseño para el feed, con foto y textos del cliente.",
          opciones: [
            { id: "suelto", nombre: "Publicación", precio: 25, unidad: "diseño", tiempo: "50 min de trabajo", entrega: "1 diseño, 1080 × 1350",
              packs: [{ n: 4, total: 88 }, { n: 8, total: 160 }] },
          ],
          incluye: ["PNG o JPG listo para subir", "2 rondas de cambios"],
          plazo: "3 días",
          extras: ["formato", "animado", "ronda", "editable"],
          condiciones: ["El cliente entrega textos y fotos."],
        },
        {
          id: "story", icono: "movil", nombre: "Stories",
          texto: "Avisos, encuestas, horarios y cuentas atrás en vertical.",
          opciones: [
            { id: "suelto", nombre: "Story", precio: 15, unidad: "story", tiempo: "30 min de trabajo", entrega: "1 diseño, 1080 × 1920",
              packs: [{ n: 5, total: 65 }, { n: 10, total: 120 }] },
          ],
          incluye: ["Zonas libres para botones y encuestas", "2 rondas de cambios"],
          plazo: "3 días",
          extras: ["formato", "animado", "ronda", "editable"],
          condiciones: ["El cliente entrega textos y fotos."],
        },
        {
          id: "carrusel", icono: "carrusel", nombre: "Carruseles",
          texto: "Varias láminas que se leen seguidas: crónicas, guías o galerías.",
          opciones: [
            { id: "corto", nombre: "Hasta 5 láminas", precio: 55, unidad: "carrusel", tiempo: "1 h 50 min de trabajo", entrega: "portada y 4 láminas",
              packs: [{ n: 4, total: 190 }] },
            { id: "largo", nombre: "Hasta 10 láminas", precio: 90, unidad: "carrusel", tiempo: "3 h de trabajo", entrega: "portada y 9 láminas" },
          ],
          incluye: ["Portada pensada para parar el dedo", "Láminas que continúan una en otra", "2 rondas de cambios"],
          plazo: "4 días",
          extras: ["formato", "ronda", "editable"],
          condiciones: ["El cliente entrega el texto de las láminas."],
        },
        {
          id: "miniatura", icono: "play", nombre: "Miniaturas de YouTube",
          texto: "La portada del vídeo, legible también en el móvil.",
          opciones: [
            { id: "suelta", nombre: "Miniatura", precio: 25, unidad: "miniatura", tiempo: "50 min de trabajo", entrega: "1 diseño, 1280 × 720",
              packs: [{ n: 4, total: 88 }, { n: 8, total: 160 }] },
          ],
          incluye: ["Recorte y retoque de la foto", "2 rondas de cambios"],
          plazo: "2 días",
          extras: ["formato", "ronda", "editable"],
          condiciones: ["El cliente manda el título y una captura o foto."],
        },
        {
          id: "tiktok", icono: "nota", nombre: "TikTok y otras plataformas",
          texto: "Portadas que ordenan el perfil y cabeceras de canal.",
          opciones: [
            { id: "portada", nombre: "Portada de vídeo", precio: 18, unidad: "portada", tiempo: "35 min de trabajo", entrega: "1 diseño en vertical",
              packs: [{ n: 6, total: 85 }] },
            { id: "cabecera", nombre: "Cabecera de canal", precio: 35, unidad: "cabecera", tiempo: "1 h 10 min de trabajo", entrega: "YouTube, Twitch, X o Facebook" },
          ],
          incluye: ["Texto centrado para que no lo corte el perfil", "2 rondas de cambios"],
          plazo: "3 días",
          extras: ["formato", "animado", "ronda", "editable"],
          condiciones: ["El cliente entrega textos y fotos."],
        },
        {
          id: "identidad", icono: "marca", nombre: "Identidad para equipos y clubes",
          texto: "Escudo, colores y letras para que todo parezca del mismo club.",
          opciones: [
            { id: "completa", nombre: "Identidad completa", precio: 650, unidad: "proyecto", tiempo: "22 h de trabajo", entrega: "escudo, colores, letras, guía de uso y 6 plantillas" },
            { id: "linea", nombre: "Línea gráfica", precio: 290, unidad: "proyecto", tiempo: "10 h de trabajo", entrega: "colores, letras y 4 plantillas, con el escudo que ya hay" },
            { id: "logo", nombre: "Logo o escudo", precio: 240, unidad: "proyecto", tiempo: "8 h de trabajo", entrega: "2 propuestas y archivos finales" },
          ],
          incluye: ["Reunión inicial", "Archivos para imprenta, web y redes", "2 rondas de cambios por fase"],
          plazo: "de 2 a 4 semanas",
          extras: ["formato", "ronda"],
          condiciones: ["El registro de la marca no está incluido.", "El club aprueba cada fase antes de pasar a la siguiente."],
        },
        {
          id: "adaptacion", icono: "formatos", nombre: "Adaptación de formatos",
          texto: "Un diseño que ya existe, recolocado para cada red.",
          opciones: [
            { id: "suelta", nombre: "Un formato", precio: 8, unidad: "formato", minimo: 2, tiempo: "15 min de trabajo", entrega: "1 versión",
              packs: [{ n: 5, total: 32 }] },
          ],
          incluye: ["Recolocado a mano, sin estirar", "PNG o JPG listo para subir"],
          plazo: "2 días",
          extras: [],
          condiciones: ["Hace falta el archivo editable si el diseño no es mío."],
        },
      ],
    },
  ],

  /* ---------------------------------------------------------------- Condiciones
     Lo que va entre llaves, como {km.precio}, se rellena solo con los valores de arriba. */
  condiciones: [
    { nombre: "Desplazamiento", valor: "{km.precio} €/km",
      texto: "Los primeros {km.incluidos} km desde {salida} no se cobran. A partir de ahí, {km.precio} € por cada km de más, contando ida y vuelta. Peajes y aparcamiento, por lo que cuesten.",
      porque: "Hacienda toma 0,26 € como coste de cada km en coche propio. El resto cubre parte del tiempo de viaje." },
    { nombre: "Urgencia", valor: "+{urgencia.foto.0.recargo} % o +{urgencia.foto.1.recargo} %",
      texto: "Foto y edición: +{urgencia.foto.0.recargo} % en 24 horas y +{urgencia.foto.1.recargo} % el mismo día. Diseño: +{urgencia.diseno.0.recargo} % en 48 horas y +{urgencia.diseno.1.recargo} % en 24 horas. No se aplica al desplazamiento.",
      porque: "Es lo habitual en España entre fotógrafos y diseñadores: del 25 al 50 %. Una urgencia obliga a mover otros trabajos." },
    { nombre: "Trabajo de más", valor: "{horaExtra} €/h",
      texto: "Lo que no esté en el presupuesto se avisa antes y se cobra a {horaExtra} € la hora. Una hora más de evento cuesta {extras.horaevento.precio} €, porque lleva su edición.",
      porque: "Así el precio cerrado no se convierte en trabajo sin límite." },
    { nombre: "Entrega", valor: "2 a 10 días",
      texto: "Cada ficha lleva su plazo, en días laborables. Las fotos llegan en una galería privada con descarga. El enlace caduca y guardo una copia 3 meses. Los RAW no se entregan. La identidad de un club lleva de 2 a 4 semanas.",
      porque: "Son plazos que puedo cumplir también en una semana cargada." },
    { nombre: "Revisiones", valor: "1 en foto, 2 en diseño",
      texto: "En foto y edición, una ronda de ajustes de color o encuadre. En diseño, dos rondas de cambios. Cada ronda de más cuesta {extras.ronda.precio} €. Cambiar la idea entera es un encargo nuevo.",
      porque: "En diseño lo normal son 2 o 3 rondas. Ponerlo por escrito evita cambios sin fin." },
    { nombre: "Pago", valor: "{reserva.fotografia} % o {reserva.carteles} % al reservar",
      texto: "Foto y edición: {reserva.fotografia} % para reservar y el resto al entregar. Diseño: {reserva.carteles} % para empezar y el resto antes de mandar los archivos finales. Cuotas: por adelantado, cada mes.",
      porque: "Los anticipos del 30 al 50 % son los habituales. En diseño es mayor porque casi todo el trabajo se hace antes de entregar." },
    { nombre: "Cambios de fecha", valor: "48 h de aviso",
      texto: "Con 48 horas de aviso, la reserva pasa a otra fecha. Con menos, se queda como compensación. Si llueve o se suspende el partido, se cambia sin coste.",
      porque: "Un sábado que queda libre a última hora ya no se puede ofrecer a nadie más." },
    { nombre: "Contratación recurrente", valor: "hasta −{duracion.2.dto} %",
      texto: "Los packs ya llevan su descuento. Las cuotas mensuales bajan un {duracion.1.dto} % con {duracion.1.meses} meses y un {duracion.2.dto} % con {duracion.2.meses}. Cliente habitual, desde el tercer encargo: −{clienteHabitual} % en trabajos sueltos. No se suman entre sí.",
      porque: "Repetir ahorra tiempo de verdad: el diseño está hecho y el club ya se conoce. El descuento sale de ahí." },
    { nombre: "Uso de las fotos", valor: "redes, web y prensa",
      texto: "El cliente puede usarlas en sus redes, su web y en prensa, nombrando a ramonvisions. Para anuncios pagados o patrocinadores se presupuesta aparte. Quien sale en las fotos firma su autorización.",
      porque: "Publicar una foto y usarla para vender son permisos distintos, también para quien sale en ella." },
  ],
};
