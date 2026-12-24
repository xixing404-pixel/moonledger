'use strict';
const $=id=>document.getElementById(id);
let result=null;
function clearReport(){
  result=null;
  $('report').hidden=true;
  $('status').textContent='';
  $('status').className='';
  document.querySelector('tbody').replaceChildren();
  document.querySelector('.stats').replaceChildren();
}
function show(stats,headers,rows,message,data){
  clearReport();
  result=data;
  const statsBox=document.querySelector('.stats');
  statsBox.replaceChildren();
  for(const [label,num] of Object.entries(stats)){
    const box=document.createElement('div'),value=document.createElement('b');
    value.textContent=num.toLocaleString('zh-CN');
    box.append(label,value);
    statsBox.append(box);
  }
  const head=document.querySelector('thead');
  head.replaceChildren();
  const header=head.insertRow();
  for(const label of headers){
    const th=document.createElement('th');
    th.textContent=label;
    header.append(th);
  }
  const tbody=document.querySelector('tbody');
  for(const values of rows.slice(0,500)){
    const row=tbody.insertRow();
    for(const value of values)row.insertCell().textContent=value;
  }
  $('note').textContent=rows.length>500?'仅显示前 500 行，下载报告可查看全部。':'';
  $('status').textContent=message;
  $('report').hidden=false;
}
async function attempt(work){
  clearReport();
  const controls=document.querySelectorAll('button,input,textarea');
  controls.forEach(c=>c.disabled=true);
  try{await work()}
  catch(error){
    clearReport();
    $('status').textContent=error.message;
    $('status').className='error';
  }finally{controls.forEach(c=>c.disabled=false)}
}
$('save').onclick=()=>{
  if(!result)return;
  download('moonledger.json',JSON.stringify(result,null,2),'application/json');
};
const columns=['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens'];
$('csv').onclick=()=>{
  if(!result)return;
  const rows=result.rows.map(r=>[r.session,r.tokens,r.changes,...columns.map(k=>r.details[k])].join(','));
  download('moonledger.csv',['session,total_tokens,changes,'+columns.join(','),...rows].join('\r\n'),'text/csv');
};
function download(name,text,type){
  const a=document.createElement('a');
  a.download=name;
  a.href=URL.createObjectURL(new Blob([text],{type}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
$('reset').onclick=()=>{
  document.querySelectorAll('input,textarea').forEach(e=>e.value='');
  clearReport();
};

function report(texts,example=false){
  const data=summarize(texts);
  const {rows,total,duplicates,invalid,ignored,resets}=data;
  show({'累计 Token':total,'有效会话':rows.length,'重复文件':duplicates},
    ['会话','累计 Token / 占比','变动次数'],rows.map(r=>['#'+r.session,r.tokens.toLocaleString(),r.changes]),
    (example?'示例数据 · ':'')+(rows.length?'':'未识别到有效累计值。')+
    '跳过 '+ignored+' 个空或不支持的文件，异常行 '+invalid+'，累计值回退 '+resets+' 次。',data);
  document.querySelectorAll('tbody tr').forEach((tr,i)=>{
    const row=rows[i], fraction=total?row.tokens/total:0;
    const cell=tr.cells[1];
    cell.append(' · '+(fraction*100).toFixed(1)+'%');
    const bar=document.createElement('div');
    bar.className='bar';
    const fill=document.createElement('i');
    fill.style.width=fraction*100+'%';
    bar.append(fill);
    cell.append(bar);
    const parts=[];
    columns.forEach((k,j)=>{
      if(k in row.details)parts.push(['输入','其中缓存','输出','其中推理'][j]+' '+row.details[k].toLocaleString());
    });
    if(parts.length){
      const hint=document.createElement('small');
      hint.textContent=parts.join(' · ');
      cell.append(hint);
    }
  });
}
$('files').onchange=clearReport;
$('run').onclick=()=>attempt(async()=>{
  const files=Array.from($('files').files);
  if(!files.length)throw Error('请先选择会话日志。');
  if(files.reduce((s,f)=>s+f.size,0)>32*1024**2)throw Error('合计超过 32 MiB，请分批查看。');
  const texts=[];
  for(const f of files)texts.push(await f.text());
  report(texts);
});
$('demo').onclick=()=>attempt(()=>{
  $('files').value='';
  const session=(id,values)=>[JSON.stringify({type:'session_meta',payload:{id}}),
    ...values.map(total_tokens=>JSON.stringify({type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{total_tokens,input_tokens:total_tokens-100,cached_input_tokens:50,output_tokens:100,reasoning_output_tokens:20}}}}))].join('\n');
  const a=session('demoA',[500,2000,2000,3210]);
  report([a,session('demoB',[250,900]),a],true);
});


// Show a synthetic report on the hosted page only.
if(location.protocol==='https:' && !$('files').files.length)$('demo').click();

// Translate only UI text. File contents and form values never enter the dictionary.
const uiWords = [
 [
  "支持 event_msg / token_count 累计快照。相同会话 ID 取末值最大的有效日志。合计上限 32 MiB。",
  "Reads event_msg / token_count snapshots. For duplicate IDs the largest final total wins. Limit 32 MiB per batch."
 ],
 [
  "下方是合成示例。选择自己的 JSONL 后，日志只在当前浏览器中读取。",
  "Start with sample data or select your JSONL files. Logs stay in this browser."
 ],
 [
  "统计采用会话末次累计值，不能推算剩余额度或账单。",
  "Totals use the last snapshot per session. They cannot tell you your remaining quota or bill."
 ],
 [
  "仅显示前 500 行，下载报告可查看全部。",
  "Showing 500 rows. Download the report for all rows."
 ],
 [
  "合计超过 32 MiB，请分批查看。",
  "Over 32 MiB. Please use smaller batches."
 ],
 [
  "Moonledger · 会话用量",
  "Moonledger · Session usage"
 ],
 [
  "会话用了多少 Token？",
  "How many tokens did you use?"
 ],
 [
  "累计 Token / 占比",
  "Tokens / Share"
 ],
 [
  "个空或不支持的文件，异常行",
  "empty or unsupported files · Invalid rows"
 ],
 [
  "一个文件只能包含一个会话。",
  "Only one session per file is supported."
 ],
 [
  "选择会话日志 · 可多选",
  "Session logs · Select one or more"
 ],
 [
  "设计 Codex 主题",
  "Design a Codex theme"
 ],
 [
  "合计超过安全整数范围。",
  "Total exceeds the safe integer range."
 ],
 [
  "未识别到有效累计值。",
  "No valid totals found. "
 ],
 [
  "请先选择会话日志。",
  "Select session logs first."
 ],
 [
  "累计 Token",
  "Total tokens"
 ],
 [
  "下载 JSON",
  "Export JSON"
 ],
 [
  "重新载入示例",
  "Load sample"
 ],
 [
  "下载 CSV",
  "Export CSV"
 ],
 [
  "，累计值回退",
  " · Counter resets"
 ],
 [
  "统计用量",
  "Analyze"
 ],
 [
  "用量分布",
  "Usage by session"
 ],
 [
  "有效会话",
  "Sessions"
 ],
 [
  "重复文件",
  "Duplicates"
 ],
 [
  "变动次数",
  "Changes"
 ],
 [
  "示例数据",
  "Sample data"
 ],
 [
  "其中缓存",
  "cached"
 ],
 [
  "其中推理",
  "reasoning"
 ],
 [
  " 次。",
  "."
 ],
 [
  "清空",
  "Clear"
 ],
 [
  "跳过",
  "Skipped"
 ],
 [
  "输入",
  "Input"
 ],
 [
  "输出",
  "Output"
 ],
 [
  "会话",
  "Session"
 ]
];
const uiOriginal = new WeakMap();
const uiLang = new URLSearchParams(location.search).get('lang');
let english = uiLang === 'en' || (uiLang !== 'zh' && location.protocol==='https:' && !navigator.language.startsWith('zh'));
function translateLabel(text) {
  for (const [zh,en] of uiWords) text = text.replaceAll(zh,en);
  return text;
}
function localizeNode(node) {
  if (!node.parentElement || node.parentElement.closest('script,style,textarea,pre')) return;
  const old=uiOriginal.get(node);
  const original=old && old.shown===node.data ? old.original : node.data;
  if (!/[一-鿿、。]/.test(original)) return;
  const shown=english ? translateLabel(original) : original;
  uiOriginal.set(node,{original,shown});
  if (node.data!==shown) node.data=shown;
}
function localizeTree(root) {
  if (root.nodeType===3) return localizeNode(root);
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()) localizeNode(walker.currentNode);
}
function applyLanguage(){
  document.documentElement.lang=english?'en':'zh-CN';
  document.getElementById('language').textContent=english?'中文':'English';
  localizeTree(document);
  for(const el of document.querySelectorAll('[aria-label],[title]')){
    for(const attr of ['aria-label','title']){
      if(!el.hasAttribute(attr))continue;
      const key='data-zh-'+attr;
      if(!el.hasAttribute(key))el.setAttribute(key,el.getAttribute(attr));
      el.setAttribute(attr,english?translateLabel(el.getAttribute(key)):el.getAttribute(key));
    }
  }
  for(const el of document.links){
    if(el.getAttribute('href').startsWith('https://github.com/'))continue;
    const href=el.getAttribute('href').split('#');
    el.setAttribute('href',href[0].split('?')[0]+'?lang='+(english?'en':'zh')+(href.length>1?'#'+href[1]:''));
  }
}
document.getElementById('language').onclick=()=>{
  english=!english;
  if(location.protocol==='https:')history.replaceState(null,'','?lang='+(english?'en':'zh')+location.hash);
  applyLanguage();
};
applyLanguage();
new MutationObserver(changes=>{
  for(const change of changes){
    if(change.type==='characterData')localizeNode(change.target);
    else for(const node of change.addedNodes)localizeTree(node);
  }
}).observe(document.body,{subtree:true,childList:true,characterData:true});
