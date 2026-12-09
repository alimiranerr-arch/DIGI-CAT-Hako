export function deriveSceneSensoryInputs(near={},current={}) {
  const attention=near.attention||{};
  return {
    visual:Math.max(current.visual||0,attention.toy||0,attention.food||0,attention.owner||0),
    smell:Math.max(current.smell||0,near.foodScent||0)
  };
}
