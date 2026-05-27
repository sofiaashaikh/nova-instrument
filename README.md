nova.
an ambient spatial instrument.

built this to mess around with spatial audio and computer vision. i wanted something that felt like a high-end visionOS spa experience without the messy webcam background. just pure kinetic light and sound. your hands are the instrument.

how it works
- left hand controls the deep warm bass.
- right hand controls the high frequencies.
- bring palms together to bind the energy thread.
- snap them apart to trigger the shockwave.

tech stack
vanilla js, mediapipe for neural hand tracking, web audio api for the custom sine wave synthesis, and html5 canvas for the particle rendering. kept it completely framework-free so it actually runs at 60fps with zero latency.

live: https://nova-instrument.vercel.app/