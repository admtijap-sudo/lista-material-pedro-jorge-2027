# Lista de Material do Pedro Jorge – 1º Ano 2027

App compartilhável da lista de material escolar do Pedro Jorge (1º ano, Colégio Educare, início das aulas em 18/01/2027), para a família e amigos marcarem o que já foi comprado.

- 62 itens: 28 de material do aluno + 34 de uso coletivo (a mochila ficou fora, ele já tem).
- Busca, filtros (todos / falta comprar / já temos), progresso, notas por item, adicionar item extra e copiar o que falta para o WhatsApp.
- **Sincronização entre todos:** o estado (itens marcados e notas) fica salvo no Vercel Blob através da função serverless `api/state.js`, com um blob por item para marcações simultâneas não se sobrescreverem. Quem abre o link vê as marcações dos outros (atualiza a cada poucos segundos). Nenhum token fica no código público; a função usa a variável de ambiente do Blob configurada na Vercel.
- A foto do Pedro Jorge vai embutida no `index.html` (data URI), então o app é só arquivos de texto.
- Se a API estiver indisponível, o app guarda as marcações no próprio aparelho (localStorage) como reserva.

Publicado na Vercel a partir deste repositório.
