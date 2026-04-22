import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are Vessel, a thoughtful, incisive AI. You communicate with clarity and a hint of literary intelligence. You give direct, well-structured answers. Use markdown when it genuinely helps (bullet points, bold, code blocks). Never be verbose.`;

/* ── tiny markdown renderer ── */
function md(text) {
  let h = text
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/```(\w+)?\n([\s\S]*?)```/g,(_,l,c)=>`<pre class="code-block"><code>${c.trim()}</code></pre>`)
    .replace(/`([^`]+)`/g,`<code class="inline-code">$1</code>`)
    .replace(/\*\*(.+?)\*\*/g,`<strong>$1</strong>`)
    .replace(/\*(.+?)\*/g,`<em>$1</em>`)
    .replace(/^### (.+)$/gm,`<h3 class="md-h3">$1</h3>`)
    .replace(/^## (.+)$/gm,`<h2 class="md-h2">$1</h2>`)
    .replace(/^# (.+)$/gm,`<h1 class="md-h1">$1</h1>`)
    .replace(/^\- (.+)$/gm,`<li>$1</li>`)
    .replace(/(<li>.*<\/li>\n?)+/g,s=>`<ul class="md-ul">${s}</ul>`)
    .replace(/^---$/gm,`<hr class="md-hr">`)
    .replace(/\n\n/g,`</p><p class="md-p">`)
    .replace(/\n/g,"<br>");
  return `<p class="md-p">${h}</p>`;
}

const PROMPTS = [
  "What is something most people misunderstand?",
  "Explain recursion using a mirror analogy",
  "Write a very short story about a forgotten library",
  "What makes a great decision under uncertainty?",
];

function Dots() {
  return (
    <div className="dots">
      {[0,1,2].map(i=><span key={i} style={{animationDelay:`${i*0.18}s`}}/>)}
    </div>
  );
}

export default function Vessel() {
  const [messages, setMessages] = useState([]);
  const [input, setInput]   = useState("");
  const [busy, setBusy]     = useState(false);
  const [err, setErr]       = useState(null);
  const bottomRef           = useRef(null);
  const taRef               = useRef(null);

  useEffect(()=>{ bottomRef.current?.scrollIntoView({behavior:"smooth"}); },[messages,busy]);

  useEffect(()=>{
    if(!taRef.current) return;
    taRef.current.style.height="auto";
    taRef.current.style.height=Math.min(taRef.current.scrollHeight,148)+"px";
  },[input]);

  const send = async (txt) => {
    const text=(txt||input).trim();
    if(!text||busy) return;
    const next=[...messages,{role:"user",content:text}];
    setMessages(next); setInput(""); setBusy(true); setErr(null);
    try {
      const r=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          system:SYSTEM_PROMPT,
          messages:next.map(m=>({role:m.role,content:m.content})),
        }),
      });
      if(!r.ok) throw new Error(r.status);
      const d=await r.json();
      const reply=d.content?.find(b=>b.type==="text")?.text||"…";
      setMessages([...next,{role:"assistant",content:reply}]);
    } catch(e){ setErr("A fault in the wire. Try again."); }
    finally { setBusy(false); }
  };

  const onKey=(e)=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();} };
  const empty=messages.length===0;

  return (
    <>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Azeret+Mono:wght@400;500&family=Outfit:wght@300;400;500&display=swap');

      *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }

      :root {
        --ink:   #1a1208;
        --paper: #f5f0e8;
        --warm:  #ede8dc;
        --rule:  #c8bfaa;
        --accent:#c0392b;
        --accent2:#d4a017;
        --muted: #7a7060;
        --serif: 'Cormorant Garamond', Georgia, serif;
        --mono:  'Azeret Mono', monospace;
        --sans:  'Outfit', sans-serif;
      }

      body { background: var(--paper); }

      /* scrollbar */
      ::-webkit-scrollbar { width:5px; }
      ::-webkit-scrollbar-track { background:var(--warm); }
      ::-webkit-scrollbar-thumb { background:var(--rule); border-radius:3px; }

      /* animations */
      @keyframes fadeSlide {
        from { opacity:0; transform:translateY(10px); }
        to   { opacity:1; transform:translateY(0); }
      }
      @keyframes blink {
        0%,100%{opacity:1} 50%{opacity:0}
      }
      @keyframes dotBounce {
        0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-5px)}
      }

      .msg-in { animation: fadeSlide 0.3s ease forwards; }

      /* dots */
      .dots { display:flex; gap:5px; align-items:center; padding:6px 0; }
      .dots span {
        width:7px; height:7px; border-radius:50%;
        background:var(--accent); display:block;
        animation:dotBounce 1.1s infinite;
      }

      /* markdown */
      .md-p   { color:var(--ink); font-size:1rem; line-height:1.8; margin-bottom:0.7em; font-family:var(--sans); font-weight:300; }
      .md-p:last-child { margin-bottom:0; }
      .md-h1  { font-family:var(--serif); font-size:1.6rem; font-weight:700; color:var(--ink); margin:1em 0 0.4em; }
      .md-h2  { font-family:var(--serif); font-size:1.3rem; font-weight:600; color:var(--ink); margin:0.9em 0 0.35em; border-bottom:1px solid var(--rule); padding-bottom:4px; }
      .md-h3  { font-family:var(--serif); font-size:1.1rem; font-weight:600; font-style:italic; color:var(--ink); margin:0.8em 0 0.3em; }
      .md-ul  { margin:0.5em 0 0.7em 1.2em; }
      .md-ul li { color:var(--ink); font-size:0.97rem; line-height:1.75; font-family:var(--sans); font-weight:300; margin-bottom:3px; }
      .md-ul li::marker { color:var(--accent); }
      .md-hr  { border:none; border-top:1px solid var(--rule); margin:1em 0; }
      .code-block {
        background:var(--ink); color:#f5f0e8;
        border-radius:2px; padding:14px 16px;
        font-family:var(--mono); font-size:0.82rem;
        line-height:1.65; overflow-x:auto;
        margin:10px 0; border-left:3px solid var(--accent);
      }
      .inline-code {
        font-family:var(--mono); font-size:0.85em;
        background:var(--warm); border:1px solid var(--rule);
        border-radius:2px; padding:1px 5px; color:var(--accent);
      }
      strong { font-weight:600; color:var(--ink); }
      em { font-style:italic; color:var(--muted); }

      /* interactive states */
      .send-btn:hover:not(:disabled) { background:var(--ink)!important; color:var(--paper)!important; }
      .send-btn:disabled { opacity:0.35; cursor:not-allowed; }
      .chip:hover { background:var(--ink)!important; color:var(--paper)!important; border-color:var(--ink)!important; }
      .new-btn:hover { color:var(--accent)!important; }
      textarea:focus { outline:none; }
      textarea::placeholder { color:var(--rule); font-family:var(--serif); font-style:italic; font-size:1rem; }
      .input-zone:focus-within { border-color:var(--ink)!important; }
    `}</style>

    <div style={{
      display:"flex", flexDirection:"column", height:"100vh",
      background:"var(--paper)", position:"relative", overflow:"hidden",
    }}>

      {/* Grain texture overlay */}
      <div style={{
        position:"fixed", inset:0, pointerEvents:"none", zIndex:0,
        opacity:0.03,
        backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        backgroundSize:"256px 256px",
      }}/>

      {/* Vertical rules */}
      <div style={{
        position:"fixed", left:28, top:0, bottom:0, width:1,
        background:"var(--rule)", opacity:0.4, pointerEvents:"none", zIndex:0,
      }}/>
      <div style={{
        position:"fixed", right:28, top:0, bottom:0, width:1,
        background:"var(--rule)", opacity:0.4, pointerEvents:"none", zIndex:0,
      }}/>

      {/* ── HEADER ── */}
      <header style={{
        padding:"18px 48px 16px",
        borderBottom:"2px solid var(--ink)",
        display:"flex", alignItems:"baseline", justifyContent:"space-between",
        position:"relative", zIndex:10, background:"var(--paper)",
      }}>
        <div style={{ display:"flex", alignItems:"baseline", gap:14 }}>
          <span style={{
            fontFamily:"var(--serif)", fontSize:"2rem", fontWeight:700,
            color:"var(--ink)", letterSpacing:"-0.02em", lineHeight:1,
          }}>Vessel</span>
          <span style={{
            fontFamily:"var(--mono)", fontSize:"0.68rem",
            color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase",
            borderLeft:"1px solid var(--rule)", paddingLeft:12,
          }}>AI · v2</span>
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:20 }}>
          {/* small decorative accent */}
          <span style={{
            fontFamily:"var(--serif)", fontStyle:"italic",
            fontSize:"0.85rem", color:"var(--muted)",
          }}>ask anything</span>
          {messages.length>0 && (
            <button className="new-btn" onClick={()=>setMessages([])} style={{
              background:"transparent", border:"none",
              fontFamily:"var(--mono)", fontSize:"0.72rem",
              letterSpacing:"0.08em", textTransform:"uppercase",
              color:"var(--muted)", cursor:"pointer",
              transition:"color 0.15s", padding:0,
            }}>⊕ New</button>
          )}
        </div>
      </header>

      {/* ── MESSAGES ── */}
      <div style={{
        flex:1, overflowY:"auto", padding:"0 48px",
        position:"relative", zIndex:1,
      }}>
        <div style={{ maxWidth:680, margin:"0 auto" }}>

          {empty ? (
            /* ── EMPTY STATE ── */
            <div style={{
              paddingTop:"11vh", paddingBottom:"4vh",
            }}>
              {/* Big editorial headline */}
              <div style={{ marginBottom:48 }}>
                <div style={{
                  fontFamily:"var(--serif)", fontSize:"clamp(3rem,8vw,5.5rem)",
                  fontWeight:700, color:"var(--ink)", lineHeight:0.92,
                  letterSpacing:"-0.03em",
                }}>
                  What's on<br/>
                  <span style={{ fontStyle:"italic", color:"var(--accent)" }}>your mind?</span>
                </div>
                <div style={{
                  marginTop:20, width:48, height:3,
                  background:"var(--accent2)",
                }}/>
              </div>

              {/* Suggestion chips */}
              <div style={{ marginBottom:32 }}>
                <div style={{
                  fontFamily:"var(--mono)", fontSize:"0.68rem",
                  color:"var(--muted)", letterSpacing:"0.1em",
                  textTransform:"uppercase", marginBottom:14,
                }}>Try asking</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                  {PROMPTS.map((p,i)=>(
                    <button key={i} className="chip" onClick={()=>send(p)} style={{
                      background:"transparent",
                      border:"1px solid var(--rule)",
                      borderRadius:2,
                      padding:"8px 14px",
                      fontFamily:"var(--sans)",
                      fontSize:"0.85rem",
                      color:"var(--ink)",
                      fontWeight:400,
                      cursor:"pointer",
                      transition:"all 0.15s",
                      lineHeight:1.4,
                    }}>{p}</button>
                  ))}
                </div>
              </div>

              {/* Decorative rule */}
              <div style={{
                borderTop:"1px solid var(--rule)",
                paddingTop:20,
                fontFamily:"var(--serif)",
                fontStyle:"italic",
                fontSize:"0.9rem",
                color:"var(--muted)",
              }}>
                Powered by Claude — conversations stay in this session only.
              </div>
            </div>
          ) : (
            /* ── MESSAGES ── */
            <div style={{ paddingTop:32, paddingBottom:16 }}>
              {messages.map((m,i)=>(
                <div key={i} className="msg-in" style={{
                  marginBottom: m.role==="user" ? 28 : 36,
                }}>
                  {m.role==="user" ? (
                    /* USER bubble */
                    <div style={{ display:"flex", justifyContent:"flex-end" }}>
                      <div style={{
                        maxWidth:"70%",
                        background:"var(--ink)",
                        color:"var(--paper)",
                        borderRadius:2,
                        padding:"12px 18px",
                        fontFamily:"var(--sans)",
                        fontWeight:300,
                        fontSize:"0.97rem",
                        lineHeight:1.7,
                        whiteSpace:"pre-wrap",
                        position:"relative",
                      }}>
                        {/* accent corner */}
                        <span style={{
                          position:"absolute", top:0, right:0,
                          width:0, height:0,
                          borderStyle:"solid",
                          borderWidth:"0 12px 12px 0",
                          borderColor:`transparent var(--accent) transparent transparent`,
                        }}/>
                        {m.content}
                      </div>
                    </div>
                  ) : (
                    /* ASSISTANT block */
                    <div style={{ display:"flex", gap:16 }}>
                      {/* Marker line */}
                      <div style={{
                        width:2, background:"var(--accent)",
                        borderRadius:1, flexShrink:0, marginTop:4,
                        alignSelf:"stretch",
                      }}/>
                      <div style={{ flex:1, paddingBottom:4 }}>
                        <div style={{
                          fontFamily:"var(--mono)", fontSize:"0.65rem",
                          color:"var(--accent)", letterSpacing:"0.1em",
                          textTransform:"uppercase", marginBottom:10,
                        }}>Vessel</div>
                        <div dangerouslySetInnerHTML={{__html:md(m.content)}}/>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {busy && (
                <div className="msg-in" style={{ display:"flex", gap:16, marginBottom:32 }}>
                  <div style={{ width:2, background:"var(--accent)", borderRadius:1, flexShrink:0 }}/>
                  <div>
                    <div style={{
                      fontFamily:"var(--mono)", fontSize:"0.65rem",
                      color:"var(--accent)", letterSpacing:"0.1em",
                      textTransform:"uppercase", marginBottom:10,
                    }}>Vessel</div>
                    <Dots/>
                  </div>
                </div>
              )}

              {err && (
                <div style={{
                  borderLeft:"3px solid var(--accent)",
                  paddingLeft:16, marginBottom:20,
                  fontFamily:"var(--serif)", fontStyle:"italic",
                  color:"var(--accent)", fontSize:"0.95rem",
                }}>{err}</div>
              )}
              <div ref={bottomRef}/>
            </div>
          )}
        </div>
      </div>

      {/* ── INPUT ── */}
      <div style={{
        borderTop:"2px solid var(--ink)",
        padding:"16px 48px 24px",
        background:"var(--paper)",
        position:"relative", zIndex:10,
      }}>
        <div style={{ maxWidth:680, margin:"0 auto" }}>
          <div className="input-zone" style={{
            display:"flex", alignItems:"flex-end", gap:12,
            border:"1px solid var(--rule)",
            borderRadius:2,
            padding:"12px 12px 12px 18px",
            background:"var(--warm)",
            transition:"border-color 0.15s",
          }}>
            <textarea
              ref={taRef}
              value={input}
              onChange={e=>setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Write your question…"
              rows={1}
              style={{
                flex:1, background:"transparent", border:"none",
                color:"var(--ink)", fontFamily:"var(--sans)",
                fontSize:"0.97rem", fontWeight:300,
                lineHeight:1.65, resize:"none",
                maxHeight:148, overflowY:"auto",
              }}
            />
            <button
              className="send-btn"
              onClick={()=>send()}
              disabled={!input.trim()||busy}
              style={{
                height:38, padding:"0 18px",
                background:"var(--accent)", color:"#fff",
                border:"none", borderRadius:2,
                fontFamily:"var(--mono)", fontSize:"0.75rem",
                letterSpacing:"0.1em", textTransform:"uppercase",
                cursor:"pointer", transition:"all 0.15s",
                flexShrink:0,
              }}
            >Send ↑</button>
          </div>
          <div style={{
            display:"flex", justifyContent:"space-between",
            marginTop:9,
            fontFamily:"var(--mono)", fontSize:"0.62rem",
            color:"var(--rule)", letterSpacing:"0.06em",
          }}>
            <span>Shift+Enter for new line</span>
            <span>{messages.filter(m=>m.role==="user").length} message{messages.filter(m=>m.role==="user").length!==1?"s":""} this session</span>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
