import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { supabase } from '../lib/supabase'
import useAuthRedirect from '../hooks/useAuthRedirect'
import useRunForm from '../hooks/useRunForm'

export default function AddRun() {
  const router = useRouter()
  useAuthRedirect();
  const {
    form, handleChange, imageFile, preview, fileRef, handleFile, loading, setLoading, uploadImage
  } = useRunForm({ run_date: '', run_location: '', run_distance: '', run_time: '' });

  const handleSubmit = async () => {
    if (!form.run_date || !form.run_location || !form.run_distance || !form.run_time) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน')
      return
    }
    setLoading(true)
    const imageUrl = await uploadImage(null); // No existing image for add
    if (imageUrl === null && imageFile) { // If imageFile exists but uploadImage returned null, it means upload failed
      setLoading(false);
      return;
    }

    const { error } = await supabase.from('running_tb').insert([{
      run_date: form.run_date,
      run_location: form.run_location,
      run_distance: Number(form.run_distance) || 0,
      run_time: Number(form.run_time) || 0,
      run_image_url: imageUrl
    }])

    setLoading(false)
    if (!error) {
      router.push('/showallrun')
    } else {
      alert('เกิดข้อผิดพลาด: ' + error.message)
    }
  }

  return (
    <>
      <Head>
        <title>Running APP - เพิ่มการวิ่ง</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="page-wrapper">
        <div className="main-content">
          <div className="card" style={{ maxWidth: 600 }}>
            <div className="app-header">
              <div style={{ fontSize: 70, marginBottom: 6 }}>🏃</div>
              <div className="app-title">Running APP (Supabase)<br />วิ่งกันเถอะ (เพิ่ม)</div>
            </div>

            <div className="form-group">
              <label className="form-label">วันที่วิ่ง</label>
              <input
                type="date"
                className="form-input"
                name="run_date"
                value={form.run_date}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">สถานที่วิ่ง</label>
              <input
                className="form-input"
                name="run_location"
                placeholder="เช่น สวนลุม, สวนจตุจักร"
                value={form.run_location}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">ระยะทางที่วิ่ง (เมตร)</label>
              <input
                className="form-input"
                name="run_distance"
                type="number"
                placeholder="เช่น 2000, 5000"
                value={form.run_distance}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">เวลาที่ใช้ในการวิ่ง (นาที)</label>
              <input
                className="form-input"
                name="run_time"
                type="number"
                placeholder="เช่น 30, 60"
                value={form.run_time}
                onChange={handleChange}
              />
            </div>

            <div className="upload-row">
              <span className="upload-label">อัปโหลดรูป</span>
              <button className="btn-choose" type="button" onClick={() => fileRef.current.click()}>เลือกรูป</button>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview && <img src={preview} alt="preview" className="preview-img" />}

            <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? 'กำลังบันทึก...' : 'บันทึกการวิ่ง'}
            </button>
            <button type="button" className="link-back" onClick={() => router.push('/showallrun')} style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', textDecoration: 'underline', marginTop: '15px', display: 'block', width: '100%', textAlign: 'center' }}>
              กลับไปหน้าการวิ่งทั้งหมด
            </button>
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
