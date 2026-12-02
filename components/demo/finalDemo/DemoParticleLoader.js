import styles from "./DemoParticleLoader.module.css";

export default function DemoParticleLoader({ className = "" }) {
  return (
    <div className={`${styles.loader} ${className}`} aria-hidden="true">
      <span className={styles.ring} />
    </div>
  );
}
