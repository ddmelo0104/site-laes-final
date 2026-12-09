/**
 * tabs.js · Abas acessíveis (padrão WAI-ARIA), com visual de abas de editor.
 *
 * Estrutura esperada no HTML:
 *   <div class="tabs" data-tabs>
 *     <div class="tabs__list" role="tablist" aria-label="...">
 *       <button class="tabs__tab" role="tab" id="aba-1" aria-controls="painel-1" aria-selected="true">missao.md</button>
 *     </div>
 *     <div class="tabs__panel" role="tabpanel" id="painel-1" aria-labelledby="aba-1" tabindex="0">...</div>
 *   </div>
 *
 * Setas esquerda/direita, Home e End trocam de aba pelo teclado.
 */
import { $, $$ } from '../core/dom.js';

/**
 * Liga todas as abas [data-tabs] dentro de "raiz".
 * @param {ParentNode} [raiz]
 */
export function initTabs(raiz = document) {
  for (const conjunto of $$('[data-tabs]', raiz)) {
    if (conjunto.dataset.tabsPronto) continue;
    conjunto.dataset.tabsPronto = 'true';

    const lista = $('[role="tablist"]', conjunto);
    const abas = $$('[role="tab"]', lista);

    const ativar = (aba, focar = false) => {
      for (const item of abas) {
        const ativa = item === aba;
        item.setAttribute('aria-selected', String(ativa));
        item.tabIndex = ativa ? 0 : -1;
        const painel = document.getElementById(item.getAttribute('aria-controls'));
        if (painel) painel.hidden = !ativa;
      }
      if (focar) aba.focus();
      conjunto.dispatchEvent(new CustomEvent('tabs:change', { detail: { aba } }));
    };

    abas.forEach((aba) => aba.addEventListener('click', () => ativar(aba)));

    lista.addEventListener('keydown', (evento) => {
      const atual = abas.indexOf(document.activeElement);
      if (atual < 0) return;
      const destinos = {
        ArrowRight: (atual + 1) % abas.length,
        ArrowLeft: (atual - 1 + abas.length) % abas.length,
        Home: 0,
        End: abas.length - 1,
      };
      if (!(evento.key in destinos)) return;
      evento.preventDefault();
      ativar(abas[destinos[evento.key]], true);
    });

    ativar(abas.find((a) => a.getAttribute('aria-selected') === 'true') ?? abas[0]);
  }
}
