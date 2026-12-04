/*
 * REPERTORIO
 * Formato de cada nota:  NOTA/DURACION:DEDO     ej.  E4/1.5:3
 *   NOTA     C D E F G A B (Do Re Mi Fa Sol La Si), # o b, y número de octava (C4 = Do central)
 *   DURACION en tiempos de negra (1 negra, 2 blanca, 0.5 corchea). Si se omite vale 1.
 *   DEDO     1 pulgar ... 5 meñique
 * Acordes:   [C3:5 E3:3 G3:1]/4      Silencio:  r/2      Barra de compás:  |
 */
(function () {
  // Acordes de mano izquierda con su digitación
  const ACORDES = {
    C:  "[C3:5 E3:3 G3:1]",
    F:  "[C3:5 F3:2 A3:1]",
    G7: "[B2:5 F3:2 G3:1]",
    G:  "[B2:5 D3:3 G3:1]",
    D:  "[A2:5 D3:2 F#3:1]",
    Em: "[B2:5 E3:2 G3:1]",
    Bm: "[B2:5 D3:3 F#3:1]",
  };
  // "C/4 | G/2 C/2"  ->  acordes escritos en el formato de notas
  const acordes = (txt) =>
    txt.replace(/\b(C|F|G7|G|D|Em|Bm)\//g, (_, n) => ACORDES[n] + "/");

  window.CANCIONES = [
    {
      id: "cinco-dedos",
      titulo: "Ejercicio de cinco dedos",
      categoria: "Ejercicios",
      nivel: 1,
      compas: "4/4",
      tono: "C",
      tempo: 70,
      consejo: "Coloca el pulgar derecho en el Do central y el meñique izquierdo en el Do de abajo. Liga cada nota: no sueltes una tecla hasta que suene la siguiente.",
      derecha: "C4:1 D4:2 E4:3 F4:4 | G4:5 F4:4 E4:3 D4:2 | C4:1 E4:3 D4:2 F4:4 | E4:3 G4:5 D4/1:2 F4:4 | C4/4:1",
      izquierda: "C3:5 D3:4 E3:3 F3:2 | G3:1 F3:2 E3:3 D3:4 | C3:5 E3:3 D3:4 F3:2 | E3:3 G3:1 D3:4 F3:2 | C3/4:5",
    },
    {
      id: "escala-do",
      titulo: "Escala de Do mayor",
      categoria: "Ejercicios",
      nivel: 1,
      compas: "4/4",
      tono: "C",
      tempo: 66,
      consejo: "La clave es el paso del pulgar: en la derecha pasa por debajo después del dedo 3; en la izquierda el dedo 3 pasa por encima del pulgar. Sin levantar la muñeca.",
      derecha: "C4:1 D4:2 E4:3 F4:1 | G4:2 A4:3 B4:4 C5:5 | C5:5 B4:4 A4:3 G4:2 | F4:1 E4:3 D4:2 C4:1",
      izquierda: "C3:5 D3:4 E3:3 F3:2 | G3:1 A3:3 B3:2 C4:1 | C4:1 B3:2 A3:3 G3:1 | F3:2 E3:3 D3:4 C3:5",
    },
    {
      id: "acordes-do",
      titulo: "Acordes para acompañar (Do - Fa - Sol7)",
      categoria: "Ejercicios",
      nivel: 1,
      compas: "4/4",
      tono: "C",
      tempo: 60,
      consejo: "Con estos tres acordes acompañas muchísimos cantos. Fíjate en las notas que se repiten entre un acorde y otro: ese dedo se queda quieto.",
      derecha: "[C4:1 E4:3 G4:5]/4 | [C4:1 F4:3 A4:5]/4 | [C4:1 E4:3 G4:5]/4 | [B3:1 F4:4 G4:5]/4 | [C4:1 E4:3 G4:5]/4",
      izquierda: acordes("C/4 | F/4 | C/4 | G7/4 | C/4"),
    },
    {
      id: "himno-alegria",
      titulo: "Himno a la alegría",
      autor: "L. van Beethoven",
      categoria: "Salida",
      nivel: 1,
      compas: "4/4",
      tono: "C",
      tempo: 88,
      consejo: "La mano derecha casi no se mueve de la posición de Do. Solo en el compás 12 cambia para alcanzar el Sol grave.",
      derecha:
        "E4:3 E4:3 F4:4 G4:5 | G4:5 F4:4 E4:3 D4:2 | C4:1 C4:1 D4:2 E4:3 | E4/1.5:3 D4/0.5:2 D4/2:2 | " +
        "E4:3 E4:3 F4:4 G4:5 | G4:5 F4:4 E4:3 D4:2 | C4:1 C4:1 D4:2 E4:3 | D4/1.5:2 C4/0.5:1 C4/2:1 | " +
        "D4:2 D4:2 E4:3 C4:1 | D4:2 E4/0.5:3 F4/0.5:4 E4:3 C4:1 | D4:2 E4/0.5:3 F4/0.5:4 E4:3 D4:2 | C4:2 D4:3 G3/2:1 | " +
        "E4:3 E4:3 F4:4 G4:5 | G4:5 F4:4 E4:3 D4:2 | C4:1 C4:1 D4:2 E4:3 | D4/1.5:2 C4/0.5:1 C4/2:1",
      izquierda: acordes(
        "C/4 | G7/4 | C/4 | G/4 | C/4 | G7/4 | C/4 | G/2 C/2 | " +
        "G/4 | G/2 C/2 | G/4 | C/2 G/2 | C/4 | G7/4 | C/4 | G/2 C/2"),
    },
    {
      id: "noche-de-paz",
      titulo: "Noche de paz",
      autor: "F. X. Gruber",
      categoria: "Adviento y Navidad",
      nivel: 2,
      compas: "3/4",
      tono: "C",
      tempo: 84,
      consejo: "Tócalo suave y muy ligado. Aprende primero las frases de 4 compases por separado; varias se repiten.",
      derecha:
        "G4/1.5:4 A4/0.5:5 G4:4 | E4/3:2 | G4/1.5:4 A4/0.5:5 G4:4 | E4/3:2 | " +
        "D5/2:4 D5:4 | B4/3:2 | C5/2:3 C5:3 | G4/3:1 | " +
        "A4/2:2 A4:2 | C5/1.5:4 B4/0.5:3 A4:2 | G4/1.5:4 A4/0.5:5 G4:4 | E4/3:2 | " +
        "A4/2:2 A4:2 | C5/1.5:4 B4/0.5:3 A4:2 | G4/1.5:4 A4/0.5:5 G4:4 | E4/3:2 | " +
        "D5/2:2 D5:2 | F5/1.5:4 D5/0.5:2 B4:1 | C5/3:2 | E5/3:4 | " +
        "C5:5 G4:2 E4:1 | G4/1.5:5 F4/0.5:4 D4:2 | C4/3:1",
      izquierda: acordes(
        "C/3 | C/3 | C/3 | C/3 | G7/3 | G7/3 | C/3 | C/3 | " +
        "F/3 | F/3 | C/3 | C/3 | F/3 | F/3 | C/3 | C/3 | " +
        "G7/3 | G7/3 | C/3 | C/3 | C/3 | G7/3 | C/3"),
    },
    {
      id: "al-mundo-paz",
      titulo: "Al mundo paz",
      autor: "L. Mason (atrib.)",
      categoria: "Adviento y Navidad",
      nivel: 3,
      compas: "2/4",
      tono: "C",
      tempo: 72,
      consejo: "Empieza con una escala descendente: usa lo que practicaste en la escala de Do. Estudia los compases 1 a 4 hasta que salgan sin pensar.",
      derecha:
        "C5:5 B4/0.75:4 A4/0.25:3 | G4/1.5:2 F4/0.5:1 | E4:3 D4:2 | C4/1.5:1 G4/0.5:2 | " +
        "A4/1.5:3 A4/0.5:3 | B4/1.5:4 B4/0.5:4 | C5/1.5:5 C5/0.5:5 | " +
        "C5/0.5:5 B4/0.5:4 A4/0.5:3 G4/0.5:2 | G4/0.75:3 F4/0.25:2 E4/0.5:1 C5/0.5:5 | " +
        "C5/0.5:5 B4/0.5:4 A4/0.5:3 G4/0.5:2 | G4/0.75:3 F4/0.25:2 E4/0.5:1 E4/0.5:1 | " +
        "E4/0.5:1 E4/0.5:1 E4/0.5:1 E4/0.25:1 F4/0.25:2 | G4/1.5:3 F4/0.25:2 E4/0.25:1 | " +
        "D4/0.5:1 D4/0.5:1 D4/0.5:1 D4/0.25:1 E4/0.25:2 | F4/1.5:3 E4/0.25:2 D4/0.25:1 | " +
        "C4/0.5:1 C5:5 A4/0.5:3 | G4/0.75:4 F4/0.25:3 E4/0.5:2 F4/0.5:3 | E4:3 D4:2 | C4/2:1",
      izquierda: acordes(
        "C/2 | C/2 | C/1 G/1 | C/2 | F/2 | G7/2 | C/2 | C/2 | C/2 | C/2 | " +
        "C/2 | C/2 | C/2 | G7/2 | G7/2 | C/1 F/1 | C/2 | C/1 G7/1 | C/2"),
    },
    {
      id: "doxologia",
      titulo: "Doxología (Old Hundredth)",
      autor: "L. Bourgeois",
      categoria: "Ofertorio",
      nivel: 3,
      compas: "libre",
      tono: "G",
      tempo: 72,
      consejo: "Tonalidad de Sol: todos los Fa son sostenidos (tecla negra). Cada barra marca una frase; respira ahí como lo haría la asamblea. Aquí la izquierda cambia de acorde casi en cada nota.",
      derecha:
        "G4/2:4 G4:4 F#4:3 E4:2 D4:1 G4:2 A4:3 B4/2:4 | " +
        "B4/2:3 B4:3 B4:3 A4:2 G4:1 C5:4 B4:3 A4/2:2 | " +
        "G4/2:2 A4:3 B4:4 A4:3 G4:2 E4:1 F#4:2 G4/2:3 | " +
        "D5/2:5 B4:3 G4:1 A4:2 C5:4 B4:3 A4:2 G4/2:1",
      izquierda: acordes(
        "G/2 G/1 D/1 Em/1 Bm/1 Em/1 D/1 G/2 | " +
        "G/2 G/1 Em/1 D/1 Em/1 C/1 G/1 D/2 | " +
        "Em/2 D/1 G/1 D/1 C/1 C/1 D/1 G/2 | " +
        "G/2 Em/1 Em/1 D/1 C/1 G/1 D/1 G/2"),
    },
  ];
})();
