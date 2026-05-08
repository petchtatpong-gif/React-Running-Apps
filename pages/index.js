import { useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'

export default function LoginPage() {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  const handleLogin = () => {
    if (!code.trim()) {
      setError('กรุณากรอกรหัสก่อนเข้าใช้งาน')
      return
    }
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('auth', 'true')
      sessionStorage.setItem('user_code', code.trim())
    }
    router.push('/showallrun')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLogin()
  }

  return (
    <>
      <Head>
        <title>Running APP (Supabase) - วิ่งกันเถอะ</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="page-wrapper">
        <div className="main-content">
          <div className="card" style={{ maxWidth: 800 }}>
            <div className="app-header">
              <div style={{ fontSize: 70, marginBottom: 6 }}>🏃</div>
              <div className="app-title">Running APP (Supabase)<br />วิ่งกันเถอะ</div>
            </div>
            <input
              type="password"
              className="login-input"
              placeholder="Enter secure code"
              value={code}
              onChange={e => { setCode(e.target.value); setError('') }}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            {error && <p style={{ color: 'red', marginBottom: 10, fontSize: 14 }}>{error}</p>}
            <button className="btn-primary" onClick={handleLogin}>เข้าใช้งาน</button>
          </div>
        </div>
        <footer className="footer">
          <div>Created by Tatpong Srihongthong</div>
          <div>Copyright © 2025 All rights reserved.</div>
        </footer>
      </div>
    </>
  )
}
