import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Undo2, Redo2 } from 'lucide-react'
import api from '../../shared/api'
import Navbar from '../../shared/Navbar'
import { useAuth } from '../auth/AuthContext'
import AvatarFigure from './AvatarFigure'
import { presetGroups } from './presetAvatars'
import {
  backgrounds,
  skinColors,
  hairColors,
  topColors,
  tops,
  bottoms,
  hairStyles,
  mouths,
  eyeStyles,
  hats,
  rightHands,
  leftHands,
  outfits,
  defaultAvatar,
} from './avatarParts'

const tabs = [
  { name: 'Outfits', outfits: true },
  { name: 'Tops', sections: [{ title: 'Tops', part: 'top', options: tops }] },
  { name: 'Bottoms', sections: [{ title: 'Bottoms', part: 'bottom', options: bottoms }] },
  { name: 'Hair', sections: [{ title: 'Hair styles', part: 'hairStyle', options: hairStyles }] },
  { name: 'Face', sections: [{ title: 'Mouth', part: 'mouth', options: mouths }] },
  { name: 'Eyes', sections: [{ title: 'Eyes', part: 'eyes', options: eyeStyles }] },
  { name: 'Hats', sections: [{ title: 'Hats', part: 'hat', options: hats }] },
  { name: 'Right Hand', sections: [{ title: 'Right hand', part: 'rightHand', options: rightHands }] },
  { name: 'Left Hand', sections: [{ title: 'Left hand', part: 'leftHand', options: leftHands }] },
  { name: 'Backgrounds', sections: [{ title: 'Backgrounds', part: 'background', options: backgrounds }] },
  {
    name: 'Colors',
    sections: [
      { title: 'Skin', part: 'skin', options: skinColors },
      { title: 'Hair color', part: 'hairColor', options: hairColors },
      { title: 'Top color', part: 'topColor', options: topColors },
    ],
  },
  { name: 'Presets', presets: true },
]

async function urlToFile(url) {
  const image = new Image()
  image.src = url
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  canvas.getContext('2d').drawImage(image, 0, 0, 256, 256)

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  return new File([blob], 'avatar.png', { type: 'image/png' })
}

async function svgToFile(svgElement) {
  const svgText = new XMLSerializer().serializeToString(svgElement)
  const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }))
  const file = await urlToFile(url)
  URL.revokeObjectURL(url)
  return file
}

function cardClass(selected) {
  return `overflow-hidden rounded-xl border-2 text-left ${
    selected ? 'border-primary' : 'border-transparent hover:border-border'
  }`
}

function OptionCard({ option, part, config, onSelect }) {
  return (
    <button onClick={() => onSelect(part, option.id)} className={cardClass(config[part] === option.id)}>
      <AvatarFigure config={{ ...config, [part]: option.id }} />
      <span className="block px-2 py-1 text-sm font-medium">{option.label}</span>
    </button>
  )
}

function OutfitCard({ outfit, config, onSelect }) {
  const selected = Object.entries(outfit.set).every(([part, id]) => config[part] === id)

  return (
    <button onClick={() => onSelect(outfit.set)} className={cardClass(selected)}>
      <AvatarFigure config={{ ...config, ...outfit.set }} />
      <span className="block px-2 py-1 text-sm font-medium">{outfit.label}</span>
    </button>
  )
}

function PresetCard({ url, selected, onSelect, onMissing }) {
  return (
    <button onClick={() => onSelect(url)} className={cardClass(selected)}>
      <img src={url} alt="" onError={() => onMissing(url)} className="block h-auto w-full bg-surface-hover" />
    </button>
  )
}

function CardGrid({ children }) {
  return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{children}</div>
}

function EditAvatarPage() {
  const { user, updateUser } = useAuth()
  const [config, setConfig] = useState(defaultAvatar)
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [chosenPreset, setChosenPreset] = useState('')
  const [missing, setMissing] = useState([])
  const [activeTab, setActiveTab] = useState(tabs[0].name)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const previewRef = useRef(null)
  const navigate = useNavigate()

  function update(newConfig) {
    setPast([...past, config])
    setFuture([])
    setConfig(newConfig)
    setChosenPreset('')
  }

  function choose(part, id) {
    update({ ...config, [part]: id })
  }

  function chooseOutfit(set) {
    update({ ...config, ...set })
  }

  function undo() {
    setFuture([config, ...future])
    setConfig(past[past.length - 1])
    setPast(past.slice(0, -1))
    setChosenPreset('')
  }

  function redo() {
    setPast([...past, config])
    setConfig(future[0])
    setFuture(future.slice(1))
    setChosenPreset('')
  }

  function markMissing(url) {
    setMissing((current) => (current.includes(url) ? current : [...current, url]))
  }

  async function handleSave() {
    setLoading(true)
    setError('')
    try {
      const file = chosenPreset ? await urlToFile(chosenPreset) : await svgToFile(previewRef.current)
      const formData = new FormData()
      formData.append('avatar', file)
      const response = await api.post('/me/avatar', formData)
      updateUser(response.data.user)
      navigate('/settings')
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const currentTab = tabs.find((tab) => tab.name === activeTab)
  const visibleGroups = presetGroups
    .map((group) => ({ ...group, urls: group.urls.filter((url) => !missing.includes(url)) }))
    .filter((group) => group.urls.length > 0)

  return (
    <div className="min-h-screen bg-page">
      <Navbar />
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-8 pt-24 md:flex-row">
        <div className="md:w-1/3">
          <div className="sticky top-24">
            <div className="mb-4 flex h-[280px] justify-center overflow-hidden rounded-2xl bg-surface-hover">
              {chosenPreset ? (
                <img src={chosenPreset} alt="Selected avatar" className="h-[280px] w-[280px] object-contain" />
              ) : (
                <AvatarFigure config={config} size={280} svgRef={previewRef} />
              )}
            </div>

            <div className="mb-4 flex items-center justify-between">
              <p className="font-bold">u/{user.username}</p>
              <div className="flex gap-1">
                <button
                  onClick={undo}
                  disabled={past.length === 0}
                  aria-label="Undo"
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-hover disabled:opacity-30"
                >
                  <Undo2 size={20} />
                </button>
                <button
                  onClick={redo}
                  disabled={future.length === 0}
                  aria-label="Redo"
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-hover disabled:opacity-30"
                >
                  <Redo2 size={20} />
                </button>
              </div>
            </div>

            {error && (
              <p className="mb-4 rounded border border-primary p-2 text-sm text-primary">{error}</p>
            )}

            <button
              onClick={handleSave}
              disabled={loading}
              className="mb-3 w-full rounded-full bg-primary py-3 font-bold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {loading ? 'Saving...' : 'Save'}
            </button>
            <Link
              to="/settings"
              className="block w-full rounded-full border border-border py-3 text-center font-bold hover:bg-surface-hover"
            >
              Cancel
            </Link>
          </div>
        </div>

        <div className="min-w-0 md:w-2/3">
          <div className="mb-4 flex flex-wrap gap-x-5 border-b border-border">
            {tabs.map((tab) => (
              <button
                key={tab.name}
                onClick={() => setActiveTab(tab.name)}
                className={`whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium ${
                  activeTab === tab.name ? 'border-primary font-bold' : 'border-transparent text-muted'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            {currentTab.outfits && (
              <div>
                <h2 className="mb-3 text-lg font-bold">Outfits</h2>
                <CardGrid>
                  {outfits.map((outfit) => (
                    <OutfitCard key={outfit.id} outfit={outfit} config={config} onSelect={chooseOutfit} />
                  ))}
                </CardGrid>
              </div>
            )}

            {currentTab.sections &&
              currentTab.sections.map((section) => (
                <div key={section.title} className="mb-6 last:mb-0">
                  <h2 className="mb-3 text-lg font-bold">{section.title}</h2>
                  <CardGrid>
                    {section.options.map((option) => (
                      <OptionCard
                        key={option.id}
                        option={option}
                        part={section.part}
                        config={config}
                        onSelect={choose}
                      />
                    ))}
                  </CardGrid>
                </div>
              ))}

            {currentTab.presets && (
              <div>
                {visibleGroups.length === 0 && (
                  <p className="text-sm text-muted">
                    No images found. Put avatar image files in public/avatars/ and list them in
                    presetAvatars.js.
                  </p>
                )}
                {visibleGroups.map((group) => (
                  <div key={group.title} className="mb-6 last:mb-0">
                    <h2 className="mb-3 text-lg font-bold">{group.title}</h2>
                    <CardGrid>
                      {group.urls.map((url) => (
                        <PresetCard
                          key={url}
                          url={url}
                          selected={chosenPreset === url}
                          onSelect={setChosenPreset}
                          onMissing={markMissing}
                        />
                      ))}
                    </CardGrid>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default EditAvatarPage
