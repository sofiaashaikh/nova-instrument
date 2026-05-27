class VisualEngine {
    constructor() {
        this.container = document.getElementById('webgl-container');
        this.scene = new THREE.Scene();
        
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.z = 5;

        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.container.appendChild(this.renderer.domElement);

        this.handParticles = [];
        this.trails = []; 
        const jointMaterial = new THREE.MeshBasicMaterial({ color: 0x9DC183, wireframe: true });
        const geometry = new THREE.SphereGeometry(0.1, 8, 8);

        for(let i = 0; i < 21; i++) {
            const mesh = new THREE.Mesh(geometry, jointMaterial);
            mesh.visible = false;
            this.scene.add(mesh);
            this.handParticles.push(mesh);
        }

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        this.animate();
    }

    updateHand(landmarks, isDrawing, brushType) {
        if(!landmarks) {
            this.handParticles.forEach(p => p.visible = false);
            return;
        }

        for(let i = 0; i < landmarks.length; i++) {
            const lm = landmarks[i];
            const particle = this.handParticles[i];
            particle.visible = true;
            particle.position.x = (lm.x - 0.5) * 14; 
            particle.position.y = -(lm.y - 0.5) * 10; 
            particle.position.z = -lm.z * 15; 
        }

        if (isDrawing) {
            const indexFinger = landmarks[8];
            this.spawnTrailParticle(indexFinger, brushType);
        }
    }

    spawnTrailParticle(lm, brushType) {
        let geo, mat;

        if (brushType === 0) { 
            geo = new THREE.SphereGeometry(0.15, 16, 16);
            mat = new THREE.MeshBasicMaterial({ color: 0xB19CD9, transparent: true, opacity: 0.8 });
        } else if (brushType === 1) { 
            geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
            mat = new THREE.MeshBasicMaterial({ color: 0x9DC183, wireframe: true });
        } else { 
            geo = new THREE.TetrahedronGeometry(0.1);
            mat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
        }

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.x = (lm.x - 0.5) * 14; 
        mesh.position.y = -(lm.y - 0.5) * 10; 
        mesh.position.z = -lm.z * 15; 
        
        if (brushType === 2) {
            mesh.position.x += (Math.random() - 0.5) * 0.5;
            mesh.position.y += (Math.random() - 0.5) * 0.5;
        }

        this.scene.add(mesh);
        this.trails.push({ mesh: mesh, life: 1.0, type: brushType });
    }

    clearTrails() {
        this.trails.forEach(t => this.scene.remove(t.mesh));
        this.trails = [];
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        for (let i = this.trails.length - 1; i >= 0; i--) {
            let t = this.trails[i];
            t.life -= 0.005; 
            
            if (t.type === 1) {
                t.mesh.rotation.x += 0.05;
                t.mesh.rotation.y += 0.05;
            }

            if (t.life <= 0) {
                this.scene.remove(t.mesh);
                this.trails.splice(i, 1);
            } else {
                t.mesh.scale.setScalar(t.life);
                if (t.mesh.material.opacity !== undefined) {
                    t.mesh.material.opacity = t.life;
                }
            }
        }

        this.renderer.render(this.scene, this.camera);
    }
}