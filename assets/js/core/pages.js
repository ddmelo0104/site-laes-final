/**
 * pages.js · Lista única das páginas do site.
 *
 * Cabeçalho, rodapé, paleta de comandos (Ctrl+K) e o terminal da página
 * inicial leem esta lista. Para criar uma página nova, adicione um item aqui.
 *
 * grupo: "principal" aparece direto no menu; "mais" fica no menu "Mais".
 */
export const PAGES = [
  { id: 'inicio', titulo: 'Início', href: 'index.html', arquivo: 'index.html', icone: 'home', grupo: 'oculto', descricao: 'Página inicial da LAES' },
  { id: 'sobre', titulo: 'Sobre', tituloLongo: 'Sobre a Liga', href: 'sobre.html', arquivo: 'sobre.html', icone: 'info', grupo: 'principal', descricao: 'Missão, visão, valores, história e o UniCatólica' },
  { id: 'eventos', titulo: 'Eventos', tituloLongo: 'Eventos e agenda', href: 'eventos.html', arquivo: 'eventos.html', icone: 'calendar', grupo: 'principal', descricao: 'Agenda, inscrições e eventos realizados' },
  { id: 'projetos', titulo: 'Projetos', href: 'projetos.html', arquivo: 'projetos.html', icone: 'folder', grupo: 'principal', descricao: 'O que a Liga está construindo' },
  { id: 'diretoria', titulo: 'Diretoria', tituloLongo: 'Diretoria e membros', href: 'diretoria.html', arquivo: 'diretoria.html', icone: 'users', grupo: 'principal', descricao: 'Quem faz a LAES acontecer' },
  { id: 'processo-seletivo', titulo: 'Processo seletivo', href: 'processo-seletivo.html', arquivo: 'processo-seletivo.html', icone: 'route', grupo: 'principal', descricao: 'Como entrar para a Liga' },
  { id: 'parceiros', titulo: 'Parceiros', tituloLongo: 'Parceiros e apoiadores', href: 'parceiros.html', arquivo: 'parceiros.html', icone: 'link', grupo: 'mais', descricao: 'Quem caminha junto com a Liga' },
  { id: 'noticias', titulo: 'Notícias', href: 'noticias.html', arquivo: 'noticias.html', icone: 'news', grupo: 'mais', descricao: 'Novidades e registros da Liga' },
  { id: 'faq', titulo: 'Perguntas frequentes', tituloCurto: 'FAQ', href: 'faq.html', arquivo: 'faq.html', icone: 'help', grupo: 'mais', descricao: 'Respostas rápidas sobre a LAES' },
  { id: 'contato', titulo: 'Contato', href: 'contato.html', arquivo: 'contato.html', icone: 'mail', grupo: 'principal', descricao: 'Fale com a Liga' },
];

/** Página atual, de acordo com o atributo data-page do <body>. */
export function currentPageId() {
  return document.body.dataset.page || 'inicio';
}

/** Busca uma página pelo id. */
export const pageById = (id) => PAGES.find((pagina) => pagina.id === id);
