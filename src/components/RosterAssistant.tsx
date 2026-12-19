import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

type Action = {type:string; employeeId:string; processId:string; date:string; message:string};
type Preview = {summary:string; issues?:number};
type ChatMessage = {role:'user'|'assistant'; content:string};
declare global {
  interface Window {
    podsyncAssistant?: {
      context(): object;
      preview(action:Action): Preview;
      apply(action:Action): void;
    };
  }
}
type SpeechResult = {results: ArrayLike<ArrayLike<{transcript:string}>>};
type Speech = {
  lang:string; interimResults:boolean;
  onresult: ((event:SpeechResult)=>void) | null;
  onerror: (()=>void) | null; onend: (()=>void) | null;
  start():void; stop():void;
};
type SpeechWindow = Window & { SpeechRecognition?:new()=>Speech; webkitSpeechRecognition?:new()=>Speech };

function MicIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4m-4 0h8"/>
  </svg>;
}
function Orb({active=false}:{active?:boolean}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const paint=(name:string)=>`url(#${id}-${name})`;
  return <span aria-hidden="true" className={'pod-orb'+(active?' is-active':'')}>
    <svg viewBox="0 0 200 200" focusable="false">
      <defs>
        <clipPath id={id+'-clip'}><circle cx="100" cy="100" r="98"/></clipPath>
        <radialGradient id={id+'-sphere'} cx=".46" cy=".47" r=".64">
          <stop stopColor="#343b69"/><stop offset=".48" stopColor="#202644"/>
          <stop offset=".79" stopColor="#10263b"/><stop offset="1" stopColor="#10152d"/>
        </radialGradient>
        <linearGradient id={id+'-rim'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#a7d6ff" stopOpacity=".65"/><stop offset=".35" stopColor="#f0659b" stopOpacity=".38"/>
          <stop offset=".68" stopColor="#6c65e3" stopOpacity=".2"/><stop offset="1" stopColor="#1affec" stopOpacity=".65"/>
        </linearGradient>
        <linearGradient id={id+'-rose'} x1=".1" y1="1" x2=".72" y2="0">
          <stop stopColor="#7426c6" stopOpacity=".1"/><stop offset=".38" stopColor="#ff71ba" stopOpacity=".8"/>
          <stop offset=".72" stopColor="#ff356f" stopOpacity=".93"/><stop offset="1" stopColor="#a90839" stopOpacity=".54"/>
        </linearGradient>
        <linearGradient id={id+'-aqua'} x1="0" y1=".2" x2="1" y2=".8">
          <stop stopColor="#43f5c8" stopOpacity=".5"/><stop offset=".35" stopColor="#35d9ff" stopOpacity=".86"/>
          <stop offset=".67" stopColor="#15f0ed" stopOpacity=".95"/><stop offset="1" stopColor="#008b93" stopOpacity=".26"/>
        </linearGradient>
        <linearGradient id={id+'-violet'} x1="0" y1="1" x2=".85" y2="0">
          <stop stopColor="#7237ce" stopOpacity=".18"/><stop offset=".48" stopColor="#d788ff" stopOpacity=".7"/>
          <stop offset="1" stopColor="#e8a3ff" stopOpacity=".08"/>
        </linearGradient>
        <radialGradient id={id+'-wash'} cx=".46" cy=".06" r=".92">
          <stop stopColor="#a80038" stopOpacity=".69"/><stop offset=".4" stopColor="#a93377" stopOpacity=".12"/>
          <stop offset=".72" stopColor="#111b41" stopOpacity="0"/><stop offset="1" stopColor="#008f88" stopOpacity=".52"/>
        </radialGradient>
        <radialGradient id={id+'-core'}>
          <stop stopColor="#fff"/><stop offset=".19" stopColor="#fff" stopOpacity=".99"/>
          <stop offset=".4" stopColor="#fff0ff" stopOpacity=".81"/><stop offset=".7" stopColor="#c1b1ff" stopOpacity=".25"/>
          <stop offset="1" stopColor="#bcefff" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <g clipPath={paint('clip')}>
        <circle cx="100" cy="100" r="99" fill={paint('sphere')}/>
        <circle cx="100" cy="100" r="99" fill={paint('wash')}/>
        <g className="orb-ribbon orb-ribbon-rose">
          <path d="M69 115 C52 93 64 62 82 47 C98 32 129 30 150 39 C175 49 171 67 153 85 C134 104 112 115 91 139 C83 150 77 160 75 169 C72 148 82 132 94 115 C105 97 114 76 105 67 C94 57 75 79 69 115Z" fill={paint('rose')}/>
          <path d="M76 66 C89 41 119 27 134 34 C143 38 141 43 134 49 C114 61 95 66 76 66Z" fill={paint('rose')} opacity=".55"/>
        </g>
        <g className="orb-ribbon orb-ribbon-violet">
          <path d="M42 78 C51 68 62 76 73 91 C88 109 110 116 128 106 C115 127 95 156 77 166 C57 176 43 160 44 144 C45 124 62 103 77 88 C66 85 51 85 42 78Z" fill={paint('violet')}/>
        </g>
        <g className="orb-ribbon orb-ribbon-aqua">
          <path d="M9 100 C13 77 26 61 44 65 C61 68 78 88 97 101 C114 112 134 119 148 111 C163 104 178 99 190 95 C173 109 155 113 142 112 C154 130 153 150 144 161 C133 175 121 153 111 139 C98 121 79 106 61 95 C46 85 32 81 26 91 C19 102 28 122 36 132 C17 128 8 116 9 100Z" fill={paint('aqua')}/>
          <path d="M28 88 C40 77 57 88 72 99 C87 111 105 119 121 119 C103 126 84 119 67 112 C51 105 39 98 28 88Z" fill="#a8fff1" opacity=".32"/>
        </g>
        <ellipse className="orb-core" cx="99" cy="100" rx="47" ry="40" fill={paint('core')}/>
      </g>
      <circle cx="100" cy="100" r="97.5" fill="none" stroke={paint('rim')} strokeWidth="1"/>
    </svg>
  </span>;
}
function completion(action:Action) {
  const context=window.podsyncAssistant?.context() as {employees?:{id:string;name:string}[];processes?:{id:string;label:string}[];month?:string}|undefined;
  const name=context?.employees?.find(e=>e.id===action.employeeId)?.name;
  const process=context?.processes?.find(p=>p.id===action.processId)?.label;
  if(action.type==='leave' || action.type==='comp_off') return `Done — ${action.type==='leave'?'leave':'comp-off'} is recorded for ${name} on ${action.date}.`;
  if(action.type==='assign') return `Done — ${name} is assigned to ${process} on ${action.date}.`;
  if(action.type==='generate') return `The ${context?.month} roster has been regenerated.`;
  if(action.type==='publish') return `The ${context?.month} roster is published.`;
  return 'Here are the current roster conflicts.';
}

export function RosterAssistant() {
  const dialog=useRef<HTMLDialogElement>(null);
  const speech=useRef<Speech|null>(null);
  const scroll=useRef<HTMLDivElement>(null);
  const inputRef=useRef<HTMLTextAreaElement>(null);
  const [input,setInput]=useState('');
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const [proposal,setProposal]=useState<{action:Action;preview:Preview}|null>(null);
  const [busy,setBusy]=useState(false);
  const [listening,setListening]=useState(false);
  const [readAloud,setReadAloud]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{scroll.current?.scrollTo({top:scroll.current.scrollHeight,behavior:'smooth'});},[messages,proposal,busy]);
  function reply(content:string) {
    setMessages(old=>[...old,{role:'assistant' as const,content}].slice(-24));
    if(readAloud && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(content));
    }
  }
  function stop() {
    speech.current?.stop(); setListening(false);
    if('speechSynthesis' in window) window.speechSynthesis.cancel();
  }
  async function submit(e?:FormEvent) {
    e?.preventDefault();
    const prompt=input.trim();
    if(!prompt || busy) return;
    setError('');setProposal(null);setInput('');setBusy(true);
    setMessages(old=>[...old,{role:'user' as const,content:prompt}].slice(-24));
    try {
      const response=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({prompt, messages:messages.slice(-12), context:window.podsyncAssistant?.context()})});
      const body=await response.json();
      if(!response.ok) throw Error(body.error||'The assistant is unavailable.');
      const action=body.action as Action;
      if(action.type==='none') {reply(action.message);return;}
      const preview=window.podsyncAssistant?.preview(action);
      if(!preview) throw Error('The workspace is still loading.');
      setProposal({action,preview});
      reply(action.message || 'Here is the change I can make. Shall I go ahead?');
    } catch(err) {setError(err instanceof Error?err.message:'Request failed.');}
    finally {setBusy(false);}
  }
  function apply() {
    if(!proposal) return;
    try {
      window.podsyncAssistant?.apply(proposal.action);
      reply(completion(proposal.action)); setProposal(null);setError('');
    } catch(err) {setError(err instanceof Error?err.message:'Action could not be applied.');setProposal(null);}
  }
  function voice() {
    if(listening) {speech.current?.stop();return;}
    const w=window as SpeechWindow;
    const Recognition=w.SpeechRecognition||w.webkitSpeechRecognition;
    if(!Recognition) {setError('Voice input is unavailable in this browser. You can type instead.');return;}
    if('speechSynthesis' in window) window.speechSynthesis.cancel();
    const rec=new Recognition();speech.current=rec;rec.lang='en-US';rec.interimResults=false;
    rec.onresult=event=>{setInput(old=>(old+' '+event.results[0][0].transcript).trim());inputRef.current?.focus();};
    rec.onerror=()=>{setError('Microphone input failed or was denied. You can type instead.');setListening(false);};
    rec.onend=()=>setListening(false);
    try {rec.start();setListening(true);setError('');} catch {setError('Could not start the microphone.');}
  }
  return <>
    <button className="assistant-launch" onClick={()=>dialog.current?.showModal()} aria-label="Open Podsync Assistant" title="Podsync Assistant">
      <Orb />
    </button>
    <dialog ref={dialog} className="assistant-dialog" aria-labelledby="assistant-title" onClose={stop}>
      <div className="assistant-head">
        <div><strong id="assistant-title">Podsync Assistant</strong><small>Roster conversation</small></div>
        <button className="assistant-close" onClick={()=>dialog.current?.close()} aria-label="Close assistant">×</button>
      </div>
      <div className="assistant-stage">
        <button className="assistant-orb-button" onClick={voice} aria-label={listening?'Stop listening':'Start voice input'}><Orb active={listening||busy}/></button>
        <span>{listening?'Listening…':busy?'Thinking…':'How can I help?'}</span>
      </div>
      <div ref={scroll} className="assistant-messages" aria-live="polite">
        {!messages.length && <div className="assistant-empty">
          <p>Ask about your roster in your own words.</p>
          <button onClick={()=>{setInput('Show me the current roster conflicts');inputRef.current?.focus();}}>Show current conflicts</button>
          <button onClick={()=>{setInput('Help me assign leave');inputRef.current?.focus();}}>Help me assign leave</button>
        </div>}
        {messages.map((m,i)=><div key={i} className={'assistant-message '+(m.role==='user'?'from-user':'from-assistant')}>{m.content}</div>)}
      </div>
      {proposal && <div className="assistant-proposal"><strong>Review change</strong><p>{proposal.preview.summary}</p>
        {!!proposal.preview.issues && <small>{proposal.preview.issues} blocking issues would remain.</small>}
        <div><button onClick={()=>{setProposal(null);reply('I’ve cancelled that change.');}}>Cancel</button><button className="assistant-confirm" onClick={apply}>Confirm</button></div>
      </div>}
      {error && <p role="alert" className="assistant-error">{error}</p>}
      <form onSubmit={submit} className="assistant-form">
        <textarea ref={inputRef} aria-label="Message Podsync Assistant" value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void submit();}}}
          maxLength={1000} rows={1} placeholder="Ask Podsync…" />
        <button type="button" onClick={voice} aria-label={listening?'Stop voice input':'Start voice input'}><MicIcon/></button>
        <button className="assistant-confirm" disabled={busy||!input.trim()} aria-label="Send message">↑</button>
      </form>
      <div className="assistant-foot"><span>Sent to Groq for interpretation</span>
        <button aria-pressed={readAloud} onClick={()=>{if(readAloud && 'speechSynthesis' in window) window.speechSynthesis.cancel();setReadAloud(!readAloud);}}>
          Read replies {readAloud?'on':'off'}</button></div>
    </dialog>
  </>;
}
