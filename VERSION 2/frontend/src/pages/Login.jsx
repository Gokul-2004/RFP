import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import styles from './Login.module.css'

export default function Login() {
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const e = {}
    if (!username) e.username = 'User name is required'
    if (!password) e.password = 'Password is required'
    return e
  }

  const handleLogin = () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setLoading(true)
    setTimeout(() => { setLoading(false); navigate('/dashboard') }, 1000)
  }

  return (
    <div className={styles.shell}>
      <Navbar showUser={false} />
      <div className={styles.container}>

        {/* Hero — Searce style: white bg, massive two-tone text */}
        <div className={styles.hero}>
          <div className={styles.heroLeft}>
            <h1 className={styles.title}>
              <span className={styles.titleDark}>RFP Accelerator,</span>
              <span className={styles.titleBlue}>reimagined</span>
              <span className={styles.titleDark}>with AI.</span>
            </h1>
            <p className={styles.summary}>
              Accelerate RFP responses and propel business growth with GenAI —
              the intelligent RFP automation solution powered by Vertex AI and Gemini.
            </p>
            <button className={styles.startBtn} onClick={() => setShowModal(true)}>
              Let's Get Started
            </button>
          </div>

          {/* Decorative concentric rings like Searce */}
          <div className={styles.heroRight}>
            <div className={styles.heroCircle} />
            <div className={styles.heroCircle} />
            <div className={styles.heroCircle} />
            <div className={styles.heroCircle} />
            <div className={styles.heroDot}>
              <div className={styles.heroDotInner} />
            </div>
          </div>
        </div>

        {/* Feature cards — full width strip */}
        <div className={styles.features}>
          <div className={styles.card}>
            <svg className={styles.cardIcon} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="40" height="40" rx="10" fill="#E8F0FF"/>
              <path d="M12 20h16M20 12l8 8-8 8" stroke="#0057FF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2 className={styles.cardTitle}>Speed up your RFP responses and win more business</h2>
          </div>
          <div className={styles.card}>
            <svg className={styles.cardIcon} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="40" height="40" rx="10" fill="#E8F0FF"/>
              <path d="M14 20l4 4 8-8" stroke="#0057FF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="20" cy="20" r="9" stroke="#0057FF" strokeWidth="2"/>
            </svg>
            <h2 className={styles.cardTitle}>Expert-level accuracy and consistent high quality in every response</h2>
          </div>
          <div className={styles.card}>
            <svg className={styles.cardIcon} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="40" height="40" rx="10" fill="#E8F0FF"/>
              <rect x="12" y="14" width="16" height="3" rx="1.5" fill="#0057FF"/>
              <rect x="12" y="20" width="11" height="3" rx="1.5" fill="#0057FF" opacity="0.6"/>
              <rect x="12" y="26" width="7" height="3" rx="1.5" fill="#0057FF" opacity="0.35"/>
            </svg>
            <h2 className={styles.cardTitle}>Effortlessly streamline and accelerate your workflow with AI-powered tools</h2>
          </div>
        </div>
      </div>

      {/* Login Modal */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modalBox} onClick={e => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Welcome back</h2>

            <div className={styles.formField}>
              <label className={styles.fieldLabel}>User Name</label>
              <div className={styles.inputWrap}>
                <input
                  type="text"
                  className={`${styles.fieldInput} ${errors.username ? styles.fieldError : ''}`}
                  placeholder="Enter user name"
                  value={username}
                  onChange={e => { setUsername(e.target.value); setErrors(p => ({ ...p, username: '' })) }}
                />
              </div>
              {errors.username && <div className={styles.errorMsg}>{errors.username}</div>}
            </div>

            <div className={styles.formField}>
              <label className={styles.fieldLabel}>Password</label>
              <div className={styles.inputWrap}>
                <input
                  type="password"
                  className={`${styles.fieldInput} ${errors.password ? styles.fieldError : ''}`}
                  placeholder="Enter password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })) }}
                  onKeyDown={e => e.key === 'Enter' && handleLogin()}
                />
              </div>
              {errors.password && <div className={styles.errorMsg}>{errors.password}</div>}
            </div>

            <div className={styles.modalButtons}>
              <button className={styles.loginBtn} onClick={handleLogin} disabled={loading}>
                {loading ? 'Logging in...' : 'Login'}
              </button>
              <button className={styles.backBtn} onClick={() => setShowModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && <div className="overlay"><div className="spinner-3" /></div>}
    </div>
  )
}
