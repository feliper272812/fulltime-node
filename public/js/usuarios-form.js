/* =========================================================
   ARQUIVO: public/js/usuarios-form.js
   Lógica de frontend do Formulário de Usuários (Preview, Foto e Webcam)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const formUsuario = document.getElementById('formUsuario');
const inputImagem = document.getElementById('imagemUsuario');
const containerAvatar = document.getElementById('avatarDisplayContainer');
const inputUsuario = document.getElementById('usuario');
const inputDepartamento = document.getElementById('departamento');
const labelArquivo = document.getElementById('labelNomeArquivo');
const modalCamera = new bootstrap.Modal(document.getElementById('modalCamera'));
let fluxoVideoWebcam = null;
let formularioAlterado = false;

function sincronizarPreview() {
    const nome = inputUsuario.value.trim();
    const partes = nome.split(/\s+/).filter(Boolean);
    const primeiraParte = partes.at(0) || '?';
    const ultimaParte = partes.at(-1) || '?';
    const iniciais = partes.length > 1
        ? primeiraParte.charAt(0) + ultimaParte.charAt(0)
        : primeiraParte.charAt(0);

    document.getElementById('avatarLabel').textContent = nome || 'Novo Usuário';
    document.getElementById('avatarSubLabel').textContent = inputDepartamento.value.trim() || 'Departamento não informado';
    document.getElementById('avatarInitials').textContent = iniciais.toUpperCase();
}

function exibirImagem(dataUrl) {
    inputImagem.value = dataUrl || '';
    const imagemAtual = document.getElementById('avatarImage');
    if (imagemAtual) imagemAtual.remove();
    document.getElementById('placeholderCircle').style.display = dataUrl ? 'none' : 'flex';
    if (dataUrl) {
        const imagem = document.createElement('img');
        imagem.id = 'avatarImage';
        imagem.alt = 'Foto do usuário';
        imagem.src = dataUrl;
        containerAvatar.appendChild(imagem);
    }
}

document.getElementById('inputArquivoFoto').addEventListener('change', event => {
    const arquivo = event.target.files.at(0);
    if (!arquivo) return;
    if (!/^image\/(png|jpe?g|gif|webp|bmp)$/i.test(arquivo.type)) {
        alert('Selecione uma imagem PNG, JPEG, GIF, WebP ou BMP.');
        event.target.value = '';
        return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
        exibirImagem(leitor.result);
        labelArquivo.textContent = arquivo.name;
        formularioAlterado = true;
    };
    leitor.onerror = () => alert('Não foi possível ler a imagem selecionada.');
    leitor.readAsDataURL(arquivo);
});

document.getElementById('btnRemoverFoto').addEventListener('click', () => {
    exibirImagem('');
    document.getElementById('inputArquivoFoto').value = '';
    labelArquivo.textContent = 'Nenhuma foto selecionada';
    formularioAlterado = true;
});

document.getElementById('btnAbrirCamera').addEventListener('click', async () => {
    modalCamera.show();
    try {
        fluxoVideoWebcam = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
        document.getElementById('camera-stream').srcObject = fluxoVideoWebcam;
    } catch (erro) {
        modalCamera.hide();
        alert('Não foi possível acessar a câmera do dispositivo: ' + erro.message);
    }
});

document.getElementById('modalCamera').addEventListener('hidden.bs.modal', () => {
    if (fluxoVideoWebcam) {
        fluxoVideoWebcam.getTracks().forEach(track => track.stop());
        fluxoVideoWebcam = null;
    }
});

document.getElementById('btnCapturarFoto').addEventListener('click', () => {
    const video = document.getElementById('camera-stream');
    if (!video.videoWidth) return;
    const canvas = document.getElementById('snapshot-canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const contexto = canvas.getContext('2d');
    contexto.translate(canvas.width, 0);
    contexto.scale(-1, 1);
    contexto.drawImage(video, 0, 0, canvas.width, canvas.height);
    exibirImagem(canvas.toDataURL('image/jpeg', 0.85));
    labelArquivo.textContent = 'Captura_Webcam.jpg';
    formularioAlterado = true;
    modalCamera.hide();
});

[inputUsuario, inputDepartamento].forEach(campo => campo.addEventListener('input', () => {
    formularioAlterado = true;
    sincronizarPreview();
}));

formUsuario.addEventListener('input', () => { formularioAlterado = true; });

formUsuario.addEventListener('submit', event => {
    if (!formUsuario.reportValidity()) {
        event.preventDefault();
    } else {
        formularioAlterado = false;
    }
});

window.addEventListener('beforeunload', event => {
    if (formularioAlterado) {
        event.preventDefault();
        event.returnValue = '';
    }
});

sincronizarPreview();
if (inputImagem.value) document.getElementById('placeholderCircle').style.display = 'none';
