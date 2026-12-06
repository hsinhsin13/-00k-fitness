import React from "react";
import styles from "./00KMascot.module.css";

export type MascotMood = "idle" | "run" | "wave" | "cheer" | "sleep" | "think" | "tablet";

const LABELS: Record<MascotMood, string> = {
  idle: "00K 待機中",
  run: "00K 跑步陪練",
  wave: "00K 揮手加油",
  cheer: "00K 開心慶祝",
  sleep: "00K 休息中",
  tablet: "00K 查看訓練",
  think: "00K 思考中",
};

type Props = { mood: MascotMood; message: string };

export function OOKMascot({ mood, message }: Props) {
  return (
    <section className={styles.companion} aria-label="00K 動態陪練夥伴">
      <div className={styles.message}>
        <span className={styles.tag}>00K 陪練中</span>
        <p>{message}</p>
      </div>
      <div className={styles.stage}>
        <div
          className={`${styles.doll} ${styles[mood]}`}
          role="img"
          aria-label={LABELS[mood]}
        />
        <span className={styles.floor} />
      </div>
    </section>
  );
}

export default OOKMascot;
