# Levantamento e validação com a LAES

Documento pedido nas Etapas 1 e 4 do Exame Final.

| Arquivo | Para quê |
|---|---|
| `levantamento-e-validacao.html` | Versão editável. Atualize aqui depois da reunião e da validação com a LAES. |
| `levantamento-e-validacao.pdf` | Versão gerada a partir do HTML (sem nomes e matrículas). |

## Como gerar o PDF de novo

1. Rode o site localmente (veja o [README principal](../../README.md)) e abra
   `http://localhost:8000/docs/levantamento/levantamento-e-validacao.html`.
2. `Ctrl + P` > **Salvar como PDF**, papel **A4**, com **Gráficos de plano de fundo** marcado.
3. Substitua o `levantamento-e-validacao.pdf` desta pasta e faça o commit.

## PDF para a entrega no AVA

Nomes e matrículas não vão para o repositório público. Para a entrega:

1. Preencha nomes e matrículas no HTML, só no seu computador.
2. Gere o PDF como acima e salve **fora** da pasta do projeto.
3. Desfaça a edição do HTML sem fazer commit:

   ```bash
   git restore docs/levantamento/levantamento-e-validacao.html
   ```
