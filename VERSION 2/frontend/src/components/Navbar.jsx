import styles from './Navbar.module.css'

export default function Navbar({ user = 'Alex Morgan', showUser = true }) {
  const initials = user.split(' ').map(n => n[0]).join('').toUpperCase()

  return (
    <div className={styles.toolbar}>
      <img src="/logo.svg" alt="RFP Accelerator" className={styles.logo} />
      {showUser && (
        <div className={styles.userSection}>
          <span className={styles.userName}>{user}</span>
          <div className={styles.avatar}>{initials}</div>
        </div>
      )}
    </div>
  )
}
