import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { supabase, getPublicImageUrl } from '../../lib/supabase'
import useAuthRedirect from '../../hooks/useAuthRedirect'
import useRunForm from '../../hooks/useRunForm'

export default function UpdateRun() {
  const [fetching, setFetching] = useState(true)
  const router = useRouter()
  const { id } = router.query

  useAuthRedirect();
  const [existingImageUrlFromDb, setExistingImageUrlFromDb] = useState(null);
  const {
    form, setForm, handleChange, imageFile, preview, setPreview, fileRef, handleFile, loading, setLoading, uploadImage
  } = useRunForm({ run_date: '', run_location: '', run_distance: '', run_time: '' }, existingImageUrlFromDb);

  useEffect(() => {
    if (router.isReady && id) loadRun()
  }, [id, router.isReady])

  const loadRun = async () => {
    const { data, error } = await supabase
      .from('running_tb')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      alert('ไม่พบข้อมูลการวิ่งที่คุณต้องการแก้ไข')
      router.push('/showallrun')
      return
    } else {
      setForm({
        run_date: data.run_date || '',
        run_location: data.run_location || '',
        run_distance: data.run_distance?.toString() || '',
        run_time: data.run_time?.toString() || ''
      })
      if (data.run_image_url) { // If there's an image URL in the DB
        const fullImageUrl = getPublicImageUrl(data.run_image_url); // Get the full public URL
        setExistingImageUrlFromDb(data.run_image_url); // Store the raw path/URL from DB for deletion logic
        setPreview(fullImageUrl); // Set preview to the full public URL for display
      }
    }
    setFetching(false)
  }

  const handleSubmit = async () => {
    if (!form.run_date || !form.run_location || !form.run_distance || !form.run_time) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน')
      return
    }
    setLoading(true)
    const imageUrl = await uploadImage(existingImageUrlFromDb);
    if (imageUrl === null && imageFile) { // If imageFile exists but uploadImage returned null, it means upload failed
      setLoading(false);
      return;
    }

    const { error } = await supabase.from('running_tb').update({
      run_date: form.run_date,
      run_location: form.run_location,
      run_distance: Number(form.run_distance) || 0,
      run_time: Number(form.run_time) || 0,
      run_image_url: imageUrl
    }).eq('id', id)

    setLoading(false)
    if (!error) {
      router.push('/showallrun')
    } else {
      alert('เกิดข้อผิดพลาด: ' + error.message)
    }
  }

  if (fetching) return (
    <div className="page-wrapper">
      <div className="main-content">
        <p style={{ textAlign: 'center', padding: 60 }}>กำลังโหลด...</p>
      </div>
    </div>
  )

  return (
    <>
      <Head>
        <title>Running APP - แก้ไขการวิ่ง</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="page-wrapper">
        <div className="main-content">
          <div className="card" style={{ maxWidth: 600 }}>
            <div className="app-header">
              <div style={{ fontSize: 70, marginBottom: 6 }}>🏃</div>
              <div className="app-title">Running APP (Supabase)<br />วิ่งกันเถอะ (แก้ไข)</div>
            </div>

            <div className="form-group">
              <label className="form-label">วันที่วิ่ง</label>
              <input type="date" className="form-input" name="run_date" value={form.run_date} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">สถานที่วิ่ง</label>
              <input className="form-input" name="run_location" value={form.run_location} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">ระยะทางที่วิ่ง (เมตร)</label>
              <input className="form-input" name="run_distance" type="number" value={form.run_distance} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">เวลาที่ใช้ในการวิ่ง (นาที)</label>
              <input className="form-input" name="run_time" type="number" value={form.run_time} onChange={handleChange} />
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
