/**
 * search-sources.js · Conteúdo dos JSON que aparece na paleta de comandos (Ctrl+K).
 *
 * Cada registerSearchSource() só baixa o arquivo quando a paleta é aberta
 * pela primeira vez. Para incluir um novo JSON na busca, registre uma fonte
 * aqui, depois que o arquivo existir na pasta data/.
 */
import { registerSearchSource, registerPaletteItems } from './components/command-palette.js';
import { fetchJSON } from './core/data.js';
import { formatRange } from './core/format.js';

registerSearchSource({
  grupo: 'Eventos',
  carregar: async () => {
    const { eventos, tipos } = await fetchJSON('data/eventos.json');
    return eventos.map((evento) => ({
      id: `evento-${evento.id}`,
      titulo: evento.titulo,
      subtitulo: `${formatRange(evento.dataInicio, evento.dataFim) || 'data a definir'} · ${tipos[evento.tipo]?.rotulo ?? evento.tipo}`,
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
