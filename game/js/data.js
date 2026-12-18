/* 3:40 — contenuto del gioco: oggetti, ricette, pareti, primi piani, testi. */
var Data = (function () {
  const ITEMS = {
    moneta: { name: 'Moneta', img: 'oggetto_moneta', desc: 'Una vecchia moneta da 500 lire. Il bordo è sottile e consumato.' },
    filo: { name: 'Filo di ferro', img: 'oggetto_filo', desc: 'Un pezzo di molla raddrizzata. Rigido, ma si piega.' },
    batterie: { name: 'Batterie', img: 'oggetto_batterie', desc: 'Due batterie stilo. Speri che siano cariche.' },
    torcia_scarica: { name: 'Torcia scarica', img: 'oggetto_torcia', desc: 'Una torcia senza batterie. Il vano è vuoto.' },
    torcia: { name: 'Torcia', img: 'oggetto_torcia', desc: 'Una torcia accesa. Il fascio di luce trema con la tua mano.' },
    foto_a: { name: 'Mezza foto', img: 'oggetto_foto_a', desc: 'Metà di una fotografia: il viso di una ragazza che sorride. Sul retro, a penna: «La prossima. 17…»' },
    foto_b: { name: 'Mezza foto', img: 'oggetto_foto_b', desc: 'L\'altra metà di una foto strappata. Sul retro, a penna: «…ottobre.»' },
    nastro: { name: 'Nastro adesivo', img: 'oggetto_nastro', desc: 'Un rotolo di nastro adesivo marrone. Ne resta parecchio.' },
    foto: { name: 'Foto ricomposta', img: 'oggetto_foto', desc: 'Una ragazza sorride a una festa. Sul retro, a penna: «La prossima. 17 ottobre.»' },
    chiave_inglese: { name: 'Chiave inglese', img: 'oggetto_chiave_inglese', desc: 'Pesante, sporca di ruggine. O forse non è ruggine.' },
    calamita: { name: 'Calamita', img: 'oggetto_calamita', desc: 'Una calamita a ferro di cavallo, piccola ma forte.' },
    spago: { name: 'Spago', img: 'oggetto_spago', desc: 'Un gomitolo di spago robusto.' },
    pesca: { name: 'Calamita da pesca', img: 'oggetto_pesca', desc: 'La calamita legata allo spago, tenuta dritta dal filo di ferro.' },
    chiave_porta: { name: 'Chiave', img: 'oggetto_chiave', desc: 'Una chiave pesante, bagnata. Di quelle per le porte blindate.' }
  };

  const RECIPES = [
    { in: ['batterie', 'torcia_scarica'], out: 'torcia', msg: 'Inserisci le batterie e premi il pulsante. La torcia si accende.' },
    { in: ['foto_a', 'foto_b', 'nastro'], out: 'foto', msg: 'Unisci le due metà con il nastro adesivo. Ora la foto è intera.' },
    { in: ['calamita', 'filo', 'spago'], out: 'pesca', msg: 'Leghi la calamita allo spago e la tieni dritta con il filo di ferro. Una canna da pesca improvvisata.' }
  ].map(r => Object.assign(r, { in: r.in.slice().sort() }));

  // rect: [x, y, w, h] in % dell'immagine 16:9
  const VIEWS = {
    nord: { name: 'Parete nord', hotspots: [
      { id: 'muro', name: 'Muro graffiato', zoom: 'muro', rect: [1, 30, 17, 24] },
      { id: 'porta', name: 'Porta blindata', zoom: 'porta', rect: [42, 28, 20, 36] },
      { id: 'grata', name: 'Grata di ventilazione', zoom: 'grata', rect: [87, 11, 9, 20] },
      { id: 'sedia', name: 'Sedia', rect: [61, 60, 11, 29] },
      { id: 'tavolo', name: 'Tavolo', zoom: 'tavolo', rect: [37.5, 64, 23, 29] },
      { id: 'pozza', name: 'Pozza', zoom: 'pozza', rect: [16, 80, 17, 10] }
    ] },
    est: { name: 'Parete est', hotspots: [
      { id: 'attrezzi', name: 'Pannello degli attrezzi', rect: [22.5, 31.5, 23, 24] },
      { id: 'cassetto', name: 'Banco da lavoro', zoom: 'cassetto', rect: [16.5, 59, 30, 24] },
      { id: 'rubinetto', name: 'Rubinetto', rect: [65.5, 45, 7, 7] },
      { id: 'lavandino', name: 'Lavandino', zoom: 'lavandino', rect: [62, 52, 14, 13] }
    ] },
    sud: { name: 'Parete sud', hotspots: [
      { id: 'catena', name: 'Catena', rect: [30, 45, 7, 18] },
      { id: 'materasso', name: 'Materasso', zoom: 'materasso', rect: [13.5, 63, 30.5, 10.5] },
      { id: 'brandina', name: 'Sotto la brandina', zoom: 'brandina', rect: [13, 73.5, 32, 10] },
      { id: 'baule', name: 'Baule', zoom: 'baule', rect: [60.5, 61, 19.5, 21] }
    ] },
    ovest: { name: 'Parete ovest', hotspots: [
      { id: 'bacheca', name: 'Bacheca', zoom: 'bacheca', rect: [22.5, 32, 22, 26.5] },
      { id: 'orologio', name: 'Orologio', zoom: 'orologio', rect: [46, 30, 8, 15] },
      { id: 'calendario', name: 'Calendario', rect: [64, 37, 9.5, 19] }
    ] }
  };

  // Primi piani. image(f) → chiave immagine. items: oggetti sovrapposti finché visibili.
  const CLOSEUPS = {
    porta: { name: 'Porta blindata', image: () => 'porta', hotspots: [
      { id: 'serratura', name: 'Serratura', rect: [35, 70, 21, 22] },
      { id: 'tastierino', name: 'Tastierino', rect: [65, 20, 15, 36] },
      { id: 'biglietto', name: 'Biglietto', rect: [2, 0, 23, 47] }
    ] },
    grata: { name: 'Grata', image: f => f.grata ? 'grata_aperta' : 'grata_chiusa', hotspots: [
      { id: 'grata_vano', name: 'Grata', rect: [33, 23, 31, 60] }
    ], items: [{ item: 'spago', at: [42, 46, 14], when: f => f.grata && !f.spago }] },
    muro: { name: 'Muro', image: f => f.writing ? 'muro_torcia' : 'muro_buio', hotspots: [
      { id: 'graffi', name: 'Graffi', rect: [22, 25, 50, 60] }
    ] },
    tavolo: { name: 'Sotto il tavolo', image: f => f.lit ? 'tavolo_luce' : 'tavolo_buio', hotspots: [
      { id: 'sotto_tavolo', name: 'Sotto il piano', rect: [15, 15, 70, 70] }
    ], items: [
      { item: 'foto_a', at: [34, 38, 13], when: f => f.lit && !f.halfA },
      { item: 'nastro', at: [55, 42, 10], when: f => f.lit && !f.halfA }
    ] },
    pozza: { name: 'Pozza', image: () => 'pozza', hotspots: [
      { id: 'liquido', name: 'Pozza', rect: [28, 38, 44, 38] }
    ] },
    cassetto: { name: 'Cassetto', image: f => f.drawer ? 'cassetto_aperto' : 'cassetto_chiuso', hotspots: [
      { id: 'cassetto_int', name: 'Cassetto', rect: [15, 20, 70, 65] }
    ], items: [{ item: 'torcia_scarica', at: [34, 44, 22], when: f => f.drawer && !f.drawerTaken }] },
    lavandino: { name: 'Lavandino', image: () => 'lavandino', hotspots: [
      { id: 'scarico', name: 'Scarico', rect: [40, 32, 22, 18] }
    ], items: [{ item: 'chiave_porta', at: [52, 47, 9], when: f => !f.key, glint: true }] },
    materasso: { name: 'Materasso', image: () => 'materasso', hotspots: [
      { id: 'molla', name: 'Materasso', rect: [5, 35, 85, 40] }
    ], items: [{ item: 'filo', at: [42, 46, 18], when: f => !f.filo }] },
    brandina: { name: 'Sotto la brandina', image: () => 'brandina', hotspots: [
      { id: 'sotto_branda', name: 'Pavimento', rect: [10, 30, 80, 60] }
    ], items: [{ item: 'moneta', at: [55, 64, 6], when: f => !f.coin }] },
    baule: { name: 'Baule', image: f => f.chest ? 'baule_aperto' : 'baule_chiuso', hotspots: [
      { id: 'baule_int', name: 'Baule', rect: [12, 15, 76, 70] }
    ], items: [
      { item: 'chiave_inglese', at: [30, 18, 18], when: f => f.chest && !f.chestTaken },
      { item: 'calamita', at: [56, 20, 11], when: f => f.chest && !f.chestTaken }
    ] },
    bacheca: { name: 'Bacheca', image: f => f.halfB ? 'bacheca_senza' : 'bacheca', hotspots: [
      { id: 'foto_strappata', name: 'Foto strappata', rect: [10, 10, 80, 80] }
    ] },
    orologio: { name: 'Orologio', image: f => f.clock ? 'orologio_retro' : 'orologio', hotspots: [
      { id: 'orologio_int', name: 'Orologio', rect: [28, 10, 44, 80] }
    ], items: [{ item: 'batterie', at: [40, 52, 13], when: f => f.clock && !f.batt }] }
  };

  // Lancette dell'orologio: centro e raggio in % (parete ovest e primo piano).
  const CLOCK = { ovest: { c: [50, 37.4], r: 4.6 }, orologio: { c: [50, 50], r: 30 } };

  const TEXT = {
    tooMany: 'Usa un oggetto alla volta. Per unirli premi Combina.',
    partial: 'Sembrano andare insieme, ma manca ancora qualcosa.',
    noCombo: 'Non ha senso combinarli.',
    no: ['non funziona.', 'non serve a niente qui.', 'non sembra la cosa giusta.', 'niente da fare.'],
    start: 'Ti svegli sulla brandina. La lampadina sfarfalla. Qualcosa gocciola dal soffitto.',
    lostLine: '«Te l\'avevo detto di non andare da nessuna parte.»',
    intro: [
      'Il primo ricordo è il sapore del ferro in bocca.',
      'Il secondo è una lampadina che sfarfalla sopra di te.',
      'Sei in uno scantinato. Muri di cemento. Nessuna finestra. Dal soffitto gocciola qualcosa di scuro.',
      'Sulla bacheca, le foto di dodici persone scomparse negli ultimi due anni. Ricordi i loro volti dai telegiornali.',
      'Su un foglio attaccato alla porta, una sola riga scritta a mano:',
      '«Torno tra un\'ora. Non andare da nessuna parte.»',
      'La catena alla caviglia si è allentata nel sonno. Stavolta ha fatto un errore.',
      'Hai un\'ora.'
    ]
  };

  // Gocce dal soffitto: da dove cadono e dove finiscono (in % dell'immagine), size = grandezza delle increspature.
  const DRIPS = { nord: { from: [25, 7], to: [25, 85], size: 1 }, pozza: { from: [49, 0], to: [49, 58], size: 4 } };

  // Eventi fissi della scaletta (ms dall'inizio)
  const TIMELINE = [[5, 'pipes'], [12, 'car'], [20, 'pipes'], [28, 'car'], [40, 'steps'], [50, 'door']]
    .map(([m, kind]) => ({ atMs: m * 60000, kind }));

  // Immagini: nomi esatti dell'elenco "3:40 — immagini da generare". EXT cambia quando arrivano quelle vere.
  const EXT = 'webp';
  const IMAGE_NAMES = [
    'parete_nord', 'parete_est', 'parete_sud', 'parete_ovest',
    'porta', 'porta_aperta', 'grata_chiusa', 'grata_aperta', 'muro_buio', 'muro_torcia', 'tavolo_buio', 'tavolo_luce',
    'cassetto_chiuso', 'cassetto_aperto', 'lavandino', 'materasso', 'brandina', 'baule_chiuso', 'baule_aperto',
    'bacheca', 'bacheca_senza', 'orologio', 'orologio_retro', 'calendario', 'pozza', 'jumpscare',
    'oggetto_moneta', 'oggetto_filo', 'oggetto_batterie', 'oggetto_torcia', 'oggetto_foto_a', 'oggetto_foto_b', 'oggetto_foto',
    'oggetto_nastro', 'oggetto_chiave_inglese', 'oggetto_calamita', 'oggetto_spago', 'oggetto_pesca', 'oggetto_chiave'
  ];
  const IMAGES = {};
  IMAGE_NAMES.forEach(n => { IMAGES[n] = 'img/' + n + '.' + EXT; });

  const api = { DRIPS, IMAGES, TIMELINE, ITEMS, RECIPES, VIEWS, CLOSEUPS, CLOCK, TEXT, WALLS: ['nord', 'est', 'sud', 'ovest'] };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
