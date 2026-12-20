import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import './styles.css'
import App from './App.jsx'
import { applyMotionPolicy } from './lib/motion.js'

applyMotionPolicy()

createRoot(document.getElementById('root')).render(<App />)
