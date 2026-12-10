/* =========================================================
   ARQUIVO: public/js/apresentador/apresentador.js
   Lógica de frontend do Apresentador (Canvas PiP, Gravação e WebRTC Multi-Peer)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const $ = (id) => document.getElementById(id);
const cv = $('cv'),
  ctx = cv.getContext('2d'),
  scr = $('scr'),
  cam = $('cam'),
  rv = $('rv');
const AC = new (window.AudioContext || window.webkitAudioContext)(),
  dest = AC.createMediaStreamDestination();

const silOsc = AC.createOscillator(),
  silGain = AC.createGain();
silGain.gain.value = 0;
silOsc.connect(silGain);
silGain.connect(dest);
silOsc.start();

let scrS,
  camS,
  micS,
  micN,
  rec,
  rchunks = [],
  tmr,
  t0,
  _o,
  lastRecording = null,
  frameTick = 0,
  isPaused = false,
  isEnding = false,
  endingTimer = null,
  capturingEntireMonitor = false;

const pip = { x: 0.78, y: 0.66, show: false };
let box = { x: 0, y: 0, w: 0, h: 0 };

/* Pré-carregamento das 3 telas institucionais (Iniciando, Pausa e Encerrando) */
const SLIDES_PATH = {
  iniciando: '/images/Apresentação/apresentação-imagem.jpg',
  pausa: '/images/Apresentação/apresentação-pausa.jpg',
  encerrando: '/images/Apresentação/apresentação-encerrando.jpg',
};

const slidesImg = {};
Object.entries(SLIDES_PATH).forEach(([chave, src]) => {
  const img = new Image();
  img.onload = () => {
    slidesImg[chave] = img;
  };
  img.onerror = () => {
    console.warn('Não foi possível carregar a imagem da apresentação:', src);
  };
  img.src = src;
});

function desenharImagemCobertura(img, W, H, fatorEscala = 0.68) {
  const escala = Math.min((W * fatorEscala) / img.naturalWidth, (H * fatorEscala) / img.naturalHeight);
  const w = img.naturalWidth * escala;
  const h = img.naturalHeight * escala;
  const x = (W - w) / 2;
  const y = (H - h) / 2;

  ctx.save();
  ctx.drawImage(img, x, y, w, h);

  // Moldura discreta para integrar a imagem reduzida ao fundo #0f1620
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = Math.max(2, W / 640);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

const msg = (t) => {
  const el = $('msg');
  el.textContent = t || '';
  el.classList.toggle('d-none', !t);
};

function draw() {
  const W = cv.width,
    H = cv.height;
  frameTick = (frameTick + 1) % 60;
  ctx.fillStyle = '#0f1620';
  ctx.fillRect(0, 0, W, H);

  // Enquanto a aba do Apresentador estiver visível (!document.hidden) e compartilhando monitor ou guia,
  // mantém a imagem institucional na tela, na gravação e no WebRTC — NUNCA tunela!
  const abaApresentadorVisivel = !document.hidden;
  const evitarTunelamento = Boolean(scrS && capturingEntireMonitor && abaApresentadorVisivel);

  if (isEnding && slidesImg.encerrando) {
    desenharImagemCobertura(slidesImg.encerrando, W, H);
  } else if (isPaused && slidesImg.pausa) {
    desenharImagemCobertura(slidesImg.pausa, W, H);
  } else if (evitarTunelamento && slidesImg.iniciando) {
    desenharImagemCobertura(slidesImg.iniciando, W, H);
  } else if (scr.videoWidth && !evitarTunelamento) {
    const r = Math.min(W / scr.videoWidth, H / scr.videoHeight),
      w = scr.videoWidth * r,
      h = scr.videoHeight * r;
    ctx.drawImage(scr, (W - w) / 2, (H - h) / 2, w, h);
  } else if (slidesImg.iniciando && (scrS || camS || rec)) {
    desenharImagemCobertura(slidesImg.iniciando, W, H);
  } else {
    ctx.fillStyle = '#93a1b0';
    ctx.font = W / 42 + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Clique em "Compartilhar tela / janela" (ou "Gravar") para escolher Desktop, Janela ou Guia',
      W / 2,
      H / 2,
    );
    ctx.fillStyle = frameTick < 30 ? '#198754' : '#1d2733';
    ctx.fillRect(W - 14, H - 14, 4, 4);
  }

  // Câmera circular PiP sempre sobreposta (inclusive sobre as imagens de Iniciando, Pausa e Encerrando)
  box = { x: 0, y: 0, w: 0, h: 0 };
  if (pip.show && cam.videoWidth) {
    const s = ($('sz').value / 100) * W,
      round = $('rd').checked,
      vw = cam.videoWidth,
      vh = cam.videoHeight;
    const w = s,
      h = round ? s : (s * vh) / vw;
    const x = Math.min(Math.max(pip.x * W, 0), W - w),
      y = Math.min(Math.max(pip.y * H, 0), H - h);
    box = { x, y, w, h };
    ctx.save();
    ctx.beginPath();
    if (round) ctx.arc(x + w / 2, y + h / 2, w / 2, 0, 7);
    else ctx.roundRect(x, y, w, h, w * 0.06);
    ctx.clip();
    if ($('mir').checked) {
      ctx.translate(x + w, 0);
      ctx.scale(-1, 1);
      ctx.translate(-x, 0);
    }
    if (round) {
      const sw = Math.min(vw, vh);
      ctx.drawImage(cam, (vw - sw) / 2, (vh - sw) / 2, sw, sw, x, y, w, h);
    } else ctx.drawImage(cam, x, y, w, h);
    ctx.restore();
    ctx.lineWidth = Math.max(3, W / 400);
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    if (round) ctx.arc(x + w / 2, y + h / 2, w / 2, 0, 7);
    else ctx.roundRect(x, y, w, h, w * 0.06);
    ctx.stroke();
  }
}

const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));
wk.onmessage = draw;
draw();
/* Arrastar a câmera */
let drag = null;
const pt = (e) => {
  const r = cv.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * cv.width) / r.width,
    y: ((e.clientY - r.top) * cv.height) / r.height,
  };
};
const hit = (p) =>
  box.w && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
cv.onpointerdown = (e) => {
  const p = pt(e);
  if (hit(p)) {
    drag = { dx: p.x - box.x, dy: p.y - box.y };
    cv.setPointerCapture(e.pointerId);
  }
};
cv.onpointermove = (e) => {
  const p = pt(e);
  if (drag) {
    pip.x = (p.x - drag.dx) / cv.width;
    pip.y = (p.y - drag.dy) / cv.height;
  }
  cv.style.cursor = drag ? 'grabbing' : hit(p) ? 'grab' : 'default';
};
cv.onpointerup = () => (drag = null);
cv.onwheel = (e) => {
  if (hit(pt(e))) {
    e.preventDefault();
    $('sz').value = Math.min(45, Math.max(10, +$('sz').value - Math.sign(e.deltaY) * 2));
  }
};

/* Fluxo de saída: vídeo do canvas + áudio misturado (microfone e áudio da tela/sistema) */
const out = () =>
  _o ||
  (_o = new MediaStream([
    ...cv.captureStream(30).getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]));
const setOn = (id, on, cls = 'btn-success', offCls = 'btn-outline-success') => {
  const el = $(id);
  if (!el) return;
  el.classList.toggle(cls, on);
  el.classList.toggle(offCls, !on);
};

function definirPausa(pausado) {
  isPaused = Boolean(pausado);
  const btnPause = $('bPause');
  if (btnPause) {
    btnPause.textContent = isPaused ? '▶️ Retomar' : '⏸️ Pausar';
    setOn('bPause', isPaused, 'btn-warning', 'btn-outline-warning');
  }
  draw();
}

function acionarTelaEncerrando() {
  if (endingTimer) clearTimeout(endingTimer);
  isEnding = true;
  definirPausa(false);
  draw();
  endingTimer = setTimeout(() => {
    isEnding = false;
    endingTimer = null;
    draw();
  }, 4000);
}

async function stopScr() {
  scrS?.getTracks().forEach((t) => t.stop());
  scrS = null;
  scr.srcObject = null;
  capturingEntireMonitor = false;
  $('bScr').textContent = 'Compartilhar tela / janela';
  setOn('bScr', false);
  acionarTelaEncerrando();
}

async function startScr() {
  if (endingTimer) {
    clearTimeout(endingTimer);
    endingTimer = null;
  }
  isEnding = false;
  definirPausa(false);

  scrS = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: 30, cursor: 'always' },
    audio: true,
    surfaceSwitching: 'include',
    selfBrowserSurface: 'exclude',
    systemAudio: 'include',
  });

  const vTrack = scrS.getVideoTracks().at(0);
  const surface = vTrack?.getSettings?.().displaySurface;
  // Ativa proteção anti-tunelamento sempre que compartilhar monitor inteiro ou guia do navegador
  capturingEntireMonitor = surface !== 'window';

  scr.srcObject = scrS;
  await scr.play();
  if (scrS.getAudioTracks().length) {
    AC.createMediaStreamSource(new MediaStream(scrS.getAudioTracks())).connect(dest);
  }
  if (vTrack) vTrack.onended = stopScr;
  $('bScr').textContent = 'Parar compartilhamento';
  setOn('bScr', true);
  draw();
  anunciarSala();
}

$('bScr').onclick = async () => {
  await AC.resume();
  msg();
  if (scrS) return stopScr();
  try {
    await startScr();
  } catch (e) {
    scrS = null;
    capturingEntireMonitor = false;
    msg('Não foi possível compartilhar a tela/janela: ' + e.message);
  }
};

function encerrarApresentacaoCompleta() {
  if (endingTimer) {
    clearTimeout(endingTimer);
    endingTimer = null;
  }

  const btnEnd = $('bEnd');
  if (btnEnd) {
    btnEnd.disabled = true;
    btnEnd.textContent = '⏳ Encerrando...';
  }

  isEnding = true;
  definirPausa(false);
  draw();

  // Mantém a tela de encerramento visível por 4 segundos antes de derrubar os convidados
  endingTimer = setTimeout(() => {
    // 1. Finaliza gravação se estiver ativa
    if (rec && rec.state === 'recording') {
      try {
        rec.requestData();
        rec.stop();
      } catch (e) {}
    }

    // 2. Derruba todos os convidados conectados e limpa convites
    for (const id of [...peers.keys()]) {
      removePeer(id);
    }
    pendingPeerId = null;
    if ($('offer')) $('offer').value = '';
    if ($('ansIn')) $('ansIn').value = '';

    // 3. Para compartilhamento de tela, câmera e microfone
    if (scrS) {
      scrS.getTracks().forEach((t) => t.stop());
      scrS = null;
      scr.srcObject = null;
      capturingEntireMonitor = false;
      if ($('bScr')) $('bScr').textContent = '🖥️ Compartilhar tela / janela';
      setOn('bScr', false);
    }
    if (camS) {
      camS.getTracks().forEach((t) => t.stop());
      camS = null;
      pip.show = false;
      setOn('bCam', false);
    }
    if (micS) {
      if (micN) micN.disconnect();
      micS.getTracks().forEach((t) => t.stop());
      micS = null;
      setOn('bMic', false);
    }

    // 4. Restaura o estado inicial do canvas e do botão
    isEnding = false;
    endingTimer = null;
    if (btnEnd) {
      btnEnd.disabled = false;
      btnEnd.textContent = '🛑 Encerrar Apresentação';
    }
    draw();
  }, 4000);
}

if ($('bEnd')) {
  $('bEnd').onclick = () => {
    msg();
    if (
      !window.confirm(
        'Deseja encerrar a apresentação? A tela de encerramento será exibida por 4 segundos antes de desconectar os convidados.',
      )
    ) {
      return;
    }
    encerrarApresentacaoCompleta();
  };
}

$('bPause').onclick = () => {
  msg();
  definirPausa(!isPaused);
};

$('bCam').onclick = async () => {
  await AC.resume();
  msg();
  if (camS) {
    camS.getTracks().forEach((t) => t.stop());
    camS = null;
    pip.show = false;
    return setOn('bCam', false);
  }
  try {
    camS = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    cam.srcObject = camS;
    await cam.play();
    pip.show = true;
    setOn('bCam', true);
    anunciarSala();
  } catch (e) {
    camS = null;
    msg('Não foi possível abrir a câmera: ' + e.message);
  }
};

$('bMic').onclick = async () => {
  await AC.resume();
  msg();
  if (micS) {
    micN.disconnect();
    micS.getTracks().forEach((t) => t.stop());
    micS = null;
    return setOn('bMic', false);
  }
  try {
    micS = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    micN = AC.createMediaStreamSource(micS);
    micN.connect(dest);
    setOn('bMic', true);
    anunciarSala();
  } catch (e) {
    micS = null;
    msg('Não foi possível abrir o microfone: ' + e.message);
  }
};

$('res').onchange = (e) => {
  [cv.width, cv.height] = e.target.value.split('x').map(Number);
};
$('bFs').onclick = () => document.querySelector('.stage-box').requestFullscreen?.();

/* Gravação */
$('bRec').onclick = async () => {
  await AC.resume();
  msg();
  if (rec) {
    // Exibe a tela "Encerrando transmissão" nos últimos 2,5s antes de finalizar o arquivo de vídeo
    isEnding = true;
    definirPausa(false);
    draw();
    setTimeout(() => {
      if (rec && rec.state === 'recording') rec.requestData();
      rec?.stop();
    }, 2500);
    return;
  }

  if (!scrS && !camS) {
    try {
      await startScr();
    } catch (e) {
      scrS = null;
      msg('Gravação cancelada: escolha uma tela, janela ou abra a câmera para gravar.');
      return;
    }
  }

  const mime =
    Array.of('video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm').find((m) =>
      MediaRecorder.isTypeSupported(m),
    ) || '';

  rchunks = [];
  draw();
  rec = mime
    ? new MediaRecorder(out(), { mimeType: mime, videoBitsPerSecond: 4e6 })
    : new MediaRecorder(out());
  rec.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) rchunks.push(e.data);
  };
  rec.onstop = () => {
    clearInterval(tmr);
    rec = null;
    isEnding = false;
    draw();
    setOn('bRec', false, 'btn-danger', 'btn-outline-danger');
    $('bRec').textContent = 'Gravar';
    const blob = new Blob(rchunks, { type: 'video/webm' });
    if (!blob.size) {
      msg('A gravação ficou vazia (0 KB). Grave por pelo menos 2 segundos.');
      return;
    }
    const fname =
      'apresentacao-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.webm';
    lastRecording = new File([blob], fname, { type: 'video/webm' });
    $('bSendLast').textContent =
      'Enviar (' + Math.max(1, Math.round(blob.size / 1024)) + ' KB)';
    $('bSendLast').hidden = false;

    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.click();
  };
  rec.start(250);
  t0 = Date.now();
  setOn('bRec', true, 'btn-danger', 'btn-outline-danger');
  tmr = setInterval(() => {
    const s = ((Date.now() - t0) / 1000) | 0;
    $('bRec').textContent =
      'Parar (' +
      String((s / 60) | 0).padStart(2, '0') +
      ':' +
      String(s % 60).padStart(2, '0') +
      ')';
  }, 500);
};
/* Transmissão P2P 1x1 e Sala em Grupo (Multi-Peer + Descoberta Automática + Convidado-1..N) */
const peers = new Map(); // peerId -> { pc, dc, clientId, label }
let pendingPeerId = null,
  liveStream = null,
  currentRole = null,
  guestCounter = 0,
  myGuestLabel = null;
const myId = 'pres-' + Math.random().toString(36).slice(2, 8);
const params = new URLSearchParams(window.location.search);
const isClientTab = params.get('modo') === 'cliente';

const enc = (d) => btoa(JSON.stringify(d)),
  dec = (s) => JSON.parse(atob(s.trim()));
const sim = new BroadcastChannel('p2p-apresentador-sala');
const h1 = document.querySelector('.card-header h3, h1');

const rtcConfig = {
  iceServers: [{ urls: 'stun:' + Array.of('stun', 'l', 'google', 'com').join('.') + ':19302' }],
  iceCandidatePoolSize: 2,
};

function anunciarSala() {
  if (isClientTab || currentRole === 'rx') return;
  setRole('tx');
  sim.postMessage({ tipo: 'sala-disponivel', origemId: myId });
}

function setRole(role) {
  currentRole = role;
  const isTx = role === 'tx';
  const titulo = isTx ? 'Apresentador Transmissor' : myGuestLabel || 'Apresentador Convidado';
  if (h1) h1.textContent = titulo;
  document.title = titulo;
  $('secRx').hidden = isTx;
  $('secTx').hidden = !isTx;
  document.querySelectorAll('.tx-only').forEach((el) => (el.hidden = !isTx));
}

function updateRoomStatus() {
  const ativos = [...peers.values()].filter(
    (p) =>
      p.pc.connectionState === 'connected' ||
      p.pc.iceConnectionState === 'connected' ||
      p.pc.iceConnectionState === 'completed',
  );
  const conectados = ativos.length;
  const badgeSala = $('roomBadge');
  if (badgeSala) {
    badgeSala.textContent =
      currentRole === 'rx'
        ? conectados > 0
          ? `Conectado à Sala (${myGuestLabel || 'Convidado'})`
          : 'Aguardando Sala'
        : `Sala: ${conectados} convidado${conectados === 1 ? '' : 's'}`;
    badgeSala.className =
      conectados > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
  }

  const guestList = $('guestList');
  if (guestList && currentRole === 'tx') {
    guestList.innerHTML = ativos
      .map((p) => `<span class="badge text-bg-success">${p.label}</span>`)
      .join('');
  }

  const txt =
    conectados > 0
      ? `Conectado (${conectados})`
      : peers.size > 0
        ? 'Conectando…'
        : 'Sem conexão';
  const ok = conectados > 0;
  Array.of('st', 'stGuest').forEach((id) => {
    $(id).textContent = txt;
    $(id).className = ok ? 'badge text-bg-success' : 'badge text-bg-secondary';
  });
}

function removePeer(peerId) {
  const item = peers.get(peerId);
  if (!item) return;
  try {
    item.pc.close();
  } catch (e) {}
  peers.delete(peerId);
  updateRoomStatus();
}

function mkpc(peerId, clientId = null, label = null) {
  if (peers.has(peerId)) removePeer(peerId);
  const pc = new RTCPeerConnection(rtcConfig);
  const entry = { pc, dc: null, clientId, label };
  peers.set(peerId, entry);

  const sync = () => {
    const s = pc.connectionState;
    if (s === 'failed' || s === 'closed') removePeer(peerId);
    else updateRoomStatus();
  };
  pc.onconnectionstatechange = sync;
  pc.oniceconnectionstatechange = sync;
  updateRoomStatus();
  return entry;
}

const gathered = (pc) =>
  new Promise((r) => {
    if (pc.iceGatheringState === 'complete') return r();
    const done = () => {
      if (pc.iceGatheringState === 'complete') {
        pc.removeEventListener('icegatheringstatechange', done);
        r();
      }
    };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(r, 3000);
  });

$('bNewTab').onclick = () => {
  const url = new URL(window.location.href);
  url.searchParams.set('modo', 'cliente');
  window.open(url.toString(), '_blank');
};

$('unmuteBtn').onclick = () => {
  rv.muted = false;
  rv.play().catch(() => {});
  $('unmuteBtn').hidden = true;
};

async function entrarComoConvidado(ofertaCodificada, origemId = 'host', guestLabel = null) {
  msg();
  try {
    if (guestLabel) myGuestLabel = guestLabel;
    setRole('rx');
    for (const id of [...peers.keys()]) removePeer(id);
    const entry = mkpc(origemId, null, myGuestLabel);
    entry.pc.ondatachannel = (e) => {
      entry.dc = e.channel;
      setupDC(e.channel, origemId);
    };
    entry.pc.ontrack = (e) => {
      const streamRecebido = e.streams && e.streams.at(0);
      liveStream = streamRecebido ? streamRecebido : new MediaStream([e.track]);
      rv.pause();
      rv.removeAttribute('src');
      rv.muted = true;
      rv.srcObject = liveStream;
      rv.style.display = 'block';
      cv.style.display = 'none';
      $('backLive').hidden = true;
      $('unmuteBtn').hidden = false;
      rv.play().catch(() => {});
    };
    await entry.pc.setRemoteDescription(dec(ofertaCodificada));
    await entry.pc.setLocalDescription(await entry.pc.createAnswer());
    await gathered(entry.pc);
    const resposta = enc(entry.pc.localDescription);
    $('ans').value = resposta;
    return resposta;
  } catch (e) {
    msg('Convite inválido: ' + e.message);
  }
}

async function gerarConviteParaGrupo(targetClientId = null) {
  await AC.resume();
  msg();
  try {
    setRole('tx');
    let assignedLabel = null;
    if (targetClientId) {
      for (const [id, item] of peers.entries()) {
        if (item.clientId === targetClientId) {
          assignedLabel = item.label;
          removePeer(id);
        }
      }
    }
    if (!assignedLabel) {
      guestCounter += 1;
      assignedLabel = 'Convidado-' + guestCounter;
    }
    const peerId = 'conv-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    if (!targetClientId) pendingPeerId = peerId;
    const entry = mkpc(peerId, targetClientId, assignedLabel);
    const channel = entry.pc.createDataChannel('files');
    entry.dc = channel;
    setupDC(channel, peerId);

    const o = out();
    o.getTracks().forEach((t) => entry.pc.addTrack(t, o));
    await entry.pc.setLocalDescription(await entry.pc.createOffer());
    await gathered(entry.pc);
    const oferta = enc(entry.pc.localDescription);
    $('offer').value = oferta;
    sim.postMessage({
      tipo: 'oferta-apresentador',
      origemId: myId,
      destinoId: targetClientId,
      peerId,
      guestLabel: assignedLabel,
      sdp: oferta,
    });
  } catch (e) {
    msg('Erro ao gerar convite: ' + e.message);
  }
}

$('bOffer').onclick = () => {
  gerarConviteParaGrupo(null);
};

$('bAns').onclick = async () => {
  msg();
  try {
    const entry = pendingPeerId ? peers.get(pendingPeerId) : [...peers.values()].pop();
    if (!entry) return msg('Gere um convite primeiro no passo 1.');
    await entry.pc.setRemoteDescription(dec($('ansIn').value));
    pendingPeerId = null;
    $('ansIn').value = '';
  } catch (e) {
    msg('Resposta inválida: ' + e.message);
  }
};

$('bJoin').onclick = () => entrarComoConvidado($('offIn').value, 'host-manual');
sim.onmessage = async ({ data }) => {
  if (!data || data.origemId === myId) return;

  if (
    data.tipo === 'sala-disponivel' &&
    (isClientTab || currentRole === 'rx' || (!currentRole && peers.size === 0))
  ) {
    sim.postMessage({ tipo: 'cliente-pronto', origemId: myId });
  } else if (data.tipo === 'oferta-apresentador') {
    if (data.destinoId && data.destinoId !== myId) return;
    if (
      !data.destinoId &&
      !(isClientTab || currentRole === 'rx' || (!currentRole && peers.size === 0))
    )
      return;
    $('offIn').value = data.sdp;
    const resposta = await entrarComoConvidado(
      data.sdp,
      data.origemId,
      data.guestLabel || null,
    );
    if (resposta) {
      sim.postMessage({
        tipo: 'resposta-convidado',
        origemId: myId,
        destinoId: data.origemId,
        peerId: data.peerId,
        sdp: resposta,
      });
    }
  } else if (data.tipo === 'resposta-convidado' && data.destinoId === myId) {
    const entry = peers.get(data.peerId);
    if (entry && entry.pc.signalingState !== 'stable') {
      await entry.pc.setRemoteDescription(dec(data.sdp));
      if (pendingPeerId === data.peerId) pendingPeerId = null;
    }
  } else if (
    data.tipo === 'cliente-pronto' &&
    !isClientTab &&
    (currentRole === 'tx' || scrS || camS || micS)
  ) {
    gerarConviteParaGrupo(data.origemId);
  }
};

document
  .querySelectorAll('.cp')
  .forEach((b) => (b.onclick = () => navigator.clipboard.writeText($(b.dataset.t).value)));

/* Reproduzir gravação recebida e voltar ao modo ao vivo */
function playReceived(url) {
  msg();
  rv.pause();
  rv.srcObject = null;
  rv.muted = false;
  $('unmuteBtn').hidden = true;
  rv.style.display = 'block';
  cv.style.display = 'none';
  $('backLive').hidden = false;

  rv.onerror = () => {
    const err = rv.error;
    msg(
      'Erro ao carregar vídeo (código ' +
        (err ? err.code : 'desconhecido') +
        '): ' +
        (err?.message || 'formato não suportado'),
    );
  };
  rv.onloadedmetadata = () => {
    rv.play().catch((err) =>
      msg('Clique no botão Play do player para iniciar: ' + err.message),
    );
  };

  rv.src = url;
  rv.load();
}

$('backLive').onclick = () => {
  msg();
  rv.onerror = null;
  rv.onloadedmetadata = null;
  rv.pause();
  rv.removeAttribute('src');
  rv.load();
  $('backLive').hidden = true;
  if (currentRole === 'rx' && liveStream) {
    rv.srcObject = liveStream;
    rv.style.display = 'block';
    cv.style.display = 'none';
    rv.play().catch(() => {});
  } else {
    rv.style.display = 'none';
    cv.style.display = 'block';
  }
};

/* Envio e recebimento de arquivos e gravações (1x1 e Sala em Grupo) */
const fmt = (n) =>
  n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.ceil(n / 1e3)) + ' KB';

function row(name, size, txt) {
  const li = document.createElement('li'),
    a = document.createElement('span'),
    b = document.createElement('span');
  a.textContent = name + ' (' + fmt(size) + ')';
  b.className = 'acts';
  b.textContent = txt;
  li.append(a, b);
  $('files').prepend(li);
  return b;
}

function setupDC(c, fromPeerId) {
  c.binaryType = 'arraybuffer';
  c.bufferedAmountLowThreshold = 1 << 20;
  let inc = null;

  c.onmessage = (e) => {
    if (typeof e.data === 'string') {
      const m = JSON.parse(e.data);
      if (m.t === 'file')
        inc = { m, parts: [], got: 0, out: row(m.name, m.size, 'recebendo 0%') };
      else if (m.t === 'end' && inc) {
        const mimeType = /\.mp4$/i.test(inc.m.name) ? 'video/mp4' : 'video/webm';
        const blob = new Blob(inc.parts, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const isMedia =
          /^(video|audio)\//.test(inc.m.type || mimeType) ||
          /\.(webm|mp4|ogg|mkv|mov|mp3|wav)$/i.test(inc.m.name);

        const btnSave = document.createElement('button');
        btnSave.type = 'button';
        btnSave.className = 'btn btn-outline-secondary btn-sm py-0 px-2';
        btnSave.textContent = 'Salvar';
        btnSave.onclick = () => {
          const a = document.createElement('a');
          a.href = url;
          a.download = inc.m.name;
          a.click();
        };

        if (isMedia) {
          const btnPlay = document.createElement('button');
          btnPlay.type = 'button';
          btnPlay.className = 'btn btn-success btn-sm py-0 px-2';
          btnPlay.textContent = 'Reproduzir';
          btnPlay.onclick = () => playReceived(url);
          inc.out.replaceChildren(btnPlay, btnSave);
        } else {
          inc.out.replaceChildren(btnSave);
        }

        /* Se for o Apresentador da sala, retransmite o arquivo recebido para os demais convidados */
        if (currentRole === 'tx' && peers.size > 1) {
          const fwdFile = new File([blob], inc.m.name, { type: mimeType });
          send(fwdFile, fromPeerId);
        }
        inc = null;
      }
    } else if (inc) {
      inc.parts.push(e.data);
      inc.got += e.data.byteLength;
      inc.out.textContent = 'recebendo ' + Math.round((inc.got / inc.m.size) * 100) + '%';
    }
  };
}

async function sendToChannel(dc, f, onProg) {
  dc.send(
    JSON.stringify({ t: 'file', name: f.name, size: f.size, type: f.type || 'video/webm' }),
  );
  for (let i = 0; i < f.size; i += 16384) {
    if (dc.bufferedAmount > 1 << 20)
      await new Promise((r) => dc.addEventListener('bufferedamountlow', r, { once: true }));
    dc.send(await f.slice(i, i + 16384).arrayBuffer());
    if (onProg) onProg(Math.round((Math.min(i + 16384, f.size) / f.size) * 100));
  }
  while (dc.bufferedAmount > 0) await new Promise((r) => setTimeout(r, 20));
  dc.send(JSON.stringify({ t: 'end' }));
}

async function send(f, excludePeerId = null) {
  const canaisAbertos = [...peers.entries()]
    .filter(([id, p]) => id !== excludePeerId && p.dc && p.dc.readyState === 'open')
    .map(([, p]) => p.dc);

  if (!canaisAbertos.length) {
    if (!excludePeerId)
      msg('Conecte-se a pelo menos um participante antes de enviar arquivos.');
    return;
  }
  if (!f || !f.size) return msg('O arquivo está vazio (0 KB) e não pode ser enviado.');

  const o = row(f.name, f.size, 'enviando 0%');
  await Promise.all(
    canaisAbertos.map((dc, idx) =>
      sendToChannel(
        dc,
        f,
        idx === 0
          ? (pct) => {
              o.textContent = 'enviando ' + pct + '%';
            }
          : null,
      ),
    ),
  );
  o.textContent = canaisAbertos.length > 1 ? `enviado (${canaisAbertos.length})` : 'enviado';
}

$('bSendLast').onclick = () => {
  if (lastRecording && lastRecording.size > 0) send(lastRecording);
  else msg('Nenhuma gravação válida disponível.');
};

const sendAll = async (fs) => {
  for (const f of fs) await send(f);
};
$('drop').onclick = () => $('fi').click();
$('drop').onkeydown = (e) => e.key === 'Enter' && $('fi').click();
$('fi').onchange = (e) => {
  sendAll([...e.target.files]);
  e.target.value = '';
};
$('drop').ondragover = (e) => {
  e.preventDefault();
  $('drop').classList.add('over');
};
$('drop').ondragleave = () => $('drop').classList.remove('over');
$('drop').ondrop = (e) => {
  e.preventDefault();
  $('drop').classList.remove('over');
  sendAll([...e.dataTransfer.files]);
};

/* Atualiza o canvas imediatamente ao alternar entre a janela do Apresentador e a tela compartilhada */
window.addEventListener('focus', draw);
window.addEventListener('blur', draw);
document.addEventListener('visibilitychange', draw);

document.addEventListener('DOMContentLoaded', () => {
  if (isClientTab) {
    setRole('rx');
    sim.postMessage({ tipo: 'cliente-pronto', origemId: myId });
  } else {
    sim.postMessage({ tipo: 'cliente-pronto', origemId: myId });
  }
});
