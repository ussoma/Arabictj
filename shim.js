/* Мустақил (бе claude.ai): AI ва субтитрҳо тавассути Worker, садо тавассути браузер */
(function(){
  if(window.claude) return;
  const W=()=>{let u='';try{u=localStorage.getItem('ab_worker')||''}catch(e){}return (u||window.ARABIYA_CONFIG?.workerUrl||'').replace(/\/+$/,'')};
  window.ARABIYA_WORKER=W;
  async function ask(input,opts){
    const w=W();if(!w)throw{code:'not_granted'};
    const messages=typeof input==='string'?[{role:'user',content:input}]:input;
    const r=await fetch(w+'/ai',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages,tier:opts?.modelTier||'default'}),signal:opts?.signal});
    let j={};try{j=await r.json()}catch(e){}
    if(!r.ok)throw{code:r.status===429?'rate_limited':'error',message:j.error||r.statusText};
    const text=String(j.text||'');opts?.onText?.({text,delta:text});return{text,truncated:false};
  }
  const sample=Object.assign((i,o)=>ask(i,o),{json:async(i,o)=>{const p=typeof i==='string'?i+'\n\nФақат як JSON-и дуруст баргардон, бе ягон матни дигар.':i;const {text}=await ask(p,o);
    const a=text.indexOf('{'),b=text.lastIndexOf('}');if(a<0||b<a)throw{code:'error',message:'JSON нест'};return JSON.parse(text.slice(a,b+1))},limits:async()=>({images:false})});
  let voice=null;
  const pickVoice=()=>{try{const vs=speechSynthesis.getVoices();voice=vs.find(v=>/^ar/i.test(v.lang))||null}catch(e){}};
  if('speechSynthesis' in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice}
  const tts='speechSynthesis' in window?{speak:t=>new Promise((res,rej)=>{const u=new SpeechSynthesisUtterance(String(t));u.lang='ar-SA';if(voice)u.voice=voice;u.rate=.9;u.onend=res;u.onerror=e=>rej({code:'error'});speechSynthesis.cancel();speechSynthesis.speak(u)}),stop:()=>speechSynthesis.cancel(),onState(){},setRate(){}}:null;
  window.claude={use:async n=>n==='sample'?(W()?sample:null):n==='tts'?tts:null};
})();
