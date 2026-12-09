/**
 * commands/index.js · Registra os comandos do terminal da página inicial.
 *
 * Cada arquivo desta pasta registra os comandos de um assunto com
 * registerCommand() (ver assets/js/components/terminal.js). Para criar
 * comandos novos, por exemplo sobre a diretoria ou o FAQ:
 *
 *   1. crie assets/js/commands/<assunto>.js
 *   2. importe o arquivo abaixo
 *
 * Só leia arquivos JSON que já existam na pasta data/.
 */
import './laes.js';
import './eventos.js';
import './git.js';

// Comandos das páginas Diretoria, Projetos, Processo seletivo, Parceiros,
// Notícias e FAQ: importe os arquivos novos aqui embaixo.
import './projetos.js';
import './diretoria.js';
import './processo-seletivo.js';
import './parceiros.js';
import './noticias.js';
import './faq.js';
