import { useNavigate } from 'react-router-dom'
import styles from './Dashboard.module.css'

const mockRFPs = [
  { id: 'RFP-001', rfp_name: 'Cloud Infrastructure Proposal', account_name: 'Acme Corp', status: 'Completed', upload_time: '2026-04-01 10:30' },
  { id: 'RFP-002', rfp_name: 'AI Readiness Assessment', account_name: 'TechNova Ltd', status: 'In Progress', upload_time: '2026-04-05 14:20' },
  { id: 'RFP-003', rfp_name: 'Data Migration RFP', account_name: 'Global Bank', status: 'Completed', upload_time: '2026-04-07 09:15' },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const isEmpty = mockRFPs.length === 0

  const handleStatusClick = (rfp) => {
    if (rfp.status === 'In Progress') navigate(`/review/${rfp.id}`)
  }

  return (
    <div className={styles.dashboard}>
      <div className={styles.topRow}>
        <div className={styles.welcome}>
          <div className={styles.welcomeTitle}>Welcome back</div>
          <p className={styles.welcomeSub}>Supercharge your productivity with the RFP Accelerator.</p>
        </div>
        {!isEmpty && (
          <button className={styles.generateBtn} onClick={() => navigate('/upload')}>
            <img src="/assets/generate-rfp-response.svg" alt="" width={21} height={22} />
            <b>Generate RFP Response</b>
          </button>
        )}
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div>
            <div className={styles.statLabel}>Total Generated RFPs</div>
            <div className={styles.statValue}>{mockRFPs.length}</div>
          </div>
          <img src="/assets/card1-icon.svg" alt="" width={33} height={29} />
        </div>
        <div className={styles.statCard}>
          <div>
            <div className={styles.statLabel}>Generated Responses</div>
            <div className={styles.statValue}>{mockRFPs.filter(r => r.status === 'Completed').length}</div>
          </div>
          <img src="/assets/card2-icon.svg" alt="" width={33} height={29} />
        </div>
        <div className={styles.statCard}>
          <div>
            <div className={styles.statLabel}>Average Response Time (MM:SS)</div>
            <div className={styles.statValue}>02:34</div>
          </div>
          <img src="/assets/card3-icon.svg" alt="" width={33} height={29} />
        </div>
      </div>

      <div className={styles.tableSection}>
        <div className={styles.tableHeader}>My proposals</div>

        {isEmpty ? (
          <div className={styles.emptyState}>
            <img src="/assets/icons/nodata.svg" alt="No data" width={80} height={80} />
            <p className={styles.emptyTitle}>No RFPs generated yet</p>
            <p className={styles.emptySub}>Start by creating your first RFP with the power of Gemini.</p>
            <button className={styles.generateBtn} onClick={() => navigate('/upload')}>
              <img src="/assets/generate-rfp-response.svg" alt="" width={21} height={22} />
              <b>Generate RFP Response</b>
            </button>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>RFP ID</th>
                <th>RFP Name</th>
                <th>Account Name</th>
                <th>Status</th>
                <th>Submission Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {mockRFPs.map(rfp => (
                <tr key={rfp.id}>
                  <td>{rfp.id}</td>
                  <td>{rfp.rfp_name}</td>
                  <td>{rfp.account_name}</td>
                  <td>
                    <span
                      className={`${styles.statusBadge} ${rfp.status === 'Completed' ? styles.completed : styles.inProgress}`}
                      onClick={() => handleStatusClick(rfp)}
                      title={rfp.status === 'In Progress' ? 'Click to review' : ''}
                    >
                      {rfp.status}
                    </span>
                  </td>
                  <td>{rfp.upload_time}</td>
                  <td>
                    <button
                      className={styles.downloadBtn}
                      disabled={rfp.status !== 'Completed'}
                      title="Download"
                    >
                      <img src="/assets/download-icon.svg" alt="Download" width={24} height={24} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
