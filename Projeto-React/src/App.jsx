import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

function App() {
  const [count, setCount] = useState(0)
   let name = "Ola Roberto"
   console.log("name ")

  return (
    <>
     <div onclick = "MudaCor()" class = "titulo">
     <h1>Olá Roberto</h1>
     </div>
    </>
  )
}

export default App
