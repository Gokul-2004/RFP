import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Stepper from '../components/Stepper'
import styles from './Review.module.css'

const STEPS = [
  { label: 'Upload RFP', icon: '/assets/upload-rfp.svg' },
  { label: 'Processing', icon: '/assets/preview-questions.svg' },
  { label: 'Review Responses', icon: '/assets/review-model-response.svg' },
  { label: 'Export', icon: '/assets/export-button.svg' },
]

const MOCK_DATA = [
  { id: 1, question: 'What is your data security policy?', response: 'Our data security policy includes encryption at rest (AES-256) and in transit (TLS 1.3). All data is stored within GCP regions compliant with ISO 27001 and SOC 2 Type II certifications. Access is role-based with multi-factor authentication enforced for all users.', status: 'pending' },
  { id: 2, question: 'Do you support Single Sign-On (SSO)?', response: 'Yes, we support SSO via SAML 2.0 and OAuth 2.0. Integration with Google Workspace, Okta, Azure AD, and other major identity providers is available out of the box.', status: 'pending' },
  { id: 3, question: 'What is your SLA for uptime?', response: 'We guarantee 99.9% uptime SLA for all production environments, with 99.95% available on enterprise plans. Scheduled maintenance windows are communicated 72 hours in advance.', status: 'pending' },
  { id: 4, question: 'Do you provide audit logs?', response: 'Yes, comprehensive audit logs are available for all user actions, API calls, and system events. Logs are retained for 90 days by default and up to 1 year on enterprise plans.', status: 'pending' },
  { id: 5, question: 'What disaster recovery capabilities do you offer?', response: 'We implement automated backups every 6 hours with point-in-time recovery. Our RTO is 4 hours and RPO is 1 hour. Data is replicated across multiple GCP availability zones.', status: 'pending' },
  { id: 6, question: 'Do you offer multi-region deployment?', response: 'Yes, we support multi-region deployments across GCP regions globally. Traffic is load-balanced and failover is automatic.', status: 'pending' },
  { id: 7, question: 'What is your support model?', response: 'We offer 24/7 enterprise support with dedicated account managers, SLA-backed response times, and a customer success team for onboarding.', status: 'pending' },
  { id: 8, question: 'Is your platform GDPR compliant?', response: 'Yes, our platform is fully GDPR compliant. We offer data processing agreements, data residency controls, and right-to-erasure workflows.', status: 'pending' },
  { id: 9, question: 'What APIs do you expose?', response: 'We expose REST and GraphQL APIs with comprehensive OpenAPI documentation. SDKs are available for Python, Node.js, Java, and Go.', status: 'pending' },
  { id: 10, question: 'What are your pricing tiers?', response: 'We offer Starter, Professional, and Enterprise tiers. Pricing is usage-based with volume discounts available for enterprise customers.', status: 'pending' },
]

const PAGE_SIZE = 5

export default function Review() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(MOCK_DATA)
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [savedIds, setSavedIds] = useState({})
  const [expandedIds, setExpandedIds] = useState({})
  const [allExpanded, setAllExpanded] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(false)
  const editRef = useRef(null)

  const approvedCount = data.filter(d => d.status === 'approved').length
  const completion = Math.round((approvedCount / data.length) * 100)

  const filtered = data
    .filter(d => activeTab === 'all' || d.status === activeTab)
    .filter(d => !search || d.question.toLowerCase().includes(search.toLowerCase()) || d.response.toLowerCase().includes(search.toLowerCase()))

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

  // Reset to page 0 when tab or search changes
  useEffect(() => { setPage(0) }, [activeTab, search])

  // Focus textarea when editing starts
  useEffect(() => {
    if (editingId && editRef.current) editRef.current.focus()
  }, [editingId])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (editingId) {
        if (e.key === 'Escape') setEditingId(null)
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [editingId])

  const startEdit = (item) => {
    setEditingId(item.id)
    setEditText(item.response)
  }

  const saveEdit = (id) => {
    setData(prev => prev.map(d => d.id === id ? { ...d, response: editText } : d))
    setSavedIds(prev => ({ ...prev, [id]: true }))
    setEditingId(null)
  }

  const approve = (id) => {
    setData(prev => prev.map(d => d.id === id ? { ...d, status: 'approved' } : d))
    setSavedIds(prev => { const n = { ...prev }; delete n[id]; return n })
  }

  const toggleExpand = (id) => setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }))

  const toggleAll = () => {
    const next = !allExpanded
    setAllExpanded(next)
    const map = {}
    data.forEach(d => { map[d.id] = next })
    setExpandedIds(map)
  }

  const handleExport = () => {
    setLoading(true)
    setTimeout(() => { setLoading(false); alert('Export complete! File downloaded.') }, 2000)
  }

  return (
    <div className={styles.container}>
      <div className={styles.breadcrumb}>
        <span className={styles.breadcrumbBold}>Home / Create new RFP /</span>
      </div>
      <div className={styles.pageTitle}>
        Review Model Responses — <span className={styles.completionText}>{completion}%</span> Completed
      </div>

      {/* Progress bar */}
      <div className={styles.progressBarWrap}>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${completion}%` }} />
        </div>
        <span className={styles.progressLabel}>{approvedCount} / {data.length} approved</span>
      </div>

      <Stepper steps={STEPS} activeIndex={2} />

      <div className={styles.main}>
        {/* Tabs + Search row */}
        <div className={styles.controlRow}>
          <div className={styles.tabs}>
            {['all', 'pending', 'approved'].map(tab => (
              <button
                key={tab}
                className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                <span className={`${styles.tabCount} ${activeTab === tab ? styles.activeTabCount : ''}`}>
                  {tab === 'all' ? data.length : data.filter(d => d.status === tab).length}
                </span>
              </button>
            ))}
          </div>

          <div className={styles.searchWrap}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              placeholder="Search questions or responses..."
              className={styles.searchInput}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className={styles.clearSearch} onClick={() => setSearch('')}>✕</button>
            )}
          </div>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.thNo}>S.No.</th>
                <th className={styles.thQ}>Question</th>
                <th className={styles.thR}>
                  Model Response
                  <button className={styles.expandAllBtn} onClick={toggleAll}>
                    {allExpanded ? 'Collapse All' : 'Expand All'}
                    <img
                      src={allExpanded ? '/assets/icons/collapseall.svg' : '/assets/icons/expandall.svg'}
                      alt="" width={18} height={18}
                    />
                  </button>
                </th>
                <th className={styles.thAct}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={4} className={styles.noResults}>No results found for "{search}"</td>
                </tr>
              ) : paginated.map((item, i) => {
                const isExpanded = expandedIds[item.id]
                const isEditing = editingId === item.id
                const isSaved = savedIds[item.id]
                const truncated = item.response.length > 190 && !isExpanded
                const globalIndex = page * PAGE_SIZE + i + 1

                return (
                  <tr key={item.id} className={
                    item.status === 'approved' ? styles.approvedRow :
                    isSaved ? styles.savedRow : ''
                  }>
                    <td className={styles.tdNo}>{globalIndex}</td>
                    <td className={styles.tdQ}>{item.question}</td>
                    <td className={styles.tdR}>
                      {isEditing ? (
                        <textarea
                          ref={editRef}
                          className={styles.editArea}
                          value={editText}
                          onChange={e => setEditText(e.target.value)}
                          rows={5}
                          onKeyDown={e => {
                            if (e.key === 'Escape') setEditingId(null)
                          }}
                        />
                      ) : (
                        <div className={styles.responseWrap}>
                          <span>
                            {truncated ? item.response.slice(0, 190) + '...' : item.response}
                          </span>
                          {item.response.length > 190 && (
                            <button className={styles.toggleBtn} onClick={() => toggleExpand(item.id)}>
                              <img
                                src={isExpanded ? '/assets/icons/collapse_more.svg' : '/assets/icons/expand_more.svg'}
                                alt={isExpanded ? 'Less' : 'More'}
                                width={28} height={28}
                              />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className={styles.tdAct}>
                      {isEditing ? (
                        <div className={styles.actionGroup}>
                          <button className={styles.saveBtn} onClick={() => saveEdit(item.id)}
                            title="Save (keeps as pending for further review)">
                            Save
                          </button>
                          <button className={styles.cancelBtn} onClick={() => setEditingId(null)}>Cancel</button>
                        </div>
                      ) : (
                        <div className={styles.actionGroup}>
                          <button className={styles.editBtn} title="Edit" onClick={() => startEdit(item)}>
                            <img src="/assets/edit_icon.svg" alt="Edit" width={18} height={18} />
                          </button>
                          {item.status !== 'approved' && (
                            <button
                              className={styles.approveBtn}
                              onClick={() => approve(item.id)}
                              title="Approve (Enter)"
                            >
                              Approve
                            </button>
                          )}
                          {item.status === 'approved' && (
                            <span className={styles.approvedBadge}>✓ Approved</span>
                          )}
                          {isSaved && item.status !== 'approved' && (
                            <span className={styles.savedBadge}>Saved</span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className={styles.pagination}>
            <button className={styles.pageBtn} onClick={() => setPage(0)} disabled={page === 0}>«</button>
            <button className={styles.pageBtn} onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                className={`${styles.pageBtn} ${page === i ? styles.activePage : ''}`}
                onClick={() => setPage(i)}
              >
                {i + 1}
              </button>
            ))}
            <button className={styles.pageBtn} onClick={() => setPage(p => p + 1)} disabled={page === totalPages - 1}>›</button>
            <button className={styles.pageBtn} onClick={() => setPage(totalPages - 1)} disabled={page === totalPages - 1}>»</button>
            <span className={styles.pageInfo}>
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
          </div>
        )}

        <div className={styles.footer}>
          <button
            className={styles.exportBtn}
            onClick={handleExport}
            disabled={completion < 100}
            style={{ background: completion >= 100 ? '#0B57D0' : 'rgba(31,31,31,0.12)' }}
          >
            <img src="/assets/export-button.svg" alt="" width={18} height={18} />
            <b>Export Responses</b>
          </button>
          {completion < 100 && (
            <span className={styles.exportHint}>Approve all responses to enable export</span>
          )}
        </div>
      </div>

      {loading && <div className="overlay"><div className="spinner-3" /></div>}
    </div>
  )
}
