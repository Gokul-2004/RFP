import styles from './Stepper.module.css'

export default function Stepper({ steps, activeIndex }) {
  return (
    <div className={styles.stepper}>
      {steps.map((step, i) => (
        <div key={i} className={`${styles.step} ${i <= activeIndex ? styles.active : ''}`}>
          <div className={styles.circle}>
            {i < activeIndex ? (
              <img src="/assets/checked-widget.svg" alt="done" width={25} height={25} />
            ) : (
              <img src={step.icon} alt={step.label} width={25} height={25} />
            )}
          </div>
          <span className={styles.label}>{step.label}</span>
          {i < steps.length - 1 && <div className={styles.barRight} />}
          {i > 0 && <div className={styles.barLeft} />}
        </div>
      ))}
    </div>
  )
}
