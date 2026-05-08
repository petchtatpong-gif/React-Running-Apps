import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { supabase, getPublicImageUrl, isSupabaseConfigured } from '../lib/supabase'
import useAuthRedirect from '../hooks/useAuthRedirect'

export default function ShowAllRun() {
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalDistance, setTotalDistance] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [averagePace, setAveragePace] = useState('00:00') // Format as MM:SS
  const [averageSpeed, setAverageSpeed] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5 // ปรับจำนวนรายการต่อหน้าได้ที่นี่
  const router = useRouter()
  useAuthRedirect(); // Use the auth redirect hook

  useEffect(() => {
    fetchRuns()
  }, [sortBy, sortOrder])

  const fetchRuns = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true)
    const { data, error } = await supabase
      .from('running_tb')
      .select('*')
      .order(sortBy, { ascending: sortOrder === 'asc' })
    if (error) {
      console.error('Fetch error:', error.message)
    } else {
      setRuns(data || [])
    }
    setLoading(false)
  }

  // กรองข้อมูลตาม Search Term และ Date Range
  const filteredRuns = useMemo(() => runs.filter(run => {
    const matchSearch = !searchTerm || (run.run_location && run.run_location.toLowerCase().includes(searchTerm.toLowerCase()));
    
    let matchDate = true;
    if (startDate && run.run_date && run.run_date < startDate) matchDate = false;
    if (endDate && run.run_date && run.run_date > endDate) matchDate = false;

    return matchSearch && matchDate;
  }), [runs, searchTerm, startDate, endDate]);

  // คำนวณข้อมูลสำหรับ Pagination
  const totalPages = Math.ceil(filteredRuns.length / itemsPerPage);
  const paginatedRuns = filteredRuns.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // รีเซ็ตหน้ากลับไปที่ 1 เมื่อมีการกรองข้อมูลใหม่
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate]);

  useEffect(() => {
    if (filteredRuns.length > 0) {
      const totalDist = filteredRuns.reduce((sum, run) => sum + Number(run.run_distance), 0)
      const totalTime = filteredRuns.reduce((sum, run) => sum + Number(run.run_time), 0)

      setTotalDistance(totalDist)

      if (totalDist > 0) {
        const avgTimePerMeter = totalTime / totalDist // minutes per meter
        const avgTimePerKm = avgTimePerMeter * 1000 // minutes per kilometer
        let minutes = Math.floor(avgTimePerKm)
        let seconds = Math.round((avgTimePerKm - minutes) * 60)

        // จัดการกรณีที่วินาทีปัดขึ้นเป็น 60 ให้เพิ่มนาทีและรีเซ็ตวินาที
        if (seconds === 60) {
          minutes += 1
          seconds = 0
        }

        setAveragePace(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`)

        if (totalTime > 0) {
          // คำนวณความเร็วเฉลี่ย (km/h) = (ระยะทางเมตร / 1000) / (เวลาที่ใช้หน่วยนาที / 60)
          const avgSpeed = (totalDist / 1000) / (totalTime / 60)
          setAverageSpeed(avgSpeed.toFixed(2))
        } else {
          setAverageSpeed(0)
        }
      } else {
        setAveragePace('00:00')
        setAverageSpeed(0)
      }
    } else {
      setTotalDistance(0)
      setAveragePace('00:00')
      setAverageSpeed(0)
    }
  }, [filteredRuns])

  const handleDelete = async (id, imageUrl) => {
    const confirmed = window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบการวิ่งนี้?')
    if (!confirmed) return

    if (imageUrl) {
      const path = imageUrl.split('/running_bk/')[1]
      if (path) await supabase.storage.from('running_bk').remove([path])
    }
    const { error } = await supabase.from('running_tb').delete().eq('id', id)
    if (error) {
      alert('ไม่สามารถลบข้อมูลได้: ' + error.message)
    } else {
      fetchRuns()
    }
  }

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('auth')
      sessionStorage.removeItem('user_code')
    }
    router.replace('/').catch(() => window.location.href = '/');
  }

  const handleClearFilters = () => {
    setSearchTerm('')
    setStartDate('')
    setEndDate('')
  }

  const handleExportCSV = () => {
    if (filteredRuns.length === 0) { // Export filtered data, not all data
      alert('ไม่มีข้อมูลที่สามารถส่งออกได้')
      return
    }

    // กำหนดหัวข้อคอลัมน์ (Headers)
    const headers = ['วันที่วิ่ง', 'สถานที่วิ่ง', 'ระยะทาง (เมตร)', 'เวลา (นาที)', 'URL รูปภาพ']
    
    // แปลงข้อมูลในสถานะ runs เป็นแถวของ CSV
    const csvRows = filteredRuns.map(run => [ // Export filtered data
      `"${run.run_date || ''}"`,
      `"${run.run_location || ''}"`,
      run.run_distance,
      run.run_time,
      `"${getPublicImageUrl(run.run_image_url) || ''}"`
    ].join(','))

    // รวม Header และ Data พร้อมใส่ BOM (\ufeff) เพื่อให้ Excel รองรับภาษาไทย (UTF-8)
    const csvContent = "\ufeff" + [headers.join(','), ...csvRows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url);
    link.download = `running_data_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <Head>
        <title>Running APP - วิ่งทั้งหมด</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="page-wrapper">
        <div className="main-content">
          <div className="card" style={{ maxWidth: 900 }}>
            <div className="app-header">
              <div style={{ fontSize: 70, marginBottom: 6 }}>🏃</div>
              <div className="app-title">Running APP (Supabase)<br />วิ่งกันเถอะ</div>
            </div>

            {!isSupabaseConfigured && (
              <div style={{ backgroundColor: '#fff3cd', color: '#856404', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #ffeeba', textAlign: 'center', fontSize: '14px' }}>
                <strong>⚠️ แอป Deploy สำเร็จแล้ว!</strong><br />
                แต่ระบบยังไม่ได้เชื่อมต่อฐานข้อมูล กรุณาตั้งค่า <code>NEXT_PUBLIC_SUPABASE_URL</code> ใน Vercel Dashboard
              </div>
            )}

            <div className="top-bar" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px' }}>
              <button className="btn-add" style={{ flex: '1 1 auto' }} onClick={() => router.push('/addrun')}>เพิ่มการวิ่ง</button>
              <button className="btn-export" onClick={handleExportCSV} style={{ flex: '1 1 auto', backgroundColor: '#28a745', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                ส่งออกเป็น CSV
              </button>
            </div>
            <div className="search-bar" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              <input
                type="text"
                placeholder="ค้นหาสถานที่วิ่ง..."
                className="form-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flex: '1 1 200px' }}>
                  <span style={{ fontSize: '14px', whiteSpace: 'nowrap' }}>ตั้งแต่:</span>
                  <input type="date" className="form-input" style={{ width: '100%' }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flex: '1 1 200px' }}>
                  <span style={{ fontSize: '14px', whiteSpace: 'nowrap' }}>ถึง:</span>
                  <input type="date" className="form-input" style={{ width: '100%' }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
                <select className="form-input" style={{ flex: '1 1 150px' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="created_at">เรียงตามวันที่บันทึก</option>
                  <option value="run_date">เรียงตามวันที่วิ่ง</option>
                  <option value="run_distance">เรียงตามระยะทาง</option>
                </select>
                <select className="form-input" style={{ flex: '1 1 150px' }} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                  <option value="desc">มากไปน้อย / ใหม่ไปเก่า</option>
                  <option value="asc">น้อยไปมาก / เก่าไปใหม่</option>
                </select>
              <button onClick={handleClearFilters} style={{ flex: '1 1 100px', backgroundColor: '#6c757d', color: '#fff', border: 'none', padding: '10px', borderRadius: '5px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}>
                ล้างการกรอง
              </button>
              </div>
            </div>
            <div className="summary-stats">
              <div className="stat-item">
                <div className="stat-label">ระยะทางรวมทั้งหมด</div>
                <div className="stat-value">{totalDistance.toLocaleString()} เมตร</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">เวลาเฉลี่ยต่อกิโลเมตร</div>
                <div className="stat-value">{averagePace} นาที/กม.</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">ความเร็วเฉลี่ย</div>
                <div className="stat-value">{averageSpeed} กม./ชม.</div>
              </div>
            </div>
            {loading ? (
              <p style={{ textAlign: 'center', padding: 30 }}>กำลังโหลด...</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
              <table className="run-table">
                <thead>
                  <tr>
                    <th>รูป</th>
                    <th>วันที่วิ่ง</th>
                    <th>สถานที่วิ่ง</th>
                    <th>ระยะทางที่วิ่ง (เมตร)</th>
                    <th>เวลาที่ใช้ในการวิ่ง (นาที)</th>
                    <th>Pace (นาที/กม.)</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRuns
                    .map(run => {
                    const imgUrl = getPublicImageUrl(run.run_image_url)
                    
                    // คำนวณ Pace รายรายการ
                    const dist = Number(run.run_distance) || 0
                    const time = Number(run.run_time) || 0
                    let paceDisplay = '-'
                    if (dist > 0) {
                      const paceMinPerKm = (time / dist) * 1000
                      let pMins = Math.floor(paceMinPerKm)
                      let pSecs = Math.round((paceMinPerKm - pMins) * 60)
                      if (pSecs === 60) { pMins += 1; pSecs = 0; }
                      paceDisplay = `${String(pMins).padStart(2, '0')}:${String(pSecs).padStart(2, '0')}`
                    }

                    return (
                      <tr key={run.id}>
                        <td>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {imgUrl
                            ? <img src={imgUrl} alt="run" />
                            : <span className="no-image"></span>
                          }
                        </td>
                        <td>{run.run_date}</td>
                        <td>{run.run_location}</td>
                        <td>{run.run_distance}</td>
                        <td>{run.run_time}</td>
                        <td>{paceDisplay}</td>
                        <td>
                          <button className="btn-edit" onClick={() => router.push(`/updaterun/${run.id}`)}>
                            [แก้ไข]
                          </button>
                          <button className="btn-delete" onClick={() => handleDelete(run.id, run.run_image_url)}>
                            [ลบ]
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {filteredRuns.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ padding: 30 }}>ยังไม่มีข้อมูลการวิ่ง</td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            )}

            {/* ส่วนควบคุม Pagination */}
            {!loading && filteredRuns.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '20px' }}>
                <button className="btn-pagination" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} style={{ padding: '8px 16px', cursor: 'pointer', borderRadius: '4px', border: '1px solid #ddd', backgroundColor: currentPage === 1 ? '#f9f9f9' : '#fff', opacity: currentPage === 1 ? 0.6 : 1 }}>
                  ย้อนกลับ
                </button>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>หน้า {currentPage} จาก {totalPages || 1}</span>
                <button className="btn-pagination" disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage(p => p + 1)} style={{ padding: '8px 16px', cursor: 'pointer', borderRadius: '4px', border: '1px solid #ddd', backgroundColor: currentPage === totalPages ? '#f9f9f9' : '#fff', opacity: currentPage === totalPages || totalPages === 0 ? 0.6 : 1 }}>
                  ถัดไป
                </button>
              </div>
            )}
            <button type="button" className="link-logout" onClick={handleLogout} style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', textDecoration: 'underline' }}>
              ออกจากการใช้งาน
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
