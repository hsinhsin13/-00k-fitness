import React, { useEffect, useMemo, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Check, Flame, Trophy, Settings, Sparkles, Dumbbell, Download, Upload, Bell, Heart, Star, Plus, Trash2, Pencil, X } from "lucide-react";
import { Button } from "../components/Button";
import { Checkbox } from "../components/Checkbox";
import { OOKMascot, type MascotMood } from "../components/00KMascot";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";
import styles from "./_index.module.css";
   10	
   11	type Exercise = { id: string; name: string; target: string; group: string };
   12	type DayRecord = { date: string; checked: string[]; feeling?: string; completed: boolean; xpAwarded: number; exerciseSnapshot?: Exercise[] };
   13	type Store = { records: Record<string, DayRecord>; targets: Exercise[]; xp: number; level: number; reminder: string; reminderEnabled: boolean };
   14	const DEFAULTS: Exercise[] = [
   15	 {id:"plank",name:"平板支撐",target:"1 分鐘",group:"腹部"},
   16	 {id:"twist",name:"平板轉體",target:"1 分鐘",group:"腹部"},
   17	 {id:"plankHands",name:"平板左右手",target:"15 次",group:"腹部"},
   18	 {id:"knee",name:"左右提膝",target:"20 次",group:"腹部"},
   19	 {id:"reverseCrunch",name:"仰躺反式捲腹",target:"15 次",group:"腹部"},
   20	 {id:"hammer",name:"錘式彎舉（大拇指朝上）",target:"30 次",group:"手臂"},
   21	 {id:"reverseCurl",name:"反式彎舉（掌心朝下）",target:"20 次",group:"手臂"}
   22	];
   23	const KEY="ook-fitness-v1";
   24	const ENCOURAGEMENT:Record<string,string> = {
   25	 plank:"平板支撐完成！核心穩穩的，做得好！",
   26	 twist:"平板轉體完成！控制得很棒，繼續保持！",
   27	 plankHands:"左右手完成！每一下都在累積力量！",
   28	 knee:"左右提膝完成！節奏有做到就很棒！",
   29	 reverseCrunch:"反式捲腹完成！腹部訓練再下一城！",
   30	 hammer:"錘式彎舉完成！手臂力量正在累積！",
   31	 reverseCurl:"反式彎舉完成！最後一下也認真完成了！"
   32	};
   33	const todayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
   34	const emptyStore=():Store=>({records:{},targets:DEFAULTS,xp:0,level:1,reminder:"20:00",reminderEnabled:true});
   35	function readStore():Store {
   36	 try {
   37	  const raw=localStorage.getItem(KEY); if(!raw)return emptyStore();
   38	  const s=JSON.parse(raw);
   39	  return {...emptyStore(),...s,targets:Array.isArray(s.targets)?s.targets:DEFAULTS,records:s.records||{}};
   40	 } catch { return emptyStore(); }
   41	}
   42	function weekKeys(){const now=new Date();const day=(now.getDay()+6)%7;const monday=new Date(now);monday.setDate(now.getDate()-day);return Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")})}
   43	const uid=()=>typeof crypto!=="undefined"&&"randomUUID" in crypto?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2,8);
   44	export default function Home(){
   45	 const [store,setStore]=useState<Store>(()=>readStore());
   46	 const [tab,setTab]=useState("today");
   47	 const [feeling,setFeeling]=useState("");
   48	 const [timerId,setTimerId]=useState<string|null>(null);
   49	 const [timerSeconds,setTimerSeconds]=useState(60);
   50	 const [timerRunning,setTimerRunning]=useState(false);
   51	 const [mascotMood,setMascotMood]=useState<MascotMood>("idle");
   52	 const [speech,setSpeech]=useState("今天不用完美，只要開始就很棒！");
   53	 const [newName,setNewName]=useState("");
   54	 const [newTarget,setNewTarget]=useState("");
   55	 const [newGroup,setNewGroup]=useState("腹部");
   56	 const [editingId,setEditingId]=useState<string|null>(null);
   57	 const today=todayKey();
   58	 const record=store.records[today]||{date:today,checked:[],completed:false,xpAwarded:0};
   59	 const activeIds=store.targets.map(e=>e.id);
   60	 const checked=record.checked.filter(id=>activeIds.includes(id));
   61	 const done=checked.length===store.targets.length && store.targets.length>0;
   62	 const days=weekKeys();
   63	 const weekDone=days.filter(k=>store.records[k]?.completed).length;
   64	 const streak=useMemo(()=>{
   65	  let n=0;const d=new Date();
   66	  const todayString=todayKey();
   67	  if(!store.records[todayString]?.completed)d.setDate(d.getDate()-1);
   68	  for(let i=0;i<365;i++){const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");if(store.records[k]?.completed)n++;else break;d.setDate(d.getDate()-1)}
   69	  return n;
   70	 },[store.records]);
   71	 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(store))},[store]);
   72	 useEffect(()=>{setFeeling(record.feeling||"")},[today,record.feeling]);
   73	 useEffect(()=>{
   74	  if(!timerRunning)return;
   75	  const interval=window.setInterval(()=>setTimerSeconds(s=>{if(s<=1){window.clearInterval(interval);setTimerRunning(false);setMascotMood("cheer");setSpeech("計時完成！先休息一下，我陪你！");return 0;}return s-1}),1000);
   76	  return ()=>window.clearInterval(interval);
   77	 },[timerRunning]);
   78	 useEffect(()=>{
   79	  if(!Capacitor.isNativePlatform() || !store.reminderEnabled)return;
   80	  let cancelled=false;
   81	  const schedule=async()=>{try{
   82	   const permission=await LocalNotifications.checkPermissions();
   83	   if(permission.display!=="granted"){const asked=await LocalNotifications.requestPermissions();if(asked.display!=="granted"||cancelled)return;}
   84	   const [hour,minute]=store.reminder.split(":").map(Number);
   85	   await LocalNotifications.cancel({notifications:[{id:2001}]});
   86	   if(cancelled)return;
   87	   await LocalNotifications.schedule({notifications:[{id:2001,title:"00K 在等你運動！",body:"今天留一點時間給自己，完成今天的運動任務吧。",schedule:{on:{hour,minute},every:"day",allowWhileIdle:true},channelId:"ook-daily-reminder"}]});
   88	  }catch(error){console.warn("00K reminder could not be scheduled",error)}};
   89	  void schedule();return ()=>{cancelled=true};
   90	 },[store.reminder,store.reminderEnabled]);
   91	 const setChecked=(id:string,value:boolean)=>setStore(s=>{
   92	  const old=s.records[today]||{date:today,checked:[],completed:false,xpAwarded:0};
   93	  const snapshot=old.exerciseSnapshot||s.targets.map(e=>({...e}));
   94	  const next=value?[...new Set([...old.checked,id])]:old.checked.filter(x=>x!==id);
   95	  const active=s.targets.map(e=>e.id);
   96	  const valid=next.filter(x=>active.includes(x));
   97	  const complete=valid.length===s.targets.length&&s.targets.length>0;
   98	  const award=valid.length*10+(complete?30:0);
   99	  const xp=Math.max(0,s.xp-(old.xpAwarded||0)+award);
  100	  setMascotMood(complete?"cheer":value?"wave":"idle");
  101	  setSpeech(value?((ENCOURAGEMENT[id]||"完成一項！你正在穩穩前進！")+(complete?" 全部完成！今天的努力值得好好慶祝！":"")):"調整一下也沒關係，照自己的節奏來。");
  102	  return {...s,xp,level:Math.floor(xp/500)+1,records:{...s.records,[today]:{...old,checked:valid,completed:complete,xpAwarded:award,exerciseSnapshot:snapshot}}};
  103	 });
  104	 const saveFeeling=(value:string)=>{setFeeling(value);setMascotMood(value==="太累了"?"sleep":value==="太輕鬆了"?"wave":"idle");setSpeech(value==="太累了"?"辛苦了，休息一下再繼續，不用勉強自己。":value==="太輕鬆了"?"狀態不錯！我在旁邊替你加油！":"節奏剛剛好，穩穩完成就很好！");setStore(s=>{const old=s.records[today]||{date:today,checked:[],completed:false,xpAwarded:0};return {...s,records:{...s.records,[today]:{...old,feeling:value,exerciseSnapshot:old.exerciseSnapshot||s.targets.map(e=>({...e}))}}}})};
  105	 const updateTarget=(id:string,target:string)=>setStore(s=>({...s,targets:s.targets.map(e=>e.id===id?{...e,target}:e)}));
  106	 const updateName=(id:string,name:string)=>setStore(s=>({...s,targets:s.targets.map(e=>e.id===id?{...e,name}:e)}));
  107	 const addExercise=()=>{const name=newName.trim(),target=newTarget.trim();if(!name||!target){alert("請填寫運動名稱與目標。");return;}setStore(s=>({...s,targets:[...s.targets,{id:uid(),name,target,group:newGroup}]}));setNewName("");setNewTarget("");setMascotMood("cheer");setSpeech("新任務加入！我們一起完成它！");
  108	 };
  109	 const deleteExercise=(id:string)=>{const item=store.targets.find(e=>e.id===id);if(!item)return;if(!confirm("確定刪除「"+item.name+"」？舊日期的歷史紀錄會保留。"))return;setStore(s=>({...s,targets:s.targets.filter(e=>e.id!==id)}));if(editingId===id)setEditingId(null)};
  110	 const exportBackup=()=>{const blob=new Blob([JSON.stringify(store,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="00K-Fitness-backup.json";a.click();URL.revokeObjectURL(url)};
  111	 const importBackup=(file?:File)=>{if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const s=JSON.parse(String(reader.result));if(!s.records||!Array.isArray(s.targets))throw new Error();setStore({...emptyStore(),...s})}catch{alert("備份檔格式不正確，沒有匯入。")}};reader.readAsText(file)};
  112	 const toggleTimer=(id:string)=>{if(timerId!==id){setTimerId(id);setTimerSeconds(60);setTimerRunning(true);setMascotMood("run");setSpeech("我陪你一起動起來！穩住呼吸，慢慢來！");return;}if(timerSeconds===0){setTimerSeconds(60);setTimerRunning(true);setMascotMood("run");return;}setTimerRunning(v=>!v)};
  113	 const resetTimer=(id:string)=>{setTimerId(id);setTimerSeconds(60);setTimerRunning(false)};
  114	 const timerLabel=(seconds:number)=>`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
  115	 const xpInLevel=store.xp%500;
  116	 const grouped=["腹部","手臂","其他"];
  117	 return <main className={styles.app}>
  118	  <header className={styles.topbar}><div className={styles.brand}><span className={styles.brandMark}>00K</span><div><b>00K Fitness</b><small>一起養成運動習慣</small></div></div><button className={styles.iconButton} onClick={()=>setTab("settings")} aria-label="設定"><Settings size={20}/></button></header>
  119	  <section className={styles.hero}>
  120	   <div className={styles.heroCopy}><span className={styles.eyebrow}>YOUR DAILY QUEST</span><h1>今天也一起動起來！</h1><p>慢慢累積，每一次完成都算數。</p><div className={styles.levelRow}><span className={styles.level}>LV. {store.level}</span><span className={styles.xp}>{store.xp} XP</span></div><div className={styles.xpTrack}><i style={{width:(xpInLevel/500*100)+"%"}}/></div><small className={styles.xpHint}>{xpInLevel} / 500 XP 升級</small></div>
  121	  </section>
  122	  <section className={styles.stats}><div><Flame/><b>{streak}</b><small>連續完成天數</small></div><div><Trophy/><b>{weekDone}/5</b><small>本週運動天數</small></div><div><Star/><b>{store.xp}</b><small>累積 XP</small></div></section>
  123	  <Tabs value={tab} onValueChange={setTab} className={styles.tabs}>
  124	   <TabsList className={styles.tabList}><TabsTrigger value="today">今日任務</TabsTrigger><TabsTrigger value="history">每週紀錄</TabsTrigger><TabsTrigger value="settings">設定</TabsTrigger></TabsList>
  125	   <TabsContent value="today" className={styles.panel}>
  126	    <OOKMascot mood={mascotMood} message={speech}/>
  127	    <div className={styles.sectionHead}><div><span className={styles.eyebrow}>TODAY'S WORKOUT</span><h2>今日運動清單</h2></div><span className={styles.counter}>{checked.length} / {store.targets.length}</span></div>
  128	    <div className={styles.progressTrack}><i style={{width:(store.targets.length?checked.length/store.targets.length*100:0)+"%"}}/></div>
  129	    {grouped.map(group=>{const items=store.targets.filter(e=>e.group===group);return items.length?<div className={styles.exerciseGroup} key={group}><h3><Dumbbell size={17}/>{group}訓練</h3>{items.map(e=><div className={styles.exercise} key={e.id}><Checkbox checked={checked.includes(e.id)} onChange={(ev)=>setChecked(e.id,ev.currentTarget.checked)}/><span className={styles.exerciseName}>{e.name}</span><span className={styles.target}>{e.target}</span>{(e.id==="plank"||e.id==="twist")&&<div className={styles.timerControls}><button type="button" className={styles.timerButton} onClick={()=>toggleTimer(e.id)}>{timerId===e.id&&timerRunning?"暫停":timerId===e.id&&timerSeconds===0?"再一次":timerId===e.id&&timerSeconds<60?"繼續":"⏱ 60 秒"}{timerId===e.id&&timerSeconds<60&&timerSeconds>0?` ${timerLabel(timerSeconds)}`:""}</button>{timerId===e.id&&timerSeconds<60&&<button type="button" className={styles.timerReset} onClick={()=>resetTimer(e.id)}>重設</button>}</div>}</div>)}</div>:null})}
  130	    {timerId&&timerSeconds===0&&<div className={styles.timerFinished} role="status">⏰ {timerId==="plank"?"平板支撐":"平板轉體"} 60 秒完成！休息一下吧。</div>}
  131	    {done?<div className={styles.completeCard}><Sparkles/><div><b>今日任務完成！</b><p>獲得今日完成獎勵。記得感受一下身體狀態。</p></div></div>:<p className={styles.helperText}>每完成一項獲得 10 XP，全部完成再獲得 30 XP。</p>}
  132	    <div className={styles.feeling}><h3><Heart size={17}/>今天運動感覺如何？</h3><div className={styles.feelingOptions}>{["太累了","剛剛好","太輕鬆了"].map(v=><button key={v} className={feeling===v?styles.feelingActive:styles.feelingButton} onClick={()=>saveFeeling(v)}>{v==="太累了"?"🥵":v==="剛剛好"?"😊":"💪"}<span>{v}</span></button>)}</div><small>只記錄感受，不會自動更改運動次數。</small></div>
  133	   </TabsContent>
  134	   <TabsContent value="history" className={styles.panel}><div className={styles.sectionHead}><div><span className={styles.eyebrow}>WEEKLY QUEST</span><h2>本週進度</h2></div><span className={styles.counter}>{weekDone} / 5 天</span></div><div className={styles.weekGrid}>{days.map((k,i)=><div className={styles.weekDay} key={k}><small>{["一","二","三","四","五","六","日"][i]}</small><span className={store.records[k]?.completed?styles.dayDone:styles.dayEmpty}>{store.records[k]?.completed?<Check/>:"·"}</span><small>{Number(k.slice(-2))}</small></div>)}</div><div className={weekDone>=5?styles.rewardDone:styles.reward}><Trophy/><div><b>{weekDone>=5?"本週目標達成！":"每週挑戰：完成 5 天"}</b><small>{weekDone>=5?"本週目標達成，繼續保持！":"再完成 "+(5-weekDone)+" 天即可達成目標"}</small></div></div><h3 className={styles.historyTitle}>最近運動紀錄</h3>{Object.values(store.records).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,21).map(r=>{const snap=r.exerciseSnapshot||store.targets;return <details className={styles.historyDetail} key={r.date}><summary className={styles.historyRow}><span>{r.date}</span><b>{r.completed?"完成":"進行中"}</b><small>{r.checked.length}/{snap.length} 項</small></summary><div className={styles.historySnapshot}>{snap.map(e=><div key={e.id}><span>{e.name}</span><b>{e.target}</b><small>{r.checked.includes(e.id)?"已完成":"未完成"}</small></div>)}{r.feeling&&<p>當日感受：{r.feeling}</p>}</div></details>})}</TabsContent>
  135	   <TabsContent value="settings" className={styles.panel}><div className={styles.sectionHead}><div><span className={styles.eyebrow}>YOUR PREFERENCES</span><h2>個人設定</h2></div></div>
  136	    <div className={styles.settingBlock}><h3><Bell size={17}/>每日提醒</h3><label className={styles.settingRow}><span>提醒時間</span><input type="time" value={store.reminder} onChange={e=>setStore(s=>({...s,reminder:e.target.value}))}/></label><p className={styles.note}>原生 Android 定時通知仍需在 APK 階段實機驗證。</p></div>
  137	    <div className={styles.settingBlock}><h3><Dumbbell size={17}/>運動項目管理</h3><p className={styles.note}>可修改名稱與目標，也可新增或刪除項目。修改不會覆寫已保存的歷史快照。</p>{store.targets.map(e=><div className={styles.exerciseEditor} key={e.id}><div className={styles.editorTitle}><b>{e.name}</b><button type="button" className={styles.deleteButton} onClick={()=>deleteExercise(e.id)} aria-label={"刪除"+e.name}><Trash2 size={16}/></button></div><label className={styles.targetEdit}><span>名稱</span><input value={e.name} onChange={ev=>updateName(e.id,ev.target.value)} aria-label={e.name+"名稱"}/></label><label className={styles.targetEdit}><span>目標</span><input value={e.target} onChange={ev=>updateTarget(e.id,ev.target.value)} aria-label={e.name+"目標"}/></label></div>)}
  138	     <div className={styles.addExercise}><b><Plus size={16}/>新增運動</b><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="運動名稱"/><input value={newTarget} onChange={e=>setNewTarget(e.target.value)} placeholder="目標，例如 12 次 / 1 分鐘"/><select value={newGroup} onChange={e=>setNewGroup(e.target.value)}><option>腹部</option><option>手臂</option><option>其他</option></select><Button onClick={addExercise}><Plus size={16}/>新增項目</Button></div>
  139	    </div>
  140	    <div className={styles.settingBlock}><h3><Download size={17}/>資料備份</h3><div className={styles.backupButtons}><Button onClick={exportBackup}><Download size={16}/>匯出備份</Button><label className={styles.importButton}><Upload size={16}/>匯入備份<input type="file" accept="application/json,.json" onChange={e=>importBackup(e.target.files?.[0])}/></label></div><p className={styles.note}>紀錄儲存在目前裝置的 App 本機資料中。建議定期匯出備份。</p></div>
  141	   </TabsContent>
  142	  </Tabs>
  143	  <footer className={styles.footer}>Made for your little wins <span>✦</span></footer>
  144	 </main>;
  145	}
  146	
