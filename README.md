# LAES · site oficial

Site oficial da **LAES, Liga Acadêmica de Engenharia de Software** do UniCatólica (Centro
Universitário Católica do Tocantins), em Palmas-TO. É o endereço onde calouros, alunos,
professores, empresas e a comunidade conhecem a Liga, acompanham os eventos e descobrem como
participar.

- **Site publicado:** <https://laes-unicatolica-to.netlify.app> (Netlify). Cópia no GitHub
  Pages: <https://ddmelo0104.github.io/site-laes-final/>. Como a publicação funciona:
  [Publicação no Netlify](#publicação-no-netlify).
- **Repositório:** <https://github.com/ddmelo0104/site-laes-final>
- **Instagram da Liga:** [@laes.eng](https://www.instagram.com/laes.eng/)

Projeto do Exame Final da disciplina Soluções para Internet. O site é feito com HTML, CSS e
JavaScript puros, sem framework e sem etapa de build: o que está no repositório é exatamente o
que vai para o ar.

## Sumário

1. [O que o site tem](#o-que-o-site-tem)
2. [Como rodar no computador](#como-rodar-no-computador)
3. [Como a LAES atualiza o conteúdo](#como-a-laes-atualiza-o-conteúdo)
4. [Formulários que enviam de verdade](#formulários-que-enviam-de-verdade)
5. [Publicação no Netlify](#publicação-no-netlify)
6. [Como ligar o domínio da LAES](#como-ligar-o-domínio-da-laes)
7. [Estrutura do projeto](#estrutura-do-projeto)
8. [Qualidade, acessibilidade e privacidade](#qualidade-acessibilidade-e-privacidade)
9. [Equipe e documentos](#equipe-e-documentos)
10. [Créditos](#créditos)

## O que o site tem

O visual segue a identidade da LAES (o índigo do logotipo, `#211753`) e conversa com quem
programa: o site parece, em vários pontos, um editor de código.

| Página | O que mostra |
|---|---|
| **Início** (`index.html`) | Terminal interativo com comandos (`help`, `neofetch`, `eventos`, `git log`, `cd contato`...), o "`laes.config.js`" que pode ser executado, as quatro frentes da Liga, a agenda resumida e o UniCatólica. |
| **Sobre** (`sobre.html`) | O que é a Liga, missão, visão e valores em abas, história em formato `git log` e as informações do UniCatólica e do curso, com fontes. |
| **Eventos** (`eventos.html`) | Agenda com busca, filtros por tipo e situação, visão em lista ou calendário, detalhes de cada evento, inscrição e arquivo `.ics` para adicionar à agenda do celular. |
| **Contato** (`contato.html`) | Formulário com validação e uma prévia "ao vivo" da requisição HTTP que será enviada, além dos canais oficiais e dos endereços das unidades. |
| **Projetos** (`projetos.html`) | Os projetos da Liga como repositórios do GitHub: busca, filtro por situação, barra de linguagens e um "README" de cada projeto. Termina com o convite para mandar uma ideia e os comandos para rodar o site no computador. |
| **Diretoria** (`diretoria.html`) | Diretoria e membros no formato de um arquivo `CODEOWNERS`. Só aparece quem autorizou; sem autorização, a página explica como a Liga publica a equipe. |
| **Processo seletivo** (`processo-seletivo.html`) | Como entrar na Liga: situação (aberto, em breve, encerrado), etapas como um pipeline de CI, requisitos e o formulário "Quero ser avisado quando abrir". |
| **Parceiros** (`parceiros.html`) | Quem já apoiou a Liga, em cartões ou como as `dependencies` de um `package.json`, com os eventos feitos juntos e as fontes de cada informação. |
| **Notícias** (`noticias.html`) | As notícias em formato de `CHANGELOG`, agrupadas por ano, com busca, filtro por categoria, ordem e link direto para cada notícia. |
| **Perguntas frequentes** (`faq.html`) | Uma página de manual, `LAES(1)`: perguntas por seção, que abrem e fecham, com busca e link direto para cada pergunta. |
| **Página 404** (`404.html`) | Aparece quando o endereço não existe: sugere a página mais parecida com o que foi digitado, lista todas as páginas e traz o terminal. |

O terminal do Início também conhece as páginas novas: `projetos`, `diretoria`, `seletivo`,
`parceiros` (ou `deps`), `noticias` (ou `changelog`) e `man` (ou `faq`, por exemplo `man evento`).
Digite `help` para ver a lista completa.

Em todas as páginas:

- **Paleta de comandos:** `Ctrl + K` (ou `⌘ + K` no Mac) abre uma busca por páginas, seções e
  eventos, como em um editor de código. A tecla `/` foca a busca da página, quando existe.
- **Modo claro e escuro:** segue o sistema na primeira visita e lembra a escolha depois.
- **Celular primeiro:** testado de 320 px a telas largas, com menu próprio para celular.
- **Conteúdo atualizável:** tudo o que muda (eventos, textos da Liga, contatos) fica em arquivos
  JSON na pasta `data/`, carregados com `fetch`.

Informação que a Liga ainda não confirmou aparece com o selo **`a confirmar pela LAES`**. Nada
foi inventado: os textos oficiais vieram do questionário respondido pela diretoria da LAES
([docs/levantamento/](docs/levantamento)) e os fatos públicos estão em
[docs/pesquisa-fontes.md](docs/pesquisa-fontes.md), cada um com a sua fonte.

## Como rodar no computador

O site carrega os arquivos JSON com `fetch`, e o navegador bloqueia isso quando a página é aberta
direto do disco (endereço começando com `file://`). Por isso é preciso um servidor local
qualquer. Escolha **uma** das opções:

**Opção 1: VS Code com a extensão Live Server**

1. Abra a pasta do projeto no VS Code.
2. Instale a extensão **Live Server** (Ritwick Dey).
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.

**Opção 2: Python (já vem no Linux e no macOS)**

```bash
python3 -m http.server 8000
```

Depois abra <http://localhost:8000> no navegador. No Windows, use `py -m http.server 8000`.

**Opção 3: Node.js**

```bash
npx serve .
```

Para baixar o projeto pela primeira vez:

```bash
git clone https://github.com/ddmelo0104/site-laes-final.git
```

Não há dependências para instalar nem comando de build.

## Como a LAES atualiza o conteúdo

Todo o conteúdo que muda fica na pasta [`data/`](data). As páginas leem esses arquivos quando
abrem; não é preciso mexer em HTML, CSS ou JavaScript.

Segundo a LAES, quem atualiza o site é a **Diretoria de Marketing**, uma vez por mês ou sempre
que houver novos eventos e editais.

| Arquivo | O que controla | Onde aparece |
|---|---|---|
| [`data/site.json`](data/site.json) | Nome e sigla da Liga, propósito, instituição, unidades, redes sociais, e-mail e configuração dos formulários | Cabeçalho, rodapé, Início, Contato e terminal |
| [`data/eventos.json`](data/eventos.json) | Eventos realizados e previstos, tipos de evento, inscrições | Eventos, agenda do Início, busca `Ctrl + K` e comando `eventos` do terminal |
| [`data/sobre.json`](data/sobre.json) | O que é a Liga, missão, visão, valores, frentes de atuação, história, UniCatólica e fontes | Sobre, Início e terminal |
| [`data/projetos.json`](data/projetos.json) | Projetos, situações e tecnologias (com a cor de cada uma) | Projetos, busca `Ctrl + K` e comando `projetos` |
| [`data/diretoria.json`](data/diretoria.json) | Diretoria e membros, com a autorização de cada pessoa | Diretoria, busca e comando `diretoria` |
| [`data/processo-seletivo.json`](data/processo-seletivo.json) | Situação, período, público, vagas, requisitos, etapas e link de inscrição | Processo seletivo e comando `seletivo` |
| [`data/parceiros.json`](data/parceiros.json) | Parceiros, tipo de parceria, eventos feitos juntos e fontes | Parceiros, busca e comando `parceiros` |
| [`data/noticias.json`](data/noticias.json) | Notícias e categorias | Notícias, busca e comando `noticias` |
| [`data/faq.json`](data/faq.json) | Perguntas frequentes e seções | Perguntas frequentes, busca e comando `man` |

Cada um desses arquivos tem, no começo, uma chave `_leiaMe` explicando os campos e, no final, um
modelo (`_exemploDeNoticia`, `_exemploDeMembro`...) para copiar.

### Editando pelo próprio site do GitHub (sem instalar nada)

1. Entre no repositório no GitHub com uma conta que tenha permissão de escrita.
2. Abra a pasta `data/` e clique no arquivo (por exemplo, `eventos.json`).
3. Clique no ícone de lápis (**Edit this file**).
4. Faça a alteração seguindo os exemplos abaixo.
5. Clique em **Commit changes...**, escreva uma mensagem curta (por exemplo,
   `conteúdo: adiciona workshop de março`) e confirme.
6. Em cerca de 1 minuto o Netlify publica a nova versão (o GitHub Pages também atualiza a cópia).
   Recarregue o site com `Ctrl + F5`.

Se preferir editar no computador, use o VS Code (ele avisa quando o JSON tem erro), rode o site
localmente para conferir e depois faça o commit e o push.

### Regras para não quebrar o site

- **JSON é exigente:** textos entre aspas duplas, vírgula entre os itens e **nenhuma vírgula
  depois do último item** de uma lista ou objeto. Na dúvida, cole o arquivo em
  <https://jsonlint.com> antes de salvar.
- **Datas** sempre no formato `AAAA-MM-DD` (ex.: `2027-03-20`) e **horas** em `HH:MM` (ex.: `19:00`).
- **Ainda não sabe um valor?** Escreva exatamente `[conteúdo a confirmar pela LAES]`. O site troca
  esse texto por um selo amarelo de "a confirmar".
- Chaves que começam com `_` (como `_leiaMe`) são comentários: o site ignora.
- Nomes e fotos de pessoas só entram com autorização delas. Não publique telefone pessoal,
  matrícula ou outros dados pessoais.

### Adicionar um evento

Em `data/eventos.json`, copie um dos objetos da lista `eventos`, cole como novo item e ajuste os
campos. Exemplo de evento futuro com inscrição pelo próprio site:

```json
{
  "id": "workshop-git-2027",
  "titulo": "Workshop de Git e GitHub",
  "tipo": "workshop",
  "dataInicio": "2027-03-20",
  "dataFim": "",
  "horaInicio": "08:30",
  "horaFim": "12:00",
  "horario": "8h30 às 12h",
  "local": "UniCatólica, Unidade I, Palmas-TO",
  "resumo": "Uma frase que aparece no cartão do evento.",
  "descricao": "Texto completo que aparece em Detalhes.",
  "papel": "Organização",
  "tags": ["git", "github"],
  "inscricao": { "status": "aberta", "url": "", "rotulo": "Inscrever-se" }
}
```

| Campo | Como preencher |
|---|---|
| `id` | Identificador único, sem espaços nem acentos (vira o link `eventos.html#workshop-git-2027`). |
| `tipo` | Uma das chaves de `tipos`: `workshop`, `palestra`, `hackathon`, `minicurso`, `encontro`, `visita-tecnica`, `evento` (genérico) ou `a-definir`. Para criar um tipo novo, acrescente em `tipos`. |
| `dataInicio` / `dataFim` | `AAAA-MM-DD`. Evento de um dia: deixe `dataFim` vazio. Sem data ainda: deixe os dois vazios. |
| `horaInicio` / `horaFim` | Opcionais (`HH:MM`). Quando existem, o arquivo `.ics` sai com o horário certo. |
| `horario` | Texto livre mostrado no cartão (ex.: `Noites de 11 a 13/11, 19h às 22h`). |
| `inscricao.status` | `aberta` (mostra o botão), `em-breve`, `encerrada` ou `nao-se-aplica`. |
| `inscricao.url` | Vazio: a inscrição é feita pelo formulário do site. Com link (Google Forms, Sympla...): o botão abre esse link. |
| `destaque` | `true` destaca o cartão. |
| `provisorio` | `true` marca o evento como "a confirmar pela LAES". |
| `realizado` | `true` para um evento que já aconteceu mas ainda está sem data: ele vai para **Realizados** com "data a confirmar". |
| `programacao`, `links`, `fonte`, `parceiros` | Opcionais. Veja o HackaRun 2026 no próprio arquivo como modelo. |

O site separa sozinho **Em breve** e **Realizados** comparando as datas com o dia de hoje, então
não é preciso mover eventos de lugar depois que eles acontecem. Evento sem data fica em
**Em breve** como "data a definir", a não ser que tenha `"realizado": true`. Atualize também
`atualizadoEm` com a data da edição.

### Publicar um contato oficial

O e-mail (`liga.engsoft@gmail.com`) e o Instagram (`@laes.eng`) oficiais já estão em
`data/site.json`, dentro de `redes`. Para incluir outra rede, acrescente um item com o endereço
completo do perfil em `url` (ícones disponíveis: `instagram`, `mail`, `linkedin` e `github`):

```json
{ "rede": "LinkedIn", "usuario": "LAES", "url": "https://www.linkedin.com/company/NOME-DA-PAGINA/", "icone": "linkedin" }
```

Links `mailto:` abrem o aplicativo de e-mail da pessoa; os demais abrem em uma nova aba.

### Textos da Liga (missão, visão, valores, história)

Em `data/sobre.json` estão os textos oficiais que a diretoria da LAES enviou no questionário
de 09/12/2026:

- `oQueE`: os parágrafos de apresentação (Sobre e Início).
- `missao.texto` e `visao.texto`: uma frase cada.
- `valores.itens`: cada valor no formato `{ "nome": "trabalhoEmEquipe", "titulo": "Trabalho em equipe" }`.
  O `nome` aparece como código (`trabalhoEmEquipe: true`); `"descricao"` é opcional e, quando
  existe, aparece embaixo do título.
- `historia` é a linha do tempo exibida como `git log`. Cada item tem `data` (`AAAA-MM-DD`),
  `titulo` e `descricao`; opcionalmente `dataFim`, `ref` (rótulo curto, como `init`), `fonte`
  (código de uma fonte, como `F3`) e `link` (ex.: `eventos.html#hackarun-2026`).
- `fontes` lista as referências (F1 a F7). Uma fonte sem `url` (como a F7, o questionário
  respondido pela diretoria) aparece só com o nome.

Em `data/site.json` ficam a data de fundação (`fundacao`), o tutor da Liga (`orientacao`) e a
coordenação do curso (`coordenacaoCurso`), mostrados na ficha da página Sobre.

### Publicar uma notícia

Em `data/noticias.json`, copie `_exemploDeNoticia` para dentro da lista `noticias` (a ordem não
importa: o site organiza pela data) e preencha:

```json
{
  "id": "workshop-git-2027",
  "data": "2027-03-20",
  "titulo": "Workshop de Git e GitHub reúne calouros",
  "resumo": "Uma ou duas frases que aparecem na lista.",
  "corpo": ["Primeiro parágrafo.", "Segundo parágrafo."],
  "citacao": "",
  "categorias": ["workshop"],
  "evento": "workshop-git-2027",
  "projeto": "",
  "fonte": { "rotulo": "Instagram da LAES", "url": "https://www.instagram.com/laes.eng/" }
}
```

- `id` vira o link `noticias.html#workshop-git-2027`: só letras minúsculas, números e hífen.
- `categorias`: chaves de `categorias` (`evento`, `workshop`, `hackathon`, `parceria`, `site`).
- `evento` (id de `eventos.json`) mostra o botão **Ver na agenda**; `projeto` (id de
  `projetos.json`) mostra **Ver o projeto**. Os dois são opcionais.
- Escreva com palavras próprias. `citacao` é opcional e serve para no máximo uma frase curta da
  fonte.

### Incluir uma pergunta frequente

Em `data/faq.json`, copie `_exemploDePergunta` para dentro de `perguntas`. A ordem da lista é a
ordem em que as perguntas aparecem dentro da seção.

```json
{
  "id": "tem-certificado",
  "secao": "eventos",
  "pergunta": "Os eventos dão certificado?",
  "resposta": ["[conteúdo a confirmar pela LAES]"],
  "links": [{ "rotulo": "Ver a agenda", "href": "eventos.html" }]
}
```

`secao` é uma das chaves de `secoes` (`sobre`, `eventos`, `participar`, `contato`, `site`). A
resposta é uma lista de parágrafos, sem HTML. Em `links`, `href` aceita uma página do site
(`eventos.html`, `contato.html?assunto=parceria`), um endereço completo começando com `https://`
ou o e-mail oficial da Liga (`mailto:liga.engsoft@gmail.com`), que abre o aplicativo de e-mail.

### Abrir o processo seletivo

Em `data/processo-seletivo.json`, preencha o período e as etapas. Com `periodo.inicio` e
`periodo.fim` preenchidos, o site calcula sozinho se está **em breve**, **aberto** ou
**encerrado**, e marca cada etapa como concluída, atual ou próxima pela data:

```json
"periodo": { "inicio": "2027-02-10", "fim": "2027-02-24" },
"etapas": [
  { "titulo": "Inscrições", "descricao": "Formulário on-line.", "data": "2027-02-10", "dataFim": "2027-02-24" },
  { "titulo": "Resultado", "descricao": "Divulgado no Instagram da Liga.", "data": "2027-03-03", "dataFim": "" }
],
"inscricao": { "url": "https://forms.gle/...", "rotulo": "Inscrever-se" }
```

Enquanto não houver datas, deixe `situacao` como `a-confirmar`. Nesse meio-tempo, quem visita a
página pode deixar o e-mail no formulário "Quero ser avisado quando abrir", que envia pelo mesmo
serviço do Contato.

O campo `edital` aparece em destaque logo abaixo do título da página. `texto` explica como o
processo é regido; quando o edital for publicado, coloque em `url` o endereço `https://` dele (o
PDF ou a página do edital) para aparecer o botão com o `rotulo`. Enquanto faltarem período, vagas
ou etapas, o site avisa que eles saem no próximo edital. `fonte` diz de onde veio a informação.

```json
"edital": { "texto": "O processo seletivo é regido por edital próprio...", "url": "", "rotulo": "Ler o edital" }
```

### Publicar a diretoria

Em `data/diretoria.json`, copie `_exemploDeMembro` para dentro de `membros`. **Só aparece quem
tiver `"autorizado": true`**, com a autorização da própria pessoa (de preferência por escrito). A
foto só aparece com `"fotoAutorizada": true`; sem ela, o site mostra as iniciais.

```json
{
  "nome": "Nome da pessoa",
  "cargo": "Presidente",
  "area": "Coordenação geral",
  "autorizado": true,
  "foto": "assets/img/membros/nome-da-pessoa.jpg",
  "fotoAutorizada": true,
  "linkedin": "https://www.linkedin.com/in/...",
  "github": ""
}
```

Crie a pasta `assets/img/membros/` e coloque a foto lá, quadrada e com até 200 KB. O tutor da Liga
entra na lista como membro, com o cargo `Tutor`; a orientação docente também fica em
`data/site.json`, no campo `orientacao`. `fonte`, no topo do arquivo, diz de onde vieram os nomes.
Com um endereço em `github`, o arquivo `CODEOWNERS` mostra o `@usuario`; sem ele, mostra o nome.

### Incluir um parceiro ou um projeto

- **Parceiro:** em `data/parceiros.json`, copie `_exemploDeParceiro` para dentro de `parceiros`.
  `tipo` é `instituicao`, `comunidade` ou `empresa`; `sigla` (até quatro letras; vazia, o site usa
  as iniciais do nome) aparece no lugar do logotipo, que não é usado sem autorização; `eventos` lista ids de `eventos.json`;
  `site` aceita só endereços `https://`. Em `fontes`, cada item tem `rotulo` e `url` (`https://`);
  uma fonte sem link, como o questionário respondido pela LAES, deixa `url` vazio e aparece só como texto.
- **Projeto:** em `data/projetos.json`, copie um dos objetos de `projetos`. `situacao` é
  `em-andamento`, `concluido` ou `planejado`; `tecnologias` usa as chaves da lista `tecnologias`
  (para uma nova, acrescente lá um rótulo e uma cor `#RRGGBB`); `descricao` é uma lista de
  parágrafos. `evento` (opcional) é o id de um evento de `eventos.json` e mostra o botão
  **Ver na agenda**; `fonte` diz de onde veio a informação. Em `situacoes`, `rotuloPlural` é usado
  no resumo do topo (por exemplo, "5 concluídos").

## Formulários que enviam de verdade

Os formulários (Contato, inscrição em eventos e o "Quero ser avisado" do Processo seletivo) enviam
os dados para um serviço gratuito de formulários, que repassa tudo para o e-mail da Liga. A
configuração fica em `data/site.json`:

```json
"formulario": {
  "endpoint": "",
  "campoAssunto": "_subject",
  "camposExtras": {},
  "emailDestino": ""
}
```

Enquanto `endpoint` estiver vazio, o site **não finge que enviou**: ele explica que o envio
automático ainda não foi ativado e oferece copiar a mensagem, mandar por e-mail (se
`emailDestino` estiver preenchido) ou falar com a Liga pelo Instagram.

Escolha **um** dos serviços abaixo:

**Formspree** (<https://formspree.io>, plano gratuito)

1. Crie uma conta com o e-mail da Liga e clique em **New form**.
2. Copie o endereço do formulário, no formato `https://formspree.io/f/abcdwxyz`.
3. Em `site.json`: `"endpoint": "https://formspree.io/f/abcdwxyz"` e `"campoAssunto": "_subject"`.

**FormSubmit** (<https://formsubmit.co>, sem cadastro)

1. Use `"endpoint": "https://formsubmit.co/ajax/contato@laes.com.br"` (com o e-mail da Liga) e
   `"campoAssunto": "_subject"`.
2. Envie uma mensagem de teste pelo site: o FormSubmit manda um e-mail de ativação. Depois de
   ativar, ele oferece um código para usar no lugar do e-mail no endereço (assim o e-mail não fica
   visível no código).
3. Opcional: `"camposExtras": { "_template": "table" }` deixa o e-mail recebido em formato de tabela.

**Web3Forms** (<https://web3forms.com>, plano gratuito)

1. Gere uma *access key* com o e-mail da Liga.
2. Em `site.json`: `"endpoint": "https://api.web3forms.com/submit"`, `"campoAssunto": "subject"` e
   `"camposExtras": { "access_key": "SUA-CHAVE", "from_name": "Site da LAES" }`. Essa chave foi
   feita para ficar no código do site; ela só permite enviar mensagens para o e-mail cadastrado.

Depois de configurar, envie uma mensagem de teste pela página de Contato e confira a caixa de
entrada (e o spam). O site já tem proteção simples contra robôs (campo escondido `_gotcha`).

## Publicação no Netlify

O site oficial é publicado pelo [Netlify](https://www.netlify.com), ligado a este repositório do
GitHub: **cada push na branch `main` vira uma nova versão no ar em cerca de 1 minuto**, sem
nenhum passo manual. O arquivo [`netlify.toml`](netlify.toml) diz ao Netlify que não há build e
que a pasta publicada é a raiz do repositório.

**Primeira publicação (feita uma única vez)**

1. Entre em <https://app.netlify.com> com a conta do GitHub dona do repositório.
2. Clique em **Add new project > Import an existing project** e escolha **GitHub**. Autorize o
   Netlify e selecione o repositório `site-laes-final` (se ele não aparecer, use o link para
   configurar o acesso do Netlify no GitHub e libere esse repositório).
3. Em **Project name**, use `laes-unicatolica-to`: o endereço fica
   `https://laes-unicatolica-to.netlify.app`.
4. Confira: **Branch to deploy** `main`, **Build command** vazio e **Publish directory** `.`
   (o `netlify.toml` já preenche esses valores).
5. Clique em **Deploy**. Em cerca de 1 minuto o site está no ar.
6. Confira se o site está aberto ao público: em **Project configuration > General > Visitor
   access**, a **Project visibility** precisa estar em **Public**. Contas novas do Netlify criam
   projetos privados, e aí quem abre o endereço cai numa tela de login do Netlify. Teste o
   endereço numa aba anônima.

**No dia a dia**

- Editou um JSON pelo GitHub ou fez push? O Netlify publica sozinho. O andamento aparece em
  **Deploys**.
- Algo deu errado depois de uma alteração? Em **Deploys**, abra uma publicação anterior e clique
  em **Publish deploy** para voltar a ela enquanto o erro é corrigido.
- Para passar a administração para a LAES, convide o e-mail da Liga como membro da equipe
  (*team*) no Netlify.

O Netlify mostra a página [`404.html`](404.html) sempre que alguém abre um endereço que não
existe, mesmo dentro de pastas (`/eventos/2027`). Por isso essa página descobre sozinha onde fica
a raiz do site antes de carregar estilos e scripts. No computador, com
`python3 -m http.server`, abra `http://localhost:8000/404.html` para vê-la.

### Cópia no GitHub Pages

O mesmo código também está publicado pelo GitHub Pages, em
<https://ddmelo0104.github.io/site-laes-final/>, como cópia de segurança: em **Settings > Pages**
do repositório, a fonte é **Deploy from a branch**, branch `main`, pasta `/ (root)`. O arquivo
vazio `.nojekyll` avisa o GitHub para publicar os arquivos como estão. Como todos os caminhos do
site são relativos (nada de `localhost` ou `/` no início), o mesmo código funciona no Netlify, no
GitHub Pages, no computador e no domínio da LAES.

## Como ligar o domínio da LAES

Quando a Liga registrar o domínio (o exemplo abaixo usa `laes.com.br`, registrado no
[Registro.br](https://registro.br)), siga os passos na ordem. Troque `laes-unicatolica-to` pelo
nome do projeto no Netlify, se for outro.

**1. Adicione o domínio no Netlify**

1. No projeto, abra **Domain management** (menu da esquerda) e clique em **Add a domain >
   Add a domain you already own**.
2. Digite `laes.com.br` e confirme. Quando o Netlify oferecer, inclua também `www.laes.com.br`.
   O Netlify recomenda usar o `www` como domínio principal.
3. O domínio aparece como aguardando o DNS externo. Deixe essa página aberta e vá para o passo 2.

**2. Configure o DNS no Registro.br**

No painel do Registro.br, abra o domínio, vá em **DNS > Editar zona** (é preciso usar os
servidores DNS do próprio Registro.br) e crie as entradas:

| Tipo | Nome | Valor |
|---|---|---|
| A | *(vazio, o próprio `laes.com.br`)* | `75.2.60.5` |
| CNAME | `www` | `laes-unicatolica-to.netlify.app` |

Apague registros **A** ou **AAAA** antigos do `laes.com.br` (de outra hospedagem), para não
haver conflito. Registros de e-mail (MX) não mudam.

Se o domínio for registrado em outro lugar (Hostinger, GoDaddy, Cloudflare...), as entradas são
as mesmas. Se o painel aceitar registros **ALIAS**, **ANAME** ou "CNAME flattening" no domínio
principal, o Netlify prefere esse tipo apontando para `apex-loadbalancer.netlify.com`, no lugar
do registro A.

**Alternativa: deixar o DNS com o próprio Netlify.** No painel do Netlify, em **Domains**, escolha
o domínio e anote os quatro servidores do quadro **Name servers**. No Registro.br, em
**Alterar servidores DNS**, troque pelos quatro do Netlify. Antes disso, copie para o Netlify os
registros que já existem (como os de e-mail). A troca pode levar até um dia.

**3. Espere a propagação e confira o HTTPS**

1. A mudança de DNS pode levar de alguns minutos até 24 horas. Para conferir, no terminal:

   ```bash
   dig laes.com.br +noall +answer
   ```

   A resposta deve mostrar `75.2.60.5`. Para o `www`:

   ```bash
   dig www.laes.com.br +noall +answer
   ```

   A resposta deve mostrar o CNAME para `laes-unicatolica-to.netlify.app`.
2. O Netlify emite sozinho o certificado gratuito (Let's Encrypt) quando o DNS estiver certo e
   renova automaticamente. A situação aparece em **Domain management > HTTPS**.
3. Abra `https://laes.com.br` e `https://www.laes.com.br` para conferir.

**4. Atualize o sitemap e o robots.txt**

As páginas não precisam mudar, porque os caminhos são relativos. Só dois arquivos guardam o
endereço completo, porque os buscadores exigem:

- [`sitemap.xml`](sitemap.xml): troque o endereço atual pelo domínio (por exemplo,
  `https://www.laes.com.br/`) em todas as linhas `<loc>`. Ao mexer no site, atualize também o
  `<lastmod>` da página alterada (`AAAA-MM-DD`).
- [`robots.txt`](robots.txt): troque o endereço da linha `Sitemap:`.

Depois, se quiser, envie o sitemap no [Google Search Console](https://search.google.com/search-console).

## Estrutura do projeto

```text
.
├── index.html, sobre.html, eventos.html, contato.html, ...   uma página HTML por seção
├── 404.html                    página de endereço não encontrado (Netlify e GitHub Pages)
├── netlify.toml                configuração da publicação no Netlify
├── sitemap.xml, robots.txt     informações para os buscadores
├── data/                       conteúdo editável pela Liga (JSON)
├── assets/
│   ├── css/
│   │   ├── tokens.css          cores, fontes, espaçamentos (claro e escuro)
│   │   ├── base.css            estilos gerais de texto e elementos
│   │   ├── layout.css          cabeçalho, rodapé, seções e grades
│   │   ├── components.css      botões, cartões, selos, terminal, formulários...
│   │   └── pages/              estilos de uma página só
│   ├── js/
│   │   ├── main.js             liga cabeçalho, rodapé, tema, paleta e efeitos em todas as páginas
│   │   ├── core/               funções de apoio (dados, datas, ícones, .ics...)
│   │   ├── components/         peças reutilizáveis (terminal, modal, formulário, paleta...)
│   │   ├── commands/           comandos do terminal, um arquivo por assunto
│   │   ├── pages/              código de uma página só
│   │   └── search-sources.js   o que aparece na busca Ctrl + K
│   ├── fonts/                  Geist e Geist Mono (licença OFL)
│   └── img/                    logotipo e ícones do site
└── docs/                       pesquisa de fontes, divisão de tarefas e levantamento
```

Para quem vai programar no projeto, as convenções (commits, estilo de código, como criar uma
página, um comando do terminal ou um item da busca) estão em [CONTRIBUTING.md](CONTRIBUTING.md).

## Qualidade, acessibilidade e privacidade

- Nenhum erro ou aviso no Console (F12) em todas as páginas, testado em 320, 390, 768, 1024 e
  1440 px, nos temas claro e escuro.
- `lang="pt-BR"`, título e descrição em cada página, favicon, texto alternativo nas imagens e
  contraste dentro do recomendado (WCAG AA).
- Navegação completa pelo teclado: link "Pular para o conteúdo", foco visível, menus que fecham
  com `Esc`, janelas (modais) que devolvem o foco ao fechar.
- Quem prefere menos movimento (configuração do sistema) vê o site sem animações.
- O site não usa cookies nem rastreamento. As preferências (tema, modo de visualização) ficam
  só no navegador da pessoa. Os formulários enviam apenas o que a pessoa digitou e pedem
  autorização para o uso dos dados.

## Equipe e documentos

- [docs/DIVISAO-DE-TAREFAS.md](docs/DIVISAO-DE-TAREFAS.md): quem fez o quê.
- [docs/levantamento/](docs/levantamento): documento "Levantamento e validação com a LAES" (HTML e PDF).
- [docs/pesquisa-fontes.md](docs/pesquisa-fontes.md): informações públicas usadas no site, com fontes.

## Créditos

- Logotipo e nome: LAES, Liga Acadêmica de Engenharia de Software.
- Fontes [Geist e Geist Mono](https://vercel.com/font), licença SIL Open Font License
  ([assets/fonts/OFL-Geist.txt](assets/fonts/OFL-Geist.txt)).
- Ícones desenhados para o site (SVG de traço simples, em `assets/js/core/icons.js`).
- Informações do UniCatólica e dos eventos: fontes listadas em
  [docs/pesquisa-fontes.md](docs/pesquisa-fontes.md).
