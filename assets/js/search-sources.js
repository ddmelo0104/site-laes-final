/**
 * search-sources.js · Conteúdo dos JSON que aparece na paleta de comandos (Ctrl+K).
 *
 * Cada registerSearchSource() só baixa o arquivo quando a paleta é aberta
 * pela primeira vez. Para incluir um novo JSON na busca, registre uma fonte
 * aqui, depois que o arquivo existir na pasta data/.
 */
import { registerSearchSource } from './components/command-palette.js';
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
