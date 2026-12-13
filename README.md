# Lista de Material do Pedro Jorge – 1º Ano 2027

App compartilhável da lista de material escolar do Pedro Jorge (1º ano, Colégio Educare, início das aulas em 20/01/2027), para a família e amigos marcarem o que já foi comprado.

- 62 itens: 28 de material do aluno + 34 de uso coletivo (a mochila ficou fora, ele já tem).
- Busca, filtros (falta comprar / já temos), progresso com mensagem de motivação, notas por item, registro de quem marcou (Meire, Kamila, Renato ou outro nome) e copiar o que falta para o WhatsApp.
- **Sincronização entre todos:** o estado (itens marcados e notas) fica salvo no Vercel Blob através da função serverless `api/state.js`, com um blob por item para marcações simultâneas não se sobrescreverem. Quem abre o link vê as marcações dos outros (atualiza a cada poucos segundos). Nenhum token fica no código público; a função usa a variável de ambiente do Blob configurada na Vercel.
- O desenho do Pedro Jorge (banner) vai embutido no `index.html` (data URI).
- Se a API estiver indisponível, o app guarda as marcações no próprio aparelho (localStorage) como reserva.

Publicado na Vercel (deploy direto dos arquivos; o projeto ainda não está ligado ao repositório para deploy automático).

## App instalável (PWA)

O site é um PWA: dá para instalar na tela inicial do celular e abrir como app, sem barra do navegador.

- **Android (Chrome):** abra o link, toque no menu ⋮ e em **Instalar app** (ou no botão "Instalar app" que aparece no topo do site quando o navegador oferece).
- **iPhone (Safari):** abra o link, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.

Arquivos: `manifest.webmanifest` (nome "Lista do Pedro Jorge", tema azul, `display: standalone`) e `sw.js` (service worker que cacheia só o app shell — página, manifest e ícones; o estado em `/api/state` nunca é cacheado, as marcações vêm sempre da rede).

> **Ícones PNG:** `icon-192.png`, `icon-512.webp`, `icon-maskable-512.webp`, `apple-touch-icon.png` e `favicon.png` (recorte do rosto do desenho do Pedro Jorge) são arquivos binários e **não estão neste repositório** — o push usado aqui só aceita arquivos de texto. Eles existem no deploy da Vercel. Se o projeto for republicado só a partir do repositório, os ícones precisam ser recolocados no deploy para a instalação continuar funcionando.
