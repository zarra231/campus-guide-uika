import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  MoveUpLeft,
  MoveUpRight,
  Undo2,
} from 'lucide-react'

export default function DirectionArrowIcon({
  direction = 'straight',
  className = 'h-6 w-6 shrink-0',
  strokeWidth = 2.4,
}) {
  const props = { className, strokeWidth }

  switch (direction) {
    case 'right':
      return <CornerUpRight {...props} />
    case 'left':
      return <CornerUpLeft {...props} />
    case 'slight-right':
      return <MoveUpRight {...props} />
    case 'slight-left':
      return <MoveUpLeft {...props} />
    case 'u-turn':
      return <Undo2 {...props} />
    case 'arrive':
      return <Flag {...props} />
    case 'straight':
    default:
      return <ArrowUp {...props} />
  }
}
