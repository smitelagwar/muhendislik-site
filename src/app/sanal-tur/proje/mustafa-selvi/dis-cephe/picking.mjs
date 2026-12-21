/** The WebGL pass skips hidden branches; Three's recursive raycaster does not. */
export function firstVisibleModelHit(ray, root, accept = () => true) {
  const candidates = [];
  root.traverseVisible(object => { if (object.isMesh) candidates.push(object); });
  return ray.intersectObjects(candidates, false).find(accept);
}
