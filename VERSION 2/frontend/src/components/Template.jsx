import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import styles from './Template.module.css'

export default function Template() {
  return (
    <div className={styles.shell}>
      <Navbar />
      <div className={styles.content}>
        <Outlet />
      </div>
    </div>
  )
}
