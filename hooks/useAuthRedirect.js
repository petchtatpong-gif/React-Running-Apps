import { useEffect } from 'react'
import { useRouter } from 'next/router'

export default function useAuthRedirect() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const auth = sessionStorage.getItem('auth')
      if (!auth) {
        router.push('/')
      }
    }
  }, [router])
}