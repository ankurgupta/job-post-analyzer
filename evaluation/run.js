import {readFile, writeFile} from 'node:fs/promises';
import {analyze} from '../extension/core.js';
const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('Set GEMINI_API_KEY in your shell before running.'); process.exit(1); }
const models = (process.env.MODELS || 'gemini-3.5-flash,gemini-3.5-flash-lite').split(',').map(s=>s.trim()).filter(Boolean);
if (models.length !== 2) { console.error('Set MODELS to exactly two comma-separated model IDs.'); process.exit(1); }
const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url),'utf8'));
const rates = process.env.PRICES_USD_PER_MILLION ? JSON.parse(process.env.PRICES_USD_PER_MILLION) : {};
function score(result, checks) { return Object.entries(checks).every(([field, expected]) => { const value=result[field]; if(expected===null) return value===null; const joined=Array.isArray(value)?value.join(' '):String(value??''); return expected.every(term=>joined.toLowerCase().includes(term.toLowerCase())); }); }
const records=[];
for(const model of models) for(const item of cases) {
 process.stdout.write(`${model} / ${item.id} ... `);
 try { const response=await analyze({text:item.posting,apiKey:key,model}); records.push({model,id:item.id,valid:true,success:score(response.result,item.checks),...response}); console.log(records.at(-1).success?'pass':'review'); }
 catch(e) { records.push({model,id:item.id,valid:false,success:false,error:e.message,attempts:e.attempts||[],usage:e.usage??null,latency_ms:e.latency_ms??null}); console.log('failed'); }
}
function cost(record) { const price=rates[record.model]; if(!price||!record.usage||!Number.isFinite(price.input)||!Number.isFinite(price.output)) return null; return (record.usage.input*price.input+record.usage.output*price.output)/1e6; }
const rows=models.map(model=>{const items=records.filter(r=>r.model===model), costs=items.map(cost), times=items.map(r=>r.latency_ms).filter(Number.isFinite);return {model,success:`${items.filter(r=>r.success).length}/${items.length}`,valid_json:`${items.filter(r=>r.valid).length}/${items.length}`,avg_latency_ms:times.length===items.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):null,total_cost_usd:costs.every(v=>v!==null)?costs.reduce((a,b)=>a+b,0):null};});
const stamp=new Date().toISOString();
await writeFile(new URL('./results.json',import.meta.url),JSON.stringify({timestamp:stamp,models,rates,rows,records},null,2)+'\n');
const fmt=v=>v===null?'not available':String(v);
const table=`# Baseline results\n\nRun: ${stamp}\n\n| Model | Task success | Valid JSON | Average latency (ms) | Total cost (USD) |\n|---|---:|---:|---:|---:|\n`+rows.map(r=>`| ${r.model} | ${r.success} | ${r.valid_json} | ${fmt(r.avg_latency_ms)} | ${fmt(r.total_cost_usd)} |`).join('\n')+'\n\nSee results.json for individual responses, token usage, retries, and errors. Review each result manually; automated checks are a limited proxy for correctness.\n';
await writeFile(new URL('./results.md',import.meta.url),table); console.table(rows); console.log('Saved evaluation/results.md and evaluation/results.json');
