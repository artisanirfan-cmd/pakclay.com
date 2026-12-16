import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// The server sends each page's readable content in #server-content, shown over
// the empty app (server/lib/page-content.ts). Remove it once the app has
// rendered the page's own heading; the timeout covers pages without one.
const serverContent = document.getElementById('server-content')
if (serverContent) {
  const isReady = () => document.querySelector('#root main h1') !== null
  const observer = new MutationObserver(() => {
    if (isReady()) finish()
  })
  const finish = () => {
    observer.disconnect()
    clearTimeout(timer)
    serverContent.remove()
  }
  const timer = setTimeout(finish, 10000)
  observer.observe(document.getElementById('root')!, { childList: true, subtree: true })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
