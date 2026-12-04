/*
 * Ordinario de la misa en canto gregoriano (Misa XVIII).
 * Melodías leídas de las partituras de GregoBase (gregobase.selapa.net), versión Solesmes.
 * Cada punto cuadrado vale 1 tiempo y las notas con puntillo valen 2.
 * El acompañamiento de la mano izquierda es un arreglo sencillo hecho para esta web.
 */
(function () {
  const ACORDE = {
    C: "[C3:5 E3:3 G3:1]", F: "[F2:5 A2:3 C3:1]", G: "[G2:5 B2:3 D3:1]",
    Am: "[A2:5 C3:3 E3:1]", Em: "[E3:5 G3:3 B3:1]",
  };
  // Cada frase: [melodía, acordes "Nombre/tiempos ..."]
  function canto(datos, frases) {
    return Object.assign({
      compas: "libre", tono: "C",
      derecha: frases.map((f) => f[0]).join(" | "),
      izquierda: frases.map((f) => f[1].replace(/(\w+)\//g, (_, n) => ACORDE[n] + "/")).join(" | "),
    }, datos);
  }

  const kyrie = ["C5 C5 B4 A4 B4 A4 G4 A4 B4 B4/2", "Em/11"];

  const santo = [
    ["B4 B4/2 A4/2", "G/3 Am/2"],
    ["B4 B4/2 A4/2", "G/3 Am/2"],
    ["G4 A4 B4 B4 B4 B4 B4 B4 A4 B4/2", "G/11"],
    ["G4 A4 B4 B4 B4 B4 B4 A4/2 C5 B4 B4 A4 G4/2", "G/9 C/4 Em/2"],
    ["G4 A4 B4 B4 B4 A4 B4/2", "G/8"],
    ["G4 A4 B4 B4/2 B4 B4 B4 A4 C5 B4 A4 B4 A4 G4/2", "G/8 C/6 Em/2"],
    ["E4 G4 A4 A4 A4 B4 A4 G4 G4/2 A4/2", "Em/5 G/3 Am/4"],
  ];

  const dios = ["G4 G4 G4 A4 A4/2", "Am/6"];
  const quitas = ["A4 A4 A4 G4 A4 F4 G4 A4/2", "F/7 Am/2"];
  const piedad = ["G4 A4 B4 G4 A4 G4 G4/2", "Em/8"];

  window.CANCIONES.push(
    canto({
      id: "gr-kyrie-18", titulo: "Señor, ten piedad (Kyrie XVIII)", categoria: "Señor, ten piedad", nivel: 1, tempo: 96,
      consejo: "Orden: Kyrie (frase 1), Christe (frase 2), Kyrie (frase 3) y el último Kyrie, más largo. Las tres primeras frases se cantan varias veces: sigue las repeticiones de tu coro. Canto libre, sin pulso rígido.",
    }, [
      kyrie,
      ["D5 D5 E5 D5 C5 D5 D5 B4/2", "G/9"],
      kyrie,
      ["B4 C5 D5 A4 B4 A4 G4 D5 C5 D5 E5 D5 C5 D5 D5 B4/2", "Am/7 Em/10"],
    ]),
    canto({
      id: "gr-santo-18", titulo: "Santo (Sanctus XVIII)", categoria: "Santo", nivel: 2, tempo: 96,
      consejo: "Canto libre: sigue el acento de las palabras en latín y respira en cada barra. Cambia de acorde sin cortar la melodía.",
    }, santo),
    canto({
      id: "gr-cordero-18", titulo: "Cordero de Dios (Agnus Dei XVIII)", categoria: "Cordero de Dios", nivel: 1, tempo: 92,
      consejo: "Tres invocaciones con la misma melodía; la tercera termina en «dona nobis pacem». Ideal para empezar con el canto gregoriano.",
    }, [dios, quitas, piedad, dios, quitas, piedad, dios, quitas, piedad]),
  );
})();
