function unit(value) {
  return Number.isFinite(value) ? Math.max(0,Math.min(1,value)) : 0;
}

export function deriveSceneSensoryInputs(near={},current={}) {
  const attention=near.attention||{};
  return {
    visual:Math.max(unit(current.visual),unit(attention.toy),unit(attention.food),unit(attention.owner)),
    smell:Math.max(unit(current.smell),unit(near.foodScent))
  };
}
