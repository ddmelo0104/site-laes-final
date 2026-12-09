# Divisão de tarefas

Registro de quem ficou responsável por quê no site oficial da LAES, como pede o enunciado do
Exame Final. A divisão é por **páginas e funcionalidades completas** (dados, HTML, CSS,
JavaScript, testes e documentação de cada parte), para que cada integrante tenha uma parte do
site inteira sob sua responsabilidade e uma quantidade parecida de commits com a própria conta.

> Nomes e matrículas ficam fora do repositório público: eles entram só no PDF entregue no AVA.

## Como o grupo se organizou

No começo, os dois integrantes começaram o trabalho cada um por conta própria, sem uma divisão
combinada, e o resultado ficou desorganizado. Para resolver, juntamos o que cada um já tinha e o
material do trabalho (enunciado, questionário e logotipo da LAES), criamos este repositório novo
(`site-laes-final`) e usamos o Claude Code, assistente de programação com inteligência
artificial, para organizá-lo e desenvolver o site a partir das nossas instruções, com a divisão
de tarefas abaixo. Cada integrante faz os commits da sua parte com a própria conta do GitHub.

Por isso o histórico de commits do repositório começa em 09/12/2026, dia em que o material foi
reunido e enviado ao GitHub. As versões anteriores, feitas separadamente, ficaram fora do
repositório.

## Integrantes

| | GitHub | Nome |
|---|---|---|
| Integrante 1 | [@ddmelo0104](https://github.com/ddmelo0104) | Nos documentos entregues no AVA |
| Integrante 2 | [@gabrielviniciusmoraes-ctrl](https://github.com/gabrielviniciusmoraes-ctrl) | Nos documentos entregues no AVA |

## Integrante 1 · fundação, núcleo e páginas Início, Sobre, Eventos e Contato

| Tarefa | Situação |
|---|---|
| Estrutura do projeto, `.editorconfig`, `.nojekyll`, publicação no GitHub Pages | Concluída |
| Publicação no Netlify: `netlify.toml` e passo a passo no README (publicação e domínio) | Concluída: no ar em <https://laes-unicatolica-to.netlify.app> |
| Pesquisa em fontes públicas sobre a LAES e o UniCatólica ([pesquisa-fontes.md](pesquisa-fontes.md)) | Concluída |
| Design system: paleta a partir do logotipo, tipografia, temas claro e escuro, componentes visuais | Concluída |
| Núcleo JavaScript: carregamento de JSON, datas, ícones, armazenamento, realce de código | Concluída |
| Cabeçalho, menu do celular, rodapé, modo claro e escuro | Concluída |
| Paleta de comandos `Ctrl + K`, modal, avisos, abas, efeitos de rolagem | Concluída |
| Terminal interativo e comandos gerais (`help`, `ls`, `cd`, `neofetch`, `git`, `eventos`...) | Concluída |
| Fundo animado de circuitos | Concluída |
| Formulários: validação, envio por serviço gratuito e alternativa honesta sem serviço | Concluída |
| Página **Início** | Concluída |
| Página **Sobre** (missão, visão, valores, história, UniCatólica, fontes) | Concluída |
| Página **Eventos** (filtros, calendário, detalhes, inscrição, `.ics`) | Concluída |
| Página **Contato** | Concluída |
| Páginas provisórias para as seções do Integrante 2 (links do menu funcionando) | Concluída |
| Testes gerais (Console, 320 a 1440 px, temas, teclado) | Concluída |
| README (rodar, atualizar o conteúdo, formulários, publicação e domínio) e CONTRIBUTING | Concluída |
| Documento "Levantamento e validação com a LAES" (estrutura, respostas preliminares, requisitos) | Concluída |
| Respostas do questionário nas páginas Início, Sobre, Eventos e Contato (textos oficiais, eventos realizados, e-mail da Liga) | Concluída |
| Respostas do questionário no levantamento (seções 1 a 5, versão 4 do PDF) | Concluída |
| Revisão final: testes de todas as páginas no Netlify, endereço do Netlify no `sitemap.xml` e no `robots.txt` | Concluída |

## Integrante 2 · páginas de conteúdo, 404, SEO e validação

| Tarefa | Situação |
|---|---|
| Página **Projetos**: `data/projetos.json`, cartões, busca e filtro por situação | Concluída |
| Página **Diretoria e membros**: `data/diretoria.json`, cargos, aviso de autorização | Concluída (nomes e cargos do questionário publicados) |
| Página **Processo seletivo**: `data/processo-seletivo.json`, etapas e formulário de interesse | Concluída |
| Página **Parceiros e apoiadores**: `data/parceiros.json` com os parceiros verificados | Concluída |
| Página **Notícias**: `data/noticias.json`, lista com busca e leitura | Concluída |
| Página **Perguntas frequentes**: `data/faq.json`, perguntas com busca | Concluída |
| Comandos do terminal e itens da busca `Ctrl + K` para as páginas acima | Concluída |
| Página **404** personalizada (funcionando no Netlify e no GitHub Pages) | Concluída |
| `sitemap.xml` e `robots.txt` | Concluída |
| Revisão de acessibilidade e testes das páginas acima | Concluída |
| README: tabela dos novos arquivos JSON e como editá-los | Concluída |
| Levantamento: situação dos requisitos e roteiro da Etapa 4 | Concluída |
| Levantamento: registro da validação com a LAES (Etapa 4) | Concluída (retorno da diretoria registrado em 09/12/2026) |
| Respostas do questionário nas páginas Diretoria, Projetos, Processo seletivo, Parceiros, Notícias e Perguntas frequentes | Concluída |

## Em conjunto

| Tarefa | Situação |
|---|---|
| Aplicação do questionário com a LAES (Etapa 1) | Concluída: respondido pela presidência da Liga em 09/12/2026 |
| Mostrar o site publicado à diretoria e registrar o retorno (Etapa 4) | Concluída: o Integrante 1 apresentou o site ao Secretário Geral da LAES em 09/12/2026; retorno na seção 7 do levantamento |
| Ajustes pedidos pela LAES | Nenhum ajuste pedido na apresentação de 09/12/2026 |
| Relatório individual (cada integrante escreve o seu) | Cada integrante entrega o seu no AVA, fora do repositório |

## Commits previstos

O plano é que os dois integrantes terminem com quantidades parecidas de commits, cada um com a
própria conta. A contagem exata está nos links:

| Integrante | Commits | Onde ver |
|---|---|---|
| Integrante 1 | cerca de 40 | [commits de @ddmelo0104](https://github.com/ddmelo0104/site-laes-final/commits/main?author=ddmelo0104) |
| Integrante 2 | cerca de 40 | [commits de @gabrielviniciusmoraes-ctrl](https://github.com/ddmelo0104/site-laes-final/commits/main?author=gabrielviniciusmoraes-ctrl) |
