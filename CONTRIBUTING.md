# Como contribuir com o site da LAES

Guia para quem vai programar no projeto. Para rodar o site e atualizar o conteúdo, veja o
[README](README.md). A divisão de tarefas está em [docs/DIVISAO-DE-TAREFAS.md](docs/DIVISAO-DE-TAREFAS.md).

## 1. Antes do primeiro commit

1. Configure o Git com **a sua própria conta do GitHub**. O histórico de commits é usado na
   avaliação individual: cada integrante precisa aparecer fazendo a sua parte.

   ```bash
   git config user.name "seu-usuario-do-github"
   ```

   ```bash
   git config user.email "ID+seu-usuario@users.noreply.github.com"
   ```

   O e-mail `noreply` fica em GitHub > Settings > Emails e evita expor o seu e-mail pessoal.
2. Clone o repositório e rode o site com um servidor local (veja o README).
3. Leia [docs/pesquisa-fontes.md](docs/pesquisa-fontes.md): é a **única** fonte de fatos sobre a
   LAES e o UniCatólica que pode ir para o site, além do que a própria Liga confirmar.

## 2. Regras de conteúdo (valem para código, JSON e textos)

- **Nunca invente** nomes, cargos, parceiros, eventos, datas ou números. O que não estiver na
  pesquisa de fontes nem tiver sido confirmado pela LAES leva o marcador exato
  `[conteúdo a confirmar pela LAES]`. O site transforma o marcador em um selo amarelo.
- Nomes e fotos de integrantes só com autorização. Nada de telefone pessoal, matrícula ou
  outros dados pessoais.
- Imagens: só próprias, da Liga ou de bancos que permitam o uso. Logotipos de parceiros só com
  autorização (sem ela, mostre apenas o nome).
- Texto em português do Brasil, direto e sem emojis decorativos.

## 3. Fluxo de trabalho com Git

1. Antes de começar: `git pull --rebase`.
2. Faça commits pequenos, cada um com uma mudança que faça sentido sozinha.
3. Antes de enviar: `git pull --rebase` de novo e depois `git push`.
4. Se aparecer conflito, resolva no editor, rode o site para conferir e continue com
   `git rebase --continue`.

Faça commits **ao longo dos dias**, conforme o trabalho anda. Não altere datas de commit.

### Mensagens de commit

Formato `tipo(escopo): descrição no imperativo`, em português:

| Tipo | Quando usar | Exemplo |
|---|---|---|
| `feat` | Página, seção ou funcionalidade nova | `feat(projetos): busca e filtro por situação` |
| `fix` | Correção de erro | `fix(eventos): calendário começa no mês certo` |
| `content` | Mudança só de conteúdo nos JSON | `content(eventos): adiciona workshop de março` |
| `style` | Ajuste visual sem mudar comportamento | `style(diretoria): espaçamento dos cartões no celular` |
| `refactor` | Reorganização de código sem mudar o resultado | `refactor(form): separa validação de e-mail` |
| `docs` | README, guias e documentos | `docs(readme): passo a passo do domínio` |
| `test` / `chore` | Testes, configuração, arquivos de apoio | `chore: adiciona sitemap.xml` |

O escopo é o nome da página (`inicio`, `sobre`, `eventos`, `projetos`...) ou da peça
compartilhada (`terminal`, `paleta`, `form`, `layout`, `ui`).

## 4. Como o código está organizado

- Uma página HTML por seção do site, todas na raiz. O cabeçalho e o rodapé são montados por
  JavaScript a partir de `assets/js/core/pages.js` (lista única de páginas).
- `assets/js/main.js` roda em todas as páginas: cabeçalho, rodapé, tema, paleta `Ctrl + K`,
  abas e animações de entrada.
- Cada página tem, se precisar, `assets/css/pages/<id>.css` e `assets/js/pages/<id>.js`.
- Conteúdo que muda fica em `data/<arquivo>.json` e é carregado com `fetchJSON()`.
- Sem framework e sem build: módulos ES (`import`/`export`) direto no navegador.

### Convenções de código

- Indentação de 2 espaços, UTF-8, fim de linha LF (o `.editorconfig` já configura o editor).
- Funções exportadas com nome em inglês e JSDoc (`fetchJSON`, `setupForm`, `registerCommand`);
  variáveis internas e comentários em português.
- **Todo texto vindo de JSON passa por `escapeHTML()` ou `text()` antes de ir para `innerHTML`.**
  `text()` também transforma o marcador de pendência no selo.
- Use os componentes que já existem antes de criar um novo.
- Caminhos sempre relativos (`data/eventos.json`, `assets/img/...`), nunca começando com `/`.

### CSS e design

- Cores, espaçamentos, fontes e sombras vêm de variáveis em `assets/css/tokens.css`
  (`var(--accent)`, `var(--surface)`, `var(--text-muted)`, `var(--space-4)`, `var(--radius)`...).
  **Não escreva cores fixas**: as variáveis já mudam sozinhas no tema escuro.
- Fontes: Geist (`--font-sans`) para textos e Geist Mono (`--font-mono`) para detalhes "de
  código" (rótulos, comandos, datas curtas).
- Nomes de classe no padrão `bloco__elemento--variacao` (ex.: `.project-card__title`).
- Escreva primeiro para o celular e amplie com `@media (min-width: ...)`. Teste em 320 px.
- Animações curtas e sempre dentro de `@media (prefers-reduced-motion: no-preference)` ou
  verificando `prefersReducedMotion()` no JavaScript.

Classes prontas mais usadas:

| Classe | Para quê |
|---|---|
| `.container`, `.container--narrow` | Largura máxima e margens laterais |
| `.section`, `.section--alt`, `.section-head` | Seções da página e o título de cada seção |
| `.page-hero`, `.breadcrumb`, `.lead`, `.eyebrow` | Topo das páginas internas |
| `.grid .grid--2/3/4`, `.split`, `.stack`, `.cluster` | Grades e alinhamentos |
| `.btn` + `--primary/--secondary/--ghost/--sm/--icon` | Botões e links com cara de botão |
| `.card`, `.card--interactive`, `.card--spotlight` | Cartões (o último ganha brilho que segue o mouse) |
| `.tag`, `.badge` + `--success/--warning/--accent`, `.chip` | Etiquetas, selos e filtros |
| `.pending`, `.pending-note` | Selo e aviso de "a confirmar pela LAES" |
| `.segmented`, `.search-input`, `.toolbar` | Alternadores, campo de busca e barra de filtros |
| `.code-window`, `.code`, `.terminal` | Janelas de código e terminal |
| `.form`, `.field`, `.label`, `.input`, `.textarea`, `.select`, `.check` | Formulários |
| `.state`, `.loading`, `.skeleton` | Estados de carregando, vazio e erro |
| `.facts`, `.prose`, `.source-link` | Listas de informações, texto corrido e link de fonte |

## 5. Pontos de extensão

### Completar uma página provisória

As páginas Projetos, Diretoria, Processo seletivo, Parceiros, Notícias e FAQ já existem, com
título, descrição, cabeçalho e rodapé. Para construir uma delas (exemplo: `projetos`):

1. Crie `data/projetos.json` com uma chave `_leiaMe` explicando o formato para a Liga.
2. Crie `assets/css/pages/projetos.css` e `assets/js/pages/projetos.js`.
3. No `<head>` de `projetos.html`, tire o comentário das duas linhas indicadas (CSS e script).
4. Troque a seção "Página provisória" pelo conteúdo real, com elementos vazios marcados por
   atributos `data-*` para o script preencher.
5. No script, carregue e desenhe:

   ```js
   import { $, escapeHTML, text } from '../core/dom.js';
   import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
   import { observeReveal } from '../components/effects.js';

   const lista = $('[data-projetos]');

   async function iniciar() {
     renderState(lista, { tipo: 'carregando', titulo: 'carregando projetos' });
     try {
       const { projetos } = await fetchJSON('data/projetos.json');
       if (!projetos.length) {
         renderState(lista, { tipo: 'vazio', titulo: 'Nenhum projeto publicado ainda.' });
         return;
       }
       lista.innerHTML = projetos.map((p) => `
         <article class="card" data-reveal>
           <h3>${escapeHTML(p.nome)}</h3>
           <p>${text(p.descricao)}</p>
         </article>`).join('');
       observeReveal(lista); // anima os cartões que acabaram de entrar
     } catch (erro) {
       renderLoadError(lista, erro, iniciar);
     }
   }

   iniciar();
   ```
6. Documente o novo JSON na tabela "Como a LAES atualiza o conteúdo" do README.

### Criar uma página nova

1. Acrescente a página em `PAGES` (`assets/js/core/pages.js`): ela aparece no menu, no rodapé,
   na paleta `Ctrl + K` e no comando `ls` do terminal.
2. Copie uma página provisória como modelo e ajuste `<title>`, `description`, `og:*`,
   `data-page` no `<body>` e o breadcrumb.

### Comando novo no terminal

Crie `assets/js/commands/<assunto>.js` e importe o arquivo em `assets/js/commands/index.js`:

```js
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { termText, termLink, termPair } from './util.js';

registerCommand('projetos', {
  descricao: 'lista os projetos da liga',
  apelidos: ['proj'],
  run: async (args, term) => {
    const { projetos } = await fetchJSON('data/projetos.json');
    term.printHTML(projetos.map((p) => termPair(p.situacao, termText(p.nome), 14)).join('\n'));
    term.printHTML(`Mais em ${termLink('projetos.html')}`);
  },
});
```

- `term.print(texto)` escreve texto simples; `term.printHTML(html)` escreve HTML **já
  escapado** (use `termText()` para valores do JSON); `term.goTo(href, rótulo)` abre uma página.
- `oculto: true` esconde o comando do `help` (bom para easter eggs).
- Só leia JSON que já exista no repositório. O comando precisa funcionar sem erros no Console.

### Itens na busca `Ctrl + K`

Em `assets/js/search-sources.js`:

- `registerSearchSource({ grupo, carregar })` busca itens de um JSON na primeira vez que a
  paleta abre. Cada item tem `id`, `titulo`, `subtitulo`, `grupo`, `icone`, `href` e
  `palavras` (termos extras para a busca). Veja a fonte de eventos como modelo.
- `registerPaletteItems([...])` adiciona atalhos fixos (por exemplo, seções de uma página).
- Uma página também pode registrar ações só dela chamando `registerPaletteItems` no próprio
  script, com `acao: () => {...}` no lugar de `href`.

### Formulários

Use `assets/js/components/form.js`:

- `setupForm(formulario, { aoEnviar, aoMudar })` liga a validação (mensagens em português,
  contador de caracteres com `data-counter-for`, foco no primeiro erro).
- `sendForm(dados, { assunto })` envia para o serviço configurado em `data/site.json`. Sem
  serviço configurado, devolve `{ enviado: false }` e a página mostra as alternativas com
  `renderNoEndpoint(...)`. O site nunca diz que enviou quando não enviou.
- Inclua o campo escondido anti-robô (`name="_gotcha"`, classe `.hp-field`) e uma caixa de
  consentimento para o uso dos dados. Veja `contato.html` como modelo.

### Outras peças prontas

| Peça | Arquivo | Uso |
|---|---|---|
| `openModal({ titulo, conteudo, rodape })` | `components/modal.js` | Janela com foco preso e retorno do foco ao fechar |
| `toast(mensagem, { tipo })` | `components/toast.js` | Aviso rápido no canto da tela |
| `initTabs(raiz)` | `components/tabs.js` | Abas acessíveis (setas do teclado) |
| `icon(nome, { label })` | `core/icons.js` | Ícones SVG (lista em `iconNames`) |
| `formatDate`, `formatRange`, `plural`, `normalize` | `core/format.js` | Datas em português e busca sem acentos |
| `storage.get/set` | `core/storage.js` | Preferências salvas no navegador |
| `highlightJSON(valor)` | `core/syntax.js` | Mostra um objeto como JSON colorido |
| `createCircuitBackground(canvas)` | `components/circuit-bg.js` | Fundo animado de circuitos |

## 6. Checklist antes do commit

- [ ] Nenhum erro ou aviso no Console (F12), com a página recarregada.
- [ ] Funciona em 320 px, 390 px, 768 px e 1280 px, sem rolagem lateral.
- [ ] Temas claro e escuro conferidos.
- [ ] Dá para usar só com o teclado: `Tab` mostra o foco, `Esc` fecha janelas e menus.
- [ ] Imagens com `alt` (ou `alt=""` se forem decorativas), `width` e `height`, e leves
      (de preferência abaixo de 200 KB).
- [ ] JSON válido e com `_leiaMe` explicando o formato.
- [ ] Nenhum dado inventado: o que falta está com `[conteúdo a confirmar pela LAES]`.
- [ ] Links internos relativos e links externos com `target="_blank" rel="noopener noreferrer"`.
