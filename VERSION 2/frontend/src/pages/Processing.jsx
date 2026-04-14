import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Stepper from '../components/Stepper'
import styles from './Processing.module.css'

const STEPS = [
  { label: 'Upload RFP', icon: '/assets/upload-rfp.svg' },
  { label: 'Processing', icon: '/assets/preview-questions.svg' },
  { label: 'Review Responses', icon: '/assets/review-model-response.svg' },
  { label: 'Export', icon: '/assets/export-button.svg' },
]

const PIPELINE_STEPS = [
  { key: 'parse', label: 'Parsing document', desc: 'Reading and extracting content from your file' },
  { key: 'classify', label: 'Classifying sections', desc: 'Separating questions from context' },
  { key: 'rag', label: 'Searching knowledge base', desc: 'Retrieving relevant information via RAG' },
  { key: 'draft', label: 'Drafting responses', desc: 'Generating AI-powered answers for each question' },
]

export default function Processing() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    // Simulate pipeline progress
    const timers = PIPELINE_STEPS.map((_, i) =>
      setTimeout(() => {
        setCurrentStep(i + 1)
        if (i === PIPELINE_STEPS.length - 1) {
          setTimeout(() => {
            setDone(true)
          }, 800)
        }
      }, (i + 1) * 2000)
    )
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <div className={styles.container}>
      <div className={styles.breadcrumb}>
        <span className={styles.breadcrumbBold}>Home / Create new RFP /</span>
      </div>
      <div className={styles.pageTitle}>Processing RFP</div>

      <Stepper steps={STEPS} activeIndex={1} />

      <div className={styles.card}>
        <div className={styles.cardTitle}>Processing your document</div>
        <div className={styles.cardSub}>This usually takes 2–5 minutes for a full RFP. You can wait here or come back later.</div>

        <div className={styles.pipeline}>
          {PIPELINE_STEPS.map((step, i) => {
            const status = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending'
            return (
              <div key={step.key} className={`${styles.pipelineStep} ${styles[status]}`}>
                <div className={styles.pipelineIcon}>
                  {status === 'done' ? (
                    <img src="/assets/checked-widget.svg" alt="done" width={24} height={24} />
                  ) : status === 'active' ? (
                    <div className="spinner-3" style={{ width: 24, height: 24 }} />
                  ) : (
                    <div className={styles.pendingDot} />
                  )}
                </div>
                <div className={styles.pipelineText}>
                  <div className={styles.pipelineLabel}>{step.label}</div>
                  <div className={styles.pipelineDesc}>{step.desc}</div>
                </div>
              </div>
            )
          })}
        </div>

        {done && (
          <div className={styles.doneSection}>
            <div className={styles.doneMsg}>Processing complete! Your responses are ready for review.</div>
            <button className={styles.reviewBtn} onClick={() => navigate(`/review/${id}`)}>
              <b>Review Responses</b>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
