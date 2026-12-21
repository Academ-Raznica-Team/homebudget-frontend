import { useEffect, useState } from 'react'

function App() {
  const [status, setStatus] = useState('Проверка...')

  useEffect(() => {
    fetch('/api/v1/health')
      .then(response => {
        if (!response.ok) throw new Error('Backend unavailable')
        return response.json()
      })
      .then(data => {
        setStatus(data.status === 'ok' ? 'Подключён' : 'Ошибка')
      })
      .catch(() => setStatus('Недоступен'))
  }, [])

  return (
    <main>
      <h1>HomeBudget</h1>
      <p>Система ведения домашней бухгалтерии</p>
      <p>Состояние сервера: {status}</p>
    </main>
  )
}

export default App