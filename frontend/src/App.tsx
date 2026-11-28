import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity, Bot, Boxes, ChevronRight, Cpu, Database, FlaskConical,
  Gauge, History, LayoutDashboard, Menu, Plus, Radar, Search, Settings,
  Sparkles, Upload, X,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './App.css'

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:8000'

const nav = [
  { to: '/', label: 'Command', icon: LayoutDashboard },
  { to: '/factory', label: 'Agent Factory', icon: Cpu },
  { to: '/library', label: 'Agent Library', icon: Bot },
  { to: '/lab', label: 'Evaluation Lab', icon: FlaskConical },
  { to: '/history', label: 'Run History', icon: History },
]

function Shell() {
  const [collapsed, setCollapsed] = useState(false)
  return <div className="app-shell">
    <aside className={collapsed ? 'sidebar collapsed' : 'sidebar'}>
      <button className="brand" aria-label="FORGEAI home" onClick={() => location.assign('/')}>
        <div className="brand-mark"><Boxes size={19}/></div>
        {!collapsed && <div><strong>FORGE<span>AI</span></strong><small>AUTONOMOUS FACTORY</small></div>}
      </button>
      <nav>
        {nav.map(({to,label,icon:Icon}) => <NavLink key={to} to={to} end={to === '/'} className={({isActive}) => isActive ? 'nav-item active' : 'nav-item'}>
          <Icon size={18}/>{!collapsed && <span>{label}</span>}
        </NavLink>)}
      </nav>
      <div className="sidebar-foot">
        <button className="nav-item"><Settings size={18}/>{!collapsed && <span>System</span>}</button>
        <button className="collapse" onClick={() => setCollapsed(!collapsed)}><Menu size={17}/></button>
      </div>
    </aside>
    <main>
      <header className="topbar">
        <div className="breadcrumb">FORGEAI <ChevronRight size={13}/> <span>CONTROL PLANE</span></div>
        <div className="top-actions">
          <button className="icon-button"><Search size={17}/></button>
          <div className="status"><i/> ENGINE ONLINE</div>
          <button className="avatar">AK</button>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Dashboard/>}/>
        <Route path="/factory" element={<Factory/>}/>
        <Route path="/library" element={<Library/>}/>
        <Route path="/lab" element={<EvaluationLab/>}/>
        <Route path="/history" element={<HistoryPage/>}/>
        <Route path="/chat/:runId" element={<ChatPage/>}/>
      </Routes>
    </main>
  </div>
}

function Metric({label,value,change,icon:Icon,cyan=false}:{label:string,value:string,change:string,icon:any,cyan?:boolean}) {
  return <motion.div className="metric-card" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
    <div className="metric-top"><span>{label}</span><div className={cyan?'metric-icon cyan':'metric-icon'}><Icon size={17}/></div></div>
    <div className="metric-value">{value}</div>
    <div className="metric-change"><span>{change}</span><small> / 30 DAYS</small></div>
  </motion.div>
}

function Dashboard() {
  const navigate = useNavigate()
  const [metrics, setMetrics] = useState<any>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch(API_BASE + '/api/metrics')
        const data = await response.json()
        if (!response.ok) throw new Error(data.detail || 'Failed to fetch metrics')
        setMetrics(data)
      } catch (error) {
        console.error(error)
      }
    }
    fetchData()
  }, [])

  return <div className="page">
    <div className="page-heading"><div><p className="eyebrow">FACTORY OVERVIEW</p><h1>Command Center</h1></div>
      <button className="primary" onClick={() => navigate('/factory')}><Plus size={17}/> NEW AGENT RUN</button>
    </div>
    <section className="metrics">
      <Metric label="TOTAL AGENTS" value={metrics?.total_agents ?? '0'} change="—" icon={Bot}/>
      <Metric label="AVG. QUALITY" value={metrics?.avg_quality ?? '—'} change="Awaiting data" icon={Gauge} cyan/>
      <Metric label="OPTIMIZATION LOOPS" value={metrics?.optimization_loops ?? '0'} change="—" icon={Activity}/>
      <Metric label="DEPLOYED" value={metrics?.deployed ?? '0'} change="—" icon={Sparkles} cyan/>
    </section>
    <section className="dashboard-grid">
      <div className="panel performance"><div className="panel-heading"><div><p>PERFORMANCE</p><h2>Agent quality index</h2></div><span className="live"><i/> LIVE</span></div>
        <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={metrics?.performance ?? []}><defs><linearGradient id="cyan" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#58e6d2" stopOpacity=".28"/><stop offset="100%" stopColor="#58e6d2" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#20262a" vertical={false}/><XAxis dataKey="day" tick={{fill:'#657078',fontSize:10}} axisLine={false} tickLine={false}/><YAxis hide/><Tooltip contentStyle={{background:'#101416',border:'1px solid #263136',borderRadius:8}}/><Area type="monotone" dataKey="score" stroke="#58e6d2" strokeWidth={2} fill="url(#cyan)"/></AreaChart></ResponsiveContainer></div>
      </div>
      <div className="panel activity"><div className="panel-heading"><div><p>PIPELINE</p><h2>Factory activity</h2></div></div>
        <div className="pipeline">
          {['Requirements','Groundability','Generation','Evaluation','Optimization'].map((x,i)=><div className="pipe-row" key={x}><span className="pipe-index">0{i+1}</span><div><strong>{x}</strong><small>READY</small></div><div className="pipe-line"/></div>)}
        </div>
      </div>
    </section>
    <section className="panel recent"><div className="panel-heading"><div><p>RECENT RUNS</p><h2>Factory executions</h2></div><button className="text-button" onClick={() => navigate('/history')}>VIEW ALL <ChevronRight size={14}/></button></div>
      <div className="empty"><div className="empty-icon"><Database size={22}/></div><div><strong>No factory runs yet</strong><p>Start a run to generate and evaluate a specialized agent.</p></div><button className="secondary" onClick={() => navigate('/factory')}>CREATE FIRST AGENT</button></div>
    </section>
  </div>
}

function Factory() {
  const steps=['Brief','Requirements','Groundability','Agent','Tests','Evaluation','Optimization','Report']
  const [step,setStep]=useState(0); const [brief,setBrief]=useState(''); const [files,setFiles]=useState<File[]>([])
  const [running,setRunning]=useState(false); const [error,setError]=useState(''); const [result,setResult]=useState<any>(null)

  async function startRun(){
    if(brief.trim().length < 20){setError('Describe the agent in at least 20 characters.'); return}
    if(files.length===0){setError('Upload at least one PDF, TXT, CSV or DOCX document.'); return}
    setError(''); setRunning(true)
    try{
      const body=new FormData(); body.append('brief',brief); files.forEach(file=>body.append('files',file))
      const response=await fetch(API_BASE+'/api/runs',{method:'POST',body})
      const data=await response.json()
      if(!response.ok) throw new Error(data.detail || 'Factory run failed')
      setResult(data.summary); setStep(1)
    }catch(exc:any){setError(exc.message)}finally{setRunning(false)}
  }

  return <div className="page factory-page">
    <div className="page-heading"><div><p className="eyebrow">AUTONOMOUS WORKSPACE</p><h1>Agent Factory</h1></div><div className="run-status"><i/> READY TO BUILD</div></div>
    <div className="stepper">{steps.map((x,i)=><button key={x} className={i===step?'step active':i<step?'step done':'step'} onClick={()=>setStep(i)}><span>{i<step?'✓':i+1}</span><small>{x}</small></button>)}</div>
    <motion.section className="factory-grid" key={step} initial={{opacity:0,x:12}} animate={{opacity:1,x:0}}>
      <div className="panel brief-panel"><div className="panel-heading"><div><p>STEP {step+1} / {steps.length}</p><h2>{steps[step] === 'Brief' ? 'Define the agent brief' : steps[step]}</h2></div></div>
        {step===0 ? <><label className="field-label">MISSION DESCRIPTION</label><textarea value={brief} onChange={e=>setBrief(e.target.value)} placeholder="Example: Create an HR assistant that answers employee questions about leave policies, attendance and benefits using the uploaded documents."/><label className="field-label">KNOWLEDGE SOURCES</label><label className="dropzone"><Upload size={24}/><strong>Drop documents here</strong><span>PDF, TXT, CSV or DOCX · up to 25 MB each</span><input type="file" multiple accept=".pdf,.txt,.csv,.docx" onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>{files.length>0&&<div className="file-list">{files.map(f=><div key={f.name}><Database size={14}/><span>{f.name}</span><small>{(f.size/1024).toFixed(1)} KB</small><button onClick={()=>setFiles(files.filter(x=>x.name!==f.name))}><X size={13}/></button></div>)}</div>}{error&&<div className="error-line">{error}</div>}</> : result ? <div className="phase-result"><p className="field-label">REAL FACTORY RESULT</p>{step===1&&<><h3>{result.requirements.agent_name}</h3><p>{result.requirements.purpose}</p><small>Scope: {result.requirements.scope}</small></>}{step===2&&<><h3>Groundability: {result.requirements.groundability?.score ?? 0}%</h3><p>Supported: {(result.requirements.groundability?.supported_topics||[]).join(', ')||'None identified'}</p><small>Warnings: {(result.requirements.groundability?.warnings||[]).join('; ')||'None'}</small></>}{step===3&&<><h3>{result.agent.agent_name}</h3><pre>{result.agent.system_prompt}</pre></>}{step===4&&<><h3>{result.tests.length} dynamic test cases</h3><p>{result.tests.slice(0,5).map((x:any)=>x.question).join(' · ')}</p></>}{step===5&&<><h3>Initial score: {result.initial_score}</h3><p>Final score: {result.final_score}</p><small>{result.results.filter((x:any)=>x.passed).length} of {result.results.length} tests passing</small></>}{step===6&&<><h3>{result.history.length} optimization iterations</h3>{result.history.map((x:any)=><p key={x.iteration}>Cycle {x.iteration}: {x.previous_score} → {x.new_score}</p>)}</>}{step===7&&<><h3>Final quality report</h3><p>Final trust score: {result.final_score}</p><small>{result.report.remaining_failures.length} remaining failures · {result.report.known_limitations.length} known limitations</small></>}</div> : <div className="phase-empty"><Radar size={34}/><h3>{steps[step]} analysis pending</h3><p>Run the factory to generate real results from your brief and documents.</p></div>}
      </div>
      <div className="panel dna-preview"><div className="panel-heading"><div><p>AGENT DNA</p><h2>Identity preview</h2></div></div><div className="dna-orbit"><div className="dna-core"><Cpu size={28}/></div></div><div className="dna-stats"><div><span>RISK</span><strong>—</strong></div><div><span>TRUST</span><strong>—</strong></div><div><span>TOOLS</span><strong>—</strong></div></div><div className="coverage"><span>KNOWLEDGE COVERAGE</span><div><i/></div><small>Waiting for documents</small></div></div>
    </motion.section>
    <div className="factory-actions"><button className="secondary" disabled={step===0} onClick={()=>setStep(step-1)}>BACK</button><button className="primary" disabled={running} onClick={()=>{if(step===0) startRun(); else if(step<7)setStep(step+1)}}>{running?'RUNNING PIPELINE…':step===7?'OPEN FINAL REPORT':'CONTINUE'} <ChevronRight size={16}/></button></div>
  </div>
}

function useRuns(){
  const [runs,setRuns]=useState<any[]>([]); const [loading,setLoading]=useState(true)
  useEffect(()=>{fetch(API_BASE+'/api/runs').then(r=>r.json()).then(setRuns).catch(()=>setRuns([])).finally(()=>setLoading(false))},[])
  return {runs,loading}
}

function Library(){
  const {runs,loading}=useRuns(); const navigate=useNavigate()
  return <div className="page"><div className="page-heading"><div><p className="eyebrow">DEPLOYED INTELLIGENCE</p><h1>Agent Library</h1></div></div>{loading?<div className="panel large-empty"><div className="empty-orb"><Bot size={32}/></div><h2>Loading agents…</h2></div>:runs.length===0?<EmptyPage title="Agent Library" eyebrow="DEPLOYED INTELLIGENCE" icon={Bot} copy="Generated agents will appear here after a successful factory run."/>:<div className="library-grid">{runs.filter(r=>r.status==='completed').map(r=><motion.article className="agent-card" key={r.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}><div className="agent-card-top"><div className="dna-mini"><Bot size={20}/></div><span className={r.status==='completed'?'status-ready':'status-run'}>{r.status.toUpperCase()}</span></div><h2>{r.name}</h2><p>{r.brief}</p><div className="agent-meta"><div><span>TRUST</span><strong>{r.final_score ?? '—'}%</strong></div><div><span>LOOPS</span><strong>{r.iterations}</strong></div></div><div className="agent-actions"><button className="secondary" onClick={()=>navigate(`/history?run=${r.id}`)}>INSPECT</button><button className="primary" onClick={()=>navigate(`/chat/${r.id}`)}>CHAT <ChevronRight size={14}/></button></div></motion.article>)}</div>}</div>
}

function EvaluationLab(){
  const {runs,loading}=useRuns(); const [filter,setFilter]=useState<'all'|'passed'|'failed'>('all'); const [selected,setSelected]=useState<any>(null)
  useEffect(()=>{if(runs.length)fetch(API_BASE+'/api/runs/'+runs[0].id).then(r=>r.json()).then(setSelected)},[runs])
  const results=(selected?.evaluation_results||[]); const visible=results.filter((r:any)=>filter==='all'||(filter==='passed'?r.passed:!r.passed))
  return <div className="page"><div className="page-heading"><div><p className="eyebrow">QUALITY ENGINEERING</p><h1>Evaluation Lab</h1></div><div className="lab-controls"><button className={filter==='all'?'chip active':'chip'} onClick={()=>setFilter('all')}>ALL</button><button className={filter==='passed'?'chip active':'chip'} onClick={()=>setFilter('passed')}>PASSED</button><button className={filter==='failed'?'chip active':'chip'} onClick={()=>setFilter('failed')}>FAILED</button></div></div>{loading||!selected?<div className="panel large-empty"><div className="empty-orb"><FlaskConical size={32}/></div><h2>{loading?'Loading evaluation data…':'No evaluations available'}</h2></div>:<div className="lab-layout"><aside className="test-list">{visible.map((r:any,i:number)=><button key={i} className="test-row" onClick={()=>setSelected({...selected,activeResult:r})}><span className={r.passed?'pass-dot':'fail-dot'}/><div><strong>{r.test.question}</strong><small>{r.test.type} · {r.score}%</small></div></button>)}</aside><div className="panel test-detail"><div className="panel-heading"><div><p>TEST AUTOPSY</p><h2>{(selected.activeResult||visible[0])?.test.question||'Select a test'}</h2></div></div>{(()=>{const r=selected.activeResult||visible[0];if(!r)return null;return <div className="detail-body"><div className="score-grid"><div><span>CORRECTNESS</span><strong>{r.scores.correctness}%</strong></div><div><span>GROUNDING</span><strong>{r.scores.grounding}%</strong></div><div><span>CITATIONS</span><strong>{r.scores.citation}%</strong></div><div><span>REFUSAL</span><strong>{r.scores.refusal}%</strong></div></div><div className="qa-block"><span>ACTUAL ANSWER</span><p>{r.answer}</p></div><div className="qa-block"><span>SOURCE EVIDENCE</span>{r.evidence.map((e:any,i:number)=><p key={i}><b>{e.filename}</b> · {e.text.slice(0,220)}…</p>)}</div></div>})()}</div></div>}</div>
}

function HistoryPage(){
  const {runs,loading}=useRuns(); const [active,setActive]=useState<any>(null)
  useEffect(()=>{const id=new URLSearchParams(location.search).get('run');if(id)fetch(API_BASE+'/api/runs/'+id).then(r=>r.json()).then(setActive)},[])
  async function inspect(id:number){const r=await fetch(API_BASE+'/api/runs/'+id).then(x=>x.json());setActive(r)}
  async function exportRun(id:number){const r=await fetch(API_BASE+'/api/runs/'+id+'/export');const blob=await r.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='forgeai-agent-'+id+'.json';a.click();URL.revokeObjectURL(url)}
  return <div className="page"><div className="page-heading"><div><p className="eyebrow">FACTORY AUDIT LOG</p><h1>Run History</h1></div></div><div className="history-layout"><aside className="run-list">{loading?<p>Loading…</p>:runs.map(r=><button key={r.id} className={active?.id===r.id?'run-row active':'run-row'} onClick={()=>inspect(r.id)}><span className="run-index">#{r.id}</span><div><strong>{r.name}</strong><small>{r.status} · {r.final_score ?? '—'}%</small></div></button>)}</aside><div className="panel history-detail">{active?<><div className="panel-heading"><div><p>RUN #{active.id}</p><h2>{active.name}</h2></div><button className="secondary" onClick={()=>exportRun(active.id)}>EXPORT</button></div><div className="detail-body"><div className="history-score"><div><span>INITIAL</span><strong>{active.initial_score ?? '—'}</strong></div><div><span>FINAL</span><strong>{active.final_score ?? '—'}</strong></div><div><span>ITERATIONS</span><strong>{active.iterations}</strong></div></div><div className="qa-block"><span>ORIGINAL BRIEF</span><p>{active.brief}</p></div><div className="qa-block"><span>OPTIMIZATION TIMELINE</span>{(active.iteration_history||[]).map((i:any)=><p key={i.iteration}>Cycle {i.iteration}: {i.previous_score}% → {i.new_score}% · {i.reason}</p>)}</div></div></>:<div className="large-empty"><div className="empty-orb"><History size={32}/></div><h2>Select a factory run</h2></div>}</div></div></div>
}

function ChatPage(){
  const [messages,setMessages]=useState<any[]>([{role:'assistant',text:'Agent ready. Ask a question grounded in the uploaded documents.'}]); const [text,setText]=useState(''); const [busy,setBusy]=useState(false)
  async function send(){if(!text.trim()||busy)return;const runId=location.pathname.split('/').pop();const message=text;setText('');setMessages(m=>[...m,{role:'user',text:message}]);setBusy(true);try{const r=await fetch(API_BASE+'/api/runs/'+runId+'/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message})});const d=await r.json();if(!r.ok)throw new Error(d.detail||'Chat failed');setMessages(m=>[...m,{role:'assistant',text:d.answer,citations:d.citations,sources:d.sources}])}catch(e:any){setMessages(m=>[...m,{role:'assistant',text:e.message,error:true}])}finally{setBusy(false)}}
  return <div className="page chat-page"><div className="page-heading"><div><p className="eyebrow">GROUNDED AGENT CHAT</p><h1>Agent Console</h1></div></div><div className="panel chat-shell"><div className="chat-messages">{messages.map((m,i)=><div key={i} className={m.role==='user'?'chat-message user':'chat-message'}>{m.role==='assistant'&&<div className="chat-avatar"><Bot size={16}/></div>}<div><p>{m.text}</p>{m.citations&&<div className="citations">SOURCES: {m.citations.join(', ')||'None — unsupported request'}</div>}</div></div>)}</div><div className="chat-input"><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Ask the agent a grounded question…"/><button className="primary" onClick={send} disabled={busy}>{busy?'THINKING…':'SEND'} <ChevronRight size={15}/></button></div></div></div>
}

function EmptyPage({title,eyebrow,icon:Icon,copy}:{title:string,eyebrow:string,icon:any,copy:string}){return <div className="page"><div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div></div><section className="panel large-empty"><div className="empty-orb"><Icon size={32}/></div><h2>No data in this workspace</h2><p>{copy}</p></section></div>}

export default function App(){
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  return <BrowserRouter basename={basename}><Shell/></BrowserRouter>
}
