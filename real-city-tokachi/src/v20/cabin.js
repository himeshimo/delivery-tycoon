// Himeyama/nambu-simulator af340cc3 app/cabin.js, by permission.
// Keep map-to-car matrices in the Nambu world, with VS anchors in metres.
const VehicleCabin20=(()=>{
const matrix=new THREE.Matrix4(),inverse=new THREE.Matrix4(),axis=new THREE.Vector3();
return class Cabin {
  constructor(world,node){this.world=world;this.cars=[{node}]}
  #matrix(car) {
    const { node } = this.cars[car];
    node.updateMatrixWorld();
    return matrix.copy(this.world.matrixWorld).invert().multiply(node.matrixWorld);
  }
  toMap(car, v) { return v.applyMatrix4(this.#matrix(car)); }
  toLocal(car, v) { return v.applyMatrix4(inverse.copy(this.#matrix(car)).invert()); }
  /** 車両の傾き。 */
  turn(car, q) { return q.setFromRotationMatrix(this.#matrix(car)); }
  /** 車両の +z の、地図での向き。 */
  angle(car) { axis.setFromMatrixColumn(this.#matrix(car), 2); return Math.atan2(axis.x, axis.z); }


}
})();
