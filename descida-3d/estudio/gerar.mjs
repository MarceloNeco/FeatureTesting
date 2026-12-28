// Gera sitio/modelos.bin (o que o jogo usa) e, com "fundo" no fim, a casa para pintar o fundo. Rodar da pasta descida-3d: node estudio/gerar.mjs
import { writeFileSync } from 'node:fs'; import { empacotar } from './sdf.mjs'; import { menina, papelao } from './menina.mjs'; import * as S from './sitio.mjs'; import { RAMPA, VAO } from '../regras.js';
const m = { menina: menina(), papelao: papelao(), feno: S.feno(), cupim: S.cupim(), tronco: S.tronco(), galho: S.galho(VAO), rampa: S.rampa(RAMPA), estrela: S.estrela(), mangueira: S.mangueira(), jacaranda: S.jacaranda(), moita: S.moita(), cerca: S.cerca(), pedra: S.pedra(), vaca: S.vaca() };
writeFileSync(new URL('../sitio/modelos.bin', import.meta.url), empacotar(m)); for (const k in m) console.log(k, m[k].pos.length, 'pontos', m[k].idx.length / 3, 'triângulos');
if (process.argv[2]) writeFileSync(process.argv[2], empacotar({ casa: S.casa() }));
