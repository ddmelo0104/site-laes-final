/**
 * search-sources.js · Conteúdo dos JSON que aparece na paleta de comandos (Ctrl+K).
 *
 * Cada registerSearchSource() só baixa o arquivo quando a paleta é aberta
 * pela primeira vez. Para incluir um novo JSON na busca, registre uma fonte
 * aqui, depois que o arquivo existir na pasta data/.
 */
import { registerSearchSource, registerPaletteItems } from './components/command-palette.js';
import { fetchJSON } from './core/data.js';
import { isPending } from './core/dom.js';
import { formatRange, formatShortDate, slugify } from './core/format.js';
import { noDateLabel } from './core/events.js';

registerSearchSource({
  grupo: 'Eventos',
  carregar: async () => {
    const { eventos, tipos } = await fetchJSON('data/eventos.json');
    return eventos.map((evento) => ({
      id: `evento-${evento.id}`,
      titulo: evento.titulo,
      subtitulo: `${formatRange(evento.dataInicio, evento.dataFim) || noDateLabel(evento)} · ${tipos[evento.tipo]?.rotulo ?? evento.tipo}`,
      grupo: 'Eventos',
      icone: tipos[evento.tipo]?.icone ?? 'calendar',
      href: `eventos.html#${evento.id}`,
      palavras: [evento.tipo, evento.local, ...(evento.tags ?? [])].join(' '),
    }));
  },
});

registerSearchSource({
  grupo: 'Projetos',
  carregar: async () => {
    const { projetos, situacoes, tecnologias } = await fetchJSON('data/projetos.json');
    return projetos.map((projeto) => ({
      id: `projeto-${projeto.id}`,
      titulo: projeto.nome,
      subtitulo: `laes/${projeto.repo || projeto.id} · ${situacoes?.[projeto.situacao]?.rotulo ?? projeto.situacao}`,
      grupo: 'Projetos',
      icone: 'folder',
      href: `projetos.html#${projeto.id}`,
      palavras: ['projeto repositorio', projeto.repo, ...(projeto.tecnologias ?? []).map((t) => tecnologias?.[t]?.rotulo ?? t)].join(' '),
    }));
  },
});

// Só quem autorizou a publicação ("autorizado": true) aparece na busca.
registerSearchSource({
  grupo: 'Diretoria',
  carregar: async () => {
    const { membros = [] } = await fetchJSON('data/diretoria.json');
    return membros
      .filter((m) => m.autorizado === true && !isPending(m.nome))
      .map((m) => ({
        id: `membro-${slugify(m.nome)}`,
        titulo: m.nome,
        subtitulo: isPending(m.cargo) ? 'Diretoria e membros' : m.cargo,
        grupo: 'Diretoria',
        icone: 'user',
        href: `diretoria.html#membro-${slugify(m.nome)}`,
        palavras: ['diretoria membro equipe', m.area].join(' '),
      }));
  },
});

registerPaletteItems([
  {
    id: 'diretoria-como-publicar',
    titulo: 'Como atualizar a diretoria',
    subtitulo: 'diretoria.html#como-publicar',
    grupo: 'Diretoria',
    icone: 'hash',
    href: 'diretoria.html#como-publicar',
    palavras: 'diretoria membros autorizacao foto privacidade json',
  },
]);

registerSearchSource({
  grupo: 'Parceiros',
  carregar: async () => {
    const { parceiros = [], tipos = {} } = await fetchJSON('data/parceiros.json');
    return parceiros
      .filter((p) => p && p.id && p.nome && !isPending(p.nome))
      .map((p) => ({
        id: `parceiro-${p.id}`,
        titulo: p.nome,
        subtitulo: tipos[p.tipo]?.rotulo ?? 'parceiro',
        grupo: 'Parceiros',
        icone: tipos[p.tipo]?.icone ?? 'link',
        href: `parceiros.html#parceiro-${p.id}`,
        palavras: [p.nomeCompleto, p.sigla, p.relacao, 'parceiro parceria apoio'].filter(Boolean).join(' '),
      }));
  },
});

registerSearchSource({
  grupo: 'Notícias',
  carregar: async () => {
    const { noticias = [], categorias = {} } = await fetchJSON('data/noticias.json');
    return noticias
      .filter((n) => n && /^[a-z0-9-]+$/.test(n.id ?? '') && n.titulo && !isPending(n.titulo))
      .map((n) => ({
        id: `noticia-${n.id}`,
        titulo: n.titulo,
        subtitulo: `${formatShortDate(n.data) || 'sem data'} · notícia`,
        grupo: 'Notícias',
        icone: 'news',
        href: `noticias.html#${n.id}`,
        palavras: [n.resumo, ...(n.categorias ?? []).map((c) => categorias[c]?.rotulo ?? c), 'noticia novidade'].join(' '),
      }));
  },
});

registerSearchSource({
  grupo: 'Perguntas frequentes',
  carregar: async () => {
    const { perguntas = [], secoes = {} } = await fetchJSON('data/faq.json');
    return perguntas
      .filter((p) => p && /^[a-z0-9-]+$/.test(p.id ?? '') && p.pergunta && !isPending(p.pergunta))
      .map((p) => ({
        id: `faq-${p.id}`,
        titulo: p.pergunta,
        subtitulo: `faq · ${secoes[p.secao]?.rotulo ?? 'pergunta'}`,
        grupo: 'Perguntas frequentes',
        icone: 'help',
        href: `faq.html#${p.id}`,
        palavras: (p.resposta ?? []).filter((r) => !isPending(r)).join(' '),
      }));
  },
});

// Atalhos para as seções do processo seletivo.
registerPaletteItems(
  [
    ['etapas', 'Etapas do processo seletivo', 'processo seletivo edital etapas datas vagas pipeline inscricao entrar'],
    ['requisitos', 'Requisitos para entrar na LAES', 'processo seletivo edital requisitos pre-requisitos periodo quem pode participar entrar'],
    ['avise-me', 'Quero ser avisado do processo seletivo', 'processo seletivo avise me interesse inscricao formulario'],
  ].map(([ancora, titulo, palavras]) => ({
    id: `processo-seletivo-${ancora}`,
    titulo,
    subtitulo: `processo-seletivo.html#${ancora}`,
    grupo: 'Processo seletivo',
    icone: ancora === 'avise-me' ? 'mail' : 'route',
    href: `processo-seletivo.html#${ancora}`,
    palavras,
  })),
);

// Atalhos para as seções da página Sobre.
registerPaletteItems(
  [
    ['missao', 'Missão', 'missao proposito objetivo'],
    ['visao', 'Visão', 'visao futuro'],
    ['valores', 'Valores', 'valores principios cultura'],
    ['historia', 'História da LAES', 'historia linha do tempo git log fundacao'],
    ['unicatolica', 'UniCatólica e o curso', 'faculdade universidade catolica curso engenharia de software endereco'],
    ['fontes', 'Fontes das informações', 'referencias links fontes'],
  ].map(([ancora, titulo, palavras]) => ({
    id: `sobre-${ancora}`,
    titulo,
    subtitulo: `sobre.html#${ancora}`,
    grupo: 'Sobre',
    icone: 'hash',
    href: `sobre.html#${ancora}`,
    palavras,
  })),
);
