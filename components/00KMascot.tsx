import React from "react";
import styles from "./00KMascot.module.css";
export type MascotMood = "idle" | "run" | "wave" | "cheer" | "sleep" | "think" | "tablet";
const FRAMES: Record<MascotMood,{frame:number;label:string}> = {
 idle:{frame:0,label:"00K 待機中"},run:{frame:1,label:"00K 跑步陪練"},
 wave:{frame:2,label:"00K 揮手加油"},cheer:{frame:3,label:"00K 開心慶祝"},
 sleep:{frame:0,label:"00K 休息中"},tablet:{frame:3,label:"00K 陪伴訓練"},think:{frame:0,label:"00K 思考中"}
};
type Props={mood:MascotMood;message:string};
export function OOKMascot({mood,message}:Props){
 const sprite=FRAMES[mood];
 return <section className={styles.companion} aria-label="00K 動態陪練夥伴">
  <div className={styles.message}><span className={styles.tag}>00K 陪練中</span><p>{message}</p></div>
  <div className={styles.stage}><div className={`${styles.doll} ${styles[mood]}`} role="img" aria-label={sprite.label} style={{backgroundPosition:`${sprite.frame*33.333}% 50%`}}/><span className={styles.floor}/></div>
 </section>;
}
export default OOKMascot;
