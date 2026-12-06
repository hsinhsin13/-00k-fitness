import React, { useEffect, useMemo, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Check, Flame, Trophy, Settings, Sparkles, Dumbbell, Download, Upload, Bell, Heart, Star, Plus, Trash2, Pencil, X } from "lucide-react";
import { Button } from "../components/Button";
import { Checkbox } from "../components/Checkbox";
import { OOKMascot, type MascotMood } from "../components/00KMascot";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";
import styles from "./_index.module.css";

type Exercise = { id: string; name: string; target: string; group: string };
type DayRecord = { date: string; checked: string[]; feeling?: string; completed: boolean; xpAwarded: number; exerciseSnapshot?: Exercise[] };
type Store = { records: Record<string, DayRecord>; targets: Exercise[]; xp: number; level: number; reminder: string; reminderEnabled: boolean; weeklyRewards: Record<string, number> };
const DEFAULTS: Exercise[] = [
 {id:"plank",name:"平板支撐",target:"1 分鐘",group:"腹部"},
 {id:"twist",name:"平板轉體",target:"1 分鐘",group:"腹部"},
 {id:"plankHands",name:"平板左右手",target:"15 次",group:"腹部"},
 {id:"knee",name:"左右提膝",target:"20 次",group:"腹部"},
 {id:"reverseCrunch",name:"仰躺反式捲腹",target:"15 次",group:"腹部"},
 {id:"hammer",name:"錘式彎舉（大拇指朝上）",target:"30 次",group:"手臂"},
 {id:"reverseCurl",name:"反式彎舉（掌心朝下）",target:"20 次",group:"手臂"}
];
const KEY="ook-fitness-v1";
const ENCOURAGEMENT:Record<string,string> = {
 plank:"平板支撐完成！核心穩穩的，做得好！",
 twist:"平板轉體完成！控制得很棒，繼續保持！",
 plankHands:"左右手完成！每一下都在累積力量！",
 knee:"左右提膝完成！節奏有做到就很棒！",
 reverseCrunch:"反式捲腹完成！腹部訓練再下一城！",
 hammer:"錘式彎舉完成！手臂力量正在累積！",
 reverseCurl:"反式彎舉完成！最後一下也認真完成了！"
};
const todayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const emptyStore=():Store=>({records:{},targets:DEFAULTS,xp:0,level:1,reminder:"20:00",reminderEnabled:true,weeklyRewards:{}});
function readStore():Store {
 try {
  const raw=localStorage.getItem(KEY); if(!raw)return emptyStore();
  const s=JSON.parse(raw);
  return {...emptyStore(),...s,targets:Array.isArray(s.targets)?s.targets:DEFAULTS,records:s.records||{},weeklyRewards:s.weeklyRewards||{}};
 } catch { return emptyStore(); }
}
function weekKeys(){const now=new Date();const day=(now.getDay()+6)%7;const monday=new Date(now);monday.setDate(now.getDate()-day);return Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")})}
const uid=()=>typeof crypto!=="undefined"&&"randomUUID" in crypto?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2,8);
function hasPerfectWeek(records:Record<string,DayRecord>){
 const counts:Record<string,number>={};
 Object.values(records).filter(r=>r.completed).forEach(r=>{
  const d=new Date(r.date+"T12:00:00");
  d.setDate(d.getDate()-((d.getDay()+6)%7));
  const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  counts[key]=(counts[key]||0)+1;
 });
 return Object.values(counts).some(count=>count>=7);
}

function applyWeeklyRewards(state:Store,records:Record<string,DayRecord>,baseXp:number){
 const week=weekKeys(),weekId=week[0];
 const completedDays=week.filter(key=>records[key]?.completed).length;
 const weeklyRewards={...(state.weeklyRewards||{})};
 let bonus=0;
 if(completedDays>=5&&(weeklyRewards[weekId]||0)<50){bonus+=50;weeklyRewards[weekId]=50;}
 if(completedDays===7&&(weeklyRewards[weekId]||0)<75){bonus+=25;weeklyRewards[weekId]=75;}
 return {xp:baseXp+bonus,weeklyRewards};
}
export default function Home(){
 const [store,setStore]=useState<Store>(()=>readStore());
 const [tab,setTab]=useState("today");
 const [feeling,setFeeling]=useState("");
 const [timerId,setTimerId]=useState<string|null>(null);
 const [timerSeconds,setTimerSeconds]=useState(60);
 const [timerRunning,setTimerRunning]=useState(false);
 const [mascotMood,setMascotMood]=useState<MascotMood>("idle");
 const [speech,setSpeech]=useState("今天不用完美，只要開始就很棒！");
 const [newName,setNewName]=useState("");
 const [newTarget,setNewTarget]=useState("");
 const [newGroup,setNewGroup]=useState("腹部");
 const [editingId,setEditingId]=useState<string|null>(null);
 const today=todayKey();
 const record=store.records[today]||{date:today,checked:[],completed:false,xpAwarded:0};
 const activeIds=store.targets.map(e=>e.id);
 const checked=record.checked.filter(id=>activeIds.includes(id));
 const done=checked.length===store.targets.length && store.targets.length>0;
 const days=weekKeys();
 const weekDone=days.filter(k=>store.records[k]?.completed).length;
 const completedDays=Object.values(store.records).filter(r=>r.completed).length;
 const completedExercises=Object.values(store.records).reduce((sum,r)=>sum+r.checked.length,0);
 const perfectWeek=hasPerfectWeek(store.records);
 const streak=useMemo(()=>{
  let n=0;const d=new Date();
  const todayString=todayKey();
  if(!store.records[todayString]?.completed)d.setDate(d.getDate()-1);
  for(let i=0;i<365;i++){const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");if(store.records[k]?.completed)n++;else break;d.setDate(d.getDate()-1)}
  return n;
 },[store.records]);
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(store))},[store]);
 useEffect(()=>{setFeeling(record.feeling||"")},[today,record.feeling]);
 useEffect(()=>{
  if(weekDone<5)return;
  setStore(s=>{
   const rewards=applyWeeklyRewards(s,s.records,s.xp);
   if(rewards.xp===s.xp&&Object.keys(rewards.weeklyRewards).every(k=>rewards.weeklyRewards[k]===s.weeklyRewards?.[k]))return s;
   return {...s,...rewards,level:Math.floor(rewards.xp/500)+1};
  });
 },[weekDone,days[0]]);
 useEffect(()=>{
  if(!timerRunning)return;
  const interval=window.setInterval(()=>setTimerSeconds(s=>{if(s<=1){window.clearInterval(interval);setTimerRunning(false);setMascotMood("cheer");setSpeech("計時完成！先休息一下，我陪你！");return 0;}return s-1}),1000);
  return ()=>window.clearInterval(interval);
 },[timerRunning]);
 useEffect(()=>{
  if(!Capacitor.isNativePlatform())return;
  let cancelled=false;
  const schedule=async()=>{try{
   await LocalNotifications.cancel({notifications:[{id:2001}]});
   if(cancelled||!store.reminderEnabled)return;
   const permission=await LocalNotifications.checkPermissions();
   if(permission.display!=="granted"){const asked=await LocalNotifications.requestPermissions();if(asked.display!=="granted"||cancelled)return;}
   const [hour,minute]=store.reminder.split(":").map(Number);
   if(cancelled)return;
   await LocalNotifications.schedule({notifications:[{id:2001,title:"00K 在等你運動！",body:"今天留一點時間給自己，完成今天的運動任務吧。",schedule:{on:{hour,minute},every:"day",allowWhileIdle:true},channelId:"ook-daily-reminder"}]});
  }catch(error){console.warn("00K reminder could not be scheduled",error)}};
  void schedule();return ()=>{cancelled=true};
 },[store.reminder,store.reminderEnabled]);
 const setChecked=(id:string,value:boolean)=>setStore(s=>{
  const old=s.records[today]||{date:today,checked:[],completed:false,xpAwarded:0};
  const snapshot=old.exerciseSnapshot||s.targets.map(e=>({...e}));
  const next=value?[...new Set([...old.checked,id])]:old.checked.filter(x=>x!==id);
  const active=s.targets.map(e=>e.id);
  const valid=next.filter(x=>active.includes(x));
  const complete=valid.length===s.targets.length&&s.targets.length>0;
  const award=valid.length*10+(complete?30:0);
  const xp=Math.max(0,s.xp-(old.xpAwarded||0)+award);
  setMascotMood(complete?"cheer":value?"wave":"idle");
  setSpeech(value?((ENCOURAGEMENT[id]||"完成一項！你正在穩穩前進！")+(complete?" 全部完成！今天的努力值得好好慶祝！":"")):"調整一下也沒關係，照自己的節奏來。");
  const records={...s.records,[today]:{...old,checked:valid,completed:complete,xpAwarded:award,exerciseSnapshot:snapshot}};
  const rewards=applyWeeklyRewards(s,records,xp);
  return {...s,...rewards,level:Math.floor(rewards.xp/500)+1,records};
 });
 const saveFeeling=(value:string)=>{setFeeling(value);setMascotMood(value==="太累了"?"sleep":value==="太輕鬆了"?"wave":"idle");setSpeech(value==="太累了"?"辛苦了，休息一下再繼續，不用勉強自己。":value==="太輕鬆了"?"狀態不錯！我在旁邊替你加油！":"節奏剛剛好，穩穩完成就很好！");setStore(s=>{const old=s.records[today]||{date:today,checked:[],completed:false,xpAwarded:0};return {...s,records:{...s.records,[today]:{...old,feeling:value,exerciseSnapshot:old.exerciseSnapshot||s.targets.map(e=>({...e}))}}}})};
 const updateTarget=(id:string,target:string)=>setStore(s=>reconcileTargets(s,s.targets.map(e=>e.id===id?{...e,target}:e)));
 const updateName=(id:string,name:string)=>setStore(s=>reconcileTargets(s,s.targets.map(e=>e.id===id?{...e,name}:e)));
 const addExercise=()=>{const name=newName.trim(),target=newTarget.trim();if(!name||!target){alert("請填寫運動名稱與目標。");return;}setStore(s=>reconcileTargets(s,[...s.targets,{id:uid(),name,target,group:newGroup}]));setNewName("");setNewTarget("");setMascotMood("cheer");setSpeech("新任務加入！我們一起完成它！");
 };
 const deleteExercise=(id:string)=>{const item=store.targets.find(e=>e.id===id);if(!item)return;if(!confirm("確定刪除「"+item.name+"」？舊日期的歷史紀錄會保留。"))return;setStore(s=>reconcileTargets(s,s.targets.filter(e=>e.id!==id)));if(editingId===id)setEditingId(null)};
 const exportBackup=()=>{const blob=new Blob([JSON.stringify(store,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="00K-Fitness-backup.json";a.click();URL.revokeObjectURL(url)};
 const importBackup=(file?:File)=>{if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const s=JSON.parse(String(reader.result));if(!s.records||!Array.isArray(s.targets))throw new Error();setStore({...emptyStore(),...s})}catch{alert("備份檔格式不正確，沒有匯入。")}};reader.readAsText(file)};
 const toggleTimer=(id:string)=>{if(timerId!==id){setTimerId(id);setTimerSeconds(60);setTimerRunning(true);setMascotMood("run");setSpeech("我陪你一起動起來！穩住呼吸，慢慢來！");return;}if(timerSeconds===0){setTimerSeconds(60);setTimerRunning(true);setMascotMood("run");return;}setTimerRunning(v=>!v)};
 const resetTimer=(id:string)=>{setTimerId(id);setTimerSeconds(60);setTimerRunning(false)};
 const timerLabel=(seconds:number)=>`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
 const reconcileTargets=(state:Store,targets:Exercise[]):Store=>{
  const old=state.records[today];
  if(!old)return {...state,targets};
  const active=new Set(targets.map(e=>e.id));
  const valid=old.checked.filter(id=>active.has(id));
  const completed=targets.length>0&&valid.length===targets.length;
  const xpAwarded=valid.length*10+(completed?30:0);
  const xp=Math.max(0,state.xp-(old.xpAwarded||0)+xpAwarded);
  const records={...state.records,[today]:{...old,checked:valid,completed,xpAwarded,exerciseSnapshot:targets.map(e=>({...e}))}};
  const rewards=applyWeeklyRewards(state,records,xp);
  return {...state,...rewards,targets,level:Math.floor(rewards.xp/500)+1,records};
 };
 const xpInLevel=store.xp%500;
 const grouped=["腹部","手臂","其他"];
 return <main className={styles.app}>
  <header className={styles.topbar}><div className={styles.brand}><span className={styles.brandMark}>00K</span><div><b>00K Fitness</b><small>一起養成運動習慣</small></div></div><button className={styles.iconButton} onClick={()=>setTab("settings")} aria-label="設定"><Settings size={20}/></button></header>
  <section className={styles.hero}>
   <div className={styles.heroCopy}><span className={styles.eyebrow}>YOUR DAILY QUEST</span><h1>今天也一起動起來！</h1><p>慢慢累積，每一次完成都算數。</p><div className={styles.levelRow}><span className={styles.level}>LV. {store.level}</span><span className={styles.xp}>{store.xp} XP</span></div><div className={styles.xpTrack}><i style={{width:(xpInLevel/500*100)+"%"}}/></div><small className={styles.xpHint}>{xpInLevel} / 500 XP 升級</small></div>
  </section>
  <section className={styles.stats}><div><Flame/><b>{streak}</b><small>連續完成天數</small></div><div><Trophy/><b>{weekDone}/5</b><small>本週運動天數</small></div><div><Star/><b>{store.xp}</b><small>累積 XP</small></div></section>
  <Tabs value={tab} onValueChange={setTab} className={styles.tabs}>
   <TabsList className={styles.tabList}><TabsTrigger value="today">今日任務</TabsTrigger><TabsTrigger value="history">每週紀錄</TabsTrigger><TabsTrigger value="achievements">成就</TabsTrigger><TabsTrigger value="settings">設定</TabsTrigger></TabsList>
   <TabsContent value="today" className={styles.panel}>
    <OOKMascot mood={mascotMood} message={speech}/>
    <div className={styles.sectionHead}><div><span className={styles.eyebrow}>TODAY'S WORKOUT</span><h2>今日運動清單</h2></div><span className={styles.counter}>{checked.length} / {store.targets.length}</span></div>
    <div className={styles.progressTrack}><i style={{width:(store.targets.length?checked.length/store.targets.length*100:0)+"%"}}/></div>
    {grouped.map(group=>{const items=store.targets.filter(e=>e.group===group);return items.length?<div className={styles.exerciseGroup} key={group}><h3><Dumbbell size={17}/>{group}訓練</h3>{items.map(e=><div className={styles.exercise} key={e.id}><Checkbox checked={checked.includes(e.id)} onChange={(ev)=>setChecked(e.id,ev.currentTarget.checked)}/><span className={styles.exerciseName}>{e.name}</span><span className={styles.target}>{e.target}</span>{(e.id==="plank"||e.id==="twist")&&<div className={styles.timerControls}><button type="button" className={styles.timerButton} onClick={()=>toggleTimer(e.id)}>{timerId===e.id&&timerRunning?"暫停":timerId===e.id&&timerSeconds===0?"再一次":timerId===e.id&&timerSeconds<60?"繼續":"⏱ 60 秒"}{timerId===e.id&&timerSeconds<60&&timerSeconds>0?` ${timerLabel(timerSeconds)}`:""}</button>{timerId===e.id&&timerSeconds<60&&<button type="button" className={styles.timerReset} onClick={()=>resetTimer(e.id)}>重設</button>}</div>}</div>)}</div>:null})}
    {timerId&&timerSeconds===0&&<div className={styles.timerFinished} role="status">⏰ {timerId==="plank"?"平板支撐":"平板轉體"} 60 秒完成！休息一下吧。</div>}
    {done?<div className={styles.completeCard}><Sparkles/><div><b>今日任務完成！</b><p>獲得今日完成獎勵。記得感受一下身體狀態。</p></div></div>:<p className={styles.helperText}>每完成一項獲得 10 XP，全部完成再獲得 30 XP。</p>}
    <div className={styles.feeling}><h3><Heart size={17}/>今天運動感覺如何？</h3><div className={styles.feelingOptions}>{["太累了","剛剛好","太輕鬆了"].map(v=><button key={v} className={feeling===v?styles.feelingActive:styles.feelingButton} onClick={()=>saveFeeling(v)}>{v==="太累了"?"🥵":v==="剛剛好"?"😊":"💪"}<span>{v}</span></button>)}</div><small>只記錄感受，不會自動更改運動次數。</small></div>
   </TabsContent>
   <TabsContent value="history" className={styles.panel}><div className={styles.sectionHead}><div><span className={styles.eyebrow}>WEEKLY QUEST</span><h2>本週進度</h2></div><span className={styles.counter}>{weekDone} / 5 天</span></div><div className={styles.weekGrid}>{days.map((k,i)=><div className={styles.weekDay} key={k}><small>{["一","二","三","四","五","六","日"][i]}</small><span className={store.records[k]?.completed?styles.dayDone:styles.dayEmpty}>{store.records[k]?.completed?<Check/>:"·"}</span><small>{Number(k.slice(-2))}</small></div>)}</div><div className={weekDone>=5?styles.rewardDone:styles.reward}><Trophy/><div><b>{weekDone>=5?"本週目標達成！":"每週挑戰：完成 5 天"}</b><small>{weekDone>=5?"本週目標達成！已領取 +50 XP"+((store.weeklyRewards?.[days[0]]||0)>=75?"，另有完美週 +25 XP":""):"再完成 "+(5-weekDone)+" 天即可獲得 +50 XP"}</small></div></div><h3 className={styles.historyTitle}>最近運動紀錄</h3>{Object.values(store.records).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,21).map(r=>{const snap=r.exerciseSnapshot||store.targets;return <details className={styles.historyDetail} key={r.date}><summary className={styles.historyRow}><span>{r.date}</span><b>{r.completed?"完成":"進行中"}</b><small>{r.checked.length}/{snap.length} 項</small></summary><div className={styles.historySnapshot}>{snap.map(e=><div key={e.id}><span>{e.name}</span><b>{e.target}</b><small>{r.checked.includes(e.id)?"已完成":"未完成"}</small></div>)}{r.feeling&&<p>當日感受：{r.feeling}</p>}</div></details>})}</TabsContent>
   <TabsContent value="achievements" className={styles.panel}>
    <div className={styles.sectionHead}><div><span className={styles.eyebrow}>YOUR MILESTONES</span><h2>運動成就</h2></div><span className={styles.counter}>{completedDays} 天完成</span></div>
    <p className={styles.note}>每一項成就都來自實際保存的運動紀錄。</p>
    <div className={styles.achievementGrid}>
     {[
      {title:"初次啟程",description:"完成第一天運動",unlocked:completedDays>=1,progress:Math.min(completedDays,1),target:1,icon:<Star/>},
      {title:"習慣萌芽",description:"累積完成 5 天",unlocked:completedDays>=5,progress:Math.min(completedDays,5),target:5,icon:<Sparkles/>},
      {title:"持續前進",description:"累積完成 20 天",unlocked:completedDays>=20,progress:Math.min(completedDays,20),target:20,icon:<Trophy/>},
      {title:"百次累積",description:"累積完成 100 項運動",unlocked:completedExercises>=100,progress:Math.min(completedExercises,100),target:100,icon:<Dumbbell/>},
      {title:"七日連勝",description:"連續完成 7 天",unlocked:streak>=7,progress:Math.min(streak,7),target:7,icon:<Flame/>},
      {title:"完美一週",description:"同一週完成 7 天",unlocked:perfectWeek,progress:perfectWeek?7:0,target:7,icon:<Trophy/>}
     ].map(item=><div className={item.unlocked?styles.achievementUnlocked:styles.achievementCard} key={item.title}>
      <span className={styles.achievementIcon}>{item.icon}</span><div className={styles.achievementCopy}><b>{item.title}</b><small>{item.description}</small><div className={styles.achievementTrack}><i style={{width:(item.progress/item.target*100)+"%"}}/></div><small>{item.unlocked?"已解鎖":item.progress+" / "+item.target}</small></div>
     </div>)}
    </div>
   </TabsContent>
   <TabsContent value="settings" className={styles.panel}><div className={styles.sectionHead}><div><span className={styles.eyebrow}>YOUR PREFERENCES</span><h2>個人設定</h2></div></div>
    <div className={styles.settingBlock}><h3><Bell size={17}/>每日提醒</h3><label className={styles.settingRow}><span>啟用每日提醒</span><input className={styles.reminderToggle} type="checkbox" checked={store.reminderEnabled} onChange={e=>setStore(s=>({...s,reminderEnabled:e.target.checked}))}/></label><label className={styles.settingRow}><span>提醒時間</span><input type="time" value={store.reminder} onChange={e=>setStore(s=>({...s,reminder:e.target.value}))} disabled={!store.reminderEnabled}/></label><p className={styles.note}>原生 Android 定時通知仍需在 APK 階段實機驗證。</p></div>
    <div className={styles.settingBlock}><h3><Dumbbell size={17}/>運動項目管理</h3><p className={styles.note}>可修改名稱與目標，也可新增或刪除項目。修改不會覆寫已保存的歷史快照。</p>{store.targets.map(e=><div className={styles.exerciseEditor} key={e.id}><div className={styles.editorTitle}><b>{e.name}</b><button type="button" className={styles.deleteButton} onClick={()=>deleteExercise(e.id)} aria-label={"刪除"+e.name}><Trash2 size={16}/></button></div><label className={styles.targetEdit}><span>名稱</span><input value={e.name} onChange={ev=>updateName(e.id,ev.target.value)} aria-label={e.name+"名稱"}/></label><label className={styles.targetEdit}><span>目標</span><input value={e.target} onChange={ev=>updateTarget(e.id,ev.target.value)} aria-label={e.name+"目標"}/></label></div>)}
     <div className={styles.addExercise}><b><Plus size={16}/>新增運動</b><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="運動名稱"/><input value={newTarget} onChange={e=>setNewTarget(e.target.value)} placeholder="目標，例如 12 次 / 1 分鐘"/><select value={newGroup} onChange={e=>setNewGroup(e.target.value)}><option>腹部</option><option>手臂</option><option>其他</option></select><Button onClick={addExercise}><Plus size={16}/>新增項目</Button></div>
    </div>
    <div className={styles.settingBlock}><h3><Download size={17}/>資料備份</h3><div className={styles.backupButtons}><Button onClick={exportBackup}><Download size={16}/>匯出備份</Button><label className={styles.importButton}><Upload size={16}/>匯入備份<input type="file" accept="application/json,.json" onChange={e=>importBackup(e.target.files?.[0])}/></label></div><p className={styles.note}>紀錄儲存在目前裝置的 App 本機資料中。建議定期匯出備份。</p></div>
   </TabsContent>
  </Tabs>
  <footer className={styles.footer}>Made for your little wins <span>✦</span></footer>
 </main>;
}
