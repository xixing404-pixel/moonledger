'use strict';
// Each input is a complete session. Repeated cumulative snapshots add no tokens.
function summarize(files) {
  const rows=[], seen=new Map();
  let ignored=0, duplicates=0, invalid=0, resets=0;
  for(const text of files){
    let previous=0, session='', events=0, details={};
    for(const line of text.split(/\r?\n/)){
      if(!line.trim())continue;
      let item;
      try{item=JSON.parse(line.trim())}catch{invalid++;continue}
      const p=item?.payload;
      if(item?.type==='session_meta' && typeof p?.id==='string'){
        if(session && session!==p.id)throw Error('一个文件只能包含一个会话。');
        session=p.id;
        continue;
      }
      if(item?.type!=='event_msg'||p?.type!=='token_count'||!p.info)continue;
      const n=p.info.total_token_usage?.total_tokens;
      if(!Number.isSafeInteger(n)||n<0){invalid++;continue}
      if(n<previous)resets++;
      if(n!==previous)events++;
      previous=n;
      details={};
      const usage=p.info.total_token_usage;
      for(const key of ['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']){
        if(Number.isSafeInteger(usage[key])&&usage[key]>=0)details[key]=usage[key];
      }
    }
    if(!events){ignored++;continue}
    const prior=session && seen.get(session);
    if(prior){
      duplicates++;
      if(previous<=prior.tokens)continue;
      Object.assign(prior,{tokens:previous,changes:events,details});
      continue;
    }
    const row={session:rows.length+1,tokens:previous,changes:events,details};
    if(session)seen.set(session,row);
    rows.push(row);
  }
  const total=rows.reduce((s,r)=>s+r.tokens,0);
  if(!Number.isSafeInteger(total))throw Error('合计超过安全整数范围。');
  return {total,rows,ignored,duplicates,invalid,resets};
}
if(typeof module!=='undefined')module.exports=summarize;
