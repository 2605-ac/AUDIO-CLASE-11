let speechRec;
let transcripcion = "Di algo para empezar...";

// Variables para la interfaz de audio nativa
let audioCtx;
let analyser;
let dataArray;
let freqArray;
let isAudioActive = false;

function setup() {
  createCanvas(700, 500);

  // --- 1. CONFIGURACIÓN DE RECONOCIMIENTO DE VOZ ---
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (SpeechRecognition) {
    speechRec = new SpeechRecognition();
    speechRec.continuous = true;
    speechRec.interimResults = true;
    speechRec.lang = 'es-ES';

    speechRec.onresult = (event) => {
      let current = event.resultIndex;
      transcripcion = event.results[current][0].transcript;
    };

    speechRec.onend = () => {
      speechRec.start();
    };

    speechRec.start();
  } else {
    transcripcion = "Tu navegador no soporta reconocimiento de voz.";
  }

  // --- 2. CONFIGURACIÓN DE AUDIO NATIVO (Volumen + Frecuencia) ---
  initAudio();
}

async function initAudio() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    const source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    
    analyser.fftSize = 256; // Tamaño de análisis de frecuencias
    source.connect(analyser);

    dataArray = new Uint8Array(analyser.frequencyBinCount); // Para volumen
    freqArray = new Uint8Array(analyser.frequencyBinCount); // Para frecuencia
    isAudioActive = true;
  } catch (err) {
    console.error("Error al acceder al micrófono:", err);
  }
}

function draw() {
  background(18, 18, 28);

  let level = 0;

  if (isAudioActive && analyser) {
    // Capturar datos de Frecuencia y Amplitud
    analyser.getByteFrequencyData(freqArray);
    analyser.getByteTimeDomainData(dataArray);

    // Calcular Volumen promedio (0.0 a 1.0)
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      let v = (dataArray[i] - 128) / 128;
      sum += v * v;
    }
    level = sqrt(sum / dataArray.length);
  }

  // --- DIBUJAR INTERFAZ GRÁFICA (GUI) ---

  // 1. VISUALIZADOR DE FRECUENCIA (Barras en la base)
  if (isAudioActive) {
    noStroke();
    fill(0, 200, 255, 180);
    let barWidth = width / freqArray.length;
    for (let i = 0; i < freqArray.length; i++) {
      let barHeight = map(freqArray[i], 0, 255, 0, height * 0.4);
      rect(i * barWidth, height - barHeight, barWidth - 1, barHeight);
    }
  }

  // 2. VISUALIZADOR DE VOLUMEN (Círculo reactivo)
  let circleSize = map(level, 0, 0.4, 80, 300, true);
  fill(255, 0, 110, 120);
  stroke(255, 0, 110);
  strokeWeight(2);
  ellipse(width / 2, height / 2 - 20, circleSize, circleSize);

  // 3. BARRA INDICADORA DE VOLUMEN (Izquierda)
  stroke(255);
  strokeWeight(1);
  noFill();
  rect(30, 100, 20, 150, 5); // Marco
  
  let volHeight = map(level, 0, 0.4, 0, 150, true);
  fill(0, 255, 136);
  noStroke();
  rect(30, 250 - volHeight, 20, volHeight, 5); // Relleno

  fill(200);
  textSize(12);
  textAlign(LEFT, CENTER);
  text("VOL", 26, 85);

  // 4. CAJA DE TEXTO TRANSCRIBIR
  fill(0, 0, 0, 160);
  rect(40, height - 100, width - 80, 70, 10);

  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(20);
  textStyle(BOLD);
  text(transcripcion, 50, height - 95, width - 100, 60);
}

// Activar contexto de Audio en caso de políticas de auto-play
function mousePressed() {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}