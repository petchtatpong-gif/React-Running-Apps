import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'

export default function useRunForm(initialForm) {
  const [form, setForm] = useState(initialForm)
  const [imageFile, setImageFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const fileRef = useRef()

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleFile = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onload = () => setPreview(reader.result)
      reader.readAsDataURL(file)
    }
  }

  const uploadImage = async (existingImageUrl) => {
    if (!imageFile) return existingImageUrl
    const fileName = `${Date.now()}-${imageFile.name}`
    const { data, error } = await supabase.storage.from('running_bk').upload(fileName, imageFile)
    if (error) {
      alert('Upload failed: ' + error.message)
      return null
    }
    const { data: urlData } = supabase.storage.from('running_bk').getPublicUrl(fileName)
    return urlData.publicUrl
  }

  return { form, handleChange, imageFile, preview, fileRef, handleFile, loading, setLoading, uploadImage }
}