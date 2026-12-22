/* ============================================================
   FluentDesk — DATOS
   ============================================================ */

/* ---------- DICCIONARIO (inglés → español, con IPA) ---------- */
const DICT = {
  "the":"el / la","a":"un / una","an":"un / una","and":"y","or":"o","but":"pero","because":"porque",
  "morning":"mañana (día)","coffee":"café","small":"pequeño","cafe":"cafetería","street":"calle",
  "quiet":"tranquilo(a)","old":"viejo(a)","smile":"sonrisa","smiles":"sonríe","smelled":"olió",
  "smell":"oler / olor","fresh":"fresco","rain":"lluvia","against":"contra","window":"ventana",
  "order":"pedir / orden","ordered":"pidió","always":"siempre","same":"el mismo","same,":"el mismo",
  "table":"mesa","near":"cerca de","people":"gente","newspaper":"periódico","read":"leer",
  "slowly":"despacio","enjoy":"disfrutar","moment":"momento","minutes":"minutos",
  "ticket":"boleto / billete","lost":"perdido","perder":"perder","station":"estación",
  "train":"tren","platform":"andén","empty":"vacío","was":"era / estaba (pasado de be)",
  "went":"fue (pasado de go)","shouted":"gritó","man":"hombre","short":"corto","grey":"gris",
  "hair":"cabello","jacket":"chaqueta","looked":"miró","pocket":"bolsillo","found":"encontró",
  "money":"dinero","lucky":"con suerte","smiled":"sonrió","next":"próximo","felt":"se sintió",
  "ready":"listo","travel":"viajar","night":"noche","bread":"pan","baker":"panadero",
  "oven":"horno","warm":"tibio / cálido","city":"ciudad","sleep":"dormir / sueño",
  "sleeps":"duerme","works":"trabaja","hours":"horas","before":"antes de","dawn":"amanecer",
  "smell-of":"olía a","fill":"llenar","fills":"llena","air":"aire","streets":"calles",
  "makes":"hace","things":"cosas","simple":"simple","loves":"ama","job":"trabajo / empleo",
  "only":"solo","night-shift":"turno de noche","while":"mientras","world":"mundo","asleep":"dormido",
  "dream":"soñar / sueño","dreams":"sueños (v.) / sueña","brain":"cerebro","sleeping":"durmiendo",
  "during":"durante","memories":"recuerdos","feelings":"sentimientos","stories":"historias",
  "eyes":"ojos","move":"moverse","moves":"se mueven","under":"debajo de","lids":"párpados",
  "sometimes":"a veces","nightmares":"pesadillas","strange":"extraño","place":"lugar",
  "scientists":"científicos","think":"pensar / creen","helps":"ayuda","process":"procesar / proceso",
  "emotions":"emociones","important":"importante","forget":"olvidar","wake":"despertar",
  "lighthouse":"faro","keeper":"guardián","island":"isla","lived":"vivía","alone":"solo",
  "radio":"radio","spent":"pasaba","evenings":"tardes / noches","letters":"cartas",
  "write":"escribir","wrote":"escribió","messages":"mensajes","far":"lejano","ships":"barcos",
  "passed":"pasaban","sea":"mar","every":"cada","answered":"respondía","answer":"responder / respuesta",
  "voice":"voz","thank":"agradecer","you":"tú / usted","say":"decir","said":"decía / dijo",
  "good":"bueno","better":"mejor","than":"que","someone":"alguien","listening":"escuchando",
  "years":"años","still":"todavía","send":"enviar","sent":"envió","last":"último","message:":
  "mensaje:","learned":"aprendió","lonely":"solitario","brave":"valiente",
  "she":"ella","he":"él","it":"eso / ello","they":"ellos","them":"a ellos","his":"su (de él)",
  "her":"su (de ella)","when":"cuando","then":"entonces","that":"que / ese","this":"este",
  "there":"allí","here":"aquí","very":"muy","much":"mucho","more":"más","most":"la mayoría",
  "first":"primero","own":"propio","like":"como / gustar","just":"solo / justo","even":"incluso",
  "also":"también","again":"de nuevo","back":"de vuelta","down":"abajo","up":"arriba","out":"fuera",
  "into":"dentro de","onto":"sobre","about":"acerca de / aproximadamente","with":"con","without":
  "sin","for":"para / por","from":"de / desde","of":"de","in":"en","on":"en / sobre","at":"en",
  "by":"por / junto a","across":"a través de","along":"a lo largo de","toward":"hacia",
  "off":"apagado / fuera","keep":"mantener","kept":"mantenía","let":"dejar","lets":"deja",
  "get":"obtener / conseguir","got":"obtuvo","give":"dar","gave":"dio","take":"tomar","took":
  "tomó","come":"venir","came":"vino","go":"ir","goes":"va","going":"yendo / va a",
  "know":"saber / conocer","knew":"sabía","told":"contó / dijo","tell":"contar / decir",
  "ask":"preguntar","asked":"preguntó","walk":"caminar","walked":"caminó","run":"correr",
  "ran":"corrió","open":"abrir / abierto","opened":"abrió","close":"cerrar","closed":"cerró",
  "begin":"empezar","began":"empezó","start":"empezar","started":"empezó","turn":"girar / vuelta",
  "turned":"giró","wait":"esperar","waited":"esperó","carry":"cargar","carried":"cargaba",
  "each":"cada","other":"otro","others":"otros","another":"otro","both":"ambos","few":"pocos",
  "little":"poco / pequeño","long":"largo","light":"luz / ligero","dark":"oscuro","cold":"frío",
  "hot":"caliente","young":"joven","full":"lleno","half":"mitad","minute":"minuto","hour":"hora",
  "day":"día","week":"semana","month":"mes","year":"año","today":"hoy","tomorrow":"mañana",
  "yesterday":"ayer","now":"ahora","never":"nunca","often":"a menudo","usually":"normalmente",
  "maybe":"tal vez","perhaps":"quizás","sure":"seguro","true":"verdadero","real":"real",
  "happen":"suceder","happened":"sucedió","seemed":"parecía","seem":"parecer","sound":"sonido",
  "sounded":"sonaba","become":"convertirse","became":"se convirtió","between":"entre",
  "through":"a través de","around":"alrededor","behind":"detrás","inside":"dentro","side":"lado",
  "door":"puerta","room":"habitación","house":"casa","home":"hogar","floor":"piso / suelo",
  "wall":"pared","roof":"techo","book":"libro","words":"palabras","word":"palabra",
  "letter":"carta / letra","sentence":"oración","language":"idioma","friend":"amigo / amiga",
  "friends":"amigos","family":"familia","mother":"madre","father":"padre","sister":"hermana",
  "brother":"hermano","child":"niño(a)","children":"niños","woman":"mujer","women":"mujeres",
  "men":"hombres","boy":"niño","girl":"niña","name":"nombre","age":"edad","life":"vida",
  "live":"vivir","lives":"vive","die":"morir","dead":"muerto","alive":"vivo","heart":"corazón",
  "hand":"mano","hands":"manos","face":"cara","head":"cabeza","mind":"mente","body":"cuerpo",
  "water":"agua","fire":"fuego","wind":"viento","sun":"sol","moon":"luna","sky":"cielo",
  "star":"estrella","stars":"estrellas","cloud":"nube","clouds":"nubes","tree":"árbol",
  "trees":"árboles","flower":"flor","bird":"pájaro","birds":"pájaros","dog":"perro","cat":"gato",
  "food":"comida","eat":"comer","ate":"comió","drank":"bebió","drink":"beber","cup":"taza",
  "glass":"vaso / vidrio","plate":"plato","spoon":"cuchara","sweet":"dulce","bitter":"amargo",
  "soft":"suave","hard":"difícil / duro","heavy":"pesado","clean":"limpio","dirty":"sucio",
  "buy":"comprar","bought":"compró","sell":"vender","sold":"vendió","pay":"pagar","paid":"pagó",
  "price":"precio","cost":"costar / costo","cheap":"barato","expensive":"caro","store":"tienda",
  "market":"mercado","gift":"regalo","piece":"pieza / trozo","part":"parte","rest":"el resto",
  "end":"final / terminar","beginning":"comienzo","middle":"medio","top":"parte superior",
  "bottom":"parte inferior","front":"frente","left":"izquierda","right":"derecha","straight":
  "recto / directo","past":"pasado","future":"futuro","time":"tiempo","times":"veces",
  "find":"encontrar","use":"usar","used":"usaba","make":"hacer","made":"hizo","made-of":"hecho de",
  "build":"construir","built":"construyó","break":"romper","broke":"rompió","fall":"caer",
  "fell":"cayó","fell-asleep":"se quedó dormido","rise":"subir","rise,":"subir,","rose":"se elevó",
  "sit":"sentarse","sat":"se sentaba","stand":"estar de pie","stood":"estaba de pie",
  "call":"llamar","called":"llamado / llamaba","hear":"oír","heard":"oía","look":"mirar",
  "see":"ver","saw":"veía","watch":"observar","touch":"tocar","taste":"probar / sabor",
  "wish":"desear","hope":"esperanza / esperar","fear":"miedo / temer","loved":"amaba",
  "hate":"odiar","miss":"extrañar / perder","missed":"extrañaba","need":"necesitar",
  "needed":"necesitaba","want":"querer","wanted":"quería","try":"intentar","tried":"intentó",
  "help":"ayuda / ayudar","helped":"ayudaba","show":"mostrar","showed":"mostró","hide":"esconder",
  "hidden":"oculto","left-her":"la dejó","bring":"traer","brought":"traía","leave":"dejar / irse",
  "meet":"conocer / encontrarse","met":"conoció","stay":"quedarse","stayed":"se quedaba",
  "remember":"recordar","remembered":"recordaba","understand":"entender","understood":"entendía",
  "mean":"significar","meant":"significaba","wonder":"preguntarse","wondered":"se preguntaba",
  "wonderful":"maravilloso","beautiful":"hermoso","terrible":"terrible","difficult":"difícil",
  "easy":"fácil","possible":"posible","different":"diferente","similar":"similar",
  "curious":"curioso","suddenly":"de repente","finally":"finalmente","later":"más tarde",
  "soon":"pronto","almost":"casi","already":"ya","yet":"todavía / aún","ago":"hace (tiempo)",
  "one":"uno","two":"dos","three":"tres","four":"cuatro","five":"cinco","ten":"diez",
  "hundred":"cien","thousand":"mil","million":"millón","zero":"cero","twice":"dos veces",
  "is":"es / está","are":"son / están","am":"soy / estoy","be":"ser / estar","been":"sido",
  "were":"eran / estaban","did":"hizo (auxiliar)","does":"hace (auxiliar)","do":"hacer / auxiliar",
  "has":"ha / tiene","have":"haber / tener","had":"había / tenía","will":"futuro (will)",
  "would":"condicional (would)","could":"podía / podría","should":"debería","can":"poder",
  "cannot":"no puede","must":"debe","might":"podría","shall":"deberé",
  "my":"mi","your":"tu / su","their":"su (de ellos)","our":"nuestro","its":"su (de ello)",
  "me":"mí","mine":"mío","myself":"yo mismo","yourself":"tú mismo","themselves":"sí mismos",
  "not":"no","no":"no","nor":"ni","so":"así que / tan","if":"si","though":"aunque",
  "although":"aunque","however":"sin embargo","therefore":"por lo tanto","while":"mientras",
  "until":"hasta","since":"desde / ya que","whether":"si (o no)","either":"cualquiera / tampoco",
  "neither":"ninguno","both,":"ambos,","nothing":"nada","everything":"todo","anything":"cualquier cosa",
  "something":"algo","nobody":"nadie","everybody":"todos","anyone":"cualquiera / nadie",
  "everyone":"todos","no-one":"nadie","one's":"de uno",
  "seagull":"gaviota","seagulls":"gaviotas","waves":"olas","wave":"ola","crash":"estrellarse / chocar",
  "laugh":"reír","laughed":"reía","laughing":"riendo","cry":"llorar / grito","cried":"lloraba",
  "sing":"cantar","song":"canción","songs":"canciones","music":"música","play":"jugar / tocar",
  "played":"jugaba","game":"juego","games":"juegos","picture":"imagen / foto","photo":"foto",
  "photos":"fotos","phone":"teléfono","computer":"computadora","screen":"pantalla",
  "machine":"máquina","engine":"motor","electric":"eléctrico","candle":"vela","mirror":"espejo",
  "clock":"reloj","watching":"observando","always,":"siempre,","already,":"ya,","us":"nos",
  "everyone,":"todos,","everything,":"todo,","world,":"mundo,","us.":"nos.",
  "who":"quien","whose":"cuyo","which":"cual / el cual","what":"qué","where":"dónde",
  "why":"por qué","how":"cómo","whenever":"siempre que","wherever":"donde sea","whatever":
  "lo que sea","whoever":"quien sea","however,":"sin embargo,","myself.":"yo mismo.",
  "believe":"creer","believed":"creía","discover":"descubrir","discovered":"descubrió",
  "study":"estudiar","studied":"estudiaba","teach":"enseñar","taught":"enseñaba",
  "teacher":"maestro(a)","student":"estudiante","class":"clase","school":"escuela",
  "test":"prueba / examen","answer":"respuesta","question":"pregunta","problem":"problema",
  "answer":"responder","reason":"razón","idea":"idea","ideas":"ideas","thought":"pensamiento / pensaba",
  "thoughts":"pensamientos","knowing":"sabiendo","saying":"diciendo","feeling":"sintiendo",
  "growing":"creciendo","changing":"cambiando","change":"cambio / cambiar","changed":"cambiaba",
  "grew":"creció","become,":"convertirse,","born":"nacido","died":"murió","grew-up":"creció",
  /* contracciones frecuentes (FD-09) */
  "i'm":"yo soy / estoy","i'll":"yo haré / voy a","i've":"yo he (have)","i'd":"yo habría / quería",
  "it's":"es / está (it is)","that's":"eso es","there's":"hay (there is)","here's":"aquí está",
  "don't":"no (do not)","doesn't":"no (does not)","didn't":"no lo hice (did not)",
  "can't":"no puede (cannot)","won't":"no lo hará (will not)","wouldn't":"no lo haría",
  "you're":"tú eres / estás","we're":"somos / estamos","they're":"ellos son / están",
  "isn't":"no es / no está","aren't":"no son / no están","wasn't":"no era / no estaba",
  "let's":"vamos a (let us)","what's":"qué es / qué pasa","who's":"quién es",
  "couldn't":"no pudo / no podía","shouldn't":"no debería","haven't":"no han (have not)",
  "hasn't":"no ha (has not)","hadn't":"no había (had not)","she's":"ella es / está","he's":"él es / está"
};

/* ---------- TEXTOS DE LECTURA ---------- */
const READINGS = [
  {
    id:"coffee",
    level:"A1",
    title:"A Morning Coffee",
    esTitle:"Un café de mañana",
    minutes:2,
    paragraphs:[
      "The morning is quiet in the small cafe on Fifth Street. Ana drinks her coffee slowly and looks at the rain against the window. She always orders the same thing: a small coffee with warm milk.",
      "An old man with grey hair sits near her table. He reads his newspaper and smiles. He was a teacher for thirty years, and now he enjoys the simple things: coffee, bread, and the sound of the rain.",
      "\"Good morning,\" he says to Ana. \"The rain is beautiful today.\" Ana smiles back. \"Yes, it is,\" she answers. In that moment, the cafe feels like home.",
    ],
    quiz:[
      {q:"¿Qué toma Ana con su café?", options:["Té","Leche tibia","Azúcar","Pan"], correct:1},
      {q:"¿Cuál era el trabajo del hombre mayor?", options:["Médico","Panadero","Maestro","Pescador"], correct:2},
      {q:"¿Cómo se siente Ana en el café al final?", options:["Como en casa","Triste","Con prisa","Enfadada"], correct:0},
    ]
  },
  {
    id:"ticket",
    level:"A2",
    title:"The Lost Ticket",
    esTitle:"El boleto perdido",
    minutes:3,
    paragraphs:[
      "Miguel arrived at the train station with two hours before his train to Madrid. He walked to the platform, but when he looked for his ticket in his jacket pocket, it was not there. He searched his bag, his wallet, even his shoes. Nothing.",
      "\"I can't believe this,\" he said to himself. He went back to the ticket office and explained his problem to a short woman with a friendly smile. \"No problem,\" she said. \"Do you remember the card you used?\" Miguel showed her his card, and after a few minutes she found his ticket in the system.",
      "\"You are lucky,\" she said. \"Next time, keep it on your phone.\" Miguel smiled and felt ready to travel again.",
    ],
    quiz:[
      {q:"¿Adónde viaja Miguel?", options:["A Barcelona","A Madrid","A Sevilla","A Valencia"], correct:1},
      {q:"¿Cómo encontró la empleada su boleto?", options:["En el suelo","En su bolsillo","En el sistema, con su tarjeta","En su teléfono"], correct:2},
      {q:"¿Qué consejo le dio la mujer?", options:["Comprar dos boletos","Guardar el boleto en el teléfono","Viajar en tren nocturno","Llegar más temprano"], correct:1},
    ]
  },
  {
    id:"baker",
    level:"B1",
    title:"The Night Shift Baker",
    esTitle:"El panadero del turno de noche",
    minutes:4,
    paragraphs:[
      "While the city sleeps, Tomás Reyes is already at work. He arrives at his bakery at two in the morning, when the streets are empty and the only sound is the wind. By four, the smell of fresh bread fills the air for three blocks around.",
      "\"People think my job is sad,\" he says, \"but I love it. I see the city wake up every day. I make the bread that families eat together. In my own way, I start their day.\"",
      "Tomás came from Guadalajara fifteen years ago with almost no money and no English. He learned the language by talking with customers, one word at a time. Today his bread is famous in the neighborhood, and his daughter wants to study at university — with the money that bread pays for.",
    ],
    quiz:[
      {q:"¿A qué hora llega Tomás a la panadería?", options:["A las cuatro","A las seis","A las dos","Al mediodía"], correct:2},
      {q:"¿Cómo aprendió inglés Tomás?", options:["En la escuela","Con un profesor privado","Hablando con clientes, palabra por palabra","Viendo televisión"], correct:2},
      {q:"¿Qué quiere hacer su hija?", options:["Ser panadera","Ir a la universidad","Viajar a Guadalajara","Trabajar en el barrio"], correct:1},
    ]
  },
  {
    id:"dream",
    level:"B1",
    title:"Why We Dream",
    esTitle:"Por qué soñamos",
    minutes:4,
    paragraphs:[
      "Every night, when you fall asleep, your brain starts a second job. While your body rests, your mind builds stories, feelings, and strange places. Why do we dream? Scientists believe dreams help the brain process emotions and memories from the day.",
      "During most dreams, your eyes move quickly under your eyelids. This stage of sleep is called REM. If someone wakes you during REM, you will probably remember your dream in detail. Babies spend almost half of their sleep in this stage — adults, only about twenty percent.",
      "Dreams can also be a training room. Studies show that people who imagine practicing a new skill, like a sport or a language, often perform better the next day. Your brain, it seems, rehearses while you sleep. So tonight, before you close your eyes, review a few English phrases. You might just dream in English.",
    ],
    quiz:[
      {q:"¿Para qué sirven los sueños, según los científicos?", options:["Para entretenerte","Para procesar emociones y recuerdos","Para olvidar el idioma","Para dormir más"], correct:1},
      {q:"¿Qué es REM?", options:["Un tipo de pesadilla","La etapa de sueño con movimiento ocular rápido","Una parte del cerebro","Una hormona"], correct:1},
      {q:"¿Qué porcentaje del sueño de un adulto es REM?", options:["Casi el 50%","Cerca del 20%","Cerca del 5%","El 100%"], correct:1},
    ]
  },
  {
    id:"lighthouse",
    level:"B2",
    title:"The Lighthouse Keeper's Radio",
    esTitle:"La radio del farero",
    minutes:5,
    paragraphs:[
      "Elena Vargas had lived alone on the island for six years when the radio arrived. It was a gift from her sister, who worried that the sea and the silence would swallow her. Every evening, after the light was lit and the last fishing boats had passed, Elena sat by the window and listened to voices from far away.",
      "At first, she only listened. Later, she began to write letters to a program called Night Boats, where sailors sent messages to their families. The host read them slowly, in a warm voice, and Elena imagined every port, every kitchen, every child waiting. Her English was imperfect, but her letters were true, and truth travels well.",
      "One night, the host read a message addressed to her: \"To the keeper of the northern light — your words reach farther than you think.\" Elena laughed, then cried a little, then wrote back. She had come to the island to get away from people; she stayed because, through a small radio and a few hundred watts, she had found them again.",
    ],
    quiz:[
      {q:"¿Quién le regaló la radio a Elena?", options:["Su madre","Un marinero","Su hermana","El locutor"], correct:2},
      {q:"¿Qué hacía Elena con el programa Night Boats?", options:["Solo escuchaba","Le escribía cartas","Era la locutora","Le cantaba"], correct:1},
      {q:"¿Por qué se quedó Elena en la isla?", options:["Por miedo al mar","Porque encontró de nuevo a la gente","Porque no tenía dinero","Por obligación"], correct:1},
    ]
  }
];

/* ---------- PHONETIC NOTES: palabras difíciles para hispanohablantes ---------- */
const PRON_NOTES = {
  "very":"La /v/ se hace con los dientes sobre el labio inferior — no como la /b/ de español.",
  "very,":"La /v/ se hace con los dientes sobre el labio inferior — no como la /b/ de español.",
  "believe":"La /v/ final: dientes + labio inferior, como una /f/ sonora.",
  "black":"El grupo /bl/: no insertes una vocal («bule»).",
  "bread":"/br/ junto, sin vocal extra: «brrr-ed» no — «bred».",
  "child":"/tʃ/ ya la tienes («ch»), pero la /l/ final es oscura, con la lengua atrás.",
  "spend":"/sp/ sin vocal inicial: «es-pend» es lo típico — di «spend».",
  "school":"«es-chool» es el error clásico: arranca directo con /sk/.",
  "street":"/str/ de una vez: «es-tree» no — «strit».",
  "the":"La «th» sonora: lengua entre los dientes, vibra. No es «de» ni «ze».",
  "think":"La «th» sorda: lengua entre los dientes, aire sin voz. No es «tink».",
  "this":"«th» sonora: lengua entre los dientes + voz. No «dis».",
  "they":"«th» sonora + diptongo «ei». No «dei» con d.",
  "years":"La /j/ es como «y» española. La /z/ final zumba: «yirz».",
  "eyes":"/z/ final: «aiz», la s zumba como una abeja.",
  "is":"Termina en /z/ zumbante, no en /s/ sorda.",
  "was":"Termina en /z/ zumbante: «uaz».",
  "because":"La /b/ inicial sin vocal: no «ebecaus».",
  "grey":"Diptongo «ei»: «grei», no «gre».",
  "rain":"Diptongo «ei»: «rein», no «ren».",
  "smile":"/sm/ directo: «es-mail» no — «smail».",
  "listen":"/s/ + /l/ sin vocal: «sl». La /t/ es muda.",
  "quiet":"/kw/: «cuáiet». La /kw/ es una consonante doble.",
  "would":"La «l» es muda: «uud».",
  "half":"La «l» es muda: «jaf».",
  "hour":"La «h» es muda: «auer».",
  "found":"La /aʊ/ es un diptongo: «faund», no «fond».",
  "money":"La /ʌ/ es abierta y central: «mani», no «mouni».",
  "love":"Mismo sonido /ʌ/: «lav», no «lov» ni «lub».",
  "seagull":"/siːgʌl/: «sí-gal».",
  "true":"/uː/ larga: «truu».",
  "warm":"La /ɔː/ larga: «uorm».",
  "thirty":"¡Cuidado con la «r»! Es retrofleja, la lengua se curva.",
  "world":"/wɜːrld/: la «r» curvada + /l/ oscura final.",
  "water":"La /t/ entre vocales suena casi como una «r» suave en inglés americano: «uárer».",
  "computer":"El acento va en «PU»: com-PU-ter.",
  "university":"El acento va en «NI»: u-ni-VER-si-ti... ¡u-ni-VER-si-ty!.",
  "answer":"La «w» es muda: «án-ser».",
  "island":"La «s» es muda: «ái-land».",
  "listen":"La «t» es muda: «lí-sen».",
  "minutes":"La «u» corta: «mínits», no «minúuts».",
  "daughter":"/dɔːter/ — «do-ter», la «gh» es muda.",
  "enough":"La «gh» suena como /f/: «ináf».",
  "though":"La «gh» y la «e» finales son mudas: «dou».",
  "through":"/θruː/: «th» + «ruu» larga."
};

/* ---------- DECKS DE FRASES (repetición espaciada) ---------- */
const PHRASES = [
  /* --- Saludos --- */
  {id:"p01",deck:"Saludos",en:"Nice to meet you.",es:"Mucho gusto (en conocerte).",hint:"nice TO mitchu — el 'to' suena 'tu'"},
  {id:"p02",deck:"Saludos",en:"How's it going?",es:"¿Qué tal? / ¿Cómo va todo?",hint:"jauz it GOUing"},
  {id:"p03",deck:"Saludos",en:"Long time no see!",es:"¡Cuánto tiempo sin verte!",hint:"long TAIM no SII"},
  {id:"p04",deck:"Saludos",en:"I didn't catch that. Could you repeat it?",es:"No entendí eso. ¿Podrías repetirlo?",hint:"catch = atrapar; aquí 'no capté'"},
  {id:"p05",deck:"Saludos",en:"It was a pleasure talking to you.",es:"Fue un placer hablar contigo.",hint:"PLE-sher talking"},
  /* --- Restaurante --- */
  {id:"p06",deck:"Restaurante",en:"Could I see the menu, please?",es:"¿Podría ver el menú, por favor?",hint:"Could I — «cudai» rápido"},
  {id:"p07",deck:"Restaurante",en:"I'll have the chicken, please.",es:"Yo pediré el pollo, por favor.",hint:"I'll = ai-l, no «ai will» suelto"},
  {id:"p08",deck:"Restaurante",en:"Could we get the check?",es:"¿Nos trae la cuenta?",hint:"check = cuenta en EE.UU.; bill en UK"},
  {id:"p09",deck:"Restaurante",en:"Is it spicy?",es:"¿Es picante?",hint:"SPAI-si"},
  {id:"p10",deck:"Restaurante",en:"This is delicious. My compliments to the chef.",es:"Esto está delicioso. Mis felicitaciones al chef.",hint:"ko-PLE-ments"},
  {id:"p11",deck:"Restaurante",en:"I'm allergic to nuts.",es:"Soy alérgico/a a los frutos secos.",hint:"a-LER-yic — importante viajar sabiéndola"},
  /* --- Viajes --- */
  {id:"p12",deck:"Viajes",en:"What time does the flight leave?",es:"¿A qué hora sale el vuelo?",hint:"flight = flait; leave = liv"},
  {id:"p13",deck:"Viajes",en:"I have a reservation under García.",es:"Tengo una reserva a nombre de García.",hint:"re-ser-VEI-shon"},
  {id:"p14",deck:"Viajes",en:"Could you take a picture of us?",es:"¿Nos podría tomar una foto?",hint:"PIK-chur"},
  {id:"p15",deck:"Viajes",en:"How do I get to the train station?",es:"¿Cómo llego a la estación de tren?",hint:"jau du ai GET tu de..."},
  {id:"p16",deck:"Viajes",en:"I'm looking for gate B12.",es:"Estoy buscando la puerta B12.",hint:"gate = puerta de embarque"},
  {id:"p17",deck:"Viajes",en:"Is this seat taken?",es:"¿Está ocupado este asiento?",hint:"SEI-t TEI-ken"},
  /* --- Trabajo --- */
  {id:"p18",deck:"Trabajo",en:"I'll get back to you by Friday.",es:"Te respondo antes del viernes.",hint:"get BACK = volver con respuesta"},
  {id:"p19",deck:"Trabajo",en:"Let's touch base next week.",es:"Nos contactamos la próxima semana.",hint:"touch base = ponernos al tanto (muy usado)"},
  {id:"p20",deck:"Trabajo",en:"Could you clarify what you mean?",es:"¿Podrías aclarar a qué te refieres?",hint:"CLA-ri-fai"},
  {id:"p21",deck:"Trabajo",en:"I'm on board with that idea.",es:"Estoy de acuerdo con esa idea.",hint:"on board = a bordo, convencido"},
  {id:"p22",deck:"Trabajo",en:"Let me double-check and confirm.",es:"Déjame verificarlo y confirmarlo.",hint:"DA-bel-chek — 'chek' dos veces rápido"},
  /* --- Opiniones --- */
  {id:"p23",deck:"Opiniones",en:"The way I see it, we have two options.",es:"Desde mi punto de vista, tenemos dos opciones.",hint:"de UEY ai SII it"},
  {id:"p24",deck:"Opiniones",en:"I couldn't agree more.",es:"No podría estar más de acuerdo.",hint:"kudn't = kúdent, la d casi desaparece"},
  {id:"p25",deck:"Opiniones",en:"That's a good point, but...",es:"Buen punto, pero...",hint:"gud POIN-t"},
  {id:"p26",deck:"Opiniones",en:"To be honest, I'm not sure about that.",es:"Siendo honesto, no estoy seguro de eso.",hint:"tu bi O-nest"},
  {id:"p27",deck:"Opiniones",en:"It's worth a try.",es:"Vale la pena intentarlo.",hint:"uorth e TRAI"},
  /* --- Vida diaria --- */
  {id:"p28",deck:"Vida diaria",en:"I'm running late. Sorry!",es:"Voy con retraso. ¡Perdón!",hint:"RA-ning LEI-t"},
  {id:"p29",deck:"Vida diaria",en:"It slipped my mind.",es:"Se me olvidó por completo.",hint:"SLIP-t mai MAIN-d — se me escapó de la mente"},
  {id:"p30",deck:"Vida diaria",en:"I'll take you up on that.",es:"Acepto tu oferta.",hint:"take you UP on dat"},
  {id:"p31",deck:"Vida diaria",en:"No worries, it happens.",es:"No te preocupes, pasa en las mejores familias.",hint:"NOU UA-riz"},
  {id:"p32",deck:"Vida diaria",en:"Can you give me a hand?",es:"¿Me puedes echar una mano?",hint:"give me e JAND"},
  {id:"p33",deck:"Vida diaria",en:"That makes sense.",es:"Eso tiene sentido.",hint:"meiks SENS"},
  /* --- Emergencias --- */
  {id:"p34",deck:"Emergencias",en:"I need help, please call a doctor.",es:"Necesito ayuda, por favor llamen a un médico.",hint:"frase vital — apréndetela de memoria"},
  {id:"p35",deck:"Emergencias",en:"I lost my passport.",es:"Perdí mi pasaporte.",hint:"lost = lost, no «louost»"},
  {id:"p36",deck:"Emergencias",en:"Where is the nearest pharmacy?",es:"¿Dónde está la farmacia más cercana?",hint:"NIR-est FAR-ma-si"},
];

/* ---------- DRILLS DE PRONUNCIACIÓN (pares mínimos) ---------- */
const PRON_DRILLS = [
  {
    id:"ship",
    title:"ship / sheep",
    ipa:"ʃɪp / ʃiːp",
    why:"La /ɪ/ es corta y relajada, con la lengua casi neutra; la /iː/ es larga, tensa y con la boca estirada — además de durar más, cambia la calidad de la vocal. «ship» = barco, «sheep» = oveja. ¡No las mezcles!",
    tip:"Di «iiiii» larga y tensa para sheep; para ship relaja todo y hazla corta: «sh» + vocal apenas abierta.",
    words:[{w:"ship",es:"barco"},{w:"sheep",es:"oveja"},{w:"sit",es:"sentarse"},{w:"seat",es:"asiento"},{w:"live",es:"vivir"},{w:"leave",es:"irse"},{w:"hit",es:"golpear"},{w:"heat",es:"calor"}]
  },
  {
    id:"think",
    title:"think / sink",
    ipa:"θɪŋk / sɪŋk",
    why:"La «th» [θ] no existe en la mayoría de variedades del español (algunas, como la peninsular, sí tienen un sonido parecido con «z/c»). Se pone la lengua entre los dientes y se saca aire. Si dices «sink» en vez de «think», dices «fregadero».",
    tip:"Pon la punta de la lengua entre los dientes (mírate al espejo) y sopla suave. Al principio se siente raro; con práctica, deja de serlo.",
    words:[{w:"think",es:"pensar"},{w:"sink",es:"fregadero"},{w:"thank",es:"agradecer"},{w:"sink?",es:"—"},{w:"thin",es:"delgado"},{w:"sin",es:"pecado"},{w:"three",es:"tres"},{w:"sea",es:"mar"}]
  },
  {
    id:"very",
    title:"very / berry",
    ipa:"ˈvɛri / ˈbɛri",
    why:"La /v/ se pronuncia con los dientes superiores tocando el labio inferior. En español no distinguimos b/v — en inglés sí, y «berry» es «baya».",
    tip:"Pon los dientes sobre el labio inferior como si fueras a decir «f», pero con voz. Debes sentir una vibración.",
    words:[{w:"very",es:"muy"},{w:"berry",es:"baya"},{w:"vest",es:"chaleco"},{w:"best",es:"el mejor"},{w:"vote",es:"voto"},{w:"boat",es:"barco"},{w:"van",es:"camioneta"},{w:"ban",es:"prohibir"}]
  },
  {
    id:"chair",
    title:"chair / share",
    ipa:"tʃɛr / ʃɛr",
    why:"La /tʃ/ empieza con un golpe de lengua (como tu «ch»); la /ʃ/ es solo aire (como «sh»). «chair» = silla, «share» = compartir.",
    tip:"Para «share», alisa el arranque: sin el golpe de la «t», solo «sh» + aire.",
    words:[{w:"chair",es:"silla"},{w:"share",es:"compartir"},{w:"watch",es:"ver/reloj"},{w:"wash",es:"lavar"},{w:"cheap",es:"barato"},{w:"sheep",es:"oveja"},{w:"chore",es:"tarea"},{w:"shore",es:"orilla"}]
  },
  {
    id:"cat",
    title:"cat / cut",
    ipa:"kæt / kʌt",
    why:"La /æ/ es una «a» muy abierta y larga (entre 'a' y 'e'); la /ʌ/ es corta, relajada y central. «cat» = gato, «cut» = cortar.",
    tip:"Para «cat», abre la boca como en el dentista. Para «cut», relaja todo: es como una «a» apurada y neutra.",
    words:[{w:"cat",es:"gato"},{w:"cut",es:"cortar"},{w:"bad",es:"malo"},{w:"bud",es:"capullo"},{w:"man",es:"hombre"},{w:"month",es:"mes"},{w:"back",es:"atrás"},{w:"buck",es:"dólar (jerga)"}]
  },
  {
    id:"years",
    title:"peace / peas",
    ipa:"piːs / piːz",
    why:"La /s/ final es sorda (serpiente); la /z/ final zumba (abeja). En español casi siempre decimos /s/, pero en inglés «peas» = «arvejas» zumba.",
    tip:"Pon la mano en la garganta: si vibra al final, es /z/. «peace» (paz) no vibra, «peas» (arvejas) sí.",
    words:[{w:"peace",es:"paz"},{w:"peas",es:"arvejas"},{w:"price",es:"precio"},{w:"prize",es:"premio"},{w:"race",es:"carrera"},{w:"raise",es:"aumentar"},{w:"bus",es:"autobús"},{w:"buzz",es:"zumbido"}]
  },
  {
    id:"beach",
    title:"beach / bitch — ¡cuidado!",
    ipa:"biːtʃ / bɪtʃ",
    why:"Aviso importante: con la /i/ corta, «beach» (playa) se convierte en una palabra malsonante. Los hispanohablantes la acortan sin querer.",
    tip:"Estira la boca en una sonrisa y alarga: «biiiiich». Nunca corta.",
    words:[{w:"beach",es:"playa"},{w:"sheet",es:"hoja/sábana"},{w:"sheet?",es:"—"},{w:"—",es:"—"},{w:"sleep",es:"dormir"},{w:"—",es:"—"},{w:"cheap",es:"barato"},{w:"—",es:"—"}]
  },
  {
    id:"school",
    title:"school / e-school",
    ipa:"skuːl",
    why:"El español no permite empezar sílabas con «s» + consonante; añadimos una «e» («escuela»). En inglés NO: es «school», «spain», «street» sin vocal de apoyo.",
    tip:"Arranca con la /s/ larga como un siseo y luego pega la consonante: «ssss-kool».",
    words:[{w:"school",es:"escuela"},{w:"Spain",es:"España"},{w:"street",es:"calle"},{w:"sport",es:"deporte"},{w:"speak",es:"hablar"},{w:"special",es:"especial"},{w:"study",es:"estudiar"},{w:"sky",es:"cielo"}]
  }
];

/* ---------- PALABRAS PARA EL RETO RÁPIDO ---------- */
const PRON_CHALLENGE = [
  "world","thorough","island","colonel","receipt","schedule","comfortable",
  "vegetable","wednesday","jewelry","restaurant","hierarchy","entrepreneur",
  "rural","literally","squirrel","choir","debt","subtle","determine"
];

