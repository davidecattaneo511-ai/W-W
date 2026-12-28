/* =========================================================
   core.js — dati di gioco, modello personaggio, salvataggio
   ========================================================= */
(function () {
  'use strict';

  const ABILITIES = [
    { id: 'str', it: 'Forza', sh: 'FOR' },
    { id: 'dex', it: 'Destrezza', sh: 'DES' },
    { id: 'con', it: 'Costituzione', sh: 'COS' },
    { id: 'int', it: 'Intelligenza', sh: 'INT' },
    { id: 'wis', it: 'Saggezza', sh: 'SAG' },
    { id: 'cha', it: 'Carisma', sh: 'CAR' },
  ];

  // Abilità di W&W (Cap. 7)
  const SKILLS = [
    { id: 'acrobatics', it: 'Acrobazia', en: 'Acrobatics', ab: 'dex' },
    { id: 'athletics', it: 'Atletica', en: 'Athletics', ab: 'str' },
    { id: 'deception', it: 'Inganno', en: 'Deception', ab: 'cha' },
    { id: 'herbology', it: 'Erbologia', en: 'Herbology', ab: 'int' },
    { id: 'insight', it: 'Intuizione', en: 'Insight', ab: 'wis' },
    { id: 'intimidation', it: 'Intimidire', en: 'Intimidation', ab: 'cha' },
    { id: 'investigation', it: 'Indagare', en: 'Investigation', ab: 'int' },
    { id: 'creatures', it: 'Creature Magiche', en: 'Magical Creatures', ab: 'wis' },
    { id: 'theory', it: 'Teoria Magica', en: 'Magical Theory', ab: 'int' },
    { id: 'medicine', it: 'Medicina', en: 'Medicine', ab: 'wis' },
    { id: 'muggle', it: 'Studi Babbani', en: 'Muggle Studies', ab: 'int' },
    { id: 'perception', it: 'Percezione', en: 'Perception', ab: 'wis' },
    { id: 'performance', it: 'Intrattenere', en: 'Performance', ab: 'cha' },
    { id: 'persuasion', it: 'Persuasione', en: 'Persuasion', ab: 'cha' },
    { id: 'potions', it: 'Pozioni', en: 'Potion-Making', ab: 'wis' },
    { id: 'sleight', it: 'Rapidità di Mano', en: 'Sleight of Hand', ab: 'dex' },
    { id: 'stealth', it: 'Furtività', en: 'Stealth', ab: 'dex' },
    { id: 'survival', it: 'Sopravvivenza', en: 'Survival', ab: 'wis' },
  ];

  // Slot incantesimo di W&W (Cap. 2)
  const SLOTS = [
    null,
    [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ];

  const T = (rows) => rows.map(r => ({ sp: r[0], meta: r[1], cantrips: r[2], known: r[3], feat: r[4] }));
  const STYLES = {
    willpower: {
      id: 'willpower', it: 'Forza di Volontà', en: 'Willpower', hd: 10, ab: 'cha', saves: ['con', 'cha'],
      skills: ['athletics', 'deception', 'intimidation', 'theory', 'persuasion', 'sleight', 'survival'],
      acNote: 'Resilienza Stregata: CA = 13 + mod. DES', baseAC: 13,
      table: T([
        [0, 0, 4, 3, 'Lanciare Incantesimi, Resilienza Stregata, Scuola di Magia'], [2, 0, 4, 4, 'Fonte della Magia'],
        [3, 2, 4, 5, 'Metamagia, Incantesimo Feroce, Incantesimo Resistente'], [4, 2, 5, 6, 'Aumento Caratteristica'],
        [5, 2, 5, 8, ''], [6, 2, 5, 8, 'Privilegio Scuola di Magia'], [7, 2, 6, 10, ''], [8, 2, 6, 11, 'Aumento Caratteristica'],
        [9, 2, 6, 13, 'Lezioni di Materializzazione'], [10, 3, 7, 14, 'Privilegio Scuola di Magia, Metamagia'], [11, 3, 7, 15, ''],
        [12, 3, 7, 15, 'Aumento Caratteristica'], [13, 3, 8, 17, ''], [14, 3, 8, 17, 'Privilegio Scuola di Magia'], [15, 3, 8, 18, ''],
        [16, 3, 8, 18, 'Aumento Caratteristica'], [17, 4, 9, 20, 'Metamagia'], [18, 4, 9, 20, 'Privilegio Scuola di Magia'],
        [19, 4, 9, 20, 'Aumento Caratteristica'], [20, 4, 9, 20, 'Incantesimi Firmati'],
      ]),
    },
    technique: {
      id: 'technique', it: 'Tecnica', en: 'Technique', hd: 6, ab: 'wis', saves: ['int', 'wis'],
      skills: ['acrobatics', 'herbology', 'insight', 'perception', 'potions', 'sleight', 'stealth'],
      acNote: 'Senza armatura: CA = 10 + mod. DES (o mantello)', baseAC: 10,
      table: T([
        [0, 0, 4, 4, 'Lanciare Incantesimi, Scuola di Magia'], [3, 0, 4, 5, 'Fonte della Magia'], [4, 2, 4, 6, 'Metamagia, Deviazione degli Incantesimi'],
        [5, 2, 5, 7, 'Aumento Caratteristica'], [7, 3, 5, 10, 'Metamagia'], [8, 3, 5, 11, 'Privilegio Scuola di Magia'], [9, 4, 6, 12, 'Metamagia'],
        [10, 4, 6, 13, 'Aumento Caratteristica'], [12, 5, 6, 16, 'Lezioni di Materializzazione, Metamagia'], [13, 5, 7, 17, 'Privilegio Scuola di Magia'],
        [14, 5, 7, 18, ''], [15, 6, 7, 18, 'Aumento Caratteristica, Metamagia'], [17, 6, 8, 21, ''], [18, 6, 8, 21, 'Privilegio Scuola di Magia'],
        [19, 7, 8, 22, 'Metamagia'], [20, 7, 8, 22, 'Aumento Caratteristica'], [22, 7, 9, 25, ''], [23, 8, 9, 25, 'Privilegio Scuola di Magia, Metamagia'],
        [24, 8, 9, 25, 'Aumento Caratteristica'], [25, 8, 9, 25, 'Ripristino Stregato'],
      ]),
    },
    houseelf: {
      id: 'houseelf', it: 'Magia Elfica', en: 'House-Elf Magic', hd: 6, ab: 'cha', saves: [],
      skills: ['sleight'],
      acNote: 'Senza mantello: CA = 10 + mod. DES (12 base)', baseAC: 10,
      table: T([
        [0, 0, 2, 2, 'Magia Innata (Accio, Politio), Studente della Terza Età'],
        [0, 0, 2, 3, 'Studente della Terza Età'],
        [0, 0, 2, 3, 'Magia Innata: Ventus senza spendere slot'],
        [0, 0, 3, 4, 'Studente della Terza Età'],
        [0, 0, 3, 5, 'Magia Innata: Smaterializzazione in combattimento'],
        [0, 0, 3, 6, ''], [0, 0, 3, 6, ''], [0, 0, 4, 7, ''], [0, 0, 4, 8, ''], [0, 0, 4, 8, ''],
        [0, 0, 4, 9, ''], [0, 0, 4, 9, ''], [0, 0, 4, 10, ''], [0, 0, 4, 10, ''], [0, 0, 4, 11, ''],
        [0, 0, 4, 11, ''], [0, 0, 4, 11, ''], [0, 0, 5, 12, ''], [0, 0, 5, 13, ''], [0, 0, 5, 13, ''],
      ]),
    },
    intellect: {
      id: 'intellect', it: 'Intelletto', en: 'Intellect', hd: 8, ab: 'int', saves: ['dex', 'int'],
      skills: ['acrobatics', 'herbology', 'insight', 'investigation', 'creatures', 'theory', 'medicine', 'muggle', 'survival'],
      acNote: 'Senza armatura: CA = 10 + mod. DES (o mantello)', baseAC: 10,
      table: T([
        [0, 0, 6, 6, 'Lanciare Incantesimi, Rituali, Scuola di Magia'], [2, 0, 6, 8, 'Fonte della Magia'], [3, 1, 7, 10, 'Metamagia, Studi Diversificati'],
        [4, 1, 7, 12, 'Aumento Caratteristica'], [4, 1, 8, 16, ''], [5, 1, 8, 18, 'Privilegio Scuola di Magia'], [6, 2, 9, 20, 'Metamagia'],
        [7, 2, 9, 22, 'Aumento Caratteristica'], [7, 2, 10, 26, 'Lezioni di Materializzazione'], [8, 2, 10, 28, 'Privilegio Scuola di Magia'],
        [9, 2, 11, 30, ''], [10, 2, 11, 30, 'Aumento Caratteristica'], [10, 3, 12, 34, 'Metamagia'], [11, 3, 12, 34, 'Privilegio Scuola di Magia'],
        [12, 3, 13, 36, ''], [13, 3, 13, 36, 'Aumento Caratteristica'], [13, 3, 14, 40, ''], [14, 3, 14, 40, 'Privilegio Scuola di Magia'],
        [15, 3, 15, 40, 'Aumento Caratteristica'], [15, 3, 15, 40, 'Recupero Arcano'],
      ]),
    },
  };

  const SCHOOLS = [
    { id: 'charms', it: 'Incantesimi', spellSchool: 'Charm', specs: [['Duelists', 'Duellanti'], ['Enchanters', 'Incantatori']] },
    { id: 'jhc', it: 'Malefici, Fatture e Maledizioni', spellSchool: 'Curse', specs: [['Aurors', 'Auror'], ['Curse-Breakers', 'Spezzamaledizioni']] },
    { id: 'transfig', it: 'Trasfigurazione', spellSchool: 'Transfiguration', specs: [['Animagi', 'Animagi'], ['Alchemists', 'Alchimisti']] },
    { id: 'healing', it: 'Guarigione', spellSchool: 'Healing', specs: [['Healers', 'Guaritori'], ['Mediwizards', 'Medimaghi']] },
    { id: 'divination', it: 'Divinazione', spellSchool: 'Divination', specs: [['Seers', 'Veggenti'], ['Legilimens', 'Legilimens']] },
    { id: 'magizoo', it: 'Magizoologia', spellSchool: '', specs: [['Dragon-Keepers', 'Custodi di Draghi'], ['Monster Hunters', 'Cacciatori di Mostri']] },
  ];

  const HOUSE_STYLE = {
    Gryffindor: { cls: 'h-gryffindor', abbr: 'G', it: 'Grifondoro' },
    Hufflepuff: { cls: 'h-hufflepuff', abbr: 'T', it: 'Tassorosso' },
    Ravenclaw: { cls: 'h-ravenclaw', abbr: 'C', it: 'Corvonero' },
    Slytherin: { cls: 'h-slytherin', abbr: 'S', it: 'Serpeverde' },
    'House-elf': { cls: 'h-elf', abbr: 'ED', it: 'Elfo domestico' },
    Beauxbatons: { cls: 'h-beauxbatons', abbr: 'B', it: 'Beauxbatons' },
    Durmstrang: { cls: 'h-durmstrang', abbr: 'D', it: 'Durmstrang' },
    'Horned Serpent': { cls: 'h-ilvermorny', abbr: 'SC', it: 'Serpente Cornuto' },
    Wampus: { cls: 'h-ilvermorny', abbr: 'W', it: 'Wampus' },
    Thunderbird: { cls: 'h-ilvermorny', abbr: 'UT', it: 'Uccello del Tuono' },
    Pukwudgie: { cls: 'h-ilvermorny', abbr: 'P', it: 'Pukwudgie' },
  };
  const HOUSE_COLORS = {
    'h-gryffindor': 'linear-gradient(160deg,#6e1919,#2d0a0a)', 'h-slytherin': 'linear-gradient(160deg,#184c31,#091f14)',
    'h-ravenclaw': 'linear-gradient(160deg,#1a3363,#0a162e)', 'h-hufflepuff': 'linear-gradient(160deg,#826614,#2e2306)',
    'h-elf': 'linear-gradient(160deg,#5c462c,#261b0f)',
    'h-beauxbatons': 'linear-gradient(160deg,#305d8c,#10263f)', 'h-durmstrang': 'linear-gradient(160deg,#5c2222,#210c0c)',
    'h-ilvermorny': 'linear-gradient(160deg,#3f245c,#170c26)', '': 'linear-gradient(160deg,#32294a,#130e1e)',
  };

  const CONDITIONS = [
    ['Accecato', 'Non vedi; fallisci prove basate sulla vista. Attacchi contro di te hanno vantaggio, i tuoi svantaggio.'],
    ['Affascinato', 'Non puoi attaccare chi ti ha affascinato; questi ha vantaggio nelle prove sociali con te.'],
    ['Assordato', 'Non senti; fallisci prove basate sull\'udito.'],
    ['Spaventato', 'Svantaggio a prove e attacchi finché vedi la fonte; non puoi avvicinarti volontariamente.'],
    ['Afferrato', 'Velocità 0.'],
    ['Incapacitato', 'Nessuna azione né reazione.'],
    ['Invisibile', 'Vantaggio ai tuoi attacchi; svantaggio a quelli contro di te.'],
    ['Paralizzato', 'Incapacitato, non puoi muoverti né parlare; fallisci TS FOR e DES; colpi entro 1,5 m sono critici.'],
    ['Pietrificato', 'Trasformato in sostanza inanimata; incapacitato, resistenza a tutti i danni.'],
    ['Avvelenato', 'Svantaggio ai tiri per colpire e alle prove di caratteristica.'],
    ['Prono', 'Puoi solo strisciare; svantaggio agli attacchi; attacchi in mischia contro di te con vantaggio.'],
    ['Trattenuto', 'Velocità 0; svantaggio agli attacchi e TS DES; attacchi contro di te con vantaggio.'],
    ['Stordito', 'Incapacitato, parli a fatica; fallisci TS FOR e DES; attacchi contro di te con vantaggio.'],
    ['Privo di sensi', 'Incapacitato, prono, lasci cadere ciò che tieni; colpi entro 1,5 m sono critici.'],
    ['Esausto', 'Livelli 1-6: svantaggio prove; velocità dimezzata; svantaggio attacchi/TS; PF max dimezzati; velocità 0; morte.'],
    ['Dedizione', 'Mantieni un incantesimo a Dedizione: usa un\'azione all\'inizio di ogni turno; lanciare un altro incantesimo la interrompe.'],
    ['Concentrazione', 'Mantieni un incantesimo a Concentrazione: TS COS (CD 10 o metà danni) quando subisci danni.'],
  ];

  const CORRUPTION = [
    { min: 0, max: 0, it: 'Puro di Cuore', dc: 10 },
    { min: 1, max: 4, it: 'Pragmatico', dc: 12 },
    { min: 5, max: 7, it: 'Subdolo', dc: 16 },
    { min: 8, max: 11, it: 'Crudele', dc: 22 },
    { min: 12, max: 999, it: 'Vile', dc: null },
  ];

  const SCHOOL_IT = { Charm: 'Incantesimi', Curse: 'Maledizioni', Transfiguration: 'Trasfigurazione', Healing: 'Guarigione', Divination: 'Divinazione' };

  const CATALOG = [
    { name: 'Pacchetto Studente Standard', cat: 'Equipaggiamento', w: 13.4, price: '12 g', img: 'assets/gear/pacchetto_studente_standard.webp', note: '13,4 lb · Borsa, 3 abiti, cappello, 2 pergamene, 3 piume, 2 inchiostri' },
    { name: 'Bacchetta', cat: 'Equipaggiamento', w: 0.2, price: '7 g', note: 'Ollivander · Diagon Alley' },
    { name: 'Zaino scolastico', cat: 'Equipaggiamento', w: 2, price: '2 g' },
    { name: 'Veste da lavoro (nera)', cat: 'Vestiario', w: 3, qty: 3, price: '6 g', note: 'Set da 3 vesti (2 g cad.)' },
    { name: 'Cappello a punta (nero)', cat: 'Vestiario', w: 1, price: '1 g' },
    { name: 'Rotolo di pergamena (3 m)', cat: 'Cancelleria', w: 0.5, price: '5 f' },
    { name: 'Piuma', cat: 'Cancelleria', w: 0.05, price: '2 f' },
    { name: 'Boccetta di inchiostro', cat: 'Cancelleria', w: 0.2, price: '3 f' },
    { name: 'Sale marino (sacchetto)', cat: 'Ingrediente', w: 0.5, price: '2 f', note: 'Utile per alimentare Salinzucca' },
    { name: 'Mantello invernale', cat: 'Mantello', w: 20, price: '5 g', note: 'CA 11 + DES (max 2), svantaggio Furtività' },
    { name: 'Mantello di seta', cat: 'Mantello', w: 12, price: '12 g', note: 'CA 11 + DES' },
    { name: 'Mantello scudo', cat: 'Mantello', w: 12, price: '35 g', note: 'CA 12 + DES' },
    {
      name: 'Mantello Celtico con Rune', cat: 'Mantello', rarity: 'Non Comune (Media)', w: 4, price: '45 g',
      img: 'assets/gear/mantello_celtico_rune.webp',
      note: 'CA 12 + DES · Vantaggio a 1 TS vs Magia Oscura (1/riposo lungo)',
      desc: 'Elegante mantello verde bosco foderato in pelle morbida e ricamato con antiche rune celtiche argentate. Leggero, caldo e resistente all\'umidita delle Highlands: fornisce CA 12 + mod. DES senza ostacolare la Furtivita.\n\nUna volta per riposo lungo, quando stai per effettuare un Tiro Salvezza contro una Maledizione o un effetto di Magia Oscura, le rune si illuminano brevemente concedendoti Vantaggio al tiro.',
    },
    { name: 'Mantello di Demiguise', cat: 'Mantello', w: 18, price: '150 g', note: 'CA 13 + DES (max 2), vantaggio Furtività' },
    { name: 'Mantello dell\'Illusione', cat: 'Mantello', w: 10, price: '280 g', note: 'CA 14 + DES, vantaggio Furtività' },
    {
      name: 'Guanti del Cercatore di Tesori', cat: 'Oggetto Magico', rarity: 'Raro (Alta)', w: 0.5, price: '120 g',
      img: 'assets/gear/guanti_cercatore_tesori.webp',
      note: '+1 Tiri per Colpire Incantesimi · Vantaggio Indagare/Rapidità di Mano · Resistenza Fuoco',
      desc: 'Pregiati guanti in pelle scura trapuntata indossati dai leggendari Cercatori di Tesori del Mondo Magico (lore Hogwarts Legacy), rinforzati contro trappole e maledizioni antiche.\n\nFinche li indossi:\n- Presa Runica: ottieni +1 ai Tiri per Colpire con gli incantesimi (calcolato automaticamente in scheda).\n- Mano Esperta: hai Vantaggio alle prove di Indagare e Rapidita di Mano per scoprire passaggi segreti, esaminare meccanismi o forzare serrature.\n- Cuoio Ignifugo: ottieni Resistenza ai danni da Fuoco.',
    },
    {
      name: 'Polvere Buiopesto Peruviana', cat: 'Oggetto Magico', rarity: 'Raro (Alta)', qty: 2, w: 0.3, price: '30 g',
      img: 'assets/gear/polvere_buiopesto.webp',
      note: '2 dosi · Oscurita magica impenetrabile (raggio 4,5 m, 1 min)',
      desc: 'Importata dal Peru e resa celebre dai Tiri Vispi Weasley. Come azione puoi gettare una manciata di polvere ai tuoi piedi: sprigiona istantaneamente una densa nuvola di buio magico del raggio di 4,5 m che dura 1 minuto e oscura completamente l\'area, bloccando sia la vista normale sia Lumos.',
    },
    {
      name: 'Rubino Gringott', cat: 'Tesoro', rarity: 'Raro', w: 0.1, price: '20 g',
      note: 'Gemma pregiata dal valore di 20 Galeoni',
      desc: 'Rubino tagliato con maestria goblin, scambiabile presso la Gringott per 20 Galeoni d\'oro (o impiegabile in alchimia e incantamenti di alto livello).',
    },
    { name: 'Strumenti dell\'Astronomo', cat: 'Strumenti', w: 3, price: '5 g' },
    { name: 'Strumenti dello Spezzamaledizioni', cat: 'Strumenti', w: 3, price: '10 g', note: '+competenza a prove con Finite Incantatem / rimuovere maledizioni' },
    { name: 'Kit del Divinatore', cat: 'Strumenti', w: 4, price: '6 g', note: 'Necessario per le Abilità di Divinazione' },
    { name: 'Strumenti dell\'Erbologo', cat: 'Strumenti', w: 4, price: '5 g' },
    { name: 'Kit del Pozionista', cat: 'Strumenti', w: 6, price: '8 g' },
    { name: 'Calderone', cat: 'Strumenti', w: 8, price: '10 g', note: 'Peltro, misura standard 2' },
    { name: 'Gelatine Tuttigusti+1', cat: 'Dolciumi', w: 0.2, price: '3 f' },
    { name: 'Cioccorana', cat: 'Dolciumi', w: 0.1, price: '2 f' },
    { name: 'Burrobirra (bottiglia)', cat: 'Bevanda', w: 0.8, price: '2 f' },
    { name: 'Manico di scopa', cat: 'Equipaggiamento', w: 5, price: '30 g', note: 'Modello base' },
    { name: 'Animale magico', cat: 'Famiglio', w: 0, price: '10 g', note: 'Gufo, gatto o rospo (si muove autonomamente)' },
  ];

  const ACTIONS = {
    action: [
      ['Lanciare un incantesimo', 'Lancia un incantesimo con tempo di lancio di 1 azione. Serve la bacchetta come focus.'],
      ['Scatto', 'Ottieni movimento extra pari alla tua velocità per questo turno.'],
      ['Disimpegno', 'Il tuo movimento non provoca attacchi di opportunità per il resto del turno.'],
      ['Schivata', 'Fino al tuo prossimo turno gli attacchi contro di te hanno svantaggio (se li vedi) e hai vantaggio ai TS di DES.'],
      ['Aiuto', 'Un alleato ottiene vantaggio alla prossima prova o al prossimo attacco contro una creatura entro 1,5 m da te.'],
      ['Nascondersi', 'Prova di DES (Furtività) per nasconderti.'],
      ['Preparare', 'Scegli un innesco e una reazione (es. un incantesimo: richiede concentrazione fino all\'innesco).'],
      ['Cercare', 'Prova di SAG (Percezione) o INT (Indagare) per trovare qualcosa.'],
      ['Usare un oggetto', 'Bere una pozione, usare uno strumento, interagire con un secondo oggetto.'],
      ['Mantenere Dedizione', 'All\'inizio del turno usa un\'azione per mantenere un incantesimo a Dedizione (lanciare altri incantesimi la interrompe).'],
      ['Smaterializzarsi', 'Richiede bonus competenza +4. Spendi uno slot (1°=3 m ... 9°=800 km) e fai una prova con la caratteristica da incantatore: 15+ successo, 11-14 fuori bersaglio, 7-10 nulla, 5-6 spaccamento minore, <=4 spaccamento grave.'],
      ['Lotta / Spinta', 'Prova di FOR (Atletica) contrapposta per afferrare o spingere una creatura.'],
    ],
    bonus: [
      ['Incantesimo con azione bonus', 'Se lanci un incantesimo come azione bonus, nello stesso turno puoi lanciare solo un trucchetto con l\'azione.'],
      ['Lancio Flessibile: creare slot', 'Converti punti stregoneria in uno slot: 1°=2, 2°=3, 3°=5, 4°=6, 5°=7 PS.'],
      ['Lancio Flessibile: slot -> PS', 'Spendi uno slot e ottieni PS pari al suo livello.'],
      ['Incantesimo Rapido (Metamagia)', '2 PS: un incantesimo da 1 azione diventa azione bonus.'],
    ],
    reaction: [
      ['Attacco di opportunità', 'Quando un nemico esce dalla tua portata puoi reagire.'],
      ['Incantesimo di reazione', 'Es. Protego, Arresto Momentum, Finite Incantatem: tempo di lancio "1 reazione".'],
      ['Deviazione degli Incantesimi (Tecnica, 3°)', 'Quando sei bersaglio di un incantesimo che conosci, spendi PS = 2x livello: superi il TS e puoi deviarlo su una creatura entro 9 m.'],
    ],
    free: [
      ['Movimento', 'Muoviti fino alla tua velocità, anche spezzando il movimento tra le azioni.'],
      ['Interagire con un oggetto', 'Un\'interazione gratuita: estrarre la bacchetta, aprire una porta.'],
      ['Parlare', 'Brevi frasi durante il turno.'],
      ['Terminare concentrazione o dedizione', 'Puoi terminarle in qualsiasi momento (nessuna azione).'],
    ],
  };

  const METAMAGIC = [
    ['Incantesimo Accurato', '1 PS: fino a mod. caratteristica creature superano automaticamente il TS.'],
    ['Incantesimo Distante', '1 PS: raddoppia la gittata (contatto -> 9 m).'],
    ['Incantesimo Potenziato', '1 PS: ritira fino a mod. caratteristica dadi di danno. Cumulabile.'],
    ['Incantesimo Esteso', '1 PS: raddoppia la durata (max 24 ore).'],
    ['Incantesimo Intensificato', '3 PS: un bersaglio ha svantaggio al primo TS.'],
    ['Incantesimo Rapido', '2 PS: da 1 azione a 1 azione bonus.'],
    ['Incantesimo Sottile', '1 PS: niente componenti verbali o somatiche.'],
    ['Incantesimo Gemello', 'PS = livello (1 per trucchetti): secondo bersaglio per incantesimi a bersaglio singolo.'],
    ['Incantesimo Feroce (Volontà, 3°)', '2 PS: +1 livello di slot; 4 PS: +2 livelli. Non conta tra le metamagie.', 'willpower', 3],
    ['Incantesimo Resistente (Volontà, 3°)', '1 PS per livello: conta come lanciato a livello superiore contro Finite Incantatem, ecc.', 'willpower', 3],
  ];

  const MANUAL_TALENTS = [
    ['Magia Senza Bacchetta', 'Talento Innato (Manuale)', 'Puoi lanciare senza bacchetta né componente somatica: Accio, Alohomora, Colovaria, Illegibilus, Incendio Glacia, Pereo, Wingardium Leviosa (senza alzare lo slot).'],
    ['Astuzia del Goblin', 'Talento Innato (Manuale)', 'Taglia Piccola; vantaggio ai tiri salvezza su Intelligenza, Saggezza e Carisma contro la magia; parli, leggi e scrivi il Goblinese.'],
    ['Allerta', 'Talento (Manuale)', '+5 all\'Iniziativa; non puoi essere sorpreso finché sei cosciente; le creature nascoste non hanno vantaggio ai tiri per colpire contro di te.'],
    ['Incantatore da Guerra', 'Talento (Manuale)', 'Vantaggio ai TS su Costituzione per mantenere la concentrazione quando subisci danni; puoi lanciare incantesimi con componenti somatiche anche con le mani occupate; puoi usare un incantesimo come attacco di opportunità.'],
    ['Mente Acuta', 'Talento (Manuale)', '+1 Intelligenza; sai sempre dove si trova il nord e quante ore mancano all\'alba/tramonto; ricordi con precisione tutto ciò che hai visto o sentito nell\'ultimo mese.'],
    ['Resiliente', 'Talento (Manuale)', '+1 a una caratteristica a scelta e ottieni competenza nei Tiri Salvezza di quella caratteristica.'],
    ['Fortunato', 'Talento (Manuale)', 'Hai 3 punti fortuna per riposo lungo: puoi tirare un d20 aggiuntivo e scegliere quale risultato usare su prove, attacchi, TS o attacchi nemici contro di te.'],
    ['Osservatore', 'Talento (Manuale)', '+1 Intelligenza o Saggezza; +5 a Percezione Passiva e Indagare Passivo; sai leggere le labbra.'],
  ];

  function cesuraThreshold(lvl) {
    const l = Math.max(1, +lvl || 1);
    if (l <= 4) return 8;
    if (l <= 8) return 12;
    if (l <= 12) return 16;
    return 20;
  }

  function getManualFeatures(c) {
    const d = derive(c);
    const list = [];
    // 1. Casata
    const houseMap = {
      Hufflepuff: [
        ['Lealtà Incrollabile', 'Vantaggio ai tiri salvezza contro qualsiasi effetto che ti costringerebbe ad attaccare o agire contro una creatura che consideri un alleato.'],
        ['Visite alle Cucine', 'La tua esperienza con gli elfi domestici di Hogwarts ti permette di interagire educatamente con gli esseri magici e procurarti facilmente spuntini.'],
      ],
      Ravenclaw: [
        ['Saggezza Oltre Misura', 'Quando effettui una prova di Intelligenza in cui sei competente, puoi trattare un tiro di 7 o inferiore sul d20 come un 8.'],
        ['Mente Analitica', 'Competenza aggiuntiva in un\'abilità basata su Intelligenza e predisposizione per la ricerca magica.'],
      ],
      Slytherin: [
        ['Ambizione e Astuzia', 'Ottieni maestria (doppio bonus di competenza) in Persuasione o Inganno.'],
        ['Sangue Freddo', 'Vantaggio ai tiri salvezza contro effetti che causano la condizione Spaventato.'],
      ],
      Gryffindor: [
        ['Cuore di Leone', 'Vantaggio ai tiri salvezza contro la condizione Spaventato.'],
        ['Slancio Audace', 'Iniziativa e prontezza eroica nei momenti critici.'],
      ],
      'House-elf': [
        ['Taglia Piccola & Velocità', 'Altezza 60–90 cm (Ennón: 57 cm, 3,8 kg). Taglia Piccola, velocità base 7,5 metri. Età massima fino a 200 anni.'],
        ['Magia degli Elfi Domestici', 'Puoi lanciare incantesimi senza bisogno di bacchetta o focus magico e Smaterializzarti anche in aree interdette alla magia dei maghi.'],
        ['Ascendenza Magica', 'Hai vantaggio ai tiri salvezza contro l\'essere Affascinato, e la magia non può farti addormentare.'],
        ['Competenze del Servitore', 'Competente con gli strumenti da cuoco e con un altro strumento a tua scelta. Linguaggi: Comune e un\'altra lingua a scelta.'],
        ['Dita Agili', 'Competenza nell\'abilità Rapidità di Mano.'],
        ['Magia Innata', 'Lv.1: conosci i trucchetti Accio e Politio (Scourgify). Lv.3: puoi lanciare Ventus senza spendere slot. Lv.5: puoi Smaterializzarti durante il combattimento.'],
        ['Studente della Terza Età', 'Slot e incantesimi conoscibili sono pari alla metà per eccesso di quelli del tuo protetto (Robert Flint). La lista incantesimi ignora le restrizioni di Scuola di Magia: puoi imparare qualsiasi incantesimo rispettando il livello.'],
        ['Braccio dell\'Elfo Viaggiatore', 'Ti permette di trasportare agevolmente la Valigia Espandibile senza che il suo peso di 15 lb gravi sul tuo carico personale.'],
        ['Avanzamento Punti Ferita', 'PF base 28 (8d6) fino al 3° livello. Dal 4° livello in poi aumentano di 1d6 + mod. Costituzione (media +4 PF) ad ogni salita di livello.'],
      ],
    };
    (houseMap[c.house] || []).forEach(([t, desc]) => list.push({ cat: 'Casata', title: t, desc }));

    // 2. Stile di Lancio
    const styleTraits = {
      willpower: [
        [1, 'Resilienza Stregata', 'Senza mantelli o armature, la tua Classe Armatura base è 13 + modificatore di Destrezza.'],
        [2, 'Fonte della Magia', `Possiedi ${d.spMax} Punti Stregoneria (ricarica con Riposo Lungo) e puoi convertirli in slot incantesimo o viceversa.`],
        [3, 'Metamagia, Incantesimo Feroce & Resistente', `Scegli ${d.row.meta} opzioni di Metamagia e ottieni gratuitamente Incantesimo Feroce e Incantesimo Resistente.`],
      ],
      technique: [
        [1, 'Lanciare Incantesimi (Tecnica)', 'Usi Saggezza come caratteristica da incantatore (TS: Intelligenza e Saggezza).'],
        [2, 'Fonte della Magia', `Possiedi ${d.spMax} Punti Stregoneria (ricarica con Riposo Lungo) per alimentare Metamagia e Deviazione.`],
        [3, 'Deviazione degli Incantesimi & Metamagia', `Scegli ${d.row.meta} opzioni di Metamagia. Reazione: spendi PS pari a 2 × livello dell'incantesimo per superare automaticamente il TS o annullarlo e reindirizzarlo entro 9 m.`],
      ],
      intellect: [
        [1, 'Lancio Rituale', 'Puoi lanciare come rituale qualsiasi incantesimo conosciuto con il descrittore Rituale (+1 minuto, senza spendere slot).'],
        [2, 'Fonte della Magia', `Possiedi ${d.spMax} Punti Stregoneria (ricarica con Riposo Lungo) per Lancio Flessibile e Metamagia.`],
        [3, 'Studi Diversificati & Metamagia', `Scegli ${d.row.meta} opzione di Metamagia e ottieni entrambi i privilegi di 1° livello della tua Scuola di Magia.`],
      ],
    };
    (styleTraits[c.style] || []).filter(([lv]) => d.lvl >= lv).forEach(([lv, t, desc]) => {
      list.push({ cat: `${d.st.it} (Lv.${lv})`, title: t, desc });
    });

    // 3. Scuola di Magia
    const sch = SCHOOLS.find(s => s.id === c.school);
    if (sch) {
      const schDesc = {
        charms: 'Specializzazione negli Incantesimi: Duellanti (Colpo Mirato per mirare a oggetti o parti del corpo) o Incantatori (infondere magia negli oggetti).',
        jhc: 'Specializzazione in Malefici, Fatture e Maledizioni: Auror (combattimento magico e difesa) o Spezzamaledizioni (analisi e rimozione di maledizioni).',
        transfig: 'Specializzazione in Trasfigurazione: Animagi (trasformazione in forma animale) o Alchimisti (trasmutazione di materie e sostanze).',
        healing: 'Specializzazione in Guarigione: Guaritori (cura potenziata e diagnosi) o Medimaghi (protezione, stabilizzazione e rimozione di condizioni).',
        divination: 'Specializzazione in Divinazione: Veggenti (Indovino e Percepire il pericolo) o Legilimens (lettura della mente e Occlumanzia).',
        magizoo: 'Specializzazione in Magizoologia: Custodi di Draghi o Cacciatori di Mostri (affinità, addestramento e studio delle creature magiche).',
      };
      list.push({
        cat: 'Scuola di Magia',
        title: `${sch.it}${c.spec ? ' · ' + c.spec : ''}`,
        desc: schDesc[c.school] || '',
      });
    }

    // 4. Origine (Background)
    if (c.background && window.WW_REF?.backgrounds) {
      const bg = window.WW_REF.backgrounds.find(b => b.name === c.background);
      if (bg) {
        list.push({
          cat: `Origine · ${bg.name}`,
          title: bg.feature || 'Privilegio di Origine',
          desc: bg.featureDesc || (bg.skills ? `Abilità: ${bg.skills}` : ''),
        });
      }
    }
    // 5. Tratti Speciali di Campagna (es. Cesura di Robert)
    if (c.hasCesura || /robert flint/i.test(c.name || '')) {
      const thr = cesuraThreshold(d.lvl);
      list.push({
        cat: 'Tratto di Campagna',
        title: `Cesura Anima-Corpo (Soglia attuale: ${thr}+ danni)`,
        desc: `Quando subisci almeno ${thr} danni in un singolo colpo, devi superare un Tiro Salvezza su Costituzione (CD 10 o metà del danno subito, quale che sia il più alto) per evitare la cesura tra anima e corpo. Se fallisci, il tuo corpo cade Prono e inerte, mentre la tua anima si separa mantenendo caratteristiche, statistiche e velocità di movimento: puoi volare e attraversare oggetti e creature, ma sei totalmente incorporeo (non puoi lanciare incantesimi né afferrare oggetti). Solo la musica del Liuto di Beda il Bardo (o un Riposo Lungo) ricongiunge le due metà. Progressione soglia: Lv.1–4 = 8 danni · Lv.5–8 = 12 danni · Lv.9–12 = 16 danni · Lv.13+ = 20 danni.`,
      });
    }
    return list;
  }

  function availableMetamagic(c) {
    const d = derive(c);
    const chosen = new Set(c.metamagic || []);
    const autoBonus = METAMAGIC.filter(m => m[2] && m[2] === c.style && d.lvl >= (m[3] || 1));
    const selectable = METAMAGIC.filter(m => !m[2]);
    const active = [
      ...selectable.filter(m => chosen.has(m[0])),
      ...autoBonus,
    ];
    return { maxChoices: d.row.meta || 0, selectable, autoBonus, active };
  }

  // ---------------------------------------------------------- utilità
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const mod = (score) => Math.floor(((+score || 10) - 10) / 2);
  const fmt = (n) => (n >= 0 ? '+' : '') + n;
  const profBonus = (lvl) => 2 + Math.floor((Math.max(1, Math.min(20, +lvl || 1)) - 1) / 4);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const FREE_SPELLS = ['Politio'];

  const HOUSE_CLOAKS = {
    Gryffindor: 'assets/gear/mantello_invernale_grifondoro.webp',
    Hufflepuff: 'assets/gear/mantello_invernale_tassorosso.webp',
    Ravenclaw: 'assets/gear/mantello_invernale_corvonero.webp',
    Slytherin: 'assets/gear/mantello_invernale_serpeverde.webp',
  };

  const DEFAULT_CLOAK = (house) => ({
    id: uid(),
    name: 'Mantello invernale',
    cat: 'Mantello',
    qty: 1,
    w: 20,
    equipped: true,
    img: HOUSE_CLOAKS[house] || 'assets/gear/mantello_invernale_tassorosso.webp',
    note: 'CA 11 + DES (max 2) · Svantaggio a Furtività',
    desc: 'Pesante mantello invernale richiesto per la frequenza ad Hogwarts. Protegge dal freddo e nasconde parzialmente i movimenti nei duelli (CA 11 + mod. DES, max 2), ma il peso e l\'ingombro impongono Svantaggio alle prove di Destrezza (Furtività).',
  });

  const STUDENT_PACK = () => ({
    id: uid(),
    name: 'Pacchetto Studente Standard',
    cat: 'Equipaggiamento',
    qty: 1,
    w: 13.4,
    equipped: false,
    img: 'assets/gear/pacchetto_studente_standard.webp',
    note: '13,4 lb · Borsa (2), 3 abiti (9), cappello (1), 2 pergamene (1), 3 piume (0), 2 inchiostri (0,4)',
    desc: 'Dotazione standard richiesta per gli studenti di Hogwarts: borsa scolastica (2 lb), 3 completi da lavoro neri (9 lb), cappello a punta nero (1 lb), 2 rotoli di pergamena da 3 m (1 lb), 3 piume (0 lb) e 2 boccette d\'inchiostro nero (0,4 lb). Peso totale: 13,4 lb.',
  });

  function newCharacter(name, playerName, house) {
    return {
      v: 7, id: uid(), name: name || '', player: playerName || '', house: house || '', style: 'willpower', school: '', spec: '',
      background: '', level: 1, xp: 0, year: 1, age: 11, portrait: '',
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      saveExtra: {}, skills: {}, acOverride: '', speed: 9, initMisc: 0,
      hp: { max: 10, cur: 10, temp: 0 }, hdUsed: 0, death: { s: 0, f: 0 },
      inspiration: false, corruption: 0, conditions: [], exhaustion: 0,
      slotsUsed: {}, spUsed: 0, sigUsed: {}, metamagic: [],
      wand: { wood: '', core: '', length: '', flex: '' }, patronus: '', pet: '',
      bio: { height: '', weight: '', eyes: '', skin: '', hair: '', appearance: '', personality: '', ideals: '', bonds: '', flaws: '', backstory: '' },
      features: '', notes: '', feats: '', talents: [],
      spells: { known: [...FREE_SPELLS], fav: [] },
      inventory: [DEFAULT_CLOAK(house), STUDENT_PACK()], frogCards: [], wallet: { g: 0, s: 0, k: 0, r: 0 }, walletLog: [],
      updated: 0,
    };
  }

  function derive(c) {
    const st = STYLES[c.style] || STYLES.willpower;
    const lvl = clamp(+c.level || 1, 1, 20);
    const pb = profBonus(lvl);
    const m = {}; ABILITIES.forEach(a => m[a.id] = mod(c.abilities[a.id]));
    const castMod = m[st.ab];
    const row = st.table[lvl - 1];
    const saves = {};
    ABILITIES.forEach(a => { const prof = st.saves.includes(a.id) || !!c.saveExtra[a.id]; saves[a.id] = { prof, val: m[a.id] + (prof ? pb : 0) }; });
    const skills = {};
    SKILLS.forEach(s => { const p = +c.skills[s.id] || 0; skills[s.id] = { p, val: m[s.ab] + p * pb }; });
    const equipped = (c.inventory || []).filter(i => i.equipped);
    const cloak = equipped.find(i => /mantell/i.test(i.name) || /mantell/i.test(i.cat || ''));
    let ac = st.baseAC + m.dex;
    const equipMods = [];
    let stealthMode = '';
    if (cloak) {
      const mm = /CA (\d+) \+ DES( \(max 2\))?/.exec(cloak.note || '');
      if (mm) {
        const v = +mm[1] + (mm[2] ? Math.min(2, m.dex) : m.dex);
        ac = Math.max(ac, v);
        equipMods.push({ kind: 'bonus', label: `${cloak.name}: CA ${v}` });
      }
      if (/svantaggio.*furtivit/i.test(cloak.note || '')) {
        stealthMode = 'dis';
        equipMods.push({ kind: 'malus', label: `${cloak.name}: Svantaggio a Furtività` });
      } else if (/vantaggio.*furtivit/i.test(cloak.note || '')) {
        stealthMode = 'adv';
        equipMods.push({ kind: 'bonus', label: `${cloak.name}: Vantaggio a Furtività` });
      }
    }
    const hasBag = (c.inventory || []).some(i => /valigia espandibile/i.test(i.name));
    if (hasBag) {
      equipMods.push({ kind: 'bonus', label: 'Valigia Espandibile: capienza 500 lb (225 kg)' });
    }
    let atkBonus = 0;
    const gloves = equipped.find(i => /\+1\s+Tiri per Colpire/i.test(i.note || '') || /guanti del cercatore/i.test(i.name || ''));
    if (gloves) {
      atkBonus += 1;
      equipMods.push({ kind: 'bonus', label: `${gloves.name}: +1 Colpire Incantesimi, Vantaggio Indagare/Rapidità di Mano, Resistenza Fuoco` });
    }
    if (c.acOverride !== '' && c.acOverride != null) ac = +c.acOverride;
    const isHouseElf = c.house === 'House-elf' || c.style === 'houseelf';
    const rawSlots = SLOTS[lvl] || [];
    const slots = isHouseElf ? rawSlots.map(s => Math.ceil(s / 2)) : rawSlots;
    const weight = (c.inventory || []).reduce((t, i) => {
      if (i.container) return t;
      if (isHouseElf && /valigia espandibile/i.test(i.name || '')) return t; // Braccio dell'Elfo Viaggiatore
      return t + (+i.w || 0) * (+i.qty || 1);
    }, 0);
    const bagWeight = (c.inventory || []).reduce((t, i) => t + (i.container ? (+i.w || 0) * (+i.qty || 1) : 0), 0);
    const corr = CORRUPTION.find(t => c.corruption >= t.min && c.corruption <= t.max) || CORRUPTION[0];
    const yr = clamp(+c.year || 2, 1, 7);
    const carryMult = yr <= 2 ? 6 : yr <= 4 ? 8 : yr <= 6 ? 10 : 12;
    const carry = (c.abilities.str || 10) * carryMult;
    return {
      st, lvl, pb, m, castMod, saves, skills, ac, slots, row, equipped, equipMods, stealthMode, hasBag, bagWeight,
      dc: 8 + pb + castMod, atk: pb + castMod + atkBonus,
      init: m.dex + (+c.initMisc || 0), passive: 10 + skills.perception.val,
      spMax: row.sp, weight, carry, encumbered: weight > carry, corr,
    };
  }

  function spellSchoolReq(sp) {
    const t = sp?.tags || '';
    if (/Scuola di Magia\s*-\s*Incantesimi/i.test(t)) return 'charms';
    if (/Scuola di Magia\s*-\s*Fatture/i.test(t)) return 'jhc';
    if (/Scuola di Magia\s*-\s*Trasfigurazione/i.test(t)) return 'transfig';
    if (/Scuola di Magia\s*-\s*Guarigione/i.test(t)) return 'healing';
    if (/Scuola di Magia\s*-\s*Divinazione/i.test(t)) return 'divination';
    return null;
  }

  function spellEligibility(sp, c) {
    const d = derive(c);
    const maxSlot = d.slots.length;
    const freeSet = new Set(FREE_SPELLS || []);
    const isFree = freeSet.has(sp.name);
    const reqSchool = spellSchoolReq(sp);
    const isHouseElf = c.house === 'House-elf' || c.style === 'houseelf';
    const isSchoolSpell = !!reqSchool && reqSchool === c.school;
    if (reqSchool && reqSchool !== c.school && !isHouseElf) {
      const schName = SCHOOLS.find(s => s.id === reqSchool)?.it || reqSchool;
      return { ok: false, isFree, isSchoolSpell: false, reason: `Riservato alla Scuola di Magia: ${schName}.` };
    }
    if (sp.level > maxSlot) {
      return { ok: false, isFree, isSchoolSpell, reason: `Richiede slot di ${sp.level}° livello (${d.st.it} Lv.${d.lvl} arriva al ${maxSlot}°).` };
    }
    const known = new Set(c.spells?.known || []);
    if (!known.has(sp.name) && !isFree && !isSchoolSpell) {
      const allSpells = window.WW_SPELLS || [];
      const elfInnate = isHouseElf ? new Set(['Accio', 'Politio', ...(d.lvl >= 3 ? ['Ventus'] : [])]) : new Set();
      const knownCantrips = allSpells.filter(s => s.level === 0 && known.has(s.name) && !freeSet.has(s.name) && !elfInnate.has(s.name) && (isHouseElf || !spellSchoolReq(s))).length;
      const knownLeveled = allSpells.filter(s => s.level > 0 && known.has(s.name) && !elfInnate.has(s.name) && (isHouseElf || !spellSchoolReq(s))).length;
      if (sp.level === 0 && knownCantrips >= d.row.cantrips) {
        return { ok: false, isFree, isSchoolSpell, reason: `Limite trucchetti raggiunto (${knownCantrips}/${d.row.cantrips} per ${d.st.it} Lv.${d.lvl}).` };
      }
      if (sp.level > 0 && knownLeveled >= d.row.known) {
        return { ok: false, isFree, isSchoolSpell, reason: `Limite incantesimi raggiunto (${knownLeveled}/${d.row.known} per ${d.st.it} Lv.${d.lvl}).` };
      }
    }
    return {
      ok: true,
      isFree,
      isSchoolSpell,
      reason: isSchoolSpell ? 'Incantesimo esclusivo della tua Scuola di Magia.' : '',
    };
  }

  // ---------------------------------------------------------- moneta
  const KNUT = { k: 1, s: 29, g: 493, r: 9860 };
  const walletKnuts = (w) => (w.k || 0) + (w.s || 0) * 29 + (w.g || 0) * 493 + (w.r || 0) * 9860;
  function knutsToWallet(n, useRubies) {
    const neg = n < 0; n = Math.abs(n);
    const w = { r: 0, g: 0, s: 0, k: 0 };
    if (useRubies) { w.r = Math.floor(n / 9860); n %= 9860; }
    w.g = Math.floor(n / 493); n %= 493; w.s = Math.floor(n / 29); w.k = n % 29;
    if (neg) Object.keys(w).forEach(k => w[k] = -w[k]);
    return w;
  }
  const fmtMoney = (w) => {
    const p = [];
    if (w.r) p.push(w.r + ' rubini'); if (w.g) p.push(w.g + ' g'); if (w.s) p.push(w.s + ' f'); if (w.k || !p.length) p.push((w.k || 0) + ' z');
    return p.join(' · ');
  };

  const POTION_IMG_MAP = [
    ['baruffio', 'assets/potions/p_2086.webp'],
    ['bellezza|estetizz', 'assets/potions/p_2087.webp'],
    ['sconcertant', 'assets/potions/p_2088.webp'],
    ['pace', 'assets/potions/p_2180.webp'],
    ['sonno senza sogni', 'assets/potions/p_2181.webp'],
    ['exstimulo', 'assets/potions/p_2288.webp'],
    ['ignifug|protezione dal fuoco', 'assets/potions/p_2289.webp'],
    ['resistenza|girding', 'assets/potions/p_2290.webp'],
    ['invisibilit', 'assets/potions/p_2398.webp'],
    ['erbicida', 'assets/potions/p_2399.webp'],
    ['memoria', 'assets/potions/p_2400.webp'],
    ['soporifer', 'assets/potions/p_2492.webp'],
    ['animali|pet tonic', 'assets/potions/p_2493.webp'],
    ['svegliatutto|occhiaperti', 'assets/potions/p_2549.webp'],
    ['sviluppant', 'assets/potions/p_2550.webp'],
    ['vitamix', 'assets/potions/p_2551.webp'],
  ];
  function potionImage(name) {
    const refPot = findPotion(name);
    if (refPot?.img) return refPot.img;
    return 'assets/potions/generic.webp';
  }

  function findPotion(name) {
    const list = window.WW_REF?.potions || [];
    if (!name || !list.length) return null;
    const norm = (s) => String(s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const aliases = {
      'pozione fungiface': 'pozione fungina',
      'fungiface': 'pozione fungina',
      'pozione fungifaccia': 'pozione fungina',
      'star grass salve': 'unguento di erba stella',
      'murtlap essence': 'essenza di purvincolo',
      'wiggenweld': 'pozione rigeneratrice',
      'bevanda cicaleccio': 'pozione tartagliante',
      'erbadolore': 'weedosoros',
      'pozione smemorante': 'pozione obliviante',
    };
    const raw = norm(name);
    const q = aliases[raw] || raw;
    let hit = list.find(p => norm(p.name) === q);
    if (hit) return hit;
    hit = list.find(p => norm(p.name).includes(q) || (q.length >= 6 && q.includes(norm(p.name))));
    if (hit) return hit;
    const stripped = q.replace(/^(pozione|essenza|elisir|distillato|soluzione|unguento|bevanda|decotto|antidoto|fiala)\s+(di|del|della|dello|dei|degli|delle|per|ai|al|alla)?\s*/i, '').trim();
    if (stripped.length >= 5) {
      return list.find(p => norm(p.name).includes(stripped)) || null;
    }
    return null;
  }

  function itemImage(it, c) {
    if (!it) return 'assets/gear/generic.webp';
    if (it.img && !/^assets\/potions\/.*\.(png|svg)$/i.test(it.img)) {
      return /^assets\//.test(it.img) ? it.img.replace(/\.png(\?|$)/i, '.webp$1') : it.img;
    }
    if (/^bacchetta$/i.test(it.name || '') && c?.wand?.img) return c.wand.img;
    const nm = String(it.name || '');
    if (/spezie indiane/i.test(nm)) return 'assets/gear/spezie_indiane.webp?v=2';
    if (/chiav.*biblioteca/i.test(nm)) return 'assets/gear/chiavi_biblioteca.webp';
    if (/cioccoran|carte dei maghi|figurin/i.test(nm)) return 'assets/gear/figurine_cioccorane.webp?v=2';
    if (/squam.*basilisc/i.test(nm)) return 'assets/gear/squama_basilisco.webp';
    if (/oracolo lunare/i.test(nm)) return 'assets/gear/oracolo_lunare.webp?v=2';
    if (/whisky incendiario|firewhisky/i.test(nm)) return 'assets/gear/whisky_incendiario.webp';
    if (/fiabe di beda/i.test(nm)) return 'assets/gear/fiabe_beda_bardo.webp?v=2';
    if (/de wulver magnificentia/i.test(nm)) return 'assets/gear/de_wulver_magnificentia.webp?v=2';
    if (/diario.*padhold|steven padhold/i.test(nm)) return 'assets/gear/diario_steven_padhold.webp?v=2';
    if (/mantello celtico/i.test(nm)) return 'assets/gear/mantello_celtico_rune.webp';
    if (/guanti.*cercatore/i.test(nm)) return 'assets/gear/guanti_cercatore_tesori.webp';
    if (/buiopesto/i.test(nm)) return 'assets/gear/polvere_buiopesto.webp';
    if (/pozion|essenza|elisir|antidoto|unguento|filtro|siero|balsamo|tonico|fiala|boccett/i.test(`${it.cat || ''} ${it.name || ''}`)) {
      return potionImage(it.name);
    }
    return 'assets/gear/generic.webp';
  }

  // ---------------------------------------------------------- storage & roster ufficiale
  const KEY = 'ww.v28';
  const ROSTER = [
    {
      id: 'p1', name: 'Vikram Chandalik', pin: 'Vikram', house: 'Hufflepuff', color: 'h-hufflepuff', slug: 'vikram',
      wand: {
        wood: 'Carpino', core: 'Piuma di Fenice', length: '10¾ pollici', flex: 'Flessibile',
        maker: 'Ollivander', img: 'assets/gear/bacchetta_vikram.webp',
        notes: 'Acquistata da Ollivander. Il legno di carpino sceglie maghi con una vocazione pura e decisa; la piuma di fenice è il nucleo più raro, capace della più ampia gamma di magie.',
      },
    },
    {
      id: 'p2', name: 'Robert Flint', pin: 'Robert', house: 'Hufflepuff', color: 'h-hufflepuff', slug: 'robert',
      wand: {
        wood: 'Pino', core: 'Crine di Unicorno', length: '12¾ pollici', flex: 'Cedevole',
        maker: 'Ollivander', img: 'assets/gear/bacchetta_robert.webp',
        notes: 'Acquistata da Ollivander. Il pino predilige maghi indipendenti e creativi; il crine di unicorno garantisce una magia costante, fedele e priva di sbalzi.',
      },
    },
    { id: 'p3', name: 'Ennón', pin: 'Ennon', house: 'House-elf', color: 'h-elf', slug: 'ennon', wand: null },
    {
      id: 'p4', name: 'Livia Albano', pin: 'Livia', house: 'Ravenclaw', color: 'h-ravenclaw', slug: 'livia',
      wand: {
        wood: 'Faggio', core: 'Corda di Cuore di Drago', length: '9¾ pollici', flex: 'Ragionevolmente flessibile',
        maker: 'Ollivander', img: 'assets/gear/bacchetta_livia.webp',
        notes: 'Acquistata da Ollivander. Il legno di faggio si lega a chi possiede saggezza e finezza d\'animo; la corda di cuore di drago sprigiona incantesimi di grande potenza.',
      },
    },
    {
      id: 'p5', name: 'Cyrus Gryllus Acheta', pin: 'Cyrus', house: 'Slytherin', color: 'h-slytherin', slug: 'cyrus',
      wand: {
        wood: 'Pino', core: 'Crine di Unicorno', length: '10½ pollici', flex: 'Rigida',
        maker: 'Ollivander', img: 'assets/gear/bacchetta_cyrus.webp',
        notes: 'Acquistata da Ollivander. Il pino risponde a spiriti misteriosi e determinati; la flessibilità rigida riflette una volontà ferma e risoluta.',
      },
    },
    {
      id: 'p6', name: 'Alexander Stowok', pin: 'Alexander', house: 'Slytherin', color: 'h-slytherin', slug: 'alexander',
      wand: {
        wood: 'Faggio', core: 'Crine di Unicorno', length: '14½ pollici', flex: 'Ragionevolmente elastica',
        maker: 'Ollivander', img: 'assets/gear/bacchetta_alexander.webp',
        notes: 'Acquistata da Ollivander. Una bacchetta lunga e autorevole: la saggezza del faggio unita alla lealtà e precisione del crine di unicorno.',
      },
    },
  ];

  const CLOUD_KEY = 'ww.cloud.cfg';
  const Store = {
    loadCloud() {
      try {
        const raw = localStorage.getItem(CLOUD_KEY);
        if (raw) return JSON.parse(raw);
        for (const oldK of ['ww.v27', 'ww.v26', 'ww.v25', 'ww.v24', 'ww.v23', 'ww.v22', 'ww.v21', 'ww.v20', 'ww.v19', 'ww.v18', 'ww.v17', 'ww.v16', 'ww.v15', 'ww.v14', 'ww.v13', 'ww.v12', 'ww.v11', 'ww.v10']) {
          const old = JSON.parse(localStorage.getItem(oldK) || 'null');
          if (old?.cloud && (old.cloud.driveUrl || old.cloud.binId)) {
            localStorage.setItem(CLOUD_KEY, JSON.stringify(old.cloud));
            return old.cloud;
          }
        }
      } catch (e) {}
      return null;
    },
    load() {
      let state = null;
      try { state = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { state = null; }
      const savedCloud = this.loadCloud();
      if (!state && savedCloud) {
        state = defaultState();
        state.cloud = { ...state.cloud, ...savedCloud };
      } else if (state && savedCloud && !(state.cloud?.driveUrl || state.cloud?.binId)) {
        state.cloud = { ...(state.cloud || {}), ...savedCloud };
      }
      return state;
    },
    save(state) {
      try {
        if (state?.cloud && (state.cloud.driveUrl || state.cloud.binId)) {
          localStorage.setItem(CLOUD_KEY, JSON.stringify(state.cloud));
        }
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (e) { console.error(e); alert('Impossibile salvare: spazio esaurito.'); }
    },
  };

  const DEFAULT_PETS = {
    p1: {
      name: 'Cobra dagli Occhiali',
      species: 'Cobra dagli Occhiali (Naja naja · esemplare giovane)',
      classification: 'XX (da compagnia addestrato)',
      img: 'assets/pets/cobra_dagli_occhiali.webp',
      size: 'Minuscola',
      weight: '1,2 lb (~550 g)',
      value: '12 g',
      ac: 13,
      hp: '3 (1d4 + 1)',
      speed: '9 m, nuotare 6 m',
      senses: 'Vista cieca 3 m, Percezione passiva 10',
      stats: { str: 2, dex: 16, con: 12, int: 2, wis: 10, cha: 3 },
      desc: 'Giovane cobra indiano dagli occhiali allevato fin dalla schiusa e abituato al contatto umano. Piccolo e slanciato, ama scaldarsi arrotolato vicino a Vikram o dentro una tasca foderata.',
      traits: [
        { name: 'Compagno da Compagnia', desc: 'Non è addestrato al combattimento prolungato: tende a nascondersi se spaventato e agisce solo per autodifesa o su ordine semplice del padrone.' },
        { name: 'Vista Cieca (3 m)', desc: 'Percepisce calore e vibrazioni entro 3 metri anche al buio completo o nella nebbia.' },
        { name: 'Morso Velenoso Lieve (Autodifesa)', desc: 'Mischia +4, portata 1,5 m, un bersaglio. Colpito: 1 danno perforante. Il bersaglio deve superare un TS su Costituzione (CD 10) o subire 1d4 danni da veleno e restare lievemente intorpidito (Avvelenato) fino alla fine del suo turno successivo.' },
      ],
    },
    p2: {
      name: 'Gufo di Palude',
      species: 'Gufo di Palude (Asio flammeus)',
      classification: 'X (animale da posta)',
      img: 'assets/pets/gufo_di_palude.webp',
      size: 'Minuscola',
      weight: '1,5 lb (~700 g)',
      value: '10 g',
      ac: 11,
      hp: '2 (1d4)',
      speed: '1,5 m, volare 18 m',
      senses: 'Scurovisione 36 m, Percezione passiva 13',
      stats: { str: 3, dex: 13, con: 8, int: 3, wis: 12, cha: 7 },
      desc: 'Rapace notturno e crepuscolare dal piumaggio fulvo screziato e grandi occhi gialli. Molto resistente al freddo e ai lunghi voli, è perfetto come gufo postale nelle Highlands scozzesi.',
      traits: [
        { name: 'Posta Magica', desc: 'Può recapitare lettere, pergamene e piccoli pacchi fino a 0,5 lb a qualsiasi destinatario conosciuto da Robert, orientandosi magicamente anche senza un indirizzo preciso.' },
        { name: 'Volo Silenzioso (Sfrecciare)', desc: 'Non provoca attacchi di opportunità quando vola fuori dalla portata di un nemico.' },
        { name: 'Vista e Udito Acuti', desc: 'Ha vantaggio alle prove di Saggezza (Percezione) basate sulla vista o sull\'udito.' },
      ],
    },
    p4: {
      name: 'Bob',
      species: 'Tarantola Smaragdina delle Antille (Caribena versicolor magica)',
      classification: 'XX (da compagnia raro)',
      img: 'assets/pets/tarantola.webp',
      size: 'Minuscola',
      weight: '0,1 lb (~45 g)',
      value: '8 g',
      ac: 12,
      hp: '2 (1d4)',
      speed: '6 m, scalare 6 m',
      senses: 'Scurovisione 9 m, Percezione passiva 10',
      stats: { str: 2, dex: 14, con: 8, int: 2, wis: 10, cha: 4 },
      desc: 'Variante magica della celebre Caribena versicolor, dal manto vellutato turchese-viola e setole iridescenti. Docile e curiosa, è innocua per gli umani ma capace di illuminare le ombre con un lieve bagliore smeraldo.',
      traits: [
        { name: 'Bioluminescenza Smeraldo', desc: 'A comando (o quando è incuriosita), emette una piccola luce magica verde che diffonde luce fioca entro 3 metri — utile per leggere, ispezionare angoli bui o segnalare la propria posizione senza lanciare Lumos.' },
        { name: 'Movimenti del Ragno', desc: 'Può arrampicarsi su superfici difficili, inclusi i soffitti a testa in giù, senza effettuare prove di caratteristica.' },
        { name: 'Senso della Tela', desc: 'Ignora le restrizioni di movimento causate dalle ragnatele e percepisce piccole vibrazioni sulla stessa superficie.' },
      ],
    },
    p5: {
      name: 'Geco Leopardino',
      species: 'Geco Leopardino (Eublepharis macularius)',
      classification: 'X (da compagnia)',
      img: 'assets/pets/geco_leopardino.webp',
      size: 'Minuscola',
      weight: '0,15 lb (~70 g)',
      value: '6 g',
      ac: 12,
      hp: '2 (1d4)',
      speed: '6 m, scalare 6 m',
      senses: 'Scurovisione 18 m, Percezione passiva 11',
      stats: { str: 2, dex: 15, con: 10, int: 2, wis: 12, cha: 5 },
      desc: 'Piccolo rettile maculato giallo-ocra e nero, tranquillo e silenzioso. Ama i posti caldi, i libri e le fessure nei muri di pietra dei sotterranei.',
      traits: [
        { name: 'Mimetismo & Fessure', desc: 'Ha vantaggio alle prove di Destrezza (Furtività) per nascondersi su pietra, sabbia o legno scuro, e può infilarsi senza difficoltà in fessure larghe almeno 2 centimetri.' },
        { name: 'Presa sui Muri', desc: 'Si arrampica agevolmente su pareti ruvide e mobili di legno.' },
        { name: 'Coda Sacrificale (1/settimana)', desc: 'Se viene afferrato o bloccato, può staccare volontariamente la coda (che continua a muoversi per 1 round come diversivo) per liberarsi automaticamente e fuggire. La coda ricresce in circa 7 giorni.' },
      ],
    },
    p6: {
      name: 'Fiammagranchio (Cucciolo)',
      species: 'Granchio di Fuoco — Cucciolo (varietà delle Fiji)',
      classification: 'XXX (da compagnia, esemplare protetto)',
      img: 'assets/pets/fiammagranchio.webp',
      size: 'Minuscola',
      weight: '2,5 lb (~1,1 kg)',
      value: '25 g',
      ac: 14,
      hp: '5 (2d4)',
      speed: '6 m',
      senses: 'Percezione passiva 10',
      stats: { str: 5, dex: 10, con: 12, int: 2, wis: 10, cha: 4 },
      desc: 'Cucciolo di Fiammagranchio, creatura simile a una grossa tartaruga con un carapace tempestato di piccole gemme colorate. Ancora troppo giovane per sprigionare fiammate devastanti, emette però vivaci scintille e piccole fiammelle dalla parte posteriore quando si agita.',
      traits: [
        { name: 'Scintilla Caudale', desc: 'A volontà può produrre una piccola fiammella innocua per accendere candele, torce o fuochi da campo. Come reazione difensiva (1/riposo breve), spruzza un getto di scintille in un cono di 1,5 m: 1d4 danni da fuoco (TS su Destrezza CD 10 per evitarli).' },
        { name: 'Carapace Incastonato', desc: 'Il guscio resistente gli conferisce CA 14 naturale e resistenza ai danni da fuoco. Le gemme del carapace attirano spesso lo sguardo (soprattutto degli Snasi!).' },
        { name: 'Ritirata nel Guscio', desc: 'Può ritrarsi nel guscio ottenendo +2 alla CA e svantaggio ad essere spostato, finché non decide di uscire.' },
      ],
    },
  };

  function defaultState() {
    const players = ROSTER.map(r => {
      const ch = newCharacter(r.name, r.name, r.house);
      ch.house = r.house;
      ch.year = 2;
      if (r.wand) ch.wand = { ...r.wand };
      ch.portrait = `assets/portraits/anno_2_face/${r.slug}.webp?v=11`;
      ch.portraitFull = `assets/portraits/anno_2/${r.slug}.webp?v=11`;
      ch.history = {
        1: `assets/portraits/anno_1_bust/${r.slug}.webp?v=11`,
        2: `assets/portraits/anno_2_bust/${r.slug}.webp?v=11`,
      };
      if (DEFAULT_PETS[r.id]) {
        ch.petData = JSON.parse(JSON.stringify(DEFAULT_PETS[r.id]));
        ch.pet = ch.petData.name;
      } else {
        ch.petData = null;
        ch.pet = '';
      }
      if (r.id === 'p1') {
        ch.updated = Date.parse('2026-12-27T19:05:00Z');
        ch.style = 'intellect';
        ch.school = 'healing';
        ch.spec = 'Guaritori';
        ch.background = 'Pozionista';
        ch.level = 3;
        ch.age = 12;
        ch.abilities = { str: 8, dex: 14, con: 14, int: 16, wis: 14, cha: 9 };
        ch.hp = { max: 22, cur: 22, temp: 0 };
        ch.acOverride = '';
        ch.speed = 9;
        ch.skills = { sleight: 1, investigation: 1, medicine: 1, potions: 1 };
        ch.talents = [
          { name: 'Preparazione Unguento di Erba Stella', source: 'Campagna', desc: 'Sai preparare l\'Unguento di Erba Stella (Star Grass Salve) seguendo le regole di Pozioni.' },
        ];
        ch.feats = '';
        ch.bio = {
          height: '',
          weight: '',
          eyes: '',
          skin: '',
          hair: '',
          appearance: 'Ragazzo di origini indiane, sguardo curioso e vivace. Porta sempre con sé dei piccoli contenitori di spezie indiane regalati dalla madre per insaporire i piatti di Hogwarts.',
          personality: 'Curioso, socievole, avventuroso e incline a correre qualche rischio. Intelligente ma a volte un po\' pigro: non disdegna le scorciatoie pur di risparmiare fatica.',
          ideals: 'Scoprire il mondo e vivere grandi avventure come quelle raccontate dallo zio Krishan, senza deludere chi fa sacrifici per lui.',
          bonds: 'Legatissimo alla famiglia (i genitori Priyanshi e Shanti e le tre sorelle maggiori Kaumari, Chandika e Kanada) e allo zio Krishan, cacciatore di tesori magici in India. Grande tifoso del Millwall.',
          flaws: 'Sente la pressione dei genitori che lo vogliono medimago a tutti i costi, anche se l\'idea non lo entusiasma, e a volte preferisce scorciatoie rischiose allo studio costante.',
          backstory: 'Nato da genitori indiani trasferitisi nella periferia di Londra per costruire una vita migliore, Vikram è il più piccolo dopo tre sorelle maggiori. Ha passato l\'infanzia tra le aspettative severe dei genitori (che lo sognavano medico) e le partite allo stadio del Millwall con suo padre. A 11 anni la lettera per Hogwarts ha rivelato i suoi poteri magici: grazie all\'eccentrico zio Krishan, mago indiano e cacciatore di tesori magici, Vikram ha scoperto un mondo di avventure, anche se i genitori insistono tuttora affinché diventi almeno un medimago. Smistato (con suo disappunto iniziale) in Tassorosso.',
        };
        ch.notes = 'Figurine delle Cioccorane (Carte Maghi): #51, #88, #90';
        ch.frogCards = [51, 88, 90];
        ch.spells = {
          known: [
            'Anapneo', 'Accio', 'Alohomora', 'Lumos/Nox', 'Furnunculus', 'Genu Recurvatum', 'Infirma Cerebra', 'Politio',
            'Reparifors', 'Protego', 'Inanimatus Conjurus', 'Petrificus Totalus', 'Obscuro', 'Epismendo',
            'Expelliarmus', 'Geminio', 'Sputalumache', 'Stupeficium',
          ],
          fav: [],
        };
        ch.inventory = [
          DEFAULT_CLOAK(r.house),
          STUDENT_PACK(),
          { id: uid(), name: 'Essenza di Purvincolo', cat: 'Pozione', qty: 4, w: 0.5, equipped: false, note: 'Cura 4d4+4 PF' },
          { id: uid(), name: 'Pozione Fungiface', cat: 'Pozione', qty: 3, w: 0.5, equipped: false, note: 'Pozione' },
          { id: uid(), name: 'Contenitori di Spezie Indiane', cat: 'Oggetto Personale', qty: 1, w: 0.5, equipped: false, img: 'assets/gear/spezie_indiane.webp', note: 'Dono della madre Priyanshi · Per insaporire i piatti di Hogwarts' },
          { id: uid(), name: 'Carte dei Maghi (Cioccorane)', cat: 'Collezione', qty: 3, w: 0.05, equipped: false, img: 'assets/gear/figurine_cioccorane.webp', note: 'Numeri: 51, 88, 90' },
          { id: uid(), name: 'Bacchetta', cat: 'Equipaggiamento', qty: 1, w: 0.2, equipped: true, img: r.wand?.img || '', note: r.wand ? [r.wand.wood, r.wand.core].join(' · ') : '' },
        ];
        ch.wallet = { g: 14, s: 16, k: 7, r: 0 };
      } else {
        if (r.wand) {
          ch.inventory.push({ id: uid(), name: 'Bacchetta', cat: 'Equipaggiamento', qty: 1, w: 0.2, equipped: true, img: r.wand.img, note: [r.wand.wood, r.wand.core].join(' · ') });
        }
      }
      if (r.id === 'p2') {
        ch.updated = Date.parse('2026-12-21T15:30:00Z');
        ch.hasCesura = true;
        ch.cesuraActive = false;
        ch.style = 'technique';
        ch.school = 'charms';
        ch.spec = 'Duellanti';
        ch.background = 'Combinaguai';
        ch.level = 3;
        ch.age = 12;
        ch.abilities = { str: 8, dex: 16, con: 14, int: 10, wis: 16, cha: 10 };
        ch.hp = { max: 20, cur: 20, temp: 0 };
        ch.speed = 9;
        ch.skills = { sleight: 1, stealth: 1, insight: 1, perception: 1 };
        ch.metamagic = ['Incantesimo Gemello', 'Incantesimo Rapido'];
        ch.talents = [
          { name: 'Magia Senza Bacchetta', source: 'Talento Innato (Manuale)', desc: 'Puoi lanciare senza bacchetta né componente somatica: Accio, Alohomora, Colovaria, Illegibilus, Incendio Glacia, Pereo e Wingardium Leviosa (senza alzare lo slot).' },
        ];
        ch.feats = '';
        ch.spells = {
          known: [
            'Politio',
            'Bombarda', 'Accio', 'Wingardium Leviosa', 'Alohomora',
            'Petrificus Totalus', 'Protego', 'Diffindo',
            'Stupeficium', 'Expelliarmus', 'Pellucidi Pellis', 'Muffliato',
          ],
          fav: ['Bombarda', 'Petrificus Totalus', 'Protego', 'Stupeficium'],
        };
        ch.wallet = { g: 11, s: 15, k: 10, r: 0 };
        ch.inventory.push(
          {
            id: uid(), name: 'Deluminatore (Spegnino)', cat: 'Oggetto Magico', qty: 1, w: 0.3, equipped: true,
            img: 'assets/gear/deluminatore.webp',
            isDeluminator: true,
            flames: [
              { name: 'Fiamma dell\'Architetto', desc: 'Copiata dalla statua dell\'Architetto: illumina entro 6 metri rivelando antiche rune celate e iscrizioni magiche invisibili.', active: false },
              null,
              null,
            ],
            note: 'Dono Prof.ssa McGranitt · 1/3 fiamme occupate',
            desc: 'Conosciuto anche come "Spegnino", donato a Robert dalla Professoressa McGranitt. Con 1 azione assorbe tutte le fonti di luce entro 18 metri (o una fonte specifica), conservandole al suo interno finché non vengono rilasciate con un altro clic. Può contenere fino a 3 fiamme diverse.',
          }
        );
      }
      if (r.id === 'p3') {
        ch.updated = Date.parse('2026-12-27T19:05:00Z');
        ch.player = 'SimoPizzi';
        ch.style = 'houseelf';
        ch.school = '';
        ch.spec = '';
        ch.background = 'Elfo Domestico';
        ch.level = 3;
        ch.year = 2;
        ch.age = 169;
        ch.abilities = { str: 6, dex: 14, con: 10, int: 13, wis: 12, cha: 14 };
        ch.hp = { max: 28, cur: 28, temp: 0 };
        ch.speed = 7.5;
        ch.skills = { sleight: 1 };
        ch.exhaustion = 0;
        ch.wallet = { g: 3, s: 10, k: 58, r: 0 };
        ch.frogCards = [35];
        ch.spells = {
          known: [
            'Accio', 'Politio', 'Carpe Retractum', 'Bombarda',
            'Arresto Momentum', 'Reducio', 'Densaugeo',
            'Ventus',
          ],
          fav: ['Accio', 'Ventus'],
        };
        ch.bio = {
          height: '57 cm',
          weight: '3,8 kg',
          eyes: 'Marroni',
          skin: 'Grigiastra',
          hair: 'Nessuno',
          appearance: 'Braccio dell\'elfo viaggiatore (gli permette di portare la Valigia Espandibile). Orecchie a punta, grandi occhi marroni, carnagione grigiastra.',
          personality: 'Ubbidiente, altruista, scherzoso. Allineamento: Buono ("Buonino").',
          ideals: 'Pace e Libertà.',
          bonds: 'Elfo di Robert Flint.',
          flaws: 'Permaloso, vendicativo, disordinato.',
          backstory: 'Elfo domestico al servizio della famiglia di Robert Flint (169 anni). Accompagna il giovane padrone ad Hogwarts e a Fortloch.',
        };
        ch.notes = 'Figurina Cioccorane: #35 Bowman Wright (inventò il Boccino d\'oro).\nPF base razziali (doc Elfo Domestico): 28 (8d6); dal Lv.4 in poi +1d6 + mod. COS (media +4 PF) per livello.\nCompetenze: strumenti da cuoco + 1 strumento a scelta. Linguaggi: Comune + 1 a scelta.\nNota incantesimi: Ventus è utilizzabile senza spendere slot (Magia Innata Lv.3).';
        ch.inventory.push(
          {
            id: uid(), name: 'Valigia Espandibile', cat: 'Contenitore Magico', qty: 1, w: 15, equipped: true,
            img: 'assets/gear/valigia_espandibile.webp',
            note: 'Capienza 500 lb (225 kg) · Peso fisso 15 lb (Borsa Conservante)',
            desc: 'Valigia incantata con Incantesimo Estensivo Indetectabile (equivalente alla Borsa Conservante 5e). Pesa sempre 15 lb (circa 7 kg) indipendentemente dal contenuto e può contenere fino a 500 lb (225 kg) di oggetti in uno spazio extradimensionale. Estrarre un oggetto richiede 1 azione; capovolgerla con 1 azione fa uscire tutto il contenuto. Una creatura vivente all\'interno ha aria per 10 minuti.',
          },
          {
            id: uid(), name: 'Liuto di Beda il Bardo', cat: 'Vessillo dell\'Anima', qty: 1, w: 2, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/liuto.webp',
            note: 'Ricongiunge anime ai corpi o le imprigiona (1/riposo lungo)',
            desc: 'Antico liuto probabilmente appartenuto a Beda il Bardo; si sospetta sia un "Vessillo dell\'Anima". Con 1 azione (1 volta per riposo lungo), scegli uno spirito o un\'anima separata dal corpo entro 9 metri:\n• Ricongiungimento: se consenziente o indebolita, l\'anima viene guidata di nuovo nel proprio corpo (ricongiunge la Cesura di Robert, stabilizza a 0 PF o termina possessioni/separazioni).\n• Prigionia: un\'entità spirituale ostile deve superare un TS su Carisma (CD 13 o tua CD Incantesimi) o restare sigillata nella cassa armonica per 1 ora.',
          },
          {
            id: uid(), name: 'Violino di Beda il Bardo', cat: 'Vessillo dell\'Anima', qty: 1, w: 1.5, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/violino.webp',
            note: 'Ammalia persone e creature (TS SAG CD 13, 1/riposo lungo)',
            desc: 'Antico violino probabilmente appartenuto a Beda il Bardo; si sospetta sia un "Vessillo dell\'Anima". Con 1 azione puoi suonare una melodia incantata udibile entro 9 metri: fino a 3 creature o esseri a tua scelta devono superare un Tiro Salvezza su Saggezza (CD 13 o tua CD Incantesimi se superiore) o restare Affascinati per 1 minuto (ripetono il TS se subiscono danni o se attaccati dai tuoi alleati). Ricarica: riposo lungo.',
          },
          {
            id: uid(), name: 'Strofilampada', cat: 'Oggetto Magico', qty: 10, w: 1.5, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/strofilampada.webp',
            note: 'Lampada orientale · Strofinata produce luce magica (6 m + 6 m)',
            desc: 'Vecchia lampada magica di provenienza orientale. Strofinandola con 1 azione si accende senza fuoco né olio, proiettando luce intensa per 6 metri e luce fioca per altri 6 metri per 1 ora (può essere spenta strofinandola di nuovo).',
          },
          {
            id: uid(), name: 'Salinzucca', cat: 'Oggetto Magico', qty: 1, w: 4, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/salinzucca.webp',
            note: 'Dono di Brodie Peapag · Hinkypunk cosciente (richiede sale marino)',
            desc: 'Zucca di vetro donata da Brodie Peapag che racchiude un Hinkypunk dotato di coscienza. Versando una presa di sale marino al suo interno, l\'Hinkypunk si ridesta e può interagire, parlare e fare luce con la sua lanterna solo per una manciata di minuti prima di tornare a dormire.',
          },
          {
            id: uid(), name: 'Folletto della Cornovaglia Impagliato', cat: 'Curiosità', qty: 1, w: 1.5, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/folletto_cornovaglia_impagliato.webp',
            note: 'Trofeo imbalsamato',
            desc: 'Un Folletto della Cornovaglia imbalsamato in posa minacciosa, conservato come curioso reperto o componente da studio.',
          },
          {
            id: uid(), name: 'Oracolo Lunare', cat: 'Oggetto Magico', qty: 1, w: 1, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/oracolo_lunare.webp',
            note: 'Mostra la fase lunare di qualsiasi data',
            desc: 'Sfera magica donata ad Ennón da Newt Scamander il 12 ottobre (riconosciuta dal Wulver come antico dono di Aberforth Silente). Pronunciando una data, mostra la fase lunare passata, presente o futura.',
          },
          {
            id: uid(), name: 'Squama di Basilisco', cat: 'Ingrediente / Reperto', qty: 9, w: 0.5, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/squama_basilisco.webp',
            note: 'Molto preziose (9 squame)',
            desc: 'Nove squame recuperate dal basilisco sconfitto nel Tunnel del Warlock.',
          },
          {
            id: uid(), name: 'Pozione di Guarigione', cat: 'Pozione', qty: 1, w: 0.5, equipped: false,
            container: 'Valigia Espandibile',
            note: 'Cura 2d4+2 PF',
            desc: 'Fiala curativa che fa recuperare 2d4 + 2 Punti Ferita quando bevuta.',
          },
          {
            id: uid(), name: 'Chiavi della Biblioteca (Sezione Proibita)', cat: 'Chiave', qty: 1, w: 0.2, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/chiavi_biblioteca.webp',
            note: 'Chiave della Sezione Proibita della Biblioteca',
            desc: 'Antica chiave in ferro battuto che apre l\'accesso alla Sezione Proibita della Biblioteca.',
          },
          {
            id: uid(), name: 'Whisky Incendiario (Bottiglia)', cat: 'Bevanda', qty: 1, w: 2, equipped: false,
            container: 'Valigia Espandibile', img: 'assets/gear/whisky_incendiario.webp',
            note: 'Ogden\'s Old Firewhisky · Special Reserve',
            desc: 'Bottiglia di Whisky Incendiario (Ogden\'s Old Firewhisky) conservata nella valigia.',
          },
          {
            id: uid(), name: 'Trota Bruna (8 kg)', cat: 'Cibo / Oggetto', qty: 1, w: 17.6, equipped: false,
            container: 'Valigia Espandibile',
            note: 'Pescata con Accio a Fortloch',
            desc: 'Enorme trota bruna da 8 kg (circa 17,6 lb) pescata da Ennón durante la battuta di pesca a Fortloch.',
          },
          {
            id: uid(), name: 'Boccette casa Beorn', cat: 'Oggetto / Indizio', qty: 1, w: 0.5, equipped: false,
            container: 'Valigia Espandibile',
            note: 'Recuperate nella capanna di Beorn',
            desc: 'Boccette raccolte da Ennón durante la visita alla capanna di Beorn Hagrid.',
          },
          {
            id: uid(), name: 'Peli d\'orso', cat: 'Ingrediente / Indizio', qty: 1, w: 0.1, equipped: false,
            container: 'Valigia Espandibile',
            note: 'Raccolti nella capanna di Beorn',
            desc: 'Ciuffi di pelo d\'orso raccolti da Ennón nella capanna di Beorn Hagrid.',
          },
          {
            id: uid(), name: 'Carte dei Maghi (Cioccorane)', cat: 'Collezione', qty: 1, w: 0.05, equipped: false,
            img: 'assets/gear/figurine_cioccorane.webp',
            note: 'Numero: 35 (Bowman Wright)',
          }
        );
      }
      if (r.id === 'p4') {
        ch.updated = Date.parse('2026-12-27T19:05:00Z');
        ch.style = 'intellect';
        ch.school = 'magizoo';
        ch.spec = 'Custodi di Draghi';
        ch.background = 'Topo di Biblioteca';
        ch.level = 3;
        ch.year = 2;
        ch.age = 12;
        ch.abilities = { str: 8, dex: 12, con: 13, int: 16, wis: 14, cha: 12 };
        ch.hp = { max: 21, cur: 21, temp: 0 };
        ch.speed = 9;
        ch.skills = { investigation: 1, creatures: 1, perception: 1, survival: 1 };
        ch.metamagic = ['Incantesimo Distante'];
        ch.wallet = { g: 12, s: 6, k: 14, r: 0 };
        ch.spells = {
          known: [
            'Colloportus', 'Defodio', 'Tergeo', 'Bombarda', 'Devicto', 'Prior Incantato', 'Politio',
            'Arresto Momentum', 'Diffindo', 'Glacius', 'Flipendo', 'Incendio', 'Nebulus', 'Perfusorius', 'Protego',
            'Partis Temporus', 'Expelliarmus',
          ],
          fav: ['Protego', 'Expelliarmus', 'Bombarda'],
        };
        ch.bio = {
          height: '',
          weight: '',
          eyes: 'Marroni',
          skin: 'Veneta',
          hair: 'Castani',
          appearance: '',
          personality: '',
          ideals: '',
          bonds: '',
          flaws: '',
          backstory: '',
        };
        ch.notes = 'Hinkypunk: creature magiche rare, intenzione e durata, pericolo bruciatura.\nAppunti sulla Profezia / oggetto magico trasfigurato (sfera di cristallo).\nFamiglio (non ancora attivo in scheda): Bob — Ragno luminescente.\nPuò ancora scegliere 1 trucchetto aggiuntivo (Intelletto Lv.3 = 7 trucchetti + Politio gratuito).\nPF stimati sulla media d8 (21 PF): da confermare con la pagina 1 cartacea.';
        ch.inventory.push(
          {
            id: uid(), name: 'Anello Misterioso', cat: 'Anello', qty: 1, w: 0.05, equipped: true,
            img: 'assets/gear/anello_misterioso.webp',
            note: 'Trovato nel Tunnel del Warlock · Proprietà ignote',
            desc: 'Antico anello recuperato nel Tunnel del Warlock. Le sue proprietà magiche e la sua origine sono ancora sconosciute.',
          },
          {
            id: uid(), name: 'Sale rosa', cat: 'Ingrediente', qty: 1, w: 0.5, equipped: false,
            note: 'Da usare su Salinzucca',
            desc: 'Sacchetto di sale rosa conservato da Livia per alimentare Salinzucca.',
          },
          {
            id: uid(), name: 'Le Fiabe di Beda il Bardo', cat: 'Libro', qty: 1, w: 1.5, equipped: false,
            img: 'assets/gear/fiabe_beda_bardo.webp',
            note: 'Valore: 2 Galeoni · Raccolta di antiche fiabe magiche',
            desc: 'Celebre volume rilegato contenente le cinque fiabe magiche tradizionali tramandate da Beda il Bardo, ricche di simboli, indizi e antiche leggende sui Vessilli dell\'Anima.',
          }
        );
      }
      if (r.id === 'p5') {
        ch.updated = Date.parse('2026-12-21T15:30:00Z');
        ch.style = 'willpower';
        ch.school = 'jhc';
        ch.spec = 'Auror';
        ch.background = 'Mondano';
        ch.level = 3;
        ch.year = 2;
        ch.age = 12;
        ch.abilities = { str: 8, dex: 15, con: 14, int: 12, wis: 10, cha: 16 };
        ch.hp = { max: 28, cur: 28, temp: 0 };
        ch.speed = 9;
        ch.skills = { intimidation: 1, deception: 1, persuasion: 2, theory: 1 };
        ch.metamagic = ['Incantesimo Potenziato', 'Incantesimo Rapido'];
        ch.talents = [
          { name: 'Incantatore da Guerra', source: 'Talento Serpeverde (Manuale)', desc: 'Vantaggio ai TS su Costituzione per mantenere la concentrazione quando subisci danni; puoi lanciare incantesimi con componenti somatiche anche con le mani occupate; puoi usare un incantesimo come attacco di opportunità.' },
        ];
        ch.wand = { wood: 'Ebano', core: 'Corda di cuore di drago', length: '12,5 pollici', flex: 'Rigida' };
        ch.wallet = { g: 42, s: 10, k: 15, r: 0 };
        ch.spells = {
          known: [
            'Politio',
            'Bombarda', 'Furnunculus', 'Devicto', 'Carpe Retractum',
            'Flipendo', 'Diffindo', 'Incendio',
            'Expelliarmus', 'Stupeficium',
          ],
          fav: ['Bombarda', 'Incendio', 'Expelliarmus', 'Stupeficium'],
        };
        ch.bio = {
          height: '',
          weight: '',
          eyes: '',
          skin: '',
          hair: '',
          appearance: 'Portamento fiero e impeccabile da erede purosangue; divisa di Serpeverde sempre in ordine perfetto.',
          personality: 'Altezzoso, ironico e tagliente. Affronta ogni ostacolo con sicurezza spavalda e preferisce colpire per primo.',
          ideals: 'Eccellenza e prestigio: il nome della famiglia Acheta si difende con la forza della bacchetta.',
          bonds: 'L\'onore del proprio casato purosangue e il rispetto guadagnato sul campo nei duelli.',
          flaws: 'Sottovaluta facilmente chi ritiene inferiore e fatica a trattenere una battuta sarcastica anche davanti ai professori.',
          backstory: 'Rampollo di una facoltosa famiglia purosangue, cresciuto tra ricevimenti e lezioni private di duello. È stato lui a decifrare l\'antica Profezia di Fortloch nell\'ufficio di Newt Scamander.',
        };
        ch.notes = 'Build completa Lv.3 (Forza di Volontà · Malefici, Fatture e Maledizioni · Mondano).\nCaratteristiche Standard Array + Serpeverde (+1 DES, +1 CAR, +1 COS): FOR 8, DES 15, COS 14, INT 12, SAG 10, CAR 16.\nCA 15 (Resilienza Stregata 13 + DES +2) · PF 28 (10+6+6 + 3×2) · CD 13 · Attacco +5.\nIncantesimo Feroce e Resistente attivi automaticamente al Lv.3; Metamagie scelte: Potenziato e Rapido.';
        ch.inventory.push({
          id: uid(), name: 'Profezia di Fortloch', cat: 'Documento / Profezia', qty: 1, w: 0.1, equipped: false,
          img: 'assets/gear/profezia_fortloch.webp',
          note: 'Decifrata nell\'ufficio di Newt Scamander',
          desc: 'Antica profezia decifrata da Cyrus risolvendo un rompicapo nell\'ufficio del reggente Newt Scamander:\n\n"Sulla via dei fuochi fatui l\'antico incanto sarà rivelato, e quando il figlio del lupo darà morte allora sorgerà una luna nuova per il mondo."',
        });
      }
      if (r.id === 'p6') {
        ch.updated = Date.parse('2026-12-27T19:05:00Z');
        ch.style = 'intellect';
        ch.school = 'divination';
        ch.spec = 'Veggenti';
        ch.background = 'Sognatore';
        ch.level = 3;
        ch.age = 12;
        ch.abilities = { str: 11, dex: 13, con: 12, int: 16, wis: 11, cha: 13 };
        ch.hp = { max: 21, cur: 21, temp: 0 };
        ch.speed = 9;
        ch.skills = { investigation: 1, creatures: 1, perception: 1, persuasion: 2 };
        ch.wallet = { g: 24, s: 12, k: 8, r: 0 };
        ch.talents = [
          { name: 'Astuzia del Goblin', source: 'Talento Innato (Manuale)', desc: 'Taglia Piccola; hai vantaggio ai tiri salvezza su Intelligenza, Saggezza e Carisma contro la magia; parli, leggi e scrivi il Goblinese.' },
        ];
        ch.feats = '';
        ch.bio = {
          height: '1,20 m',
          weight: '35 kg',
          eyes: 'Marroni',
          skin: 'Pelle scura',
          hair: 'Marroni',
          appearance: 'Statura minuta (1,20 m, 35 kg), pelle scura, occhi e capelli marroni. Indossa la divisa di Serpeverde.',
          personality: '',
          ideals: '',
          bonds: '',
          flaws: '',
          backstory: '',
        };
        ch.spells = {
          known: [
            'Politio',
            'Lumos/Nox', 'Wingardium Leviosa', 'Colovaria', 'Bombarda', 'Accio', 'Impervius',
            'Sagittario', 'Locomotor Mortis', 'Protego', 'Incendio', 'Obscuro', 'Arresto Momentum',
          ],
          fav: [],
        };
        ch.inventory.push(
          {
            id: uid(), name: 'De Wulver Magnificentia', cat: 'Libro', qty: 1, w: 2, equipped: false,
            img: 'assets/gear/de_wulver_magnificentia.webp',
            note: 'Costo: 2 Galeoni · Acquistato alla Libreria delle Nebbie di Fortloch',
            desc: 'Antico trattato rilegato in pelle e pelliccia di lupo dedicato alla figura leggendaria del Wulver, ai crannog delle Highlands e ai suoi legami con le fasi lunari. Acquistato da Alexander alla Libreria delle Nebbie di Fortloch per 2 Galeoni.',
          },
          {
            id: uid(), name: 'Diario di Steven Padhold', cat: 'Libro / Indizio', qty: 1, w: 1.2, equipped: false,
            img: 'assets/gear/diario_steven_padhold.webp',
            pdf: 'assets/docs/Diario_di_Steven_Padhold.pdf',
            note: 'Documento consultabile (PDF) · Copertina forata',
            desc: 'Logoro diario rilegato in pelle scura con angoli in ottone e un misterioso foro bruciacchiato al centro della copertina. Tocca il pulsante qui sopra per sfogliare integralmente le pagine del diario di Steven Padhold.',
          }
        );
      }
      return {
        id: r.id,
        label: r.name,
        pin: r.pin,
        color: r.color,
        char: ch,
      };
    });
    return {
      v: 8,
      current: null,
      players,
      gm: { pin: 'ruiu69', levelUpActive: false, notes: '', session: '', party: {}, init: [], round: 1, turn: 0, npcs: [], garmun: newGarmunPlayer() },
      cloud: { mode: 'drive', driveUrl: '', token: '', autoSync: true, binId: '', apiKey: '' },
      rollLog: [],
    };
  }

  function newGarmunPlayer() {
    const ch = newCharacter('Garmun', '');
    ch.id = 'garmun';
    ch.isBoss = true;
    ch.autoApproveFoundry = true;
    ch.metamorphForm = 'garmun';
    ch.player = 'Boss · Preside';
    ch.style = 'willpower';
    ch.school = 'jhc';
    ch.spec = 'Mago Oscuro Metamorfomagus';
    ch.background = 'Anarchico dei Licantropi';
    ch.level = 9;
    ch.year = 7;
    ch.age = 34;
    ch.portrait = 'assets/portraits/garmun.webp';
    ch.abilities = { str: 12, dex: 16, con: 16, int: 16, wis: 13, cha: 16 };
    ch.hp = { max: 148, cur: 148, temp: 0 };
    ch.acOverride = 15;
    ch.speed = 9;
    ch.corruption = 8;
    ch.skills = { deception: 1, intimidation: 1, magic: 1, perception: 1, survival: 1 };
    ch.metamagic = ['Incantesimo Rapido', 'Incantesimo Potenziato', 'Incantesimo Sottile'];
    ch.wand = {
      wood: 'Tasso',
      core: 'Corda di Cuore di Drago',
      length: '13 pollici',
      flex: 'Inflessibile',
      maker: 'Sconosciuto',
      notes: 'Bacchetta scura incisa con rune lupine; sprigiona scintille arancioni crepitanti.',
    };
    ch.spells = {
      known: [
        'Politio',
        'Bombarda', 'Devicto', 'Furnunculus', 'Carpe Retractum', 'Lumos/Nox',
        'Diffindo', 'Flipendo', 'Incendio', 'Nebulus', 'Obscuro', 'Protego',
        'Expelliarmus', 'Finite Incantatem', 'Incarceramus', 'Protego Maxima', 'Stupeficium', 'Ventus',
        'Confringo', 'Expulso', 'Impedimenta', 'Conjunctivia', 'Revelio', 'Oppugno Patronum',
        'Reducto', 'Sectumsempra', 'Levicorpus/Liberacorpus',
        'Omnifracto', 'Nullum Effugium',
      ],
      fav: ['Bombarda', 'Oppugno Patronum', 'Revelio', 'Protego', 'Confringo', 'Sectumsempra'],
    };
    ch.talents = [
      {
        name: 'Metamorfomagus (Dante Ulimpi / Garmun)',
        source: 'Abilità Boss (Azione Bonus)',
        desc: 'Può mutare aspetto tra Dante Ulimpi e Garmun o applicare 1 Mutazione Parziale fino al turno successivo: (1) Occhi del Lupo (Scurovisione 36 m, vede attraverso nebbia/invisibilità); (2) Artigli e Pelle di Corno (+2 CA -> 17, attacco mischia +7, 1d8+3 taglienti); (3) Passo Ferino / Volto Mutevole (non provoca AdO).',
      },
      {
        name: 'Magia Oscura Corrosiva',
        source: 'Tratto Mago Oscuro',
        desc: 'Bombarda, Incendio, Confringo e Sectumsempra infliggono +1d4 danni oscuri extra e il bersaglio recupera solo metà PF dalle cure fino alla fine del proprio turno successivo.',
      },
      {
        name: 'Occlumanzia & Incantesimo Non Verbale (2/Combattimento)',
        source: 'Tratto Mago Oscuro',
        desc: 'Immune alla lettura della mente; vantaggio ai TS contro Affascinato e Spaventato. 2/combattimento lancia un incantesimo senza formula né gesto (non contrastabile).',
      },
      {
        name: 'Braccatore dei Menhir',
        source: 'Obiettivo Crannog',
        desc: 'Ogni Menhir ha 18 PF e CA 12. Gli incantesimi di Garmun infliggono danni doppi alla pietra. Ogni Menhir abbattuto gli conferisce +10 PF temporanei.',
      },
      {
        name: 'Azioni Leggendarie (2/Turno)',
        source: 'Boss Finale',
        desc: 'Alla fine del turno di un\'altra creatura: Passo del Branco (1 az., 6 m o scambio con Lupo Patronus); Sferzata / Colpo sul Menhir (1 az., attacco Lupo o Bombarda); Ululato di Luna Nuova (2 az., 6 m, TS COS CD 14, 2d6 forza e spinto 3 m).',
      },
    ];
    ch.inventory = [
      { id: uid(), name: 'Bacchetta', cat: 'Equipaggiamento', qty: 1, w: 0.2, equipped: true, note: 'Tasso · Corda di Cuore di Drago · 13"' },
      { id: uid(), name: 'Mantello con Pelliccia di Lupo', cat: 'Mantello', qty: 1, w: 5, equipped: true, note: 'CA 15 (fissa)' },
    ];
    ch.bio = {
      appearance: 'Sotto le spoglie di Dante Ulimpi: uomo riccio in cappotto nero dai risvolti rosso cremisi. Come Garmun: mantello scuro con cappuccio, pelliccia di lupo sulle spalle e scintille arancioni sulla bacchetta.',
      personality: 'Anarchico, feroce e brillante. Difende gli interessi dei licantropi con metodi violenti e spietati.',
      ideals: 'Spezzare il giogo imposto ai licantropi conquistando l\'antico Incanto di Luna.',
      bonds: 'I branchi emarginati delle Highlands.',
      flaws: 'Ossessionato dall\'abbattere gli 8 Menhir e sconfiggere il Wulver.',
      backstory: 'Mago oscuro Metamorfomagus infiltrato tra i maghi sotto l\'identità di Dante Ulimpi per giungere al Crannog di Loch Ness e impadronirsi dell\'Incanto di Luna.',
    };
    ch.notes = 'Scheda Boss Lv.9 · 14 Slot (4/3/3/3/1) + 9 PS · CD 15 · Attacco +7 · CA 15 (17 con Protego o Pelle di Corno).\nTutti gli incantesimi lanciati da questa scheda vengono eseguiti IMMEDIATAMENTE su Foundry senza richiesta di conferma.';
    return {
      id: 'garmun',
      label: 'Garmun (Boss)',
      pin: 'ruiu69',
      color: 'h-slytherin',
      gmOnly: true,
      char: ch,
    };
  }

  window.WW = {
    ABILITIES, SKILLS, SLOTS, STYLES, SCHOOLS, HOUSE_STYLE, HOUSE_COLORS, CONDITIONS, CORRUPTION, SCHOOL_IT, CATALOG, ACTIONS, METAMAGIC, MANUAL_TALENTS,
    FREE_SPELLS, ROSTER, DEFAULT_PETS, potionImage, findPotion, itemImage, uid, mod, fmt, profBonus, clamp, esc, newCharacter, newGarmunPlayer, derive, spellEligibility, cesuraThreshold, getManualFeatures, availableMetamagic, walletKnuts, knutsToWallet, fmtMoney, KNUT, Store, defaultState,
  };
})();
