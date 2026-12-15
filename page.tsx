'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';

type Celebrity = { id: string; name: string; tagline: string };
type League = { id: string; name: string; invite_code: string };
const STARTERS: Celebrity[] = [
  {id:'henry-cavill',name:'Henry Cavill',tagline:'The leading man'},
  {id:'michael-b-jordan',name:'Michael B. Jordan',tagline:'Main character energy'},
  {id:'rege-jean-page',name:'Regé-Jean Page',tagline:'The heartthrob'},
  {id:'pedro-pascal',name:'Pedro Pascal',tagline:"Internet's favourite"},
  {id:'ryan-gosling',name:'Ryan Gosling',tagline:'The dreamboat'},
  {id:'chris-evans',name:'Chris Evans',tagline:'Captain charming'},
  {id:'dev-patel',name:'Dev Patel',tagline:'The charmer'},
  {id:'glen-powell',name:'Glen Powell',tagline:'Golden boy'},
  {id:'jonathan-bailey',name:'Jonathan Bailey',tagline:'The showstopper'},
  {id:'jacob-elordi',name:'Jacob Elordi',tagline:'The it boy'},
  {id:'paul-mescal',name:'Paul Mescal',tagline:'The romantic lead'},
  {id:'simu-liu',name:'Simu Liu',tagline:'The superstar'},
  {id:'devon-bostick',name:'Devon Bostick',tagline:'The wildcard'},
  {id:'luke-thompson',name:'Luke Thompson',tagline:'The period-drama pick'}
];

export default function Home() {
  const [tab,setTab] = useState<'home'|'draft'|'vote'|'scores'>('home');
  const [email,setEmail] = useState(''); const [password,setPassword] = useState('');
  const [user,setUser] = useState<any>(null); const [message,setMessage] = useState('');
  const [leagueName,setLeagueName] = useState('The Hot List'); const [league,setLeague] = useState<League|null>(null);
  const [teamName,setTeamName] = useState(''); const [celebrities,setCelebrities] = useState<Celebrity[]>(STARTERS);
  const [roster,setRoster] = useState<string[]>([]); const [scores,setScores] = useState<Record<string,number>>({});
  const [invite,setInvite] = useState('');
  const ready = !!supabase;
  useEffect(()=>{ if(!supabase) return; supabase.auth.getSession().then(({data})=>setUser(data.session?.user ?? null)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setUser(s?.user??null)); return ()=>subscription.unsubscribe(); },[]);
  useEffect(()=>{ if(!supabase||!user) return; supabase.from('league_members').select('league_id, leagues(id,name,invite_code)').eq('user_id',user.id).limit(1).then(({data})=>{const row:any=data?.[0]; if(row?.leagues) setLeague(row.leagues as League);}); },[user]);
  useEffect(()=>{ if(!supabase||!league) return; const refresh=async()=>{const {data}=await supabase.from('votes').select('celebrity_id'); const tally:Record<string,number>={}; (data??[]).forEach((v:any)=>tally[v.celebrity_id]=(tally[v.celebrity_id]??0)+1); setScores(tally);}; refresh(); const channel=supabase.channel('league-votes').on('postgres_changes',{event:'*',schema:'public',table:'votes'},refresh).subscribe(); return ()=>{supabase.removeChannel(channel);}; },[league]);
  const ranked=useMemo(()=>[...celebrities].sort((a,b)=>(scores[b.id]??0)-(scores[a.id]??0)),[celebrities,scores]);
  async function signIn(signUp:boolean){ if(!supabase){setMessage('Connect your Supabase project using the setup guide to enable accounts.');return;} const result=signUp?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password}); setMessage(result.error?.message??(signUp?'Check your email to confirm your account.':'Signed in.')); if(result.data.session)setUser(result.data.user); }
  async function createLeague(){ if(!supabase||!user)return; const code=Math.random().toString(36).slice(2,9).toUpperCase(); const {data,error}=await supabase.from('leagues').insert({name:leagueName,invite_code:code,owner_id:user.id}).select().single(); if(error){setMessage(error.message);return;} const l=data as League; const joined=await supabase.from('league_members').insert({league_id:l.id,user_id:user.id,team_name:teamName||'Commissioner'}); if(joined.error){setMessage(joined.error.message);return;} setLeague(l);setMessage('League created. Share the invite code: '+code); }
  async function joinLeague(){if(!supabase||!user)return; const {data,error}=await supabase.rpc('find_league_by_invite',{p_code:invite.trim().toUpperCase()}).single(); if(error||!data){setMessage('That invite code was not found.');return;} const joined=await supabase.from('league_members').insert({league_id:data.id,user_id:user.id,team_name:teamName||'New Team'}); if(joined.error){setMessage(joined.error.message);return;} setLeague(data as League);setMessage('You joined '+data.name+'!');}
  async function draft(id:string){if(!supabase||!user||!league||roster.length>=7||roster.includes(id))return; const {error}=await supabase.from('draft_picks').insert({league_id:league.id,user_id:user.id,celebrity_id:id,pick_number:roster.length+1}); if(error){setMessage(error.message);return;}setRoster(r=>[...r,id]);}
  async function castVote(id:string){if(!supabase||!user||!league)return; const {error}=await supabase.from('votes').insert({league_id:league.id,user_id:user.id,celebrity_id:id});setMessage(error?error.message:'Vote submitted!');}
  return <main className="shell"><header><div className="topline"><span>OPEN INVITE LEAGUE</span><span>SEASON 2026–27</span></div><div className="hero"><p className="eyebrow">DRAFT YOUR DREAM TEAM</p><h1>THE HOT CELEBRITY<br className="mobile-break"/> FANTASY FOOTBALL</h1><p className="sub">DRAFT • VOTE • CROWN THE WINNER</p><div className="rule"/><p className="tagline">Seven picks. One crown. The people decide.</p></div></header>
    <nav>{(['home','draft','vote','scores'] as const).map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t==='home'?'LEAGUE':t.toUpperCase()}</button>)}</nav>
    {!ready&&<div className="notice">Backend setup required: follow <b>SETUP.md</b> to connect Supabase. The site is ready for your project credentials.</div>}
    {message&&<div className="notice">{message}</div>}
    {!user?<section className="panel auth"><h2>JOIN THE LEAGUE</h2><p>Create an account or sign in to draft and vote.</p><input placeholder="Email address" type="email" value={email} onChange={e=>setEmail(e.target.value)}/><input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)}/><div className="actions"><button onClick={()=>signIn(false)}>SIGN IN</button><button className="secondary" onClick={()=>signIn(true)}>CREATE ACCOUNT</button></div></section>:<section className="welcome"><span>SIGNED IN AS</span><b>{user.email}</b><button className="textbutton" onClick={()=>supabase?.auth.signOut()}>Sign out</button></section>}
    {tab==='home'&&<section className="panel"><div className="sectionhead"><span>YOUR LEAGUE</span><span className="pill">{league?'ACTIVE':'SETUP'}</span></div>{league?<><h2>{league.name}</h2><p>Invite your friends with this code:</p><div className="invite">{league.invite_code}</div><p className="muted">Each member drafts seven celebrities. Votes count toward the league leaderboard.</p></>:<><h2>CREATE OR JOIN</h2><label>League name</label><input value={leagueName} onChange={e=>setLeagueName(e.target.value)} placeholder="The Hot List"/><label>Your team name</label><input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="The Dream Team"/><div className="actions"><button disabled={!user} onClick={createLeague}>CREATE LEAGUE</button></div><div className="rule"/><label>Friend's invite code</label><input value={invite} onChange={e=>setInvite(e.target.value)} placeholder="Enter code"/><button className="secondary full" disabled={!user} onClick={joinLeague}>JOIN LEAGUE</button></>}</section>}
    {tab==='draft'&&<section className="panel"><div className="sectionhead"><span>THE DRAFT</span><span className="pill">{roster.length}/7 PICKS</span></div><h2>BUILD YOUR ROSTER</h2><p className="muted">Select seven. Draft picks are saved to your league.</p><div className="cards">{celebrities.map(c=><article className="celebrity" key={c.id}><div className="avatar">{c.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div><div className="person"><b>{c.name}</b><small>{c.tagline}</small></div><button className="pick" disabled={!user||!league||roster.length>=7||roster.includes(c.id)} onClick={()=>draft(c.id)}>{roster.includes(c.id)?'PICKED':'DRAFT'}</button></article>)}</div></section>}
    {tab==='vote'&&<section className="panel"><div className="sectionhead"><span>PEOPLE'S CHOICE</span><span className="pill">ONE VOTE EACH</span></div><h2>CAST YOUR VOTE</h2><p className="muted">Vote for the celebrity you think deserves the crown. The database prevents duplicate votes by the same member for the same celebrity.</p><div className="cards">{celebrities.map(c=><article className="celebrity" key={c.id}><div className="avatar">{c.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div><div className="person"><b>{c.name}</b><small>{scores[c.id]??0} points</small></div><button className="pick" disabled={!user||!league} onClick={()=>castVote(c.id)}>VOTE</button></article>)}</div></section>}
    {tab==='scores'&&<section className="panel"><div className="sectionhead"><span>LEADERBOARD</span><span className="pill">LIVE TOTALS</span></div><h2>THE RANKINGS</h2>{ranked.map((c,i)=><div className="score" key={c.id}><b className="rank">{String(i+1).padStart(2,'0')}</b><span>{c.name}</span><strong>{scores[c.id]??0} PTS</strong></div>)}<p className="muted">League team standings and the champion are calculated from the combined votes for each team's drafted celebrities.</p></section>}
    <footer>THE HOT CELEBRITY FANTASY FOOTBALL <span>•</span> EST. 2026</footer>
  </main>;
}
