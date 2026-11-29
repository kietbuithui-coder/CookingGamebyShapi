import { boot, fresh } from '../lib.mjs';
export default [boot, fresh(5*60),
 { eval: () => { const g=window.__game; g.set.portraitOk=true; document.getElementById('rotate')?.classList.add('hide'); g.ui.panel('settings'); return true; } },
 { wait: 500 },
 { eval: () => { for (let i=0;i<8;i++) document.querySelector('#dev-unlock')?.click(); for (const d of '777123') document.querySelector(`[data-pin="${d}"]`)?.click(); return { shortcut: !!document.querySelector('[data-k="mx_vac_gao_gia"]'), title: document.querySelector('#modal')?.innerText.slice(0,240) }; } },
 { shot: 'vacgao79-menu' },
 { eval: () => { document.querySelector('[data-k="mx_vac_gao_gia"]')?.click(); return true; } },
 { wait: 1100 },
 { eval: () => ({ text: document.querySelector('#dlg')?.innerText, npc: !!window.__game.npcs.fixed.get('dock'), baNam: !!window.__game.npcs.fixed.get('ba_nam') }) },
 { shot: 'vacgao79-dock' },
];
