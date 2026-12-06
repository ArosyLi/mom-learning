import { stage1 } from './stages/stage1.js'

export const stages = [stage1]
export const curriculum = stages.flatMap(stage => stage.units)
export const allItems = curriculum.flatMap(unit => unit.items)
