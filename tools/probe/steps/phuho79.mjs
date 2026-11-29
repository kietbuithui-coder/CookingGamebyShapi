import {boot,fresh} from '../lib.mjs';
const button=(re)=>new Function(`const b=[...document.querySelectorAll('#dlg button')].find(x=>${re}.test(x.innerText));if(!b)return [];b.scrollIntoView({block:'center'});let r=b.getBoundingClientRect();return [[r.x+r.width/2,r.y+r.height/2]];`);
const shovel=()=>({dragEval:()=>{const r=document.querySelector('#cook .btns button').getBoundingClientRect();return [[r.x+r.width/2,r.y+r.height/2]];},holdUntil:()=>window.__game.anim.siteFill>=0.67,timeout:15000});
export default [boot,fresh(9*60),
 {eval:()=>{const x=window.__game;x.set.portraitOk=true;document.getElementById('rotate')?.classList.add('hide');x.ui.closeDialog();x.g.st.energy=100;const n=x.npcs.fixed.get('site');x.player.place(n.x+1,n.z,0);x.acts.talk(n);return document.querySelector('#dlg')?.innerText;}},
 {wait:400},{tapsEval:button('/Xin một ca phụ hồ/')},{wait:1000},
 {eval:()=>({kind:window.__game.anim.kind,buttons:[...document.querySelectorAll('#cook .btns button')].map(x=>x.innerText),hint:document.querySelector('#cook .hint')?.innerText,cash:window.__game.g.cash})},{shot:'phuho79-dau'},
 shovel(), {wait:250},{eval:()=>({good:window.__game.anim.siteGood,shovel:window.__game.anim.siteShovel,holding:window.__game.anim.siteHolding})},
 {dragEval:()=>{const r=document.querySelector('#cook .btns button').getBoundingClientRect();return [[r.x+r.width/2,r.y+r.height/2]];},holdUntil:()=>window.__game.anim.siteShovel>=2,timeout:25000},
 {eval:()=>({good:window.__game.anim.siteGood,shovel:window.__game.anim.siteShovel,holding:window.__game.anim.siteHolding})},
 {tapsEval:()=>{const r=document.querySelector('#cook .quit').getBoundingClientRect();return [[r.x+r.width/2,r.y+r.height/2],[r.x+r.width/2,r.y+r.height/2]];}},{wait:350},
 {eval:()=>({active:window.__game.anim.active,cash:window.__game.g.cash,toast:document.querySelector('#toasts')?.innerText})},
];
