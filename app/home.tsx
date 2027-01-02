'use client';
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {AnimatePresence,LayoutGroup,motion,useReducedMotion} from 'motion/react';
import { Mark } from '@/components/mark';
import { IdentityMotif, IdentityScene, MiracleIntro } from '@/components/personal-scenes';
import { loadPosterFont, palettes, saveCanvas, saveRecapPoster } from '@/components/recap-art';
import { yearIdentity } from '@/lib/year-identity';
import { recapIdentities } from '@/lib/personal-recap';
import {gsap} from 'gsap';
import {demo,identityPreviews,isIdentityPreview,days,months,type Recap} from '@/lib/demo';
import {activityComparison} from '@/lib/story-moments';
import {ChangeScene, NextChapter, type Goal} from '@/components/story-chapters';
import {BrowserAdvice} from '@/components/browser-advice';
import {HandoffNotice, type Handoff} from '@/components/handoff-notice';
import {browserPlatform} from '@/lib/browser-handoff';
import {pageMetadata} from '@/lib/page-metadata';
import {homePath, recapPath, usernamePattern} from '@/lib/recap-link';
type Scene='change'|'next'|'opening'|'contributions'|'rhythm'|'comeback'|'streak'|'languages'|'stack'|'repositories'|'type'|'final';
const spring={type:'spring' as const,stiffness:220,damping:30};
const repositoryUrl = 'https://github.com/justcallmelightt/regit';
const contributionPalette=['#ebedf0','#9be9a8','#40c463','#30a14e','#216e39'];
function contributionColor(count:number,githubColor?:string){if(count===0)return contributionPalette[0];if(githubColor&&/^#[0-9a-f]{6}$/i.test(githubColor))return githubColor;return contributionPalette[count<3?1:count<5?2:count<7?3:4]}
function longestStreakIndices(daily:number[],length:number){let runStart=0,runLength=0,bestStart=0,bestLength=0;daily.forEach((count,index)=>{if(count>0){if(runLength===0)runStart=index;runLength++;if(runLength>bestLength){bestStart=runStart;bestLength=runLength}}else runLength=0});return Array.from({length:Math.min(length,bestLength)},(_,index)=>bestStart+index)}
const techColors:Record<string,[string,string]>={'Next.js':['#080808','#fff'],React:['#087ea4','#fff'],'Tailwind CSS':['#06b6d4','#001c23'],Motion:['#6b35ff','#fff'],Vite:['#646cff','#fff'],Supabase:['#149e73','#fff'],GSAP:['#7bbf2b','#071800'],Vue:['#168b62','#fff'],Svelte:['#ff3e00','#fff'],Astro:['#ff5d01','#fff'],Python:['#3776ab','#fff'],FastAPI:['#009688','#fff'],Django:['#092e20','#fff'],Flask:['#181818','#fff'],PyTorch:['#ee4c2c','#fff'],Pandas:['#130754','#fff'],NumPy:['#4dabcf','#001820'],Firebase:['#fbbc04','#211400'],Prisma:['#2d3748','#fff'],Express:['#202020','#fff'],Three:['#111','#fff'],'Three.js':['#111','#fff']};
const techFlowGap=8;
// 한 벌이 왼쪽으로 완전히 빠져나간 순간에도 오른쪽 끝까지 채워지도록 필요한 벌 수를 잰다.
function useTechFlowCopies(){
  const laneRef=useRef<HTMLDivElement>(null);
  const setRef=useRef<HTMLDivElement>(null);
  const [copies,setCopies]=useState(2);
  useLayoutEffect(()=>{
    const lane=laneRef.current,set=setRef.current;
    if(!lane||!set) return;
    const measure=()=>{if(set.offsetWidth>0) setCopies(Math.max(2,Math.ceil((lane.clientWidth+techFlowGap)/(set.offsetWidth+techFlowGap))+1))};
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(lane);observer.observe(set);
    return ()=>observer.disconnect();
  },[]);
  return {laneRef,setRef,copies};
}
function TechFlowLane({reverse,duration,children}:{reverse:boolean;duration:number;children:(copy:number)=>ReactNode}){
  const {laneRef,setRef,copies}=useTechFlowCopies();
  return <div className="tech-flow-lane" ref={laneRef}><div className="tech-flow-track" style={{'--tech-duration':`${duration}s`,'--tech-direction':reverse?'reverse':'normal','--tech-copies':copies} as CSSProperties}>{Array.from({length:copies},(_,copy)=><div className="tech-flow-set" key={copy} ref={copy===0?setRef:undefined} aria-hidden={copy>0}>{children(copy)}</div>)}</div></div>;
}
function TechFlow({technologies,en,reduce}:{technologies:Recap['techStack'];en:boolean;reduce:boolean|null}){
  const [selected,setSelected]=useState<string|null>(null);
  const split=Math.ceil(technologies.length/2);
  const lanes=[technologies.slice(0,split),technologies.slice(split)].filter(lane=>lane.length>0);
  const chosen=technologies.find(tech=>tech.name===selected);
  return <><div className="tech-flow" aria-label={en?'Technologies found in repository files':'저장소 파일에서 확인한 기술'}>{lanes.map((lane,laneIndex)=><TechFlowLane key={laneIndex} reverse={laneIndex%2===1} duration={Math.max(14,lane.length*5)}>{copy=>lane.map(tech=>{const [background,foreground]=techColors[tech.name]||['#181818','#fff'];return <button type="button" className="tech-flow-tile" key={tech.name} data-selected={selected===tech.name} aria-pressed={copy===0?selected===tech.name:undefined} tabIndex={copy>0?-1:0} style={{'--tech-color':background,'--tech-ink':foreground} as CSSProperties} onClick={()=>setSelected(current=>current===tech.name?null:tech.name)}><span>{tech.name}</span><small>{tech.repoCount}{en?' repos':'개 저장소'}</small></button>})}</TechFlowLane>)}</div><p className="tech-flow-detail" data-selected={Boolean(chosen)} aria-live="polite">{chosen?en?`${chosen.name} · found in ${chosen.repoCount} contributed public repositories`:`${chosen.name} · 기여한 공개 저장소 ${chosen.repoCount}개에서 확인`:en?'Select a technology to see its repository count.':'기술을 선택하면 확인된 저장소 수를 볼 수 있습니다.'}</p></>;
}
const languageRollDuration = .95;
const languageRowInterval = languageRollDuration * .6;
const rollEase = [.2, .72, .24, 1] as const;
function LanguageNum({value,roll=false,hero=false,pad=0,delay=0}:{value:number;roll?:boolean;hero?:boolean;pad?:number;delay?:number}){
  const reduce=useReducedMotion();
  const formatted=pad ? String(value).padStart(pad,'0') : value.toLocaleString('ko-KR');
  if(!roll||reduce) return <span className="number-static">{formatted}</span>;
  return <span className="number-digits">
    <span className="visually-hidden">{formatted}</span>
    <span aria-hidden="true" className="number-visual">
      {[...formatted].map((character,index)=>{
        if(character===',') return <span className="number-comma" key={index}>,</span>;
        const stop=10+Number(character);
        return <span className="number-place" key={index}><span className="digit-window">
          <motion.span className="digit-track" initial={{y:'0em'}} animate={{y:`-${stop*1.12}em`}}
            transition={{duration:hero?1.26:languageRollDuration,delay,ease:rollEase}}>
            {Array.from({length:20},(_,n)=><span key={n}>{n%10}</span>)}
          </motion.span>
        </span></span>;
      })}
    </span>
  </span>;
}
function Num({value,roll=false,hero=false,pad=0}:{value:number;roll?:boolean;hero?:boolean;pad?:number}){
  const reduce=useReducedMotion();
  const digits=String(Math.max(0,Math.floor(value))).padStart(pad,'0').split('').map(Number);
  const [phase,setPhase]=useState(roll&&!reduce?0:digits.length);
  useEffect(()=>{
    if(!roll||reduce){setPhase(digits.length);return}
    setPhase(0);
    const timers=digits.map((_,i)=>window.setTimeout(()=>setPhase(i+1),(hero?410:140)+i*150));
    return()=>timers.forEach(window.clearTimeout);
  },[value,roll,reduce,digits.length]);
  const formatted=pad?String(value).padStart(pad,'0'):value.toLocaleString('ko-KR');
  if(!roll||reduce) return <span className="number-static">{formatted}</span>;
  return <span className="number-digits"><span className="visually-hidden">{formatted}</span><motion.span aria-hidden="true" className="number-visual" animate={{x:hero&&phase===0?'-1.05em':'0em'}} transition={reduce?{duration:.15}:{type:'spring',stiffness:300,damping:36}}>{digits.map((digit,i)=><motion.span className="number-place" key={digits.length-1-i} animate={{opacity:phase>i||i===digits.length-1?1:0}} transition={{duration:reduce?.15:.12}}>{i>0&&(digits.length-i)%3===0&&<span className="number-comma">,</span>}<span className="digit-window"><motion.span className="digit-track" animate={{y:`-${(phase>i?digit:0)*1.12}em`}} transition={reduce?{duration:.15}:{duration:.48+i*.065,ease:rollEase}}>{Array.from({length:10},(_,n)=><span key={n}>{n}</span>)}</motion.span></span></motion.span>)}</motion.span></span>
}
function storyScenes(recap: Recap, identityCount: number, hasComparison: boolean): Scene[] {
  const scenes: Scene[] = ['opening', 'contributions'];
  if (recap.comeback) scenes.push('comeback');
  scenes.push('rhythm');
  if (hasComparison) scenes.push('change');
  scenes.push('streak', 'languages');
  if (recap.techStack.length) scenes.push('stack');
  scenes.push('repositories', ...Array<Scene>(identityCount).fill('type'), 'next', 'final');
  return scenes;
}

const noGoal:Goal={goal:'',direction:1};

export default function Home({locale:initialLocale='ko',currentYear}:{locale?:'ko'|'en';currentYear:number}){const [locale,setLocale]=useState(initialLocale);const en=locale==='en';const [started,setStarted]=useState(false);const [index,setIndex]=useState(0);const years=Array.from({length:Math.max(1,currentYear-2023+1)},(_,i)=>currentYear-i);const [year,setYear]=useState(currentYear);const [formYear,setFormYear]=useState(currentYear);const [username,setUsername]=useState('');const [toast,setToast]=useState('');const [recap,setRecap]=useState<Recap>(demo);const [loading,setLoading]=useState(false);const reduce=useReducedMotion();const hero=useRef<HTMLDivElement>(null);const identities=recapIdentities(recap);
const comparison=activityComparison(recap.daily,recap.year);
const scenes=storyScenes(recap, identities.length, Boolean(comparison));
const identityIndex=Math.max(0,index-scenes.indexOf('type'));
const identity=identities[identityIndex] ?? identities[0];
const [identityPaper,identityInk]=palettes[identity.id];
const selectedYearIdentity=yearIdentity(formYear);
const recapYearIdentity=yearIdentity(year);
const saveIdentity=()=>void saveRecapPoster(recap,identity,en)
  .catch(()=>notify(en?'Could not save the image.':'이미지를 저장하지 못했습니다.'));
const [goal,setGoal]=useState(noGoal);
const [touch,setTouch]=useState(false);
const [handoff,setHandoff]=useState<Handoff>();
useEffect(()=>setTouch(Boolean(navigator.share)&&window.matchMedia('(pointer: coarse)').matches),[]);
useEffect(()=>{document.documentElement.lang=locale;document.title=pageMetadata[locale].title},[locale]);

// Keep the address in step with the screen, so a refresh, Back or a language switch returns to the same place.
const opened=useRef(false);
useEffect(()=>{
  if(started) opened.current=true;
  else if(!opened.current) return;
  window.history.replaceState({scene:started?index:0},'',started?recapPath(recap,en):homePath(en));
},[started,index,recap,en]);
const languageLink=<a className="language-link" href={homePath(!en)} lang={en?'ko':'en'} onClick={event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
  event.preventDefault();
  setLocale(en?'ko':'en');
  if(!started) window.history.replaceState(null,'',homePath(!en));
}}>{en?'한국어':'English'}</a>;

function openRecap(next:Recap,scene=0){
  const last=storyScenes(next,recapIdentities(next).length,Boolean(activityComparison(next.daily,next.year))).length-1;
  setRecap(next);setYear(next.year);setGoal(noGoal);setStarted(true);setIndex(Math.min(scene,last));
}
async function loadRecap(login:string,selectedYear:number,scene=0){
  if(!login.trim()){notify(en?'Enter a GitHub username.':'GitHub 사용자명을 입력해 주세요.');return}
  if(!usernamePattern.test(login.trim())){notify(en?'Use a GitHub ID with letters, numbers or hyphens.':'GitHub ID는 영문, 숫자, 하이픈으로 입력해 주세요.');return}
  setLoading(true);
  try{
    const response=await fetch(`/api/recap?user=${encodeURIComponent(login.trim())}&year=${selectedYear}`);
    const result=await response.json();
    if(!response.ok){
      const englishErrors:Record<string,string>={INVALID_INPUT:'Check the username and year.',NOT_FOUND:'GitHub user not found.',RATE_LIMIT:'GitHub is busy. Try again later.',TOO_MANY_REQUESTS:'Please wait a moment and try again.',CONFIG:'GitHub recaps are temporarily unavailable.',UPSTREAM:'Could not load GitHub data.'};
      throw new Error(en?(englishErrors[result.code]||'Could not load GitHub data.'):(result.error||'GitHub 데이터를 가져오지 못했습니다.'));
    }
    openRecap(result as Recap,scene);
    return true;
  }catch(error){notify(error instanceof Error?error.message:(en?'Could not load GitHub data.':'GitHub 데이터를 가져오지 못했습니다.'))}
  finally{setLoading(false)}
}
useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  const login=params.get('user');
  const selectedYear=Number(params.get('year'));
  const preview=params.get('identity');
  const savedScene:unknown=window.history.state?.scene;
  const scene=typeof savedScene==='number'?savedScene:undefined;
  if(isIdentityPreview(preview)){
    const example=identityPreviews[preview];
    const previewScenes = storyScenes(example, 1, Boolean(activityComparison(example.daily, example.year)));
    openRecap(example, scene ?? previewScenes.indexOf('type'));
  }else if(params.get('demo')==='1'){
    openRecap(demo,scene);
  }else if(login&&Number.isInteger(selectedYear)){
    // Filled in first, so a link that fails to load can be retried without typing.
    setUsername(login);
    if(years.includes(selectedYear)) setFormYear(selectedYear);
    // Android falls back to this same address when Chrome is missing, so check where it really opened.
    const handedOff=params.get('from')==='browser'&&browserPlatform(navigator.userAgent,navigator.maxTouchPoints)==='chrome';
    if(handedOff) setHandoff({username:login,year:selectedYear,ready:false});
    void loadRecap(login,selectedYear,scene).then(loaded=>{
      if(handedOff) setHandoff(loaded?{username:login,year:selectedYear,ready:true}:undefined);
    });
  }
},[]);

const sample=recap.source==='sample';
const bestDayLabel=recap.bestDay.date.includes('-')?new Date(`${recap.bestDay.date}T12:00:00Z`).toLocaleDateString(en?'en-US':'ko-KR',{month:en?'long':'long',day:'numeric',timeZone:'UTC'}):recap.bestDay.date;
const firstActiveDay=recap.daily.findIndex(count=>count>0);
const lastActiveDay=recap.daily.findLastIndex(count=>count>0);
const streakDayIndices=longestStreakIndices(recap.daily,recap.streak);
const comebackDayIndex=recap.comeback?Math.round((Date.parse(`${recap.comeback.date}T00:00:00Z`)-Date.UTC(year,0,1))/86400000):-1;
const comebackMarkRef=useRef<HTMLSpanElement>(null);
const [comebackOrigin,setComebackOrigin]=useState('50% 60%');
useLayoutEffect(()=>{if(!started||scenes[index]!=='comeback')return;const update=()=>{const mark=comebackMarkRef.current;const scene=mark?.closest('.scene');if(!mark||!scene)return;const cell=mark.getBoundingClientRect(),frame=scene.getBoundingClientRect();setComebackOrigin(`${((cell.left+cell.width/2-frame.left)/frame.width*100).toFixed(2)}% ${((cell.top+cell.height/2-frame.top)/frame.height*100).toFixed(2)}%`)};update();window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)},[started,index,year]);
const contributionDate=(dayIndex:number)=>new Date(Date.UTC(year,0,dayIndex+1)).toLocaleDateString(en?'en-US':'ko-KR',{month:'long',day:'numeric',timeZone:'UTC'});
useEffect(()=>{if(!hero.current||reduce)return;const ctx=gsap.context(()=>{gsap.fromTo('.hero-line',{y:44,opacity:0},{y:0,opacity:1,stagger:.12,duration:1.1,ease:'power3.out'});gsap.fromTo('.hero-form',{y:20,opacity:0},{y:0,opacity:1,delay:.55,duration:.8,ease:'power2.out'})},hero);return()=>ctx.revert()},[reduce]);
useEffect(()=>{if(!started)return;const handler=(e:KeyboardEvent)=>{if(e.target instanceof HTMLInputElement)return;if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();setIndex(i=>Math.min(i+1,scenes.length-1))}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();setIndex(i=>Math.max(i-1,0))}if(e.key==='Escape')setStarted(false)};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[started,scenes.length]);
const notify=(message:string)=>{setToast(message);window.setTimeout(()=>setToast(''),3300)};
const advance=()=>setIndex(i=>Math.min(i+1,scenes.length-1));const back=()=>setIndex(i=>Math.max(i-1,0));
const share=async()=>{
  const url=new URL(recapPath(recap,en),window.location.origin).href;
  if(touch){
    try{await navigator.share({title:pageMetadata[locale].title,url});return}
    catch(error){if(error instanceof DOMException&&error.name==='AbortError') return}
  }
  try{await navigator.clipboard.writeText(url);notify(en?'Recap link copied':'결산 링크를 복사했습니다')}
  catch{notify(en?'Could not copy the link':'링크를 복사하지 못했습니다')}
};
const download=async()=>{await loadPosterFont(`re:git. ${recapYearIdentity.mark} 올해의 코드를 다시 읽다. Your year in code. A story worth revisiting. ${recap.total} ${year}년의 기여 contributions 샘플 데이터 SAMPLE DATA · @${recap.username}`);const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1500;const c=canvas.getContext('2d');if(!c)return;c.fillStyle='#f0f0f0';c.fillRect(0,0,1200,1500);c.fillStyle='#262626';c.font='bold 72px Pretendard';c.fillText('re:git.',80,125);c.fillStyle=recapYearIdentity.color;c.font='bold 122px Pretendard';c.textAlign='right';c.fillText(recapYearIdentity.mark,1120,145);c.textAlign='left';c.fillStyle='#262626';const headline=en?['Your year in code.','A story worth revisiting.']:['올해의 코드를','다시 읽다.'];c.font='bold 140px Pretendard';const headlineWidth=Math.max(...headline.map(line=>c.measureText(line).width));if(headlineWidth>1040)c.font=`bold ${Math.floor(140*1040/headlineWidth)}px Pretendard`;c.fillText(headline[0],80,410);c.fillText(headline[1],80,550);c.fillStyle='#808080';c.font='bold 250px Pretendard';c.fillText(String(recap.total),74,900);c.fillStyle='#262626';c.font='44px Pretendard';c.fillText(en?year+' contributions':year+'년의 기여',84,980);c.fillStyle='#5f5f5f';c.font='36px Pretendard';c.fillText((sample?(en?'SAMPLE DATA  ·  @':'샘플 데이터  ·  @'):'@')+recap.username,84,1350);c.fillRect(80,1400,1040,2);await saveCanvas(canvas,'regit-'+recap.username+'-'+year+'.png')};
const saveRecap=()=>void download().catch(()=>notify(en?'Could not save the image.':'이미지를 저장하지 못했습니다.'));
return <LayoutGroup id="regit-recap"><main lang={locale}>{!started?<div className="landing" ref={hero}><header className="site-header"><Mark/><span className="header-right">{en?'A year in code, by Lightframe':'Lightframe가 만든 개발 연말결산'} {languageLink}</span></header><div className="hero-grid"><div className="hero-copy"><p className="eyebrow hero-line">{en?'A GitHub year in review':'GitHub 연말결산'}</p><h1 className="hero-title"><span className="hero-line">{en?'Your year':'올해의 코드를'}</span><span className="hero-line"><em>{en?'in code.':'다시 읽다'}</em></span></h1><p className="hero-sub hero-line">{en?<>The commits, projects and rhythms that shaped your year.<br/>See them through your GitHub activity.</>:<>기여 활동과 자주 찾은 저장소, 한 해의 리듬을<br/>당신의 GitHub 기록으로 다시 살펴봅니다.</>}</p><div className="hero-form"><form onSubmit={e=>{e.preventDefault();void loadRecap(username,formYear)}}><label htmlFor="username">{en?'GITHUB USERNAME':'GITHUB 사용자명'}</label><div className="input-row"><span>@</span><input id="username" value={username} onChange={e=>setUsername(e.target.value)} maxLength={39} inputMode="url" autoCapitalize="none" spellCheck={false} placeholder={en?'Username':'사용자명'} autoComplete="off"/><select aria-label={en?'Recap year':'결산 연도'} value={formYear} onChange={e=>setFormYear(Number(e.target.value))}>{years.map(optionYear=><option key={optionYear} value={optionYear}>{optionYear}</option>)}</select><button type="submit" aria-label={en?'View GitHub recap':'GitHub 결산 보기'} disabled={loading}>{loading?'…':'↗'}</button></div></form><button className="demo-link" onClick={()=>openRecap(demo)}>{en?'Explore sample recap':'샘플 결산 먼저 보기'} <span>↗</span></button><p className="demo-note">{en?'GitHub IDs use letters, numbers and hyphens.':'GitHub ID는 영문·숫자·하이픈을 사용합니다.'}</p><BrowserAdvice username={username} year={formYear} en={en}/></div></div><motion.div className="hero-year" aria-hidden="true" initial={false} animate={{color:selectedYearIdentity.color}} transition={{duration:reduce?.15:.3}}><AnimatePresence mode="wait" initial={false}><motion.span key={formYear} initial={{opacity:0,y:reduce?0:24}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduce?0:-24}} transition={{duration:reduce?.15:.22}}>{selectedYearIdentity.mark}</motion.span></AnimatePresence></motion.div></div><footer className="landing-footer"><a className="landing-repository" href={repositoryUrl} target="_blank" rel="noopener noreferrer">{en?'GitHub repository':'GitHub 저장소'} <span aria-hidden="true">↗</span></a></footer></div>:<div className="story" data-scene={scenes[index]} style={{"--identity-paper":identityPaper,"--identity-ink":identityInk,"--year-color":recapYearIdentity.color} as CSSProperties}><header className="story-header"><button className="brand-button" onClick={()=>setStarted(false)} aria-label={en?'Back to home':'첫 화면으로'}><Mark/></button><span className="story-header-center">{en?`${year} RECAP`:`${year}년의 기록`} <i>·</i> {sample?(en?'SAMPLE DATA':'샘플 데이터'):'@'+recap.username} {languageLink}</span><button className="close" onClick={()=>setStarted(false)} aria-label={en?'Close recap':'결산 닫기'}>×</button></header><div className="story-progress" role="progressbar" aria-label={en?'Recap progress':'결산 진행 상태'} aria-valuenow={index+1} aria-valuemax={scenes.length}>{scenes.map((_,i)=><button aria-label={en?`Scene ${i+1}`:`장면 ${i+1}`} key={i} onClick={()=>setIndex(i)}><span className={i<=index?'filled':''}/></button>)}</div><AnimatePresence mode="sync" initial={false}><motion.section className={'scene scene-'+scenes[index]} style={scenes[index]==='type'?{'--identity-paper':identityPaper,'--identity-ink':identityInk} as CSSProperties:undefined} key={index} initial={reduce?{opacity:0}:(scenes[index]==='contributions'||scenes[index]==='comeback')?{clipPath:'inset(0% 0% 0% 0% round 0px)',opacity:1}:{clipPath:'inset(42% 36% 50% 36% round 20px)',opacity:1}} animate={reduce?{opacity:1}:{clipPath:'inset(0% 0% 0% 0% round 0px)',opacity:1}} exit={reduce?{opacity:0}:(scenes[index]==='contributions'||scenes[index]==='comeback'||scenes[index]==='stack')?{opacity:0}:{clipPath:'inset(42% 36% 50% 36% round 20px)',opacity:1}} transition={reduce?{duration:.15}:{clipPath:{type:'spring',stiffness:360,damping:40},opacity:{duration:.16}}} drag={reduce?false:'x'} dragSnapToOrigin dragMomentum={false} dragTransition={{bounceStiffness:340,bounceDamping:36}} onDragEnd={(_,info)=>{const endpoint=info.offset.x+(info.velocity.x/1000)*.998/(1-.998);if(Math.abs(info.offset.x)<38)return;if(endpoint<-150)advance();else if(endpoint>150)back()}}>{scenes[index]==='comeback'&&<motion.div className="comeback-backdrop" aria-hidden="true" initial={reduce?{opacity:0}:{clipPath:`circle(0% at ${comebackOrigin})`}} animate={reduce?{opacity:1}:{clipPath:`circle(155% at ${comebackOrigin})`}} transition={reduce?{duration:.15}:{duration:.9,delay:.55,ease:[.16,1,.3,1]}}/>}<div className="scene-inner">{scenes[index]==='opening'&&<><motion.div className="opening-year-mark" aria-label={String(year)} initial={{opacity:0,y:reduce?0:18}} animate={{opacity:1,y:0}} transition={{duration:reduce?.15:.45}}>{recapYearIdentity.mark}</motion.div><motion.h2 layoutId={reduce?undefined:"story-headline"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:320,damping:36}}}>{en?<>A year of code,<br/><em>revisited.</em></>:<>당신의 한 해를<br/><em>다시 펼칩니다.</em></>}</motion.h2><p className="scene-caption">@{recap.username}{en?'’s recap':'의 결산'}</p></>}{scenes[index]==='contributions'&&<><motion.p className="scene-overline" initial={reduce?{opacity:0}:{opacity:0}} animate={{opacity:1}} transition={{duration:reduce?.15:.2,delay:reduce?0:1.02}}>{en?'CONTRIBUTIONS THROUGH THE YEAR':'한 해 동안 남긴 기여'}</motion.p><motion.h2 className="giant-number" initial={reduce?{opacity:0}:{scale:1.62,y:20,opacity:1}} animate={{scale:1,y:0,opacity:1}} transition={reduce?{duration:.15}:{type:"spring",stiffness:280,damping:38,delay:.68}}><Num value={recap.total} roll hero/></motion.h2><motion.p className="scene-caption" initial={reduce?{opacity:0}:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={reduce?{duration:.15}:{type:"spring",stiffness:310,damping:40,delay:1.04}}>{en?'contributions':'기여'}</motion.p><motion.div className="contribution-field" layoutId={reduce?undefined:"data-visual"} aria-label={sample?(en?'Sample contribution activity':'샘플 기여 활동'):(en?'GitHub contribution activity':'GitHub 기여 활동')} initial={{opacity:reduce?0:1}} animate={{opacity:1}} transition={{duration:reduce?.15:0}}>{Array.from({length:new Date(year,0,1).getDay()},(_,i)=><span className="heatmap-empty" key={'empty-'+i}/>)}{recap.daily.map((v,i)=>{const cellProps={className:'heatmap-level-'+(v===0?0:v<3?1:v<5?2:v<7?3:4),'data-active':v>0,style:{'--heat-color':contributionColor(v,recap.dailyColors?.[i]),'--wave-delay':`${.8+Math.floor((i+new Date(year,0,1).getDay())/7)*.035}s`} as CSSProperties,title:`${new Date(year,0,i+1).toLocaleDateString(en?'en-US':'ko-KR',{month:'short',day:'numeric'})} · ${v} ${sample?(en?'sample contributions':'샘플 기여'):(en?'contributions':'기여')}`};return i===comebackDayIndex?<motion.span key={i} {...cellProps} layoutId={reduce?undefined:'comeback-cell'}/>:<span key={i} {...cellProps}/>})}</motion.div><motion.div className="contribution-notes" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reduce?.15:.35,delay:reduce?0:1.18}}><p className="contribution-days"><strong>{recap.activeDays.toLocaleString(en?'en-US':'ko-KR')}</strong>{en?' days with a contribution':'일에 기록을 남겼습니다.'}</p>{firstActiveDay>=0&&lastActiveDay>=0&&<p className="contribution-span"><span>{en?'FIRST MARK':'첫 기록'} <b>{contributionDate(firstActiveDay)}</b></span><i aria-hidden="true"/><span>{en?'LAST MARK':'마지막 기록'} <b>{contributionDate(lastActiveDay)}</b></span></p>}<span className="contribution-source">{sample?(en?'SAMPLE DATA':'샘플 데이터'):'GitHub'}</span></motion.div></>}{scenes[index]==='rhythm'&&<><p className="scene-overline">{en?'MONTHLY ACTIVITY':'월별 활동'}</p><motion.h2 layoutId={reduce?undefined:"story-headline"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:320,damping:36}}}>{en?<>Code had<br/><em>its seasons.</em></>:<>코드에도<br/><em>계절이 있었습니다.</em></>}</motion.h2><motion.div className="month-chart" layoutId={reduce?undefined:"data-visual"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:260,damping:34}}}>{recap.months.map((v,i)=><motion.div className="month" data-peak={v>0&&i===recap.months.indexOf(Math.max(...recap.months))} key={i} initial={reduce?{opacity:0}:{opacity:0}} animate={{opacity:1}} transition={reduce?{duration:.15}:{duration:.22,delay:i*.04}}><div className="month-line"><motion.span initial={{height:0}} animate={{height:`${v/1.7}%`}} transition={reduce?{duration:.15}:{duration:.75,delay:i*.04,ease:[.22,1,.36,1]}}/></div><span>{en?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i]:months[i]}</span></motion.div>)}</motion.div><p className="small-meta">{en?'Most active month':'가장 활발했던 달'} <strong>{recap.activeDays===0?(en?'No activity':'기록 없음'):en?['January','February','March','April','May','June','July','August','September','October','November','December'][recap.months.indexOf(Math.max(...recap.months))]:months[recap.months.indexOf(Math.max(...recap.months))]}</strong></p><div className="weekday-strip">{recap.weekdays.map((v,i)=><span key={i} style={{opacity:.25+v/400}} title={`${en?['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]:days[i]}: ${v} ${en?'contributions':'회 기여'}`}>{en?['M','T','W','T','F','S','S'][i]:days[i]}</span>)}</div></>}{scenes[index]==='comeback'&&recap.comeback&&<>
<motion.p className="scene-overline" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reduce?.15:.3,delay:reduce?0:.9}}>{en?'THE DAY YOU RETURNED':'다시 기록한 날'}</motion.p>
<div className="comeback-timeline" aria-hidden="true">{Array.from({length:Math.min(recap.comeback.gapDays,24)},(_,i)=><motion.span key={i} initial={reduce?{opacity:0}:{scale:.72,opacity:0}} animate={{scale:1,opacity:.56}} transition={reduce?{duration:.15}:{type:'spring',stiffness:350,damping:38,delay:i*.035}}/>)}<motion.span ref={comebackMarkRef} layoutId={reduce?undefined:'comeback-cell'} className="comeback-mark" style={{'--heat-color':contributionColor(recap.daily[comebackDayIndex]||1,recap.dailyColors?.[comebackDayIndex])} as CSSProperties} initial={reduce?{opacity:0}:{scale:.5,opacity:0}} animate={{scale:1,opacity:1}} transition={reduce?{duration:.15}:{type:'spring',stiffness:280,damping:28,delay:.45}}/></div>
<motion.h2 className="comeback-heading" initial={{opacity:0,y:reduce?0:18}} animate={{opacity:1,y:0}} transition={reduce?{duration:.15}:{type:'spring',stiffness:280,damping:32,delay:1.02}}><span><Num value={recap.comeback.gapDays} roll/><small>{en?' days':'일'}</small></span>{en?<>away, then<br/><em>one more mark.</em></>:<>의 빈칸 뒤<br/><em>다시 남긴 한 칸.</em></>}</motion.h2>
<motion.p className="comeback-date" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reduce?.15:.3,delay:reduce?0:1.25}}>{new Date(`${recap.comeback.date}T12:00:00Z`).toLocaleDateString(en?'en-US':'ko-KR',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})} · {en?'contribution recorded again':'다시 기록된 기여'}</motion.p></>}
{scenes[index]==='change' && comparison && <ChangeScene comparison={comparison} en={en} reduce={reduce}/>}
{scenes[index]==='streak'&&<><p className="scene-overline">{en?'STREAK':'연속 활동'}</p><motion.h2 layoutId={reduce?undefined:"story-headline"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:320,damping:36}}}><span className="streak-num"><Num value={recap.streak} roll/></span>{en?' days in a row.':'일 연속 기록'}</motion.h2><p className="scene-caption">{en?'Your longest stretch of activity.':'가장 길게 이어진 활동 기간입니다.'}</p><motion.div className="streak-dots" layoutId={reduce?undefined:"data-visual"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:260,damping:34}}} aria-label={en?`${recap.streak}-day activity streak`:`${recap.streak}일 연속 활동`}>{streakDayIndices.map((dayIndex,i)=><motion.span key={dayIndex} style={{'--heat-color':contributionColor(recap.daily[dayIndex],recap.dailyColors?.[dayIndex])} as CSSProperties} title={`${contributionDate(dayIndex)} · ${recap.daily[dayIndex]} ${en?'contributions':'기여'}`} initial={{scale:0}} animate={{scale:1}} transition={reduce?{duration:.15}:{duration:.75,delay:i*.04,ease:[.22,1,.36,1]}}/>)}</motion.div><p className="small-meta">{en?'Most active day':'가장 많이 기여한 날'} <strong>{recap.activeDays>0?`${bestDayLabel} · ${recap.bestDay.count} ${en?'contributions':'기여'}`:(en?'No activity':'기록 없음')}</strong></p></>}{scenes[index]==='languages'&&<><p className="scene-overline">{en?'LANGUAGES':'사용한 언어'}</p><motion.h2 layoutId={reduce?undefined:"story-headline"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:320,damping:36}}}>{en?<>The languages<br/><em>you used most.</em></>:<>가장 많이 쓴<br/><em>언어들.</em></>}</motion.h2><motion.div className="language-list" layoutId={reduce?undefined:"data-visual"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:260,damping:34}}}>{recap.languages.length===0&&<p className="data-footnote">{en?'No repository language data is available.':'저장소 언어 정보가 없습니다.'}</p>}{recap.languages.map((l,i)=><div className="language" key={l.name}><span>0{i+1}</span><strong>{l.name}</strong><span className="language-bar"><motion.i style={{background:l.color,width:`${l.share}%`,originX:0}} initial={reduce?false:{scaleX:0}} animate={{scaleX:1}} transition={{duration:reduce?0:languageRollDuration,delay:reduce?0:i*languageRowInterval,ease:rollEase}}/></span><b><LanguageNum value={l.share} roll delay={i*languageRowInterval}/>%</b></div>)}</motion.div><p className="data-footnote">{sample?(en?'Language shares are sample data.':'언어 비율은 샘플 데이터입니다.'):(en?'Share of recorded commits by repository primary language.':'저장소별 커밋 기여 수와 대표 언어를 기준으로 계산했습니다.')}</p></>}{scenes[index]==='stack'&&<><p className="scene-overline">{en?'FOUND IN YOUR REPOSITORIES':'저장소에서 확인한 기술'}</p><h2 className="stack-heading">{en?<>What you<br/><em>built with.</em></>:<>올해의 작업에<br/><em>남은 기술들.</em></>}</h2><TechFlow technologies={recap.techStack} en={en} reduce={reduce}/><p className="data-footnote">{sample?(en?'Sample technology data.':'기술 목록은 샘플 데이터입니다.'):(en?'Found in current package.json or requirements.txt files of public repositories you contributed to that year. This does not prove when each tool was used.':'해당 연도에 기여한 공개 저장소의 현재 package.json·requirements.txt 기준입니다. 기술을 사용한 시점까지 확인할 수는 없습니다.')}</p></>}{scenes[index]==='repositories'&&<><p className="scene-overline">{en?'REPOSITORIES':'자주 기여한 저장소'}</p><motion.h2 layoutId={reduce?undefined:"story-headline"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:320,damping:36}}}>{en?<>Projects you<br/><em>returned to.</em></>:<>오래 머문<br/><em>프로젝트들.</em></>}</motion.h2><motion.div className="repo-list" layoutId={reduce?undefined:"data-visual"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:260,damping:34}}}>{recap.repos.length===0&&<p className="data-footnote">{en?'No repository commit activity was found.':'저장소별 커밋 활동 기록이 없습니다.'}</p>}{recap.repos.map((r,i)=><motion.div className="repo" key={r.owner ? `${r.owner}/${r.name}` : r.name} initial={reduce?{opacity:0}:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={reduce?{duration:.15}:{type:'spring',stiffness:290,damping:38,delay:i*.07}}><span>0{i+1}</span><div><strong className="repo-title">{r.owner && <small>{r.owner}/</small>}<wbr />{r.name}</strong><p>{en&&sample?['Your most visited repository','Your second most active repository','Your third most active repository'][i]:r.description}</p></div><b>{r.count}</b></motion.div>)}</motion.div>{!sample&&recap.repos.length>0&&<p className="data-footnote">{en?'Numbers show recorded commit contributions.':'숫자는 저장소별 커밋 기여 수입니다.'}</p>}</>}{scenes[index]==='type'&&<IdentityScene identity={identity} daily={recap.daily} en={en} reduce={reduce} additional={identityIndex>0} onSave={saveIdentity}/>}
{scenes[index]==='next' && <NextChapter recap={recap} en={en} reduce={reduce} goal={goal} setGoal={setGoal}/>}
{scenes[index]==='final'&&<><motion.div className="final-year-backdrop" aria-hidden="true" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reduce?.15:.8,delay:reduce?0:.3}}><div className="final-year-grid">{Array.from({length:new Date(year,0,1).getDay()},(_,i)=><span key={'empty-'+i} className="final-year-empty"/>)}{recap.daily.map((count,i)=><span key={i} style={{'--heat-color':count === 0 ? '#909090' : contributionColor(count,recap.dailyColors?.[i])} as CSSProperties}/>)}</div></motion.div><p className="scene-overline final-year-signature"><span aria-hidden="true">{recapYearIdentity.mark}</span>{en?`${year} RECAP`:`${year}년의 결산`}</p><motion.h2 layoutId={reduce?undefined:"story-headline"} transition={{layout:reduce?{duration:0}:{type:"spring",stiffness:320,damping:36}}}>{en?<>Line by line,<br/><em>a year took shape.</em></>:<>한 줄씩 쌓여<br/><em>한 해가 됐습니다.</em></>}</motion.h2>
<motion.ul className="final-identities" aria-label={en ? 'Your identities' : '나의 개발자 유형'}
  initial={{opacity:0, y:reduce ? 0 : 4}}
  animate={{opacity:1, y:0}}
  transition={reduce ? {duration:.15} : {
    y:{...spring, delay:.12},
    opacity:{duration:.36, delay:.12, ease:'easeOut'},
  }}
>
  {identities.map((item, i) => {
    const [paper, ink, accent] = palettes[item.id];
    const color = item.id === 'world' || item.id === 'steady' ? accent : item.id === 'focus' ? ink : paper;
    return <li key={item.id} style={{color}}>
      <motion.span aria-hidden="true"
        initial={reduce ? false : {scale:.55}}
        animate={{scale:1}}
        transition={{...spring, delay:.16 + i * .04}}
      >
        <IdentityMotif id={item.id} daily={recap.daily}/>
      </motion.span>
      {en ? item.en : item.ko}
    </li>;
  })}
</motion.ul>
<div className="final-list-code"><pre className="final-code">{'function recap() {\n  const list = (\n    <div>'}</pre><div className="final-stats"><div><strong><Num value={recap.total} roll/></strong><span>{en?'contributions':'기여'}</span></div><div><strong><Num value={recap.activeDays} roll/></strong><span>{en?'active days':'활동한 날'}</span></div><div><strong><Num value={recap.streak} roll/></strong><span>{en?'longest streak':'최장 연속 활동'}</span></div></div><pre className="final-code">{'    </div>\n  );\n  return (list);\n}'}</pre></div>{firstActiveDay>=0&&lastActiveDay>=0&&<p className="final-year-dates">{en?'FIRST MARK':'첫 기록'} <strong>{contributionDate(firstActiveDay)}</strong><span aria-hidden="true">→</span>{en?'LAST MARK':'마지막 기록'} <strong>{contributionDate(lastActiveDay)}</strong></p>}<div className="final-actions"><button onClick={saveRecap}>{en?'Save image ↗':'이미지 저장 ↗'}</button><button onClick={share}>{touch?(en?'Share recap ↗':'결산 공유 ↗'):(en?'Copy recap link ↗':'결산 링크 복사 ↗')}</button></div><button className="replay" onClick={()=>setIndex(0)}>{en?'↶ Replay':'↶ 처음부터 다시 보기'}</button>
<section className="final-support" aria-label={en ? 'Support regit' : 'regit 응원하기'}>
  <p>{en ? 'Enjoyed regit? Support it with a GitHub star.' : 'regit이 즐거우셨나요? GitHub Star로 응원해 주세요.'}</p>
  <a href={repositoryUrl} target="_blank" rel="noopener noreferrer">
    <span aria-hidden="true">☆</span> {en ? 'Support on GitHub' : 'GitHub에서 응원하기'}
  </a>
</section></>}</div></motion.section></AnimatePresence>
{scenes[index]==='type' && identity.id==='world' && !reduce && <MiracleIntro key={index} en={en} />}
<div className="story-controls"><button onClick={back} disabled={scenes[index]==='opening'} aria-label={en?'Previous scene':'이전 장면'}>←</button><span className="page-position"><Num key={index} value={index+1} pad={2} roll={index===0||scenes[index]==='streak'||index===scenes.length-1}/> <i>/</i> {String(scenes.length).padStart(2,'0')}</span><button onClick={advance} disabled={index===scenes.length-1} aria-label={en?'Next scene':'다음 장면'}>→</button></div><div className="drag-hint">{en?'Swipe or use arrow keys':'스와이프 또는 방향키로 이동'}</div></div>}<HandoffNotice handoff={handoff} en={en} onDone={()=>setHandoff(undefined)}/>{toast&&<div className="toast" role="status">{toast}</div>}</main></LayoutGroup>}
