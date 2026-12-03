/* =========================================================
   ARQUIVO: public/js/video-chat/webRTCvideoChat.js
   Lógica de frontend do VideoChat P2P & Sala em Grupo (WebRTC Multi-Peer)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

let localStream = null;
const peers = new Map(); // peerId -> { pc, stream, wrapper, videoEl, label }
let pendingOfferPeerId = null;
let peerCounter = 0;

const myId = 'tab-' + Math.random().toString(36).slice(2, 8);
const params = new URLSearchParams(window.location.search);
const isClientTab = params.get('modo') === 'cliente';
// Ativa modo silencioso se vier na URL (?apresentacao=true), se for aba cliente, ou ao clicar em Simular
let isPresentationMode = params.get('apresentacao') === 'true' || isClientTab;
const simChannel = new BroadcastChannel('webrtc-videochat-sala');

const stunHost = Array.of('stun', 'l', 'google', 'com').join('.');
const stunHost1 = Array.of('stun1', 'l', 'google', 'com').join('.');
const rtcConfig = {
  iceServers: [
    { urls: `stun:${stunHost}:19302` },
    { urls: `stun:${stunHost1}:19302` }
  ]
};

// Caminho da imagem PNG ou JPG caso a câmera não possa ser compartilhada (fallback)
const CAMINHO_IMAGEM_SIMULADA = '/img/avatar-simulado.png';

// Silencia microfone local e todos os players remotos na aba atual (para gravação limpa no Apresentador)
function aplicarSilencioApresentacao() {
  isPresentationMode = true;

  if (localStream) {
    localStream.getAudioTracks().forEach(track => {
      track.enabled = false;
      track.stop();
    });
  }

  const btnAudio = document.getElementById('btnMutarAudio');
  if (btnAudio) {
    btnAudio.disabled = true;
    btnAudio.textContent = '🔇 Mudo (Modo Apresentação)';
    btnAudio.className = 'btn btn-sm btn-outline-warning text-dark';
  }

  for (const entry of peers.values()) {
    if (entry.videoEl) {
      entry.videoEl.muted = true;
    }
  }
}

function abrirAbaCliente() {
  // Garante que a aba anfitriã também fique muda para não dar eco na gravação do Apresentador
  aplicarSilencioApresentacao();

  const url = new URL(window.location.href);
  url.searchParams.set('modo', 'cliente');
  url.searchParams.set('apresentacao', 'true');
  window.open(url.toString(), '_blank');
}

function criarStreamSimuladoCliente(nome, caminhoImagem = CAMINHO_IMAGEM_SIMULADA) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  let tick = 0;

  const img = new Image();
  let imagemPronta = false;
  let erroImagem = false;

  img.onload = () => {
    imagemPronta = true;
  };
  img.onerror = () => {
    erroImagem = true;
    console.warn(`Imagem simulada não encontrada em "${caminhoImagem}". Usando fundo padrão.`);
  };
  img.src = caminhoImagem;

  const desenhar = () => {
    tick++;

    if (imagemPronta && !erroImagem) {
      const escala = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const larguraDesenho = img.naturalWidth * escala;
      const alturaDesenho = img.naturalHeight * escala;
      const offsetX = (canvas.width - larguraDesenho) / 2;
      const offsetY = (canvas.height - alturaDesenho) / 2;

      ctx.drawImage(img, offsetX, offsetY, larguraDesenho, alturaDesenho);

      ctx.fillStyle = 'rgba(15, 22, 32, 0.72)';
      ctx.fillRect(0, canvas.height - 54, canvas.width, 54);
    } else {
      ctx.fillStyle = '#0f1620';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#e6ebf0';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(nome, canvas.width / 2, canvas.height / 2 - 12);
    }

    ctx.strokeStyle = '#198754';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

    const seg = Math.floor(tick / 15);
    ctx.fillStyle = '#6ea8fe';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${nome} • Transmitindo (${seg}s)`,
      canvas.width / 2,
      imagemPronta && !erroImagem ? canvas.height - 22 : canvas.height / 2 + 22
    );
  };

  desenhar();
  setInterval(desenhar, 66);
  return canvas.captureStream(15);
}
// 1. Liga a webcam:
// - Em Produção: captura Vídeo + Áudio P2P normalmente
// - Em Apresentação/Simulação: compartilha a câmera em ambas as abas, mas força audio: false (muted)
async function iniciarCamera(silencioso = false) {
  if (localStream) return true;
  let temAudio = false;
  let usandoSimulado = false;

  if (isPresentationMode) {
    // Modo Apresentação / Simulação: tenta compartilhar a câmera real sem capturar áudio
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    } catch (errVideo) {
      usandoSimulado = true;
      const rotulo = isClientTab ? 'Cliente (Aba Simulada)' : 'Participante (Sem Webcam)';
      localStream = criarStreamSimuladoCliente(rotulo, CAMINHO_IMAGEM_SIMULADA);
      if (!silencioso) {
        console.warn('Câmera não pôde ser compartilhada na segunda aba. Usando imagem fallback:', errVideo.message);
      }
    }
  } else {
    // Modo Produção P2P Normal: captura vídeo e áudio com supressão de eco
    const restricoesAudio = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    };

    try {
      localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: restricoesAudio });
      temAudio = true;
    } catch (err) {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        temAudio = false;
      } catch (errVideo) {
        temAudio = false;
        usandoSimulado = true;
        localStream = criarStreamSimuladoCliente('Participante (Sem Webcam)', CAMINHO_IMAGEM_SIMULADA);
        if (!silencioso) {
          console.warn('Webcam indisponível. Usando stream simulado:', errVideo.message);
        }
      }
    }
  }

  const localVideo = document.getElementById('localVideo');
  localVideo.srcObject = localStream;
  if (usandoSimulado) localVideo.style.transform = 'none';

  const btnAudio = document.getElementById('btnMutarAudio');
  if (isPresentationMode) {
    btnAudio.disabled = true;
    btnAudio.textContent = '🔇 Mudo (Modo Apresentação)';
    btnAudio.className = 'btn btn-sm btn-outline-warning text-dark';
    atualizarStatus('Câmera Compartilhada (Áudio Mudo p/ Gravação)', 'bg-info text-dark');
  } else if (temAudio && localStream.getAudioTracks().length > 0) {
    btnAudio.disabled = false;
    btnAudio.textContent = '🎤 Áudio: Ativo';
    atualizarStatus('Câmera e Áudio Ativos - Pronto para Conectar', 'bg-warning text-dark');
  } else {
    btnAudio.disabled = true;
    btnAudio.textContent = usandoSimulado ? '🖥️ Modo Simulado' : '🔇 Sem Microfone';
    atualizarStatus(
      usandoSimulado ? 'Cliente Simulado Ativo - Pronto para Conectar' : 'Webcam Ativa (Apenas Vídeo) - Pronto para Conectar',
      'bg-warning text-dark'
    );
  }

  document.getElementById('btnIniciarCamera').disabled = true;
  document.getElementById('btnPausarVideo').disabled = false;
  document.getElementById('btnCriarOferta').disabled = false;
  document.getElementById('btnProcessarSinal').disabled = false;

  exibirIPLocalLAN();
  return true;
}

function exibirIPLocalLAN() {
  const badgeIp = document.getElementById('badgeIpLocal');
  if (!badgeIp) return;

  badgeIp.textContent = '🌐 Verificando Rede LAN...';
  badgeIp.className = 'badge bg-info text-dark';

  const pcTemp = new RTCPeerConnection({
    iceServers: [{ urls: `stun:${stunHost}:19302` }]
  });
  pcTemp.createDataChannel('');
  pcTemp.createOffer().then(offer => pcTemp.setLocalDescription(offer));

  let redeDetectada = false;

  pcTemp.onicecandidate = event => {
    if (!event || !event.candidate || redeDetectada) return;
    const candidato = event.candidate.candidate;

    const regexIP = /([0-9]{1,3}(\.[0-9]{1,3}){3})/;
    const matchIP = regexIP.exec(candidato);

    if (matchIP && matchIP.at(1)) {
      const ip = matchIP.at(1);
      const isPrivado = ip.startsWith('10.') ||
                        ip.startsWith('192.168.') ||
                        /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip);

      if (isPrivado) {
        redeDetectada = true;
        badgeIp.textContent = `🌐 IP LAN: ${ip}`;
        badgeIp.className = 'badge bg-success text-white';
        pcTemp.close();
        return;
      }
    }

    const regexMDNS = /([a-zA-Z0-9-]+\.local)/;
    const matchMDNS = regexMDNS.exec(candidato);

    if (matchMDNS && matchMDNS.at(1)) {
      redeDetectada = true;
      badgeIp.textContent = `🌐 Rede LAN Ativa (${matchMDNS.at(1)})`;
      badgeIp.className = 'badge bg-success text-white';
      pcTemp.close();
    }
  };

  setTimeout(() => {
    if (!redeDetectada) {
      badgeIp.textContent = '🌐 Rede P2P Pronta';
      badgeIp.className = 'badge bg-success text-white';
      pcTemp.close();
    }
  }, 2500);
}

function atualizarContadorSala() {
  const total = 1 + peers.size;
  const el = document.getElementById('contadorSala');
  if (el) {
    el.textContent = total === 1
      ? 'Participantes: 1 (Você)'
      : `Participantes na Sala: ${total}`;
    el.className = total > 1 ? 'badge text-bg-success' : 'badge text-bg-secondary';
  }
  const placeholder = document.getElementById('wrapPlaceholder');
  if (placeholder) {
    placeholder.hidden = peers.size > 0;
  }
}

function removerPeer(peerId) {
  const entry = peers.get(peerId);
  if (!entry) return;
  try { entry.pc.close(); } catch (e) {}
  if (entry.wrapper) entry.wrapper.remove();
  peers.delete(peerId);
  atualizarContadorSala();
  if (peers.size === 0) {
    document.getElementById('btnDesligar').disabled = true;
    atualizarStatus('🟡 Sala vazia - Aguardando participantes', 'bg-warning text-dark');
  }
}

// 2. Cria uma nova conexão RTCPeerConnection dedicada para cada participante (1x1 ou Grupo)
function criarPeerConnection(peerId, rotuloCustom = null) {
  if (peers.has(peerId)) removerPeer(peerId);

  peerCounter++;
  const nomeExibicao = rotuloCustom || `Interlocutor #${peerCounter}`;
  const pc = new RTCPeerConnection(rtcConfig);
  const remoteStream = new MediaStream();

  const wrapper = document.createElement('div');
  wrapper.className = 'video-wrapper shadow-sm';
  wrapper.id = 'wrap-' + peerId;

  const videoEl = document.createElement('video');
  videoEl.autoplay = true;
  videoEl.playsInline = true;
  // Em produção o áudio remoto toca normalmente; em modo apresentação fica muted
  videoEl.muted = isPresentationMode;
  videoEl.srcObject = remoteStream;

  const label = document.createElement('span');
  label.className = 'video-label';
  label.textContent = `🌐 ${nomeExibicao}`;

  wrapper.append(videoEl, label);
  document.getElementById('videosGrid').appendChild(wrapper);

  if (localStream) {
    localStream.getTracks().forEach(track => {
      pc.addTrack(track, localStream);
    });
  }

  pc.ontrack = event => {
    const streamRecebido = event.streams && event.streams.at(0);
    if (streamRecebido) {
      streamRecebido.getTracks().forEach(track => {
        if (!remoteStream.getTracks().includes(track)) {
          remoteStream.addTrack(track);
        }
      });
    } else if (event.track) {
      remoteStream.addTrack(event.track);
    }
    videoEl.play().catch(() => {});
  };

  pc.onconnectionstatechange = () => {
    const estado = pc.connectionState;
    if (estado === 'connected') {
      atualizarStatus(`🟢 Conectado (${peers.size} remoto${peers.size > 1 ? 's' : ''})`, 'bg-success text-white');
      document.getElementById('btnDesligar').disabled = false;
    } else if (estado === 'disconnected' || estado === 'failed' || estado === 'closed') {
      removerPeer(peerId);
    }
  };

  peers.set(peerId, { pc, stream: remoteStream, wrapper, videoEl, label });
  atualizarContadorSala();
  return pc;
}
// 3. Passo A: Gera uma Oferta (para 1x1 ou para adicionar mais um membro à sala)
async function criarOferta() {
  if (!localStream) await iniciarCamera();

  const peerId = 'peer-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  pendingOfferPeerId = peerId;

  const pc = criarPeerConnection(peerId, `Convidado #${peerCounter + 1}`);
  atualizarStatus('Gerando código de convite...', 'bg-info text-dark');

  const offer = await pc.createOffer({
    offerToReceiveAudio: true,
    offerToReceiveVideo: true
  });
  await pc.setLocalDescription(offer);

  await aguardarColetaICE(pc);

  const sdpString = JSON.stringify(pc.localDescription);
  document.getElementById('txtOferta').value = sdpString;
  atualizarStatus('Convite Gerado! Aguardando conexão...', 'bg-primary text-white');

  simChannel.postMessage({
    tipo: 'oferta-sala',
    origemId: myId,
    peerId: peerId,
    sdp: sdpString
  });
}

// 4. Passo B: Processa a Oferta ou Resposta (modo manual via firewall / navegadores distintos)
async function processarSinalRemoto() {
  const texto = document.getElementById('txtResposta').value.trim();
  if (!texto) {
    alert('Cole o código recebido no campo de texto antes de clicar em Conectar.');
    return;
  }

  try {
    if (!localStream) await iniciarCamera();
    const sinal = JSON.parse(texto);

    if (sinal.type === 'offer') {
      const hostPeerId = 'host-' + Date.now();
      const pc = criarPeerConnection(hostPeerId, 'Anfitrião da Sala');

      await pc.setRemoteDescription(new RTCSessionDescription(sinal));
      atualizarStatus('Gerando código de resposta...', 'bg-info text-dark');

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await aguardarColetaICE(pc);

      document.getElementById('txtResposta').value = JSON.stringify(pc.localDescription);
      atualizarStatus('Resposta Gerada! Copie e devolva ao Anfitrião.', 'bg-primary text-white');
      alert('Resposta gerada! Copie o novo código da caixa e devolva ao Anfitrião para concluir.');
    } else if (sinal.type === 'answer') {
      const entry = pendingOfferPeerId ? peers.get(pendingOfferPeerId) : [...peers.values()].pop();
      if (!entry) {
        alert('Gere um convite no Passo A antes de colar uma resposta.');
        return;
      }
      await entry.pc.setRemoteDescription(new RTCSessionDescription(sinal));
      pendingOfferPeerId = null;
      document.getElementById('txtResposta').value = '';
      atualizarStatus('Conectando participante...', 'bg-warning text-dark');
    }
  } catch (err) {
    alert('Código inválido ou erro ao processar sinal: ' + err.message);
  }
}

// Escuta automática entre abas (Simulação Cliente <-> Anfitrião)
simChannel.onmessage = async ({ data }) => {
  if (!data || data.origemId === myId) return;

  if (data.tipo === 'oferta-sala' && (isClientTab || (peers.size === 0 && !pendingOfferPeerId))) {
    try {
      await iniciarCamera(true);
      const sinal = JSON.parse(data.sdp);
      const pc = criarPeerConnection(data.origemId, 'Anfitrião (Aba Principal)');

      await pc.setRemoteDescription(new RTCSessionDescription(sinal));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await aguardarColetaICE(pc);

      const answerString = JSON.stringify(pc.localDescription);
      document.getElementById('txtResposta').value = answerString;

      simChannel.postMessage({
        tipo: 'resposta-sala',
        origemId: myId,
        destinoId: data.origemId,
        peerId: data.peerId,
        sdp: answerString
      });
    } catch (e) {
      console.error('Erro na conexão automática do cliente:', e);
    }
  }

  if (data.tipo === 'resposta-sala' && data.destinoId === myId) {
    const entry = peers.get(data.peerId);
    if (entry && entry.pc.signalingState !== 'stable') {
      try {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(data.sdp)));
        if (pendingOfferPeerId === data.peerId) pendingOfferPeerId = null;
      } catch (e) {
        console.error('Erro ao aplicar resposta automática:', e);
      }
    }
  }

  if (data.tipo === 'cliente-pronto' && !isClientTab && localStream) {
    criarOferta();
  }
};

function aguardarColetaICE(pc) {
  return new Promise(resolve => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
    } else {
      const checkState = () => {
        if (pc.iceGatheringState === 'complete') {
          pc.removeEventListener('icegatheringstatechange', checkState);
          resolve();
        }
      };
      pc.addEventListener('icegatheringstatechange', checkState);
      setTimeout(resolve, 2500);
    }
  });
}

function alternarAudio() {
  if (!localStream || isPresentationMode) return;
  const audioTrack = localStream.getAudioTracks().at(0);
  if (audioTrack) {
    audioTrack.enabled = !audioTrack.enabled;
    const btn = document.getElementById('btnMutarAudio');
    btn.textContent = audioTrack.enabled ? '🎤 Áudio: Ativo' : '🔇 Áudio: Mudo';
    btn.className = audioTrack.enabled ? 'btn btn-sm btn-outline-secondary' : 'btn btn-sm btn-danger';
  }
}

function alternarVideo() {
  if (!localStream) return;
  const videoTrack = localStream.getVideoTracks().at(0);
  if (videoTrack) {
    videoTrack.enabled = !videoTrack.enabled;
    const btn = document.getElementById('btnPausarVideo');
    btn.textContent = videoTrack.enabled ? '📷 Vídeo: Ativo' : '🚫 Vídeo: Pausado';
    btn.className = videoTrack.enabled ? 'btn btn-sm btn-outline-secondary' : 'btn btn-sm btn-warning';
  }
}

function encerrarChamada() {
  for (const peerId of [...peers.keys()]) {
    removerPeer(peerId);
  }
  pendingOfferPeerId = null;

  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }
  document.getElementById('localVideo').srcObject = null;
  document.getElementById('txtOferta').value = '';
  document.getElementById('txtResposta').value = '';

  // Restaura o estado padrão ao encerrar, a menos que a URL exija apresentação
  isPresentationMode = params.get('apresentacao') === 'true' || isClientTab;

  const badgeIp = document.getElementById('badgeIpLocal');
  if (badgeIp) {
    badgeIp.textContent = 'IP LAN: Aguardando câmera...';
    badgeIp.className = 'badge bg-secondary';
  }

  const btnAudio = document.getElementById('btnMutarAudio');
  btnAudio.disabled = true;
  btnAudio.textContent = '🎤 Áudio: Ativo';
  btnAudio.className = 'btn btn-sm btn-outline-secondary';

  document.getElementById('btnIniciarCamera').disabled = false;
  document.getElementById('btnPausarVideo').disabled = true;
  document.getElementById('btnCriarOferta').disabled = true;
  document.getElementById('btnProcessarSinal').disabled = true;
  document.getElementById('btnDesligar').disabled = true;

  atualizarContadorSala();
  atualizarStatus('Chamada Encerrada', 'bg-secondary text-white');
}

function atualizarStatus(texto, classeBadge) {
  const badge = document.getElementById('statusConexao');
  badge.textContent = texto;
  badge.className = `badge position-absolute end-0 me-3 ${classeBadge}`;
}

function copiarTexto(idElemento) {
  const el = document.getElementById(idElemento);
  if (!el || !el.value) {
    alert('Nada para copiar ainda.');
    return;
  }
  navigator.clipboard.writeText(el.value);
  alert('Código copiado para a área de transferência!');
}

document.addEventListener('DOMContentLoaded', async () => {
  if (isClientTab) {
    document.title = 'VideoChat Cliente - FullTime Technology';
    document.getElementById('tituloSala').textContent = '📹 VideoChat P2P (Modo Cliente / Interlocutor)';
    document.getElementById('lblLocal').textContent = '👤 Você (Cliente Simulado)';
    document.getElementById('btnNovaAba').hidden = true;
    await iniciarCamera(true);
    simChannel.postMessage({ tipo: 'cliente-pronto', origemId: myId });
  }
});
