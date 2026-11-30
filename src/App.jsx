import { useState } from 'react'
import Hero from './components/Hero'
import Intro from './components/Intro'
import Work from './components/Work'
import Aerial from './components/Aerial'
import MediaPromo from './components/MediaPromo'
import Lab from './components/Lab'
import Services from './components/Services'
import Contact from './components/Contact'
import { GreaseFilter } from './components/Mark'

// The page is built from sections, top to bottom.
export default function App() {
  const [ready, setReady] = useState(false) // true once the shutter intro has opened
  return (
    <main>
      <GreaseFilter />
      <Intro onDone={() => setReady(true)} />
      <Hero ready={ready} />
      <Work />
      <Aerial />
      <MediaPromo />
      <Lab />
      <Services />
      <Contact />
    </main>
  )
}
