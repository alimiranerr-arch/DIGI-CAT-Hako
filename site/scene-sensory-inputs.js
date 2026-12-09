function unit(value) {
  return Number.isFinite(value) ? Math.max(0,Math.min(1,value)) : 0;
}

function record(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export function deriveSceneSensoryInputs(near={},current={}) {
  near=record(near);
  current=record(current);
  const attention=record(near.attention);
  return {
    visual:Math.max(unit(current.visual),unit(attention.toy),unit(attention.food),unit(attention.owner)),
    smell:Math.max(unit(current.smell),unit(near.foodScent))
  };
}

export function mergeSceneSensoryInputs(near={},current={}) {
  current=record(current);
  return {
    ...current,
    ...deriveSceneSensoryInputs(near,current)
  };
}
