import { buildTree, BLOSSOM_COLORS, TREE_SCALE, WORLD } from '../lib/sakuraTree.js'
import { groundPetals } from '../lib/landscape.js'

export const TREE = buildTree(17)

const PETAL_FILL = ['#f6c6d1', '#f2b6c4', '#fbe0e6']

function Bench() {
  // Front view of a black wooden park bench, resting just in front of the trunk.
  const wood = '#16120f'
  const edge = '#34292a'
  return (
    <g>
      <ellipse cx="500" cy="862" rx="200" ry="14" fill="url(#softShadow)" />
      {/* back posts */}
      <rect x="378" y="768" width="9" height="86" rx="2" fill={wood} />
      <rect x="613" y="768" width="9" height="86" rx="2" fill={wood} />
      {/* backrest slats */}
      <rect x="372" y="766" width="256" height="13" rx="3" fill={wood} />
      <rect x="372" y="766" width="256" height="2.5" rx="1" fill={edge} opacity=".8" />
      <rect x="372" y="786" width="256" height="13" rx="3" fill={wood} />
      <rect x="372" y="786" width="256" height="2.5" rx="1" fill={edge} opacity=".8" />
      {/* arms */}
      <rect x="360" y="803" width="30" height="7" rx="3" fill={wood} />
      <rect x="610" y="803" width="30" height="7" rx="3" fill={wood} />
      {/* seat slats */}
      <rect x="356" y="816" width="288" height="11" rx="3" fill={wood} />
      <rect x="356" y="816" width="288" height="2.5" rx="1" fill={edge} />
      <rect x="360" y="829" width="280" height="9" rx="3" fill={wood} />
      {/* front legs */}
      <path d="M386 838h12l-3 22h-9z M602 838h12l-3 22h-9z" fill={wood} />
      <path d="M380 862h26v3h-26z M594 862h26v3h-26z" fill={wood} />
    </g>
  )
}

export default function SakuraTree({ animated = true }) {
  const k = TREE_SCALE
  return (
    <g>
      {/* shadow of the canopy on the grass */}
      <ellipse cx="500" cy="846" rx="360" ry="46" fill="url(#softShadow)" />
      <g transform={`translate(${WORLD.baseX} ${WORLD.groundY}) scale(${k}) translate(${-WORLD.baseX} ${-WORLD.groundY})`}>
        <g className={animated ? 'tree-sway' : undefined}>
          {TREE.back.map((d, i) => (
            <path key={`b${i}`} d={d} fill={BLOSSOM_COLORS[i]} opacity=".62" />
          ))}
          <path d={TREE.branchesD} fill="url(#trunkGrad)" />
          {TREE.front.map((d, i) => (
            <path key={`f${i}`} d={d} fill={BLOSSOM_COLORS[i]} opacity=".94" />
          ))}
          {TREE.flowers.map((fl, i) => (
            <use
              key={i}
              href="#sk-flower"
              transform={`translate(${fl.x.toFixed(1)} ${fl.y.toFixed(1)}) rotate(${fl.a.toFixed(0)}) scale(${(fl.r / 8).toFixed(2)})`}
            />
          ))}
        </g>
      </g>
      {/* petals on the ground */}
      <g>
        {groundPetals.map((p, i) => (
          <ellipse
            key={i}
            cx={p.x}
            cy={p.y}
            rx={p.rx}
            ry={p.rx * 0.55}
            transform={`rotate(${p.a} ${p.x} ${p.y})`}
            fill={PETAL_FILL[p.c]}
            opacity=".9"
          />
        ))}
      </g>
      <Bench />
    </g>
  )
}
