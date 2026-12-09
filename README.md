# LAES · site oficial

Site oficial da **LAES, Liga Acadêmica de Engenharia de Software** do UniCatólica (Centro
Universitário Católica do Tocantins), em Palmas-TO. É o endereço onde calouros, alunos,
professores, empresas e a comunidade conhecem a Liga, acompanham os eventos e descobrem como
participar.

- **Site publicado:** <https://ddmelo0104.github.io/site-laes-final/>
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
5. [Publicação no GitHub Pages](#publicação-no-github-pages)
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
| Projetos, Diretoria, Processo seletivo, Parceiros, Notícias e FAQ | Páginas da segunda parte da divisão de tarefas (ver [docs/DIVISAO-DE-TAREFAS.md](docs/DIVISAO-DE-TAREFAS.md)). |

Em todas as páginas:

- **Paleta de comandos:** `Ctrl + K` (ou `⌘ + K` no Mac) abre uma busca por páginas, seções e
  eventos, como em um editor de código. A tecla `/` foca a busca da página, quando existe.
- **Modo claro e escuro:** segue o sistema na primeira visita e lembra a escolha depois.
- **Celular primeiro:** testado de 320 px a telas largas, com menu próprio para celular.
- **Conteúdo atualizável:** tudo o que muda (eventos, textos da Liga, contatos) fica em arquivos
  JSON na pasta `data/`, carregados com `fetch`.

Informação que a Liga ainda não confirmou aparece com o selo **`a confirmar pela LAES`**. Nada
foi inventado: os fatos publicados estão em [docs/pesquisa-fontes.md](docs/pesquisa-fontes.md),
cada um com a sua fonte.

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

| Arquivo | O que controla | Onde aparece |
|---|---|---|
| [`data/site.json`](data/site.json) | Nome e sigla da Liga, propósito, instituição, unidades, redes sociais, e-mail e configuração dos formulários | Cabeçalho, rodapé, Início, Contato e terminal |
| [`data/eventos.json`](data/eventos.json) | Eventos realizados e previstos, tipos de evento, inscrições | Eventos, agenda do Início, busca `Ctrl + K` e comando `eventos` do terminal |
| [`data/sobre.json`](data/sobre.json) | O que é a Liga, missão, visão, valores, frentes de atuação, história, UniCatólica e fontes | Sobre, Início e terminal |

Os arquivos das páginas Projetos, Diretoria, Processo seletivo, Parceiros, Notícias e FAQ entram
nesta tabela quando essas páginas forem concluídas.

### Editando pelo próprio site do GitHub (sem instalar nada)

1. Entre no repositório no GitHub com uma conta que tenha permissão de escrita.
2. Abra a pasta `data/` e clique no arquivo (por exemplo, `eventos.json`).
3. Clique no ícone de lápis (**Edit this file**).
4. Faça a alteração seguindo os exemplos abaixo.
5. Clique em **Commit changes...**, escreva uma mensagem curta (por exemplo,
   `conteúdo: adiciona workshop de março`) e confirme.
6. Em 1 a 2 minutos o GitHub Pages publica a nova versão. Recarregue o site com `Ctrl + F5`.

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
| `tipo` | Uma das chaves de `tipos`: `workshop`, `palestra`, `hackathon`, `minicurso`, `encontro`, `visita-tecnica` ou `a-definir`. Para criar um tipo novo, acrescente em `tipos`. |
| `dataInicio` / `dataFim` | `AAAA-MM-DD`. Evento de um dia: deixe `dataFim` vazio. Sem data ainda: deixe os dois vazios. |
| `horaInicio` / `horaFim` | Opcionais (`HH:MM`). Quando existem, o arquivo `.ics` sai com o horário certo. |
| `horario` | Texto livre mostrado no cartão (ex.: `Noites de 11 a 13/11, 19h às 22h`). |
| `inscricao.status` | `aberta` (mostra o botão), `em-breve`, `encerrada` ou `nao-se-aplica`. |
| `inscricao.url` | Vazio: a inscrição é feita pelo formulário do site. Com link (Google Forms, Sympla...): o botão abre esse link. |
| `destaque` | `true` destaca o cartão. |
| `provisorio` | `true` marca o evento como "a confirmar pela LAES". |
| `programacao`, `links`, `fonte`, `parceiros` | Opcionais. Veja o HackaRun 2026 no próprio arquivo como modelo. |

O site separa sozinho **Em breve** e **Realizados** comparando as datas com o dia de hoje, então
não é preciso mover eventos de lugar depois que eles acontecem. Atualize também `atualizadoEm`
com a data da edição.

### Publicar um contato oficial

Em `data/site.json`, dentro de `redes`, troque o marcador pelo valor e preencha `url`:

```json
{ "rede": "E-mail", "usuario": "contato@laes.com.br", "url": "mailto:contato@laes.com.br", "icone": "mail" }
```

Para LinkedIn e GitHub, use o endereço completo do perfil em `url`.

### Textos da Liga (missão, visão, valores, história)

Em `data/sobre.json`:

- `missao.texto` e `visao.texto` estão com o marcador e `valores.itens` está vazio. Enquanto
  isso, o site mostra a **proposta** escrita pelo grupo (`missao.proposta`, `visao.proposta`,
  `valores.proposta`), sempre identificada como "proposta do grupo". Quando a LAES enviar os
  textos oficiais, coloque em `texto` e em `itens` (cada valor no formato
  `{ "nome": "colaboracao", "titulo": "Colaboração", "descricao": "..." }`) e o site passa a
  mostrar o oficial, sem o aviso.
- `historia` é a linha do tempo exibida como `git log`. Cada item tem `data` (`AAAA-MM-DD`),
  `titulo` e `descricao`; opcionalmente `dataFim`, `ref` (rótulo curto, como `init`), `fonte`
  (código de uma fonte, como `F3`) e `link` (ex.: `eventos.html#hackarun-2026`). A data de
  fundação ainda está como "a confirmar".
- `fontes` lista as referências (F1 a F6) usadas nas informações do UniCatólica e da história.

## Formulários que enviam de verdade

Os formulários (Contato e inscrição em eventos) enviam os dados para um serviço gratuito de
formulários, que repassa tudo para o e-mail da Liga. A configuração fica em `data/site.json`:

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

## Publicação no GitHub Pages

O site é publicado pelo GitHub Pages direto da branch `main`:

1. No repositório, abra **Settings > Pages**.
2. Em **Build and deployment > Source**, escolha **Deploy from a branch**.
3. Em **Branch**, selecione `main` e a pasta `/ (root)`. Clique em **Save**.
4. Em alguns minutos o endereço aparece no topo da página:
   `https://ddmelo0104.github.io/site-laes-final/`.

O arquivo vazio `.nojekyll` avisa o GitHub para publicar os arquivos como estão. Como todos os
caminhos do site são relativos (nada de `localhost` ou `/` no início), o mesmo código funciona no
endereço do GitHub, no computador e no domínio da LAES.

## Como ligar o domínio da LAES

Quando a Liga registrar o domínio (o exemplo abaixo usa `laes.com.br`, registrado no
[Registro.br](https://registro.br)), siga os passos na ordem.

**1. Verifique o domínio no GitHub (recomendado, evita que outra conta use o seu domínio)**

1. Na conta do GitHub dona do repositório, abra **Settings > Pages** da *conta* (não do
   repositório) e clique em **Add a domain**.
2. Digite `laes.com.br`. O GitHub mostra um registro **TXT** (nome parecido com
   `_github-pages-challenge-ddmelo0104`) e um valor.
3. Crie esse registro TXT no Registro.br (passo 3 abaixo) e volte para clicar em **Verify**.

**2. Informe o domínio no repositório**

1. Em **Settings > Pages** do repositório, no campo **Custom domain**, digite `laes.com.br` e
   clique em **Save**.
2. O GitHub cria um arquivo `CNAME` na raiz do repositório com o domínio. **Não apague esse
   arquivo.**

**3. Configure o DNS no Registro.br**

No painel do Registro.br, abra o domínio, vá em **DNS > Editar zona** (é preciso usar os
servidores DNS do próprio Registro.br) e crie as entradas:

| Tipo | Nome | Valor |
|---|---|---|
| A | *(vazio, o próprio `laes.com.br`)* | `185.199.108.153` |
| A | *(vazio)* | `185.199.109.153` |
| A | *(vazio)* | `185.199.110.153` |
| A | *(vazio)* | `185.199.111.153` |
| AAAA | *(vazio)* | `2606:50c0:8000::153` |
| AAAA | *(vazio)* | `2606:50c0:8001::153` |
| AAAA | *(vazio)* | `2606:50c0:8002::153` |
| AAAA | *(vazio)* | `2606:50c0:8003::153` |
| CNAME | `www` | `ddmelo0104.github.io` |

O CNAME do `www` aponta para `<usuário>.github.io`, **sem** o nome do repositório. Se o
repositório for transferido para uma conta ou organização da LAES, troque `ddmelo0104` pelo novo
nome.

**4. Espere a propagação e ative o HTTPS**

1. A mudança de DNS pode levar de alguns minutos até 24 horas. Para conferir, no terminal:

   ```bash
   dig laes.com.br +noall +answer
   ```

   A resposta deve listar os quatro endereços `185.199.x.153`.
2. Quando o GitHub mostrar "DNS check successful" em **Settings > Pages**, marque
   **Enforce HTTPS** (o certificado é gratuito e pode levar alguns minutos para ser emitido).
3. Abra `https://laes.com.br` e `https://www.laes.com.br`. O endereço antigo
   (`ddmelo0104.github.io/site-laes-final`) passa a redirecionar para o domínio.

Nada no código precisa mudar: os caminhos são relativos.

## Estrutura do projeto

```text
.
├── index.html, sobre.html, eventos.html, contato.html, ...   uma página HTML por seção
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
