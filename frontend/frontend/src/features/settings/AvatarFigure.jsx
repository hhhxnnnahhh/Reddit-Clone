import { backgrounds, skinColors, hairColors, topColors, findColor } from './avatarParts'

// Artwork colors for the drawing, not theme colors.
const DARK = '#1f1a17'
const WHITE = '#ffffff'
const SUIT = '#2b2f3a'
const SHOE = '#2b2420'
const FRONT_HAIR = 'M66 60 Q64 24 100 24 Q136 24 134 60 Q122 42 100 42 Q78 42 66 60Z'

function HairBack({ style, color }) {
  if (style === 'long') {
    return (
      <g fill={color}>
        <rect x="62" y="48" width="16" height="64" rx="8" />
        <rect x="122" y="48" width="16" height="64" rx="8" />
      </g>
    )
  }
  if (style === 'afro') return <circle cx="100" cy="52" r="44" fill={color} />
  if (style === 'pigtails') {
    return (
      <g fill={color}>
        <circle cx="62" cy="76" r="12" />
        <circle cx="138" cy="76" r="12" />
      </g>
    )
  }
  return null
}

function HairFront({ style, color }) {
  if (style === 'none') return null
  if (style === 'spiky') {
    return <polygon points="66,58 66,22 82,40 92,14 104,38 118,16 126,40 134,24 134,58 100,44" fill={color} />
  }
  if (style === 'bun') {
    return (
      <g fill={color}>
        <path d={FRONT_HAIR} />
        <circle cx="100" cy="20" r="12" />
      </g>
    )
  }
  return <path d={FRONT_HAIR} fill={color} />
}

function Bottom({ style }) {
  const colors = { shorts: '#3b5b92', jeans: '#35508a', skirt: '#c2578a', sweatpants: '#8b95a1' }
  const color = colors[style]

  if (style === 'skirt') return <path d="M74 136 H126 L136 164 H64Z" fill={color} />

  const legHeight = style === 'shorts' ? 26 : 42
  return (
    <g fill={color}>
      <rect x="76" y="132" width="48" height="18" rx="6" />
      <rect x="79" y="140" width="18" height={legHeight} rx="6" />
      <rect x="103" y="140" width="18" height={legHeight} rx="6" />
    </g>
  )
}

function Torso({ style, color }) {
  const fill = style === 'suit' ? SUIT : color

  return (
    <g>
      <rect x="72" y="94" width="56" height="54" rx="14" fill={fill} />
      {style === 'stripes' && (
        <g fill={WHITE} opacity="0.55">
          <rect x="72" y="108" width="56" height="5" />
          <rect x="72" y="120" width="56" height="5" />
          <rect x="72" y="132" width="56" height="5" />
        </g>
      )}
      {style === 'hoodie' && (
        <g>
          <rect x="84" y="126" width="32" height="14" rx="6" fill={DARK} opacity="0.15" />
          <path d="M94 98 V112 M106 98 V112" stroke={WHITE} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {style === 'suit' && (
        <g>
          <polygon points="90,94 110,94 100,118" fill={WHITE} />
          <polygon points="97,102 103,102 105,128 100,134 95,128" fill="#c0392b" />
        </g>
      )}
    </g>
  )
}

function Sleeves({ style, color }) {
  if (style === 'tank') return null

  const fill = style === 'suit' ? SUIT : color
  const length = style === 'tee' || style === 'stripes' ? 16 : 36

  return (
    <g fill={fill}>
      <rect x="56" y="98" width="16" height={length} rx="8" />
      <rect x="128" y="98" width="16" height={length} rx="8" />
    </g>
  )
}

function RightItem({ item }) {
  if (item === 'sword') {
    return (
      <g>
        <rect x="133" y="92" width="6" height="50" rx="2" fill="#c9d1d9" />
        <rect x="126" y="138" width="20" height="5" rx="2" fill="#8a5a2b" />
      </g>
    )
  }
  if (item === 'wand') {
    return (
      <g>
        <rect x="134" y="106" width="4" height="36" rx="2" fill="#6b4a2a" />
        <circle cx="136" cy="102" r="8" fill="#f2c230" />
      </g>
    )
  }
  if (item === 'balloon') {
    return (
      <g>
        <line x1="136" y1="142" x2="146" y2="104" stroke="#555555" strokeWidth="1.5" />
        <ellipse cx="148" cy="88" rx="15" ry="18" fill="#d9534f" />
      </g>
    )
  }
  if (item === 'flower') {
    return (
      <g>
        <rect x="134.5" y="116" width="3" height="26" fill="#3d8b4f" />
        <circle cx="136" cy="110" r="10" fill="#f08cb0" />
        <circle cx="136" cy="110" r="4" fill="#f2c230" />
      </g>
    )
  }
  return null
}

function LeftItem({ item }) {
  if (item === 'shield') {
    return (
      <g>
        <path d="M44 116 H80 V138 Q62 162 44 138Z" fill="#3b6fb6" stroke="#1f3a66" strokeWidth="3" />
        <circle cx="62" cy="132" r="5" fill="#f2c230" />
      </g>
    )
  }
  if (item === 'book') {
    return (
      <g>
        <rect x="48" y="128" width="28" height="22" rx="3" fill="#7a4fb0" />
        <rect x="51" y="131" width="22" height="16" rx="2" fill="#f4f1e8" />
        <line x1="62" y1="131" x2="62" y2="147" stroke="#7a4fb0" strokeWidth="1.5" />
      </g>
    )
  }
  if (item === 'cup') {
    return (
      <g>
        <rect x="56" y="128" width="16" height="16" rx="3" fill="#f4f4f4" stroke="#999999" strokeWidth="1.5" />
        <rect x="57" y="129" width="14" height="4" fill="#6b3f1f" />
        <circle cx="74" cy="136" r="5" fill="none" stroke="#999999" strokeWidth="2" />
      </g>
    )
  }
  if (item === 'phone') {
    return (
      <g>
        <rect x="56" y="124" width="16" height="26" rx="3" fill="#222222" />
        <rect x="58" y="127" width="12" height="18" rx="1" fill="#7fc4ff" />
      </g>
    )
  }
  return null
}

function Eyes({ style }) {
  const line = { stroke: DARK, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' }

  if (style === 'happy') {
    return (
      <g {...line}>
        <path d="M82 63 Q88 55 94 63" />
        <path d="M106 63 Q112 55 118 63" />
      </g>
    )
  }
  if (style === 'sleepy') {
    return (
      <g {...line}>
        <path d="M83 61 H93" />
        <path d="M107 61 H117" />
      </g>
    )
  }
  if (style === 'wink') {
    return (
      <g>
        <circle cx="88" cy="60" r="3.5" fill={DARK} />
        <path d="M107 61 H117" {...line} />
      </g>
    )
  }
  if (style === 'glasses') {
    return (
      <g>
        <circle cx="88" cy="60" r="3.5" fill={DARK} />
        <circle cx="112" cy="60" r="3.5" fill={DARK} />
        <g {...line} strokeWidth="2">
          <circle cx="88" cy="60" r="10" />
          <circle cx="112" cy="60" r="10" />
          <path d="M98 60 H102" />
        </g>
      </g>
    )
  }
  if (style === 'shades') {
    return (
      <g fill={DARK}>
        <rect x="76" y="53" width="22" height="13" rx="5" />
        <rect x="102" y="53" width="22" height="13" rx="5" />
        <rect x="97" y="57" width="6" height="3" />
      </g>
    )
  }
  return (
    <g fill={DARK}>
      <circle cx="88" cy="60" r="3.5" />
      <circle cx="112" cy="60" r="3.5" />
    </g>
  )
}

function Mouth({ style, hairColor }) {
  const line = { stroke: DARK, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' }

  if (style === 'grin') {
    return <path d="M88 74 Q100 92 112 74Z" fill={WHITE} stroke={DARK} strokeWidth="3" strokeLinejoin="round" />
  }
  if (style === 'neutral') return <path d="M92 79 H108" {...line} />
  if (style === 'surprised') return <ellipse cx="100" cy="80" rx="5" ry="6" fill={DARK} />
  if (style === 'mustache') {
    return (
      <g>
        <path d="M92 81 Q100 88 108 81" {...line} />
        <path d="M86 74 Q93 69 100 74 Q107 69 114 74 Q107 79 100 75 Q93 79 86 74Z" fill={hairColor} />
      </g>
    )
  }
  return <path d="M90 76 Q100 86 110 76" {...line} />
}

function Hat({ style }) {
  if (style === 'cap') {
    return (
      <g fill="#d9534f">
        <path d="M66 46 Q100 2 134 46Z" />
        <rect x="100" y="40" width="44" height="8" rx="4" />
      </g>
    )
  }
  if (style === 'beanie') {
    return (
      <g>
        <path d="M67 46 Q100 -4 133 46Z" fill="#3a8f6b" />
        <rect x="65" y="40" width="70" height="11" rx="5" fill="#2c6f52" />
        <circle cx="100" cy="20" r="7" fill="#f4f4f4" />
      </g>
    )
  }
  if (style === 'crown') {
    return <polygon points="68,44 72,16 86,30 100,12 114,30 128,16 132,44" fill="#f2c230" />
  }
  if (style === 'tophat') {
    return (
      <g fill={SUIT}>
        <rect x="66" y="40" width="68" height="7" rx="3" />
        <rect x="78" y="8" width="44" height="34" rx="3" />
        <rect x="78" y="30" width="44" height="6" fill="#c0392b" />
      </g>
    )
  }
  if (style === 'wizard') {
    return (
      <g>
        <path d="M74 44 L100 0 L126 44Z" fill="#6c4ab6" />
        <ellipse cx="100" cy="44" rx="38" ry="6" fill="#55389a" />
      </g>
    )
  }
  return null
}

function AvatarFigure({ config, size, svgRef }) {
  const skin = findColor(skinColors, config.skin)
  const hair = findColor(hairColors, config.hairColor)
  const topColor = findColor(topColors, config.topColor)

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={size ? undefined : 'block h-auto w-full'}
    >
      <rect width="200" height="200" fill={findColor(backgrounds, config.background)} />
      <ellipse cx="100" cy="186" rx="44" ry="7" fill={DARK} opacity="0.15" />

      <HairBack style={config.hairStyle} color={hair} />

      <g fill={skin}>
        <rect x="80" y="140" width="16" height="42" rx="6" />
        <rect x="104" y="140" width="16" height="42" rx="6" />
        <rect x="92" y="88" width="16" height="14" />
      </g>
      <g fill={SHOE}>
        <ellipse cx="88" cy="183" rx="12" ry="6" />
        <ellipse cx="112" cy="183" rx="12" ry="6" />
      </g>

      <Bottom style={config.bottom} />
      <Torso style={config.top} color={topColor} />
      <g fill={skin}>
        <rect x="56" y="98" width="16" height="42" rx="8" />
        <rect x="128" y="98" width="16" height="42" rx="8" />
      </g>
      <Sleeves style={config.top} color={topColor} />

      <RightItem item={config.rightHand} />
      <LeftItem item={config.leftHand} />
      <g fill={skin}>
        <circle cx="64" cy="142" r="7" />
        <circle cx="136" cy="142" r="7" />
      </g>

      <g fill={skin}>
        <circle cx="66" cy="64" r="6" />
        <circle cx="134" cy="64" r="6" />
        <circle cx="100" cy="62" r="34" />
      </g>
      <Eyes style={config.eyes} />
      <Mouth style={config.mouth} hairColor={hair} />
      <HairFront style={config.hairStyle} color={hair} />
      <Hat style={config.hat} />
    </svg>
  )
}

export default AvatarFigure
