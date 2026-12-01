/* =========================================================
   ARQUIVO: public/js/conversorWebm-MP4.js
   Lógica de frontend do Conversor de Vídeo WebM para MP4 no Navegador
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const $ = id => document.getElementById(id);
const drop = $('drop'), fi = $('fi'), panel = $('panel'), fileNameEl = $('fileName'), fileInfoEl = $('fileInfo');
const btnConvert = $('btnConvert'), btnSave = $('btnSave'), progWrap = $('progWrap'), progBar = $('progBar');
const statusEl = $('status'), preview = $('preview');

let selectedFile = null;
let convertedBlob = null;
let convertedName = '';

const fmtSize = n => n > 1e6 ? (n / 1e6).toFixed(2) + ' MB' : Math.max(1, Math.ceil(n / 1e3)) + ' KB';

function setStatus(txt, tipo = 'normal') {
  statusEl.textContent = txt;
  statusEl.className = 'small ' + (
    tipo === 'ok' ? 'text-success fw-semibold' :
    tipo === 'err' ? 'text-danger fw-semibold' :
    'text-body-secondary'
  );
}

function setProgress(pct, label = null) {
  progWrap.hidden = false;
  progBar.style.width = pct + '%';
  progBar.setAttribute('aria-valuenow', pct);
  progBar.textContent = label !== null ? label : (pct + '%');
}

function getSupportedMp4Mime() {
  const candidates = Array.of(
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1,opus',
    'video/mp4;codecs=h264,aac',
    'video/mp4'
  );
  return candidates.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || null;
}

function loadFile(file) {
  if (!file) return;
  selectedFile = file;
  convertedBlob = null;
  convertedName = file.name.replace(/\.[^.]+$/, '') + '.mp4';

  fileNameEl.textContent = file.name;
  fileInfoEl.textContent = fmtSize(file.size);
  panel.hidden = false;
  btnSave.hidden = true;
  setProgress(0);
  progWrap.hidden = true;
  preview.style.display = 'none';
  preview.removeAttribute('src');
  setStatus('Pronto para converter.');
}

drop.onclick = () => fi.click();
drop.onkeydown = e => e.key === 'Enter' && fi.click();
fi.onchange = e => { loadFile(e.target.files.at(0)); e.target.value = ''; };
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => {
  e.preventDefault();
  drop.classList.remove('over');
  if (e.dataTransfer.files.length) loadFile(e.dataTransfer.files.at(0));
};

btnSave.onclick = () => {
  if (!convertedBlob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(convertedBlob);
  a.download = convertedName;
  a.click();
};
btnConvert.onclick = async () => {
  if (!selectedFile) return;

  const mp4Mime = getSupportedMp4Mime();
  if (!mp4Mime) {
    setStatus('Seu navegador atual não suporta gravação nativa em MP4 (use Chrome 126+ ou Edge 126+).', 'err');
    return;
  }

  btnConvert.disabled = true;
  btnSave.hidden = true;
  setProgress(0);
  setStatus('Preparando vídeo e áudio...');

  const srcVideo = document.createElement('video');
  srcVideo.playsInline = true;
  srcVideo.preload = 'auto';
  srcVideo.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;';
  document.body.appendChild(srcVideo);
  srcVideo.src = URL.createObjectURL(selectedFile);

  let renderWorker = null;
  let audioCtx = null;

  try {
    await new Promise((resolve, reject) => {
      srcVideo.onloadeddata = resolve;
      srcVideo.onerror = () => reject(new Error('Não foi possível ler o arquivo de vídeo selecionado.'));
    });

    /* Lê a duração apenas se já estiver disponível no cabeçalho (sem dar seek no WebM) */
    const totalDuration = isFinite(srcVideo.duration) && srcVideo.duration > 0 ? srcVideo.duration : 0;
    const width = srcVideo.videoWidth || 1280;
    const height = srcVideo.videoHeight || 720;
    const fps = Number($('fps').value) || 30;
    const videoBitsPerSecond = Number($('bitrate').value) || 5000000;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(srcVideo, 0, 0, width, height);

    /* Captura e roteia o áudio original do WebM sem tocar alto nas caixas de som */
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    await audioCtx.resume();
    const sourceNode = audioCtx.createMediaElementSource(srcVideo);
    const destNode = audioCtx.createMediaStreamDestination();
    sourceNode.connect(destNode);

    const canvasStream = canvas.captureStream(fps);
    const tracks = [...canvasStream.getVideoTracks(), ...destNode.stream.getAudioTracks()];
    const stream = new MediaStream(tracks);

    const chunks = [];
    const recorder = new MediaRecorder(stream, { mimeType: mp4Mime, videoBitsPerSecond });
    recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise(resolve => { recorder.onstop = resolve; });

    const intervalMs = Math.max(15, Math.round(1000 / fps));
    renderWorker = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${intervalMs})`])));
    renderWorker.onmessage = () => {
      if (srcVideo.readyState >= 2) {
        ctx.drawImage(srcVideo, 0, 0, width, height);
      }
      if (totalDuration > 0) {
        const pct = Math.min(99, Math.round((srcVideo.currentTime / totalDuration) * 100));
        setProgress(pct);
        setStatus(`Convertendo para MP4... ${pct}%`);
      } else {
        setProgress(50, `${srcVideo.currentTime.toFixed(1)}s`);
        setStatus(`Convertendo para MP4... ${srcVideo.currentTime.toFixed(1)}s`);
      }
    };

    recorder.start(250);
    await srcVideo.play();

    await new Promise(resolve => { srcVideo.onended = resolve; });
    renderWorker.terminate();
    renderWorker = null;

    if (srcVideo.readyState >= 2) {
      ctx.drawImage(srcVideo, 0, 0, width, height);
    }

    if (recorder.state === 'recording') recorder.requestData();
    recorder.stop();
    await donePromise;

    await audioCtx.close();
    audioCtx = null;
    URL.revokeObjectURL(srcVideo.src);
    srcVideo.remove();

    convertedBlob = new Blob(chunks, { type: 'video/mp4' });
    if (!convertedBlob.size) {
      throw new Error('A conversão gerou um arquivo vazio (0 KB).');
    }

    const mp4Url = URL.createObjectURL(convertedBlob);
    preview.src = mp4Url;
    preview.style.display = 'block';
    btnSave.hidden = false;
    setProgress(100, '100%');
    setStatus(`Concluído! Arquivo MP4 gerado (${fmtSize(convertedBlob.size)}).`, 'ok');
  } catch (err) {
    if (renderWorker) renderWorker.terminate();
    if (audioCtx) audioCtx.close().catch(() => {});
    srcVideo.remove();
    setStatus('Erro na conversão: ' + err.message, 'err');
  } finally {
    btnConvert.disabled = false;
  }
};
