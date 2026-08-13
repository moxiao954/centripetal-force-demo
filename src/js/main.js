/* 占位：验证打包管线（后续任务替换为本体） */
var container = document.getElementById('scene');
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

var scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe4f7);

var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 10000);
camera.position.set(0, 60, 120);
camera.lookAt(0, 0, 0);

var ground = new THREE.Mesh(
  new THREE.CircleGeometry(500, 48),
  new THREE.MeshBasicMaterial({ color: 0x8fbc6a })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

function animate() {
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
