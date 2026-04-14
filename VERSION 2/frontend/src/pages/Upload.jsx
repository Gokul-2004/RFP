import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import Stepper from '../components/Stepper'
import styles from './Upload.module.css'

const STEPS = [
  { label: 'Upload RFP', icon: '/assets/upload-rfp.svg' },
  { label: 'Processing', icon: '/assets/preview-questions.svg' },
  { label: 'Review Responses', icon: '/assets/review-model-response.svg' },
  { label: 'Export', icon: '/assets/export-button.svg' },
]

const FILE_TYPE_ICONS = {
  'application/pdf': { icon: '📄', label: 'PDF', color: '#EA4335' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: '📝', label: 'DOCX', color: '#1A73E8' },
  'application/msword': { icon: '📝', label: 'DOC', color: '#1A73E8' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { icon: '📊', label: 'XLSX', color: '#137333' },
}

export default function Upload() {
  const navigate = useNavigate()
  const [rfpName, setRfpName] = useState('')
  const [accountName, setAccountName] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [fileError, setFileError] = useState('')

  const onDrop = useCallback((accepted, rejected) => {
    setFileError('')
    if (rejected.length > 0) {
      setFileError('Invalid file type. Please upload a PDF, Word (.docx), or Excel (.xlsx) file.')
      return
    }
    if (accepted.length > 0) setFile(accepted[0])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/msword': ['.doc'],
    },
    multiple: false,
  })

  const fileType = file ? FILE_TYPE_ICONS[file.type] : null
  const canSubmit = rfpName && accountName && file

  const handleSubmit = () => {
    if (!canSubmit) return
    setLoading(true)
    setTimeout(() => navigate('/processing/RFP-NEW'), 1500)
  }

  return (
    <div className={styles.container}>
      <div className={styles.breadcrumb}>
        <span className={styles.breadcrumbBold}>Home / Create new RFP /</span>
      </div>
      <div className={styles.pageTitle}>Upload RFP</div>

      <Stepper steps={STEPS} activeIndex={0} />

      <div className={styles.content}>
        <div className={styles.left}>
          <div className={styles.sectionTitle}>RFP Details</div>
          <p className={styles.sectionDesc}>
            Please provide the required details for the RFP below, including the account/company name
            and upload the RFP document. Supported formats: PDF, Word (.docx), Excel (.xlsx).
          </p>
          <div className={styles.illustration}>
            <img src="/assets/rfpuiimage.png" alt="" className={styles.illustrationImg}
              onError={e => { e.target.style.display = 'none' }} />
            <div className={styles.formatList}>
              <div className={styles.formatItem}>
                <span className={styles.formatDot} style={{ background: '#EA4335' }} />
                PDF Documents
              </div>
              <div className={styles.formatItem}>
                <span className={styles.formatDot} style={{ background: '#1A73E8' }} />
                Word (.docx)
              </div>
              <div className={styles.formatItem}>
                <span className={styles.formatDot} style={{ background: '#137333' }} />
                Excel (.xlsx)
              </div>
            </div>
          </div>
        </div>

        <div className={styles.right}>
          <div className={styles.formField}>
            <input
              type="text"
              id="rfpName"
              value={rfpName}
              onChange={e => setRfpName(e.target.value)}
              className={styles.input}
              placeholder=" "
            />
            <label htmlFor="rfpName" className={styles.label}>RFP Name</label>
          </div>

          <div className={styles.formField}>
            <input
              type="text"
              id="accountName"
              value={accountName}
              onChange={e => setAccountName(e.target.value)}
              className={styles.input}
              placeholder=" "
            />
            <label htmlFor="accountName" className={styles.label}>Account Name</label>
          </div>

          <div
            {...getRootProps()}
            className={`${styles.dropzone} ${isDragActive ? styles.dragActive : ''} ${file ? styles.hasFile : ''}`}
          >
            <input {...getInputProps()} />
            {file ? (
              <div className={styles.fileInfo}>
                <div className={styles.fileTypeIcon} style={{ color: fileType?.color }}>
                  <span className={styles.fileEmoji}>{fileType?.icon || '📄'}</span>
                  <span className={styles.fileTypeBadge} style={{ background: fileType?.color }}>
                    {fileType?.label || 'FILE'}
                  </span>
                </div>
                <div className={styles.fileMeta}>
                  <div className={styles.fileName}>{file.name}</div>
                  <div className={styles.fileSize}>{(file.size / 1024).toFixed(1)} KB</div>
                </div>
                <button className={styles.removeFile} onClick={e => { e.stopPropagation(); setFile(null) }}>✕</button>
              </div>
            ) : (
              <div className={styles.dropzoneInner}>
                <img src="/assets/upload-rfp.svg" alt="" width={40} height={40} className={styles.dropIcon} />
                <p className={styles.dropText}>
                  {isDragActive ? 'Drop the file here...' : 'Drag & drop your RFP file here, or click to browse'}
                </p>
                <p className={styles.dropSubText}>PDF, Word (.docx), Excel (.xlsx) supported</p>
              </div>
            )}
          </div>

          {fileError && <div className={styles.error}>{fileError}</div>}

          <div className={styles.buttons}>
            <button className={styles.backBtn} onClick={() => navigate('/dashboard')}>Back</button>
            <button
              className={styles.submitBtn}
              disabled={!canSubmit}
              onClick={handleSubmit}
              style={{ background: canSubmit ? '#0B57D0' : 'rgba(31,31,31,0.12)' }}
            >
              <b>Process RFP</b>
            </button>
          </div>
        </div>
      </div>

      {loading && <div className="overlay"><div className="spinner-3" /></div>}
    </div>
  )
}
