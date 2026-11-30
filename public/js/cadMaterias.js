/* =========================================================
   ARQUIVO: public/js/cadMaterias.js
   Lógica de frontend do Cadastro de Matérias (Constantino News)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const campoImagem = document.getElementById('imagem');
const previewImagem = document.getElementById('previewImg');
const semImagem = document.getElementById('semImagem');
const arquivoImagem = document.getElementById('imagemArquivo');
const infoImagem = document.getElementById('infoImagem');
const ajudaFormato = {
    'foto-esquerda': 'Miniatura pequena à esquerda do título.',
    'imagem-grande': 'Imagem na largura da coluna, com legenda.',
    texto: 'Matéria sem imagem.',
    manchete: 'Destaque principal da coluna central.',
    opiniao: 'Caixa de opinião com identificação do colunista.'
};
let previewLocal = '';

function liberarPreviewLocal() {
    if (previewLocal) URL.revokeObjectURL(previewLocal);
    previewLocal = '';
}

function atualizarPreview() {
    const caminho = campoImagem.value.trim();
    if (previewImagem) {
        if (caminho) {
            previewImagem.src = caminho;
            previewImagem.classList.remove('d-none');
            semImagem.classList.add('d-none');
        } else {
            previewImagem.removeAttribute('src');
            previewImagem.classList.add('d-none');
            semImagem.textContent = 'Nenhuma imagem selecionada';
            semImagem.classList.remove('d-none');
        }
    }
    infoImagem.textContent = caminho ? `Caminho salvo: ${caminho}` : '';
}

arquivoImagem.addEventListener('change', event => {
    const arquivo = event.target.files && event.target.files.at(0);
    if (!arquivo) return;
    const ehImagem = (arquivo.type && arquivo.type.startsWith('image/')) || /\.svg$/i.test(arquivo.name);
    if (!ehImagem) {
        event.target.value = '';
        infoImagem.textContent = 'O arquivo escolhido não é uma imagem.';
        infoImagem.className = 'form-text text-danger';
        return;
    }
    liberarPreviewLocal();
    previewLocal = URL.createObjectURL(arquivo);
    campoImagem.value = `/imagens/materias/${arquivo.name}`;
    previewImagem.src = previewLocal;
    previewImagem.classList.remove('d-none');
    semImagem.classList.add('d-none');
    infoImagem.className = 'form-text text-success';
    infoImagem.textContent = `Caminho definido: ${campoImagem.value} — copie o arquivo para a pasta de imagens do site.`;
});

campoImagem.addEventListener('input', () => {
    liberarPreviewLocal();
    infoImagem.className = 'form-text';
    atualizarPreview();
});

previewImagem.addEventListener('error', () => {
    previewImagem.classList.add('d-none');
    semImagem.textContent = 'Imagem não encontrada no caminho informado.';
    semImagem.classList.remove('d-none');
});

document.getElementById('btnRemoverImagem').addEventListener('click', () => {
    liberarPreviewLocal();
    campoImagem.value = '';
    arquivoImagem.value = '';
    atualizarPreview();
});

document.getElementById('tipo').addEventListener('change', event => {
    document.getElementById('ajudaTipo').textContent = ajudaFormato[event.target.value] || '';
});

document.getElementById('tipo').dispatchEvent(new Event('change'));
