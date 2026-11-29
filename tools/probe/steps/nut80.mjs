import { boot, fresh } from '../lib.mjs';
export default [boot, fresh(15*60),
 { waitFor: () => window.__game.npcs.list.some(n => n.kind==='ped' && n.arch.id!=='congan' && !n.hidden), timeout: 15000 },
 { eval: () => { const game=window.__game; game.set.portraitOk=true; document.getElementById('rotate')?.classList.add('hide'); game.ui.closeDialog(); const g=game.g; g.gang={id:'hem',respect:300,tier:4,since:0,jobsToday:0,jobDay:-1,stock:{},paid:0,turfDay:-1}; const n=game.npcs.list.find(n => n.kind==='ped' && n.arch.id!=='congan' && !n.hidden); if (!n) throw new Error('không có người đi đường'); n.speed=0; game.player.place(n.x+1,n.z,0); return true; } },
 { wait: 1500 },
 { eval: () => { const b=document.querySelector('#act2 .threat'); const r=b.getBoundingClientRect(); return {visible: !!r.width, rect:[r.x,r.y,r.width,r.height], screen:[innerWidth,innerHeight], hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.className}; } },
 { shot: 'nut80-tran' },
 { tapsEval: () => { const b=document.querySelector('#act2 .threat'), r=b.getBoundingClientRect(); return [[r.x+r.width/2,r.y+r.height/2]]; } },
 { wait: 500 }, { eval: () => ({text:document.querySelector('#dlg')?.innerText}) },
 { eval: () => { const game=window.__game; game.ui.closeDialog(); const n=game.npcs.fixed.get('ba_nam'); game.player.place(n.x+1,n.z,Math.atan2(n.x-(n.x+1),0)); return {anchor:game.world.anchors.v_ba_nam}; } },
 { wait: 1200 }, { eval: () => {const n=window.__game.npcs.fixed.get('ba_nam'); return {hidden:n.hidden,visible:n.rig.root.visible,x:n.x,z:n.z,blocked:window.__game.world.blocked(n.x,n.z,.34)};} }, { shot:'nut80-ba-nam' },
 { tapsEval: () => {const r=document.querySelector('#act .main').getBoundingClientRect(); return [[r.x+r.width/2,r.y+r.height/2]];} },
 { wait: 500 }, { eval: () => document.querySelector('#dlg')?.innerText },
];
