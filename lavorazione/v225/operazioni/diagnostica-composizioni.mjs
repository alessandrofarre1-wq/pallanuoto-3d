import { readFileSync,writeFileSync } from 'node:fs';
const path='tests/telecronaca-composizioni-v203.mjs';
let code=readFileSync(path,'utf8');
code=code.replace("for (const p of possibili) {", "if(completo && ['timeout','period_end','penalty_awarded','exclusion','offensive_foul'].includes(tipo)){console.log('SCELTE',tipo,JSON.stringify([...possibili].map(p=>[p.id,p.text,p.editorialValue,[...alternative(p)].length])),e.facts);}\n    for (const p of possibili) {");
code=code.replace("assert.ok(controlli.has(tipo), tipo);", "if(!controlli.has(tipo))console.log('COMPOSIZIONE ASSENTE',tipo);");
code=code.replace("assert.deepEqual(errori, []);", "console.log('OBS ERROR',errori);assert.deepEqual(errori, []);");
code=code.replace("assert.ok(globale.size >= 10000", "console.log('TOTALI',globale.size,senzaNomi.size,JSON.stringify([...perTipo].map(([k,s])=>[k,s.size])));assert.ok(globale.size >= 10000");
writeFileSync('tests/diagnostica-composizioni-temporanea.mjs',code);