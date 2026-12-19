import {analyze} from './core.js';
const $ = id => document.getElementById(id);
const key = $('key'), model = $('model'), posting = $('posting'), status = $('status'), stream = $('stream');
const saved = await chrome.storage.local.get(['apiKey','model']);
key.value = saved.apiKey || ''; model.value = saved.model || model.value;
key.addEventListener('change', () => chrome.storage.local.set({apiKey:key.value}));
model.addEventListener('change', () => chrome.storage.local.set({model:model.value}));
$('extract').addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    const [{result}] = await chrome.scripting.executeScript({target:{tabId:tab.id},func: () => document.body?.innerText || ''});
    if (!result.trim()) throw Error('No visible text found. Paste the posting instead.');
    posting.value = result.slice(0, 40000);
    status.textContent = result.length > 40000 ? 'Page text was limited to 40,000 characters; check the posting is complete.' : 'Page text loaded. Review it before analyzing.';
  } catch (e) { status.textContent = `Could not read this page: ${e.message}. Paste the posting instead.`; }
});
$('analyze').addEventListener('click', async () => {
  $('analyze').disabled = true; $('result').hidden = true; stream.hidden = false; stream.textContent = ''; status.textContent = 'Analyzing…';
  try {
    await chrome.storage.local.set({apiKey:key.value,model:model.value});
    const data = await analyze({text:posting.value,apiKey:key.value,model:model.value.trim(),onChunk: chunk => {stream.textContent += chunk; stream.scrollTop = stream.scrollHeight;},onRetry: error => {status.textContent = `Validation failed (${error}); retrying once…`; stream.textContent = '';}});
    const labels = {title:'Job title',company:'Company',location:'Location',work_arrangement:'Work arrangement',employment_type:'Employment type',experience:'Experience',salary:'Salary',required_skills:'Required skills',preferred_skills:'Preferred skills',responsibilities:'Responsibilities',summary:'Summary'};
    const dl = document.createElement('dl');
    for (const [field,label] of Object.entries(labels)) { const dt=document.createElement('dt'),dd=document.createElement('dd'); dt.textContent=label; const value=data.result[field]; dd.textContent=Array.isArray(value) ? (value.length ? value.map(x => `• ${x}`).join('\n') : 'Not specified') : (value || 'Not specified'); dl.append(dt,dd); }
    $('fields').replaceChildren(dl); $('result').hidden = false; stream.hidden = true;
    status.textContent = `Validated in ${(data.latency_ms / 1000).toFixed(1)}s${data.retried ? ' after one retry' : ''}.`;
  } catch (e) { status.textContent = e.message; }
  finally { $('analyze').disabled = false; }
});
